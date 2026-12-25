import numpy as np
import pytest
from pettingzoo.test import parallel_api_test
from research.demo import run
from research.environment.cyber_env import CyberEnv


def test_parallel():
    parallel_api_test(CyberEnv(horizon=20), num_cycles=50)


def test_repeatable():
    assert list(run(7)) == list(run(7))


def test_hidden():
    env = CyberEnv()
    obs, _ = env.reset(4)
    env.bad[:] = ~env.bad
    for a, local in env.observe().items():
        for key, value in local.items():
            np.testing.assert_array_equal(value, obs[a][key])


def test_recovery():
    env = CyberEnv(1, 1, horizon=4)
    env.reset(3)
    step = lambda x: env.step({"zone_0": x})
    with pytest.raises(ValueError):
        step(5)
    assert env.time == 0
    step(3)
    step(4)
    assert env.bad[0] and env.off[0]
    step(0)
    assert not env.bad[0] and env.off[0]
    assert step(5)[3]["zone_0"] and not env.off[0]


def test_synchronous():
    env = CyberEnv(2, 3, spread=1)
    env.reset(2)
    env.bad[:] = False
    env.bad[2] = True
    _, r, _, _, info = env.step(dict.fromkeys(env.agents, 0))
    assert env.bad.tolist() == [False, True, True, True, False, False]
    assert r["zone_0"] == r["zone_1"] == -sum(info["zone_0"].values())
