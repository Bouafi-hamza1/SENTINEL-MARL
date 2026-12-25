import argparse, os, random, time, json, uuid
from pathlib import Path
import numpy as np
import torch
from research.networks.model import Policy, inputs, restore
from research.episode import config, digest
from research.environment.cyber_env import CyberEnv


def gae(rewards, values, bootstrap, ends, gamma, lam):
    # Bootstraps belong to the final observation, even across time limits.
    adv = torch.empty_like(rewards)
    carry = 0
    for i in reversed(range(len(rewards))):
        delta = rewards[i] + gamma * bootstrap[i] - values[i]
        carry = delta + gamma * lam * (1 - ends[i]) * carry
        adv[i] = carry
    return adv


def objective(ratio, adv, clip):
    return -torch.minimum(ratio * adv, ratio.clamp(1 - clip, 1 + clip) * adv).mean()


def train(c, folder, notify=lambda row: None, resume=None):
    torch.set_num_threads(1)
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    seed = c.get("seed", 7)
    random.seed(seed)
    np.random.seed(seed)
    torch.manual_seed(seed)
    dev = c.get("device", "cpu")
    model = Policy(
        c["algorithm"],
        c.get("hidden", 128),
        c.get("dim", 16),
        c.get("attention", False),
    ).to(dev)
    if c.get("imitation") and not resume:
        from research.training.imitation import initialize

        initialize(model, c, dev)
    opt = torch.optim.Adam(model.parameters(), lr=c.get("lr", 0.0003))
    total = c.get("steps", 1024)
    step = episode = 0
    if resume:
        _, old = restore(resume)
        if old["spec"] != model.spec:
            raise ValueError("Architecture incompatible")
        if old["config"].get("env") != c.get("env"):
            raise ValueError("Environnement incompatible")
        model.load_state_dict(old["model"])
        opt.load_state_dict(old["optimizer"])
        step, episode = old["step"], old["episode"]
        torch.set_rng_state(old["rng"])
        if dev == "cuda" and old["cuda"] is not None:
            torch.cuda.set_rng_state(old["cuda"])
    if step >= total:
        raise ValueError("Augmentez le budget de pas")
    writer = None
    if c.get("tensorboard", False):
        from torch.utils.tensorboard import SummaryWriter

        writer = SummaryWriter(str(folder / "events"))
    (folder / "config.json").write_text(json.dumps(c, indent=2))
    started = time.monotonic()
    initial = step
    # Save at rollout boundaries. Each rollout begins with a new seeded episode.
    while step < total:
        records = []
        scores = []
        obs = None
        with torch.no_grad():
            for _ in range(min(total - step, c.get("rollout", 256))):
                if obs is None:
                    cfg = c.get("env", {}).copy()
                    cfg["profile"] = ("normal", "slow")[episode % 2]
                    e = CyberEnv(**cfg)
                    obs, _ = e.reset(seed * 100000 + episode)
                    episode += 1
                    ret = down = 0
                    hit = bool(e.bad[e.critical].any())
                x, mask, links = inputs(obs, e.links, dev)
                state = torch.tensor(
                    e.state(), device=dev, dtype=torch.float32
                ).unsqueeze(0)
                d, m, _ = model(x, mask, links)
                a = d.sample()
                if m is not None:
                    e.traffic = (
                        e.links.sum() * m.size(-1) / max(1, e.n * (e.n - 1) * 32)
                    )
                obs, r, term, trunc, _ = e.step(dict(zip(e.agents, a[0].tolist())))
                terminal = any(term.values())
                end = terminal or any(trunc.values())
                reward = next(iter(r.values()))
                ret += reward
                down += int(e.off.sum())
                hit |= bool(e.bad[e.critical].any())
                next_state = torch.tensor(
                    e.state(), device=dev, dtype=torch.float32
                ).unsqueeze(0)
                records.append(
                    (
                        x,
                        mask,
                        links,
                        state,
                        a,
                        d.log_prob(a),
                        next_state,
                        reward,
                        end,
                        terminal,
                    )
                )
                step += 1
                if end:
                    uptime = 1 - down / (e.time * e.bad.size)
                    scores.append(
                        [
                            ret,
                            uptime,
                            float(not hit and not e.bad.any() and uptime >= 0.95),
                        ]
                    )
                    obs = None
            columns = list(zip(*records))
            x, mask, links, state, a, oldlog, after = [
                torch.cat(v) for v in columns[:7]
            ]
            r, ends, term = [
                torch.tensor(v, dtype=torch.float32, device=dev) for v in columns[7:]
            ]
            v = model.assess(state)
            adv = gae(
                r,
                v,
                model.assess(after) * (1 - term),
                ends,
                c.get("gamma", 0.99),
                c.get("lam", 0.95),
            )
            targets = adv + v
            adv = (adv - adv.mean()) / (adv.std(unbiased=False) + 1e-8)
        stats = []
        for _ in range(c.get("epochs", 5)):
            for idx in torch.randperm(len(r), device=dev).split(c.get("batch", 64)):
                dist, _, _ = model(x[idx], mask[idx], links[idx])
                diff = dist.log_prob(a[idx]) - oldlog[idx]
                if model.algorithm == "ppo":
                    diff = diff.sum(-1, keepdim=True)
                ratio = diff.exp()
                clip = c.get("clip", 0.2)
                actor = objective(ratio, adv[idx, None], clip)
                value = (model.assess(state[idx]) - targets[idx]).square().mean()
                entropy = dist.entropy().mean()
                loss = (
                    actor
                    + c.get("value", 0.5) * value
                    - c.get("entropy", 0.01) * entropy
                )
                opt.zero_grad()
                loss.backward()
                grad = torch.nn.utils.clip_grad_norm_(
                    model.parameters(), c.get("max_grad", 0.5), error_if_nonfinite=True
                )
                opt.step()
                stats.append(
                    [
                        t.item()
                        for t in (
                            actor,
                            value,
                            entropy,
                            grad,
                            (ratio - 1 - diff).mean(),
                            ((ratio - 1).abs() > clip).float().mean(),
                        )
                    ]
                )
        row = dict(
            zip(
                ("actor", "critic", "entropy", "gradient", "kl", "clipped"),
                np.mean(stats, 0).tolist(),
            )
        )
        row.update(
            step=step,
            speed=(step - initial) / (time.monotonic() - started),
            reward=r.mean().item(),
            episodes=len(scores),
        )
        if scores:
            row.update(
                zip(("return", "uptime", "success"), np.mean(scores, 0).tolist())
            )
        if writer:
            for k, v in row.items():
                writer.add_scalar(k, v, step)
            writer.flush()
        with (folder / "metrics.jsonl").open("a") as f:
            print(json.dumps(row, allow_nan=False), file=f)
        torch.save(
            dict(
                version=1,
                spec=model.spec,
                model=model.state_dict(),
                optimizer=opt.state_dict(),
                step=step,
                episode=episode,
                rng=torch.get_rng_state(),
                config=c,
                config_hash=digest(c),
                cuda=torch.cuda.get_rng_state() if dev == "cuda" else None,
            ),
            folder / "pending.pt",
        )
        os.replace(folder / "pending.pt", folder / "latest.pt")
        notify(row)
    if writer:
        writer.close()
    return model.eval()


def cli(methods):
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True)
    parser.add_argument("--resume")
    args = parser.parse_args()
    c = config(args.config)
    if c["algorithm"] not in methods:
        parser.error("Algorithme incompatible")
    folder = Path("results") / uuid.uuid4().hex
    print(folder)
    train(c, folder, print, args.resume)
