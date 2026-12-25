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
