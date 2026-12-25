from research.episode import Episode, verify


def test_replay():
    cfg = dict(topology="ring", delay=2, horizon=8, profile="pulse")
    ep = Episode(cfg, 8, "random")
    while ep.env.agents:
        ep.advance()
    assert not any(ep.frames[2]["alerts"])
    assert verify(cfg, 8, ep.frames)
    ep.frames[4]["hash"] = "bad"
    assert not verify(cfg, 8, ep.frames)


def test_graph():
    ep = Episode(dict(edges=[[0, 6]], critical=[], weights=[0] * 6), 12)
    assert ep.env.links.sum() == 2
    assert ep.advance()["reward"] == 0
