"""Batch shapes are [time, subnet, host, features]. Never split a team."""

import numpy as np
import torch
from torch import nn
from torch.distributions import Categorical


def inputs(obs, links, device):
    rows = list(obs.values())

    def pack(x):
        return torch.as_tensor(np.asarray(x), device=device).unsqueeze(0)

    return (
        pack([r["observation"] for r in rows]).float(),
        pack([r["action_mask"] for r in rows]).bool(),
        pack(links).bool(),
    )


class Policy(nn.Module):
    def __init__(self, algorithm="comm", hidden=128, dim=16, attention=False):
        super().__init__()
        if algorithm not in ("ppo", "mappo", "comm"):
            raise ValueError(algorithm)
        self.spec = dict(
            algorithm=algorithm, hidden=hidden, dim=dim, attention=attention
        )
        self.algorithm = algorithm
        self.enc = nn.Sequential(
            nn.Linear(4, hidden), nn.Tanh(), nn.Linear(hidden, hidden), nn.Tanh()
        )
        ctx = 0
        if algorithm == "ppo":
            ctx = hidden
        if algorithm == "comm":
            ctx = dim
            self.sender = nn.Sequential(nn.Linear(hidden, dim), nn.Tanh())
            if attention:
                self.query = nn.Linear(hidden, dim)
        self.head = nn.Sequential(
            nn.Linear(hidden * 2 + ctx, hidden), nn.Tanh(), nn.Linear(hidden, 6)
        )
        self.critic = nn.Sequential(
            nn.Linear(4, hidden), nn.Tanh(), nn.Linear(hidden, hidden), nn.Tanh()
        )
        self.value = nn.Linear(hidden, 1)

    def assess(self, state):
        return self.value(self.critic(state).mean(1)).squeeze(-1)

    def forward(self, x, mask, links, mode="normal"):
        h = self.enc(x)
        local = h.mean(2)
        parts = [local]
        messages = weights = None
        if self.algorithm == "ppo":
            parts.append(local.mean(1, keepdim=True).expand_as(local))
        elif self.algorithm == "comm":
            messages = self.sender(local)
            if mode == "zero":
                messages = torch.zeros_like(messages)
            if mode == "shuffle":
                messages = messages.roll(1, 1)
            if hasattr(self, "query"):
                score = (
                    self.query(local)
                    @ messages.transpose(-1, -2)
                    / messages.size(-1) ** 0.5
                )
                weights = score.masked_fill(~links, -1e9).softmax(-1) * links
            else:
                weights = links.float() / links.sum(-1, keepdim=True).clamp_min(1)
            parts.append(weights @ messages)
        ctx = torch.cat(parts, -1).unsqueeze(2).expand(-1, -1, h.size(2), -1)
        out = self.head(torch.cat([h, ctx], -1))
        logits = torch.cat(
            [
                out[..., 0].mean(2, keepdim=True),
                out[..., 1:].transpose(2, 3).flatten(2),
            ],
            -1,
        )
        return Categorical(logits=logits.masked_fill(~mask, -1e9)), messages, weights

    @torch.no_grad()
    def predict(self, obs, links, mode="normal"):
        dist, m, w = self(*inputs(obs, links, next(self.parameters()).device), mode)
        p = dist.probs[0].cpu()
        extra = dict(probabilities=p.tolist())
        if m is not None:
            extra.update(
                messages=m[0].tolist(),
                attention=w[0].tolist(),
                bytes=int(links.sum()) * m.size(-1) * 4,
            )
        return dict(zip(obs, p.argmax(-1).tolist())), extra


def restore(path, device="cpu"):
    bundle = torch.load(path, map_location="cpu", weights_only=True)
    if bundle.get("version") != 1:
        raise ValueError("Version incompatible")
    model = Policy(**bundle["spec"]).to(device)
    model.load_state_dict(bundle["model"])
    return model.eval(), bundle
