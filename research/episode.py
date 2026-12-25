"""Single source of truth for interactive simulation, evaluation and replay."""

import hashlib
import time
import json
import numpy as np
import yaml
from research.demo import defend
from research.environment.cyber_env import CyberEnv


def config(path):
    with open(path, encoding="utf8") as f:
        return yaml.safe_load(f)


def digest(data):
    return hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()


class Episode:
    def __init__(self, cfg, seed, policy="heuristic", mode="normal"):
        self.env = CyberEnv(**cfg)
        self.obs, _ = self.env.reset(seed)
        self.rng = np.random.default_rng(seed + 1000000)
        self.policy, self.mode = policy, mode
        self.frames = [self.snapshot()]

    def snapshot(self):
        e = self.env
        state = e.state().tolist()
        return dict(
            t=e.time,
            state=state,
            alerts=e.alert.astype(int).tolist(),
            hash=digest([state, e.alert.tolist(), e.time]),
        )

    def decide(self):
        if not isinstance(self.policy, str):
            return self.policy.predict(self.obs, self.env.links, self.mode)
        acts = {}
        probabilities = []
        for a, o in self.obs.items():
            mask = o["action_mask"]
            if self.policy == "random":
                p = mask.astype(float) / mask.sum()
                acts[a] = int(self.rng.choice(len(mask), p=p))
            elif self.policy == "heuristic":
                acts[a] = defend(o)
                p = np.eye(len(mask))[acts[a]]
            else:
                raise ValueError("Politique inconnue")
            probabilities.append(p.tolist())
        return acts, dict(probabilities=probabilities)

    def advance(self, forced=None):
        start = time.perf_counter()
        actions, extra = self.decide() if forced is None else (forced, {})
        extra["latency"] = (time.perf_counter() - start) * 1000
        e = self.env
        e.traffic = extra.get("bytes", 0) / max(1, e.n * (e.n - 1) * 32 * 4)
        self.obs, r, _, _, info = e.step(actions)
        frame = dict(
            **self.snapshot(),
            actions=actions,
            reward=next(iter(r.values())),
            terms=next(iter(info.values())),
            **extra,
        )
        self.frames.append(frame)
        return frame


def verify(cfg, seed, frames):
    episode = Episode(cfg, seed)
    if episode.frames[0]["hash"] != frames[0]["hash"]:
        return False
    return all(episode.advance(f["actions"])["hash"] == f["hash"] for f in frames[1:])
