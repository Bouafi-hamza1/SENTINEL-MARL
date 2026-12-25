"""Cooperative defense on an abstract graph. No system or network access."""
from functools import lru_cache

import networkx as nx
import numpy as np
from gymnasium import spaces
from pettingzoo import ParallelEnv


class CyberEnv(ParallelEnv):
    metadata = {"name": "sentinel_v0", "render_modes": []}
    render_mode = None

    def __init__(self, subnets=4, hosts=5, horizon=100, spread=0.12):
        if min(subnets, hosts, horizon) < 1 or not 0 <= spread <= 1:
            raise ValueError("Configuration invalide")
        self.possible_agents = [f"zone_{i}" for i in range(subnets)]
        self.n, self.h, self.horizon, self.spread = subnets, hosts, horizon, spread
        self.graph = nx.path_graph(subnets * hosts)
        self.critical = np.arange(subnets * hosts) % hosts == hosts - 1

    @lru_cache(None)
    def action_space(self, agent):
        return spaces.Discrete(1 + self.h * 5)

    @lru_cache(None)
    def observation_space(self, agent):
        return spaces.Dict({
            "observation": spaces.MultiBinary((self.h, 4)),
            "action_mask": spaces.MultiBinary(1 + self.h * 5),
        })

    def reset(self, seed=None, options=None):
        self.rng = np.random.default_rng(seed)
        self.agents = self.possible_agents.copy()
        self.time = 0
        self.bad = np.zeros(self.n * self.h, dtype=bool)
        self.bad[self.rng.integers(self.bad.size)] = True
        self.off = np.zeros_like(self.bad)
        self.timer = np.zeros(self.bad.size, dtype=int)
        self.alert = np.zeros_like(self.bad)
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
            result[agent] = dict(observation=features.astype("b"), action_mask=mask.astype("b"))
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
            if draw < self.spread and not (self.off[u] or self.off[v]):
                self.bad[u] |= source[v]
                self.bad[v] |= source[u]
        self.bad[self.timer == 1] = False
        self.timer = np.maximum(0, self.timer - 1)
        self.alert = self.rng.random(self.bad.size) < np.where(
            self.bad, detection, np.where(detection == 1, 0, 0.04))
        self.time += 1
        terms = dict(health=float(self.bad.mean()),
                     critical=float(self.bad[self.critical].mean()),
                     downtime=float(self.off.mean()),
                     unnecessary=float((self.off & ~self.bad).mean()),
                     actions=cost / self.n)
        reward = -sum(terms.values())
        agents = self.agents
        done = self.time >= self.horizon
        result = (self.observe(), dict.fromkeys(agents, reward),
                  dict.fromkeys(agents, False), dict.fromkeys(agents, done),
                  {a: terms.copy() for a in agents})
        if done:
            self.agents = []
        return result
