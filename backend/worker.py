import sys, time, json, traceback
from backend.app.main import root, status, lookup, model_path


def execute(key):
    cfg = lookup(key)

    def notify(row):
        if cfg["kind"] == "experiment":
            with (root / key / "progress.jsonl").open("a") as f:
                print(json.dumps(row), file=f)
        while True:
            s = lookup(key)["status"]
            if s == "cancelling":
                raise InterruptedError()
            if s == "pausing":
                status(key, "paused")
            elif s != "paused":
                break
            time.sleep(0.25)

    try:
        c = cfg["config"]
        if cfg["kind"] == "training":
            from research.training.trainer import train

            train(
                c, root / key, notify, model_path(c["resume"]) if c["resume"] else None
            )
        else:
            from research.evaluation.benchmark import benchmark

            benchmark(
                c,
                root / key,
                notify,
                model_path(c["checkpoint"]) if c["checkpoint"] else None,
            )
        status(key, "completed")
    except InterruptedError:
        status(key, "cancelled")
    except Exception as exc:
        traceback.print_exc()
        status(key, "failed", str(exc)[:300])


if __name__ == "__main__":
    execute(sys.argv[1])
