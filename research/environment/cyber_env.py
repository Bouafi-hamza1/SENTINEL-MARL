"""Cooperative defense on an abstract graph. No system or network access."""

from functools import lru_cache
from collections import deque

import networkx as nx
import numpy as np
from gymnasium import spaces
from pettingzoo import ParallelEnv


class CyberEnv(ParallelEnv):
    metadata = {"name": "sentinel_v0", "render_modes": []}
    render_mode = None

    def __init__(
        self,
        subnets=4,
        hosts=5,
        horizon=100,
        spread=0.12,
        noise=0.04,
        delay=0,
        topology="path",
        profile="normal",
        weights=(1, 2, 1, 0.5, 0.2, 0),
        edges=None,
        critical=None,
    ):
        if not 0 <= noise <= 1 or delay < 0 or len(weights) != 6 or min(weights) < 0:
            raise ValueError("Paramètres invalides")
        self.noise, self.delay, self.profile, self.weights = (
            noise,
            delay,
            profile,
            weights,
        )
        if min(subnets, hosts, horizon) < 1 or not 0 <= spread <= 1:
            raise ValueError("Configuration invalide")
        self.possible_agents = [f"zone_{i}" for i in range(subnets)]
        self.n, self.h, self.horizon, self.spread = subnets, hosts, horizon, spread
        self.graph = {"path": nx.path_graph, "ring": nx.cycle_graph}[topology](
            subnets * hosts
        )
        if edges is not None:
            self.graph.clear_edges()
            self.graph.add_edges_from(edges)
            if len(self.graph) != subnets * hosts:
                raise ValueError("Arête invalide")
        self.critical = np.arange(subnets * hosts) % hosts == hosts - 1

        if critical is not None:
            self.critical[:] = False
            self.critical[critical] = True
        self.links = np.zeros((subnets, subnets), dtype=bool)
        for i, j in self.graph.edges:
            a, b = i // hosts, j // hosts
            if a != b:
                self.links[a, b] = self.links[b, a] = True

    @lru_cache(maxsize=128)
    def action_space(self, agent):
        return spaces.Discrete(1 + self.h * 5)

    @lru_cache(maxsize=128)
    def observation_space(self, agent):
        return spaces.Dict(
            {
                "observation": spaces.MultiBinary((self.h, 4)),
                "action_mask": spaces.MultiBinary(1 + self.h * 5),
            }
        )

    def reset(self, seed=None, options=None):
        self.rng = np.random.default_rng(seed)
        self.agents = self.possible_agents.copy()
        self.time = 0
        self.bad = np.zeros(self.n * self.h, dtype=bool)
        self.bad[self.rng.integers(self.bad.size)] = True
        self.off = np.zeros_like(self.bad)
        self.timer = np.zeros(self.bad.size, dtype=int)
        if self.profile == "cluster":
            self.bad[: min(2, len(self.bad))] = True
        self.alert = np.zeros_like(self.bad)
        self.pending = deque(self.alert.copy() for _ in range(self.delay))
        self.traffic = 0.0
        return self.observe(), {a: {} for a in self.agents}

    def state(self):
        return np.column_stack((self.bad, self.off, self.timer, self.critical))

    def observe(self):
        result = {}
        for i, agent in enumerate(self.agents):
            s = slice(i * self.h, (i + 1) * self.h)
            off, busy = self.off[s], self.timer[s] > 0
            features = np.column_stack((self.alert[s], off, busy, self.critical[s]))
            mask = np.r_[True, ~busy, ~busy, ~off, off & ~busy, off & ~busy]
            result[agent] = dict(
                observation=features.astype("b"), action_mask=mask.astype("b")
            )
        return result

    def step(self, actions):
        if not self.agents:
            raise RuntimeError("Réinitialisez l’épisode")
        before = self.observe()
        if set(actions) != set(self.agents) or any(
            not self.action_space(a).contains(x) or not before[a]["action_mask"][x]
            for a, x in actions.items()
        ):
            raise ValueError("Actions manquantes ou invalides")
        detection = np.full(self.bad.size, 0.7)
        cost = 0
        for i, a in enumerate(self.agents):
            if actions[a] == 0:
                continue
            op, j = divmod(int(actions[a]) - 1, self.h)
            k = i * self.h + j
            cost += (0.01, 0.03, 0.05, 0.1, 0.02)[op]
            if op < 2:
                detection[k] = (0.9, 1.0)[op]
            elif op == 2:
                self.off[k] = True
            elif op == 3:
                self.timer[k] = 2
            else:
                self.off[k] = False

        # Frozen snapshot prevents cascades within one step.
        source = self.bad & ~self.off
        for (u, v), draw in zip(self.graph.edges, self.rng.random(self.graph.size())):
            factor = {
                "slow": 0.5,
                "normal": 1.0,
                "pulse": float(self.time % 6 < 2) * 3,
                "cluster": 1.0,
                "persistent": 1.5,
            }[self.profile]
            if draw < self.spread * factor and not (self.off[u] or self.off[v]):
                self.bad[u] |= source[v]
                self.bad[v] |= source[u]
        self.bad[self.timer == 1] = False
        self.timer = np.maximum(0, self.timer - 1)
        self.pending.append(
            self.rng.random(self.bad.size)
            < np.where(self.bad, detection, np.where(detection == 1, 0, self.noise))
        )
        self.alert = self.pending.popleft()
        self.time += 1
        raw = (
            self.bad[~self.critical].sum() / max(1, (~self.critical).sum()),
            self.bad[self.critical].sum() / max(1, self.critical.sum()),
            self.off.mean(),
            (self.off & ~self.bad).mean(),
            cost / (0.1 * self.n),
            self.traffic,
        )
        terms = dict(
            zip(
                (
                    "health",
                    "critical",
                    "downtime",
                    "unnecessary",
                    "actions",
                    "messages",
                ),
                [float(x * w) for x, w in zip(raw, self.weights)],
            )
        )
        reward = -sum(terms.values())
        agents = self.agents
        done = self.time >= self.horizon
        result = (
            self.observe(),
            dict.fromkeys(agents, reward),
            dict.fromkeys(agents, False),
            dict.fromkeys(agents, done),
            {a: terms.copy() for a in agents},
        )
        if done:
            self.agents = []
        return result
