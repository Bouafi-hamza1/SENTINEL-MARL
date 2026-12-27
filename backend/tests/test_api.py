from fastapi.testclient import TestClient
from backend.app import main
from sqlalchemy import create_engine


def test_api(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "root", tmp_path)
    monkeypatch.setattr(
        main, "db", create_engine("sqlite:///" + (tmp_path / "test.db").as_posix())
    )
    with TestClient(main.app) as client:
        assert (
            client.post("/api/simulations", json={"env": {"noise": 2}}).status_code
            == 422
        )
        key = client.post("/api/simulations", json={"env": {"horizon": 8}}).json()["id"]
        for i in range(8):
            assert client.post(f"/api/simulations/{key}/step").json()["t"] == i + 1
        assert client.get("/api/replays/" + key).json()["verified"]
        assert client.get(f"/api/reports/{key}/pdf").content.startswith(b"%PDF")
        with client.websocket_connect("/api/live") as ws:
            assert ws.receive_json()["seq"] == 1
        assert client.get("/api/runs/unknown").status_code == 404
    with TestClient(main.app) as client:
        assert len(client.get("/api/runs/" + key).json()["frames"]) == 9


def test_controllers(tmp_path, monkeypatch):
    monkeypatch.setattr(main, "root", tmp_path)
    monkeypatch.setattr(
        main, "db", create_engine("sqlite:///" + (tmp_path / "test.db").as_posix())
    )
    with TestClient(main.app) as client:
        for mode in ("auto", "manual", "coop", "duel"):
            cfg = dict(control=mode, seed=38, env=dict(subnets=2, hosts=3, horizon=8))
            sim = client.post("/api/simulations", json=cfg).json()
            path = "/api/simulations/" + sim["id"] + "/step"
            assert (
                client.post(path, json={"actions": {"zone_0": 10}}).status_code == 422
            )
            trace = [sim["frames"][0]["hash"]]
            for t in range(8):
                actions = {} if mode == "auto" else {"zone_0": 7 if t == 0 else 0}
                if mode in ("manual", "duel"):
                    actions["zone_1"] = 0
                body = dict(actions=actions, turn=t)
                frame = client.post(path, json=body).json()
                assert actions.items() <= frame["actions"].items()
                assert client.post(path, json=body).status_code == 409
                trace.append(frame["hash"])
                assert ("rival" in frame) == (mode == "duel" and t == 7)
            if mode == "auto":
                reference = trace
            if mode == "duel":
                assert [f["hash"] for f in frame["rival"]] == reference
            assert client.get("/api/replays/" + sim["id"]).json()["verified"]
