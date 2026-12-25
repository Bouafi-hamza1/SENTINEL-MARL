import torch
import pytest
from research.episode import Episode
from research.training.trainer import train, gae, objective
from research.networks.model import Policy, restore, inputs


def test_gae_clip():
    z = torch.zeros(2)
    assert gae(
        torch.ones(2), z, torch.ones(2), torch.tensor([1.0, 0.0]), 1.0, 1.0
    ).tolist() == [2, 2]
    assert objective(
        torch.tensor([2.0, 0.1]), torch.tensor([1.0, -1.0]), 0.2
    ).item() == pytest.approx(-0.2)


@pytest.mark.parametrize("method", ["ppo", "mappo", "comm"])
def test_training(method, tmp_path):
    cfg = dict(
        seed=11, steps=32, rollout=32, algorithm=method, hidden=16, env=dict(horizon=16)
    )
    model = train(cfg, tmp_path)
    torch.manual_seed(11)
    before = Policy(method, hidden=16)
    assert not torch.equal(model.head[-1].weight, before.head[-1].weight)
    if method == "comm":
        assert not torch.equal(model.sender[0].weight, before.sender[0].weight)
    restored, b = restore(tmp_path / "latest.pt")
    assert b["step"] == 32
    ep = Episode(dict(subnets=8, hosts=3), 77)
    assert model.predict(ep.obs, ep.env.links) == restored.predict(ep.obs, ep.env.links)
    resumed = train(
        dict(cfg, steps=64), tmp_path / "next", resume=tmp_path / "latest.pt"
    )
    full = train(dict(cfg, steps=64), tmp_path / "full")
    assert torch.equal(resumed.head[-1].weight, full.head[-1].weight)


def test_messages():
    ep = Episode({}, 7)
    x, mask, links = inputs(ep.obs, ep.env.links, "cpu")
    model = Policy(attention=True)
    d, m, w = model(x, mask, links)
    m.retain_grad()
    d.logits[0, 0, 0].backward()
    assert m.grad[0, 1].abs().sum() > 0 and m.grad[0, 2].abs().sum() == 0
    assert model.sender[0].weight.grad.abs().sum() > 0
    assert not w.diagonal(dim1=1, dim2=2).any()
    assert not d.probs[~mask].any()
    assert torch.allclose(d.probs.sum(-1), torch.ones(1, 4))
    local = Policy("mappo")
    p = local(x, mask, links)[0].probs
    x[:, 1:] = 1 - x[:, 1:]
    assert torch.equal(p[:, 0], local(x, mask, links)[0].probs[:, 0])
