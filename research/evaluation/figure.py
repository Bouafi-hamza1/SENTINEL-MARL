"""Regenerate the paired figure and the exact within-seed contrasts."""

import csv
from pathlib import Path
from statistics import mean, stdev
from math import sqrt
from scipy.stats import t

FOLDER = Path("docs/paired")
CONDITIONS = [
    ("ppo", "reference", "PPO centralisé"),
    ("comm", "reference", "MAPPO-COMM"),
    ("heuristic", "reference", "Règles fixes"),
    ("mappo", "reference", "MAPPO"),
    ("comm", "zero", "Canal nul"),
    ("comm", "shuffle", "Messages décalés"),
]


def generate():
    groups = {}
    with (FOLDER / "raw.csv").open() as f:
        for row in csv.DictReader(f):
            key = (row["method"], row["study"])
            groups.setdefault(key, {}).setdefault(int(row["seed"]), []).append(
                int(row["success"])
            )
    rates = {
        k: {seed: 100 * mean(samples) for seed, samples in v.items()}
        for k, v in groups.items()
    }
    reference = rates["comm", "reference"]

    def half(values):
        n = len(values)
        return t.ppf(0.975, n - 1) * stdev(values) / sqrt(n)

    def fmt(x):
        return f"{x:.1f}".replace(".", ",")

    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" width="960" height="490" viewBox="0 0 960 490" role="img"><title>Succès et intervalles de confiance après imitation</title>',
        '<rect width="960" height="490" rx="20" fill="#0d1726"/><g font-family="Arial, sans-serif" fill="#e8f1fa">',
        '<text x="36" y="46" font-weight="bold" font-size="24">Succès des défenses après imitation</text>',
        '<text x="36" y="75" font-size="16" fill="#a5bad5">4 zones   /   20 hôtes   /   100 scénarios communs   /   5 graines par politique apprise</text>',
    ]
    left = 230
    for p in range(0, 71, 10):
        x = left + p * 8
        svg.append(
            f'<path stroke="#29384d" d="M{x} 120V412"/><text x="{x}" y="109" text-anchor="middle" font-size="14" fill="#a5bad5">{p} %</text>'
        )
    with (FOLDER / "contrasts.csv").open("w", newline="", encoding="utf8") as f:
        out = csv.writer(f)
        out.writerow(["comm_minus", "mean_pp", "lower_pp", "upper_pp"])
        for i, (method, study, title) in enumerate(CONDITIONS):
            values = rates[method, study]
            m = mean(values.values())
            color = ["#3b9bff", "#28dce9", "#4ad1a4", "#ac92ff", "#8092b0", "#8092b0"][
                i
            ]
            y = 140 + i * 49
            svg.append(
                f'<text x="36" y="{y + 6}" font-size="17">{title}</text><rect x="{left}" y="{y - 12}" width="{8 * m}" height="24" rx="4" fill="{color}"/><text x="900" y="{y + 6}" font-size="19" font-weight="bold" text-anchor="end">{fmt(m)} %</text>'
            )
            if len(values) > 1:
                lo = left + 8 * (m - half(values.values()))
                hi = left + 8 * (m + half(values.values()))
                svg.append(
                    f'<path stroke="#f9fcff" stroke-width="2" d="M{lo} {y}H{hi}M{lo} {y - 6}v12M{hi} {y - 6}v12"/><circle cx="{left + 8 * m}" cy="{y}" r="4" fill="white"/>'
                )
                if values is not reference:
                    differences = [reference[s] - values[s] for s in reference]
                    delta = mean(differences)
                    out.writerow(
                        [
                            title,
                            delta,
                            delta - half(differences),
                            delta + half(differences),
                        ]
                    )
    svg.append(
        '<text x="36" y="456" font-size="15" fill="#a5bad5">Les traits blancs indiquent les IC à 95 % entre graines. Une seule évaluation par scénario pour les règles.</text></g></svg>'
    )
    (FOLDER / "success.svg").write_text("\n".join(svg), encoding="utf8")


if __name__ == "__main__":
    generate()
