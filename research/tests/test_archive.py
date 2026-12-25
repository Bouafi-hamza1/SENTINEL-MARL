import csv
import json
from pathlib import Path
import pytest
from research.episode import Episode
from research.networks.model import restore


@pytest.mark.parametrize(
    "name,count",
    [("pilot", 1285), ("validation", 2700), ("imitation", 780), ("paired", 2600)],
)
def test_published_episode_counts_and_threshold(name, count):
    path = Path("docs") / name
    with (path / "raw.csv").open() as f:
        rows = list(csv.DictReader(f))
    assert len(rows) == count
    assert (
        sum(x["count"] for x in json.loads((path / "summary.json").read_text()))
        == count
    )
    for row in rows:
        total = int(row["size"]) * 5 * 32
        available = round(float(row["uptime"]) * total)
        assert int(row["success"]) == int(
            row["critical"] == "0"
            and row["censored"] == "0"
            and available * 20 >= total * 19
        )


@pytest.mark.parametrize("name", ["ppo", "comm", "mappo", "guided"])
def test_distributed_weights(name):
    model, bundle = restore(Path("docs/models") / name / "latest.pt")
    assert bundle["step"] == 1024
    ep = Episode(dict(subnets=4, hosts=5), 42, model)
    assert len(ep.advance()["actions"]) == 4
