import argparse, csv, itertools, json, platform, subprocess, time, uuid
from pathlib import Path
import numpy as np
import psutil
import torch
from scipy.stats import t
from research.episode import Episode, config, digest
from research.training.trainer import train
from research.networks.model import restore


def evaluate(env, seed, policy, mode="normal"):
    ep = Episode(env, seed, policy, mode)
    e = ep.env
    hit = bool(e.bad[e.critical].any())
    delays = []
    compromised = available = false_iso = isolations = total = traffic = 0
    contained = None
    if not isinstance(policy, str):
        ep.decide()
    while e.agents:
        f = ep.advance()
        delays.append(f.pop("latency"))
        total += f["reward"]
        traffic += f.get("bytes", 0)
        compromised += e.bad.mean()
        available += int((~e.off).sum())
        hit |= bool(e.bad[e.critical].any())
        for i, a in enumerate(f["actions"].values()):
            if 2 * e.h < a <= 3 * e.h:
                isolations += 1
                false_iso += int(not e.bad[i * e.h + (a - 1) % e.h])
        if contained is None and not e.bad.any():
            contained = e.time
    uptime = available / (e.time * e.bad.size)
    return dict(
        reward=total,
        compromised=compromised / e.time,
        critical=int(hit),
        uptime=uptime,
        success=int(not hit and not e.bad.any() and uptime >= 0.95),
        false_isolation=false_iso / isolations if isolations else None,
        containment=contained,
        censored=int(contained is None),
        median_ms=float(np.median(delays)),
        p95_ms=float(np.percentile(delays, 95)),
        bytes_step=traffic / e.time,
        peak_mb=psutil.Process().memory_info().peak_wset / 2**20
        if platform.system() == "Windows"
        else __import__("resource").getrusage(0).ru_maxrss / 1024,
    )


def plan(c):
    base = c["base"]
    for alg in c["methods"]:
        for size in c["sizes"]:
            yield (
                alg,
                base,
                size,
                "normal",
                {},
                "reference" if size == base else "transfer",
            )
            if (
                size != base
                and alg not in ("random", "heuristic")
                and not c.get("checkpoint")
            ):
                yield alg, size, size, "normal", {}, "retrain"
        for name, patch in c.get("tests", {}).items():
            yield alg, base, base, "normal", patch, name
        if alg == "comm":
            for mode in ("zero", "shuffle"):
                yield alg, base, base, mode, {}, mode
            for dim in c.get("dimensions", []):
                if dim != c.get("dim", 16):
                    yield alg, base, base, "normal", {}, f"dim{dim}"


def summarize(rows):
    grouped = {}
    for r in rows:
        grouped.setdefault((r["method"], r["study"], r["size"]), []).append(r)
    summary = []
    for (method, study, size), group in grouped.items():
        out = dict(method=method, study=study, size=size, count=len(group))
        for key in list(group[0])[list(group[0]).index("reward") :]:
            by_seed = {}
            for r in group:
                if r[key] is not None:
                    by_seed.setdefault(r["seed"], []).append(r[key])
            vals = [np.mean(v) for v in by_seed.values()]
            n = len(vals)
            sd = float(np.std(vals, ddof=1)) if n > 1 else None
            out[key] = float(np.mean(vals)) if n else None
            out[key + "_n"] = n
            out[key + "_sd"] = sd
            out[key + "_ci"] = (
                float(t.ppf(0.975, n - 1) * sd / np.sqrt(n)) if n > 1 else None
            )
        summary.append(out)
    return summary


def benchmark(c, folder, notify=lambda row: None, checkpoint=None):
    torch.set_num_threads(1)
    folder = Path(folder)
    folder.mkdir(parents=True, exist_ok=True)
    if (folder / "raw.csv").exists():
        raise FileExistsError("Dossier déjà utilisé")
    splits = [set(range(s, s + c["episodes"])) for s in (c["validation"], c["test"])]
    train_ids = {seed * 100000 + i for seed in c["seeds"] for i in range(c["steps"])}
    if splits[0] & splits[1] or train_ids & (splits[0] | splits[1]):
        raise ValueError("Graines communes")
    version = (
        subprocess.run(
            ["git", "rev-parse", "HEAD"], capture_output=True, text=True
        ).stdout.strip()
        if __import__("shutil").which("git")
        else "archive"
    )
    manifest = dict(
        config=c,
        hash=digest(c),
        git=version,
        utc=time.time(),
        host=platform.processor(),
        torch=str(torch.__version__),
        numpy=np.__version__,
        python=platform.python_version(),
    )
    (folder / "manifest.json").write_text(json.dumps(manifest, indent=2))
    rows = []
    jobs = list(plan(c))
    for idx, (alg, n, size, mode, patch, study) in enumerate(jobs):
        dim = int(study[3:]) if study.startswith("dim") else c.get("dim", 16)
        for seed in c["seeds"]:
            cfg = dict(
                algorithm=alg,
                imitation=c.get("imitation", False),
                seed=seed,
                steps=c["steps"],
                hidden=c.get("hidden", 32),
                dim=dim,
                rollout=c.get("rollout", 128),
                epochs=c.get("epochs", 3),
                env=dict(subnets=n, hosts=c["hosts"], horizon=c["horizon"]),
            )
            target = folder / f"{alg}-{n}-{seed}-{dim}"
            path = target / "latest.pt"
            policy = alg
            if alg not in ("random", "heuristic"):
                if checkpoint:
                    policy = restore(checkpoint)[0]
                elif path.exists():
                    policy = restore(path)[0]
                else:
                    policy = train(
                        cfg,
                        target,
                        lambda _: notify(
                            dict(progress=idx / len(jobs), study=study, method=alg)
                        ),
                    )
            env = {**cfg["env"], "subnets": size, **patch}
            offset = c["validation"] if study == "validation" else c["test"]
            for i in range(c["episodes"]):
                scenario = offset + i
                metrics = evaluate(env, scenario, policy, mode)
                row = dict(
                    method=alg,
                    study=study,
                    size=size,
                    seed=seed,
                    scenario=scenario,
                    model=str(checkpoint or target.name),
                    **metrics,
                )
                rows.append(row)
                with (folder / "raw.csv").open("a", newline="") as f:
                    w = csv.DictWriter(f, fieldnames=row)
                    if len(rows) == 1:
                        w.writeheader()
                    w.writerow(row)
                if i % 10 == 0:
                    notify(dict(progress=idx / len(jobs), study=study, method=alg))
            if alg in ("random", "heuristic") or checkpoint:
                break
        result = summarize(rows)
        (folder / "summary.tmp").write_text(json.dumps(result, allow_nan=False))
        (folder / "summary.tmp").replace(folder / "summary.json")
        notify(dict(progress=(idx + 1) / len(jobs), study=study, method=alg))
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--config", required=True)
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()
    c = config(args.config)
    print(len(list(plan(c))), "conditions")
    if not args.dry_run:
        folder = Path("results") / uuid.uuid4().hex
        print(folder, flush=True)
        benchmark(c, folder, print)
