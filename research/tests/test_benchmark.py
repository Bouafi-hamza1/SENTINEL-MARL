import pytest
from research.evaluation.benchmark import summarize, benchmark, plan
from research.episode import config


def test_independent_unit():
    rows = [
        dict(method="comm", study="zero", size=4, seed=s, reward=v)
        for s, v in [(1, 0), (1, 2), (2, 3)]
    ]
    result = summarize(rows)[0]
    assert result["reward_n"] == 2
    assert result["reward"] == 2
    assert result["reward_ci"] > 0


def test_split(tmp_path):
    c = config("configs/evaluation/quick.yaml")
    c["test"] = c["validation"]
    with pytest.raises(ValueError):
        benchmark(c, tmp_path)


def test_design():
    assert len(list(plan(config("configs/evaluation/pilot.yaml")))) == 69
    c = config("configs/evaluation/paired.yaml")
    assert c["imitation"] and c["episodes"] == 100
    assert len(list(plan(c))) == 6
