"""Recompute the threshold from integer service steps and summarize archived runs."""

from pathlib import Path
import json, csv
from research.evaluation.benchmark import summarize


def audit(folder):
    path = folder / "raw.csv"
    rows = []
    changed = []
    with path.open(newline="") as f:
        for i, row in enumerate(csv.DictReader(f), 2):
            for key, value in row.items():
                if key not in ("method", "study", "model"):
                    row[key] = json.loads(value) if value else None
            denom = row["size"] * 5 * 32
            steps = round(row["uptime"] * denom)
            assert abs(steps / denom - row["uptime"]) < 1e-10
            correct = int(
                not row["critical"] and not row["censored"] and 20 * steps >= 19 * denom
            )
            if correct != row["success"]:
                assert 20 * steps == 19 * denom
                changed.append(i)
            row["success"] = correct
            rows.append(row)
    assert len(
        {(r["study"], r["method"], r["size"], r["seed"], r["scenario"]) for r in rows}
    ) == len(rows)
    if changed:
        (folder / "threshold.json").write_text(
            json.dumps(dict(original_zero_csv_lines=changed))
        )
        with path.open("w", newline="") as f:
            w = csv.DictWriter(f, fieldnames=rows[0])
            w.writeheader()
            w.writerows(rows)
    summary = summarize(rows)
    (folder / "summary.json").write_text(json.dumps(summary, allow_nan=False, indent=1))
    print(folder, len(rows), len(summary), "adjustments", len(changed))
    for r in summary:
        if r["study"] in ("reference", "zero", "shuffle"):
            print(
                r["method"],
                r["study"],
                *[
                    round(r[k], 4)
                    for k in ["reward", "success", "uptime", "compromised", "critical"]
                ],
            )


if __name__ == "__main__":
    for name in ("pilot", "validation", "imitation", "paired"):
        audit(Path("docs") / name)
