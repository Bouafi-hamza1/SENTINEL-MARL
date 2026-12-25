"""Optional imitation on independent rule-based trajectories before PPO."""

from research.episode import Episode
from research.networks.model import inputs
import torch


def initialize(model, cfg, device):
    samples = []
    seed = cfg.get("seed", 7)
    for i in range(8):
        env = dict(cfg.get("env", {}), horizon=32, profile=("normal", "slow")[i % 2])
        ep = Episode(env, 90000000 + seed * 10 + i)
        while ep.env.agents:
            target, _ = ep.decide()
            a = torch.tensor([list(target.values())], device=device)
            samples.append((*inputs(ep.obs, ep.env.links, device), a))
            ep.advance(target)
    x, mask, links, y = map(torch.cat, zip(*samples))
    optimizer = torch.optim.Adam(model.parameters(), lr=0.005)
    for _ in range(40):
        for ix in torch.randperm(len(y), device=device).split(32):
            dist, _, _ = model(x[ix], mask[ix], links[ix])
            loss = -dist.log_prob(y[ix]).mean()
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
