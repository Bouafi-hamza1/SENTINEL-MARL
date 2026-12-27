import asyncio, json, os, time, uuid, threading, subprocess, sys
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, Response
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware
from pydantic import BaseModel, Field, ConfigDict
from sqlalchemy import create_engine, text
from research.episode import Episode, verify, config

root = Path(os.environ.get("SENTINEL_HOME", "results/local"))
root.mkdir(parents=True, exist_ok=True)
db = create_engine("sqlite:///" + (root / "runs.db").as_posix())
lock = threading.RLock()
sessions = {}
process = None


def sql(statement, **params):
    with db.begin() as conn:
        r = conn.execute(text(statement), params)
        return [dict(x) for x in r.mappings()] if r.returns_rows else []


def lookup(key):
    rows = sql("SELECT * FROM runs WHERE id=:key", key=key)
    if not rows:
        raise HTTPException(404, "Exécution introuvable")
    item = rows[0]
    item["config"] = json.loads(item["config"])
    return item


def status(key, state, detail=""):
    sql(
        "UPDATE runs SET status=:state, detail=:detail WHERE id=:key",
        key=key,
        state=state,
        detail=detail,
    )


def create(kind, cfg, state):
    key = uuid.uuid4().hex
    (root / key).mkdir()
    sql(
        "INSERT INTO runs VALUES (:key,:kind,:cfg,:state,:stamp,'')",
        key=key,
        kind=kind,
        cfg=json.dumps(cfg),
        state=state,
        stamp=time.time(),
    )
    return key


def records():
    rows = sql("SELECT id,kind,status,stamp,detail FROM runs ORDER BY stamp DESC")
    for r in rows:
        r["checkpoint"] = (root / r["id"] / "latest.pt").exists()
    return rows


async def scheduler():
    global process
    while True:
        if process is not None and process[1].poll() is not None:
            key, p = process
            if lookup(key)["status"] not in ("completed", "cancelled", "failed"):
                status(key, "failed", f"Processus arrêté ({p.returncode})")
            process = None
        if process is None:
            pending = sql(
                "SELECT id FROM runs WHERE status='queued' ORDER BY stamp LIMIT 1"
            )
            if pending:
                key = pending[0]["id"]
                status(key, "running")
                with (root / key / "worker.log").open("w") as f:
                    process = (
                        key,
                        subprocess.Popen(
                            [sys.executable, "-m", "backend.worker", key],
                            stdout=f,
                            stderr=f,
                        ),
                    )
        await asyncio.sleep(0.35)


def install_examples():
    """Install measured example runs once without replacing local work."""
    import shutil

    for key in [
        "pilot",
        "validation",
        "imitation",
        "paired",
        "comm",
        "mappo",
        "ppo",
        "guided",
    ]:
        study = key in ("pilot", "validation", "imitation", "paired")
        source = Path("docs") / key if study else Path("docs/models") / key
        meta = source / ("manifest.json" if study else "config.json")
        if not meta.exists() or sql("SELECT id FROM runs WHERE id=:key", key=key):
            continue
        data = json.loads(meta.read_text())
        files = (
            ["manifest.json", "raw.csv", "summary.json"]
            if study
            else ["latest.pt", "metrics.jsonl", "config.json"]
        )
        if not all((source / name).is_file() for name in files):
            continue
        folder = root / key
        folder.mkdir(exist_ok=True)
        for name in files:
            shutil.copyfile(source / name, folder / name)
        sql(
            "INSERT INTO runs VALUES (:key,:kind,:cfg,'completed',:stamp,:detail)",
            key=key,
            kind="experiment" if study else "training",
            cfg=json.dumps(data.get("config", data)),
            stamp=data.get("utc", meta.stat().st_mtime),
            detail="Mesures CPU · " + key + " · horizon 32",
        )


@asynccontextmanager
async def lifespan(app):
    global process
    sql(
        "CREATE TABLE IF NOT EXISTS runs (id TEXT PRIMARY KEY,kind TEXT,config TEXT,status TEXT,stamp REAL,detail TEXT)"
    )
    sql("PRAGMA user_version=1")
    if root == Path("results/local") or os.environ.get("SENTINEL_EXAMPLES") == "1":
        install_examples()
    sql(
        "UPDATE runs SET status='failed',detail='Session interrompue' WHERE status IN ('running','paused','pausing','cancelling','active')"
    )
    task = asyncio.create_task(scheduler())
    yield
    task.cancel()
    if process and process[1].poll() is None:
        process[1].terminate()
        process[1].wait()
        status(process[0], "cancelled")
    process = None
    sessions.clear()


app = FastAPI(title="SENTINEL-MARL", lifespan=lifespan)
app.add_middleware(
    TrustedHostMiddleware, allowed_hosts=["localhost", "127.0.0.1", "testserver"]
)


class Schema(BaseModel):
    model_config = ConfigDict(extra="forbid", allow_inf_nan=False)


class Environment(Schema):
    subnets: int = Field(4, ge=1, le=16)
    hosts: int = Field(5, ge=1, le=10)
    horizon: int = Field(100, ge=8, le=500)
    spread: float = Field(0.12, ge=0, le=1)
    delay: int = Field(0, ge=0, le=20)
    noise: float = Field(0.04, ge=0, le=1)
    topology: Literal["path", "ring"] = "path"
    profile: Literal["slow", "normal", "pulse", "persistent", "cluster"] = "normal"
    weights: list[float] = Field([1, 2, 1, 0.5, 0.2, 0], min_length=6, max_length=6)


class Turn(Schema):
    actions: dict[str, int] = Field(default_factory=dict)
    turn: int | None = None


class Simulation(Schema):
    control: Literal["auto", "manual", "coop", "duel"] = "auto"
    env: Environment = Environment()
    seed: int = Field(42, ge=0, le=10000000)
    policy: str = "heuristic"
    mode: Literal["normal", "zero", "shuffle"] = "normal"


class Training(Schema):
    algorithm: Literal["ppo", "mappo", "comm"] = "comm"
    seed: int = Field(7, ge=0, le=30000)
    steps: int = Field(1024, ge=16, le=2000000)
    env: Environment = Environment()
    dim: Literal[4, 8, 16, 32] = 16
    attention: bool = False
    hidden: Literal[32, 64, 128] = 64
    epochs: int = Field(5, ge=1, le=20)
    batch: int = Field(64, ge=2, le=256)
    rollout: int = Field(256, ge=16, le=1024)
    lr: float = Field(0.0003, gt=0, le=0.1)
    gamma: float = Field(0.99, ge=0, le=1)
    device: Literal["cpu", "cuda"] = "cpu"
    resume: str | None = None
    tensorboard: bool = False
    imitation: bool = False


class Study(Schema):
    preset: Literal[
        "quick", "pilot", "research", "imitation", "validation", "paired"
    ] = "quick"
    methods: list[Literal["random", "heuristic", "ppo", "mappo", "comm"]] = Field(
        min_length=1, max_length=5
    )
    sizes: list[Literal[2, 4, 8, 16]] = Field(min_length=1, max_length=4)
    seeds: list[int] = Field(min_length=1, max_length=10)
    episodes: int = Field(2, ge=1, le=100)
    steps: int = Field(128, ge=32, le=100000)
    checkpoint: str | None = None
    dim: Literal[4, 8, 16, 32] = 16


def model_path(key):
    lookup(key)
    path = root / key / "latest.pt"
    if not path.exists():
        raise HTTPException(409, "Checkpoint indisponible")
    return path


@app.middleware("http")
async def local_requests(request, call_next):
    origin = request.headers.get("origin")
    if (
        request.method == "POST"
        and origin
        and origin.split("//")[-1] != request.headers.get("host")
    ):
        return Response("Origine refusée", status_code=403)
    return await call_next(request)


@app.get("/api/health")
def health():
    return dict(online=True, version=1)


@app.get("/api/runs")
def runs():
    return records()


@app.get("/api/runs/{key}")
def details(key: str):
    row = lookup(key)
    folder = root / key
    for field, name in [
        ("metrics", "metrics.jsonl"),
        ("frames", "frames.jsonl"),
        ("progress", "progress.jsonl"),
    ]:
        path = folder / name
        if path.exists():
            row[field] = [
                json.loads(line)
                for line in path.read_text().splitlines(True)
                if line.endswith("\n")
            ]
    if (folder / "summary.json").exists():
        row["summary"] = json.loads((folder / "summary.json").read_text())
    if "summary" in row:
        row["seeds"] = sorted(row["config"]["seeds"])
    return row


@app.get("/api/results/{key}/{seed}")
def by_seed(key: str, seed: int):
    import csv
    from research.evaluation.benchmark import summarize

    lookup(key)
    path = root / key / "raw.csv"
    if not path.exists():
        raise HTTPException(404, "Résultats absents")
    with path.open() as f:
        data = [
            {
                k: v
                if k in ("method", "study", "model")
                else json.loads(v)
                if v
                else None
                for k, v in row.items()
            }
            for row in csv.DictReader(f)
            if row["seed"] == str(seed) or row["method"] in ("heuristic", "random")
        ]
    return summarize(data)


def append(key, frame):
    with (root / key / "frames.jsonl").open("a") as f:
        print(json.dumps(frame), file=f)


@app.post("/api/simulations")
def simulation(c: Simulation):
    if min(c.env.weights) < 0:
        raise HTTPException(422, "Poids négatif")
    policy = c.policy
    if policy not in ("random", "heuristic"):
        from research.networks.model import restore

        policy = restore(model_path(policy))[0]
    with lock:
        if len(sessions) >= 12:
            abandoned = next(iter(sessions))
            del sessions[abandoned]
            status(abandoned, "completed")
        episode = Episode(c.env.model_dump(), c.seed, policy, c.mode)
        episode.control = c.control
        if c.control == "duel":
            episode.rival = Episode(c.env.model_dump(), c.seed, policy, c.mode)
        key = create(
            "simulation",
            dict(**c.model_dump(), spec=getattr(policy, "spec", None)),
            "active",
        )
        sessions[key] = episode
        append(key, episode.frames[0])
        return details(key)


@app.post("/api/simulations/{key}/step")
def step(key: str, body: Turn | None = None):
    with lock:
        if key not in sessions:
            raise HTTPException(409, "Épisode terminé ou inactif")
        ep = sessions[key]
        request = body or Turn()
        human = request.actions
        if request.turn is not None and request.turn != ep.env.time:
            raise HTTPException(409, "Tour déjà joué")
        required = set(ep.env.agents)
        if ep.control == "auto":
            required.clear()
        elif ep.control == "coop":
            required = {"zone_0"}
        if set(human) != required or any(
            not ep.env.action_space(a).contains(x) or not ep.obs[a]["action_mask"][x]
            for a, x in human.items()
        ):
            raise HTTPException(422, "Actions manquantes ou interdites")
        if ep.control == "coop":
            actions, _ = ep.decide()
            frame = ep.advance({**actions, **human})
        else:
            frame = ep.advance(human or None)
        if ep.control == "duel":
            ep.rival.advance()
            if not ep.env.agents:
                frame["rival"] = ep.rival.frames
        append(key, frame)
        if not ep.env.agents:
            status(key, "completed")
            del sessions[key]
        return frame


@app.get("/api/replays/{key}")
def replay(key: str):
    row = details(key)
    if "frames" not in row:
        raise HTTPException(409, "Aucune trace")
    return {
        "verified": verify(row["config"]["env"], row["config"]["seed"], row["frames"])
    }


@app.post("/api/training")
def training(c: Training):
    if min(c.env.weights) < 0:
        raise HTTPException(422, "Poids négatif")
    cfg = c.model_dump()
    if c.resume:
        model_path(c.resume)
        previous = lookup(c.resume)["config"]
        if c.steps <= previous["steps"] and lookup(c.resume)["status"] == "completed":
            raise HTTPException(409, "Augmentez le nombre total de pas pour reprendre")
        cfg = {**previous, "resume": c.resume, "steps": c.steps, "device": c.device}
    return {"id": create("training", cfg, "queued")}


@app.post("/api/experiments")
def study(c: Study):
    if any(s < 0 or s > 40 for s in c.seeds):
        raise HTTPException(422, "Graines entre 0 et 40")
    if any(len(set(v)) != len(v) for v in (c.methods, c.seeds, c.sizes)):
        raise HTTPException(422, "Doublons interdits")
    settings = config(f"configs/evaluation/{c.preset}.yaml")
    settings.update(c.model_dump(exclude={"preset"}))
    if 4 not in settings["sizes"]:
        settings["base"] = settings["sizes"][0]
    if c.checkpoint:
        model_path(c.checkpoint)
        original = lookup(c.checkpoint)["config"]
        settings.update(
            methods=[original["algorithm"]],
            base=original["env"]["subnets"],
            dimensions=[],
            dim=original["dim"],
            seeds=[original["seed"]],
        )
    return {"id": create("experiment", settings, "queued")}


@app.post("/api/jobs/{key}/{action}")
def control(key: str, action: Literal["pause", "resume", "cancel"]):
    row = lookup(key)
    state = row["status"]
    changes = {
        ("running", "pause"): "pausing",
        ("paused", "resume"): "running",
        ("queued", "cancel"): "cancelled",
    }
    if state in ("running", "pausing", "paused"):
        changes[state, "cancel"] = "cancelling"
    if (state, action) not in changes:
        raise HTTPException(409, "Transition impossible")
    status(key, changes[state, action])
    return lookup(key)


@app.websocket("/api/live")
async def live(ws: WebSocket):
    if (
        ws.headers.get("origin")
        and ws.headers["origin"].split("//")[-1] != ws.headers["host"]
    ):
        return await ws.close(code=1008)
    await ws.accept()
    seq = 0
    try:
        while True:
            seq += 1
            events = []
            for r in records():
                if r["status"] in ("running", "paused", "active"):
                    folder = root / r["id"]
                    for filename in ("frames", "metrics", "progress"):
                        path = folder / (filename + ".jsonl")
                        if path.exists():
                            events.append(
                                dict(
                                    run=r["id"],
                                    type=filename,
                                    revision=path.stat().st_size,
                                )
                            )
            await ws.send_json(
                dict(version=1, seq=seq, time=time.time(), events=events)
            )
            await asyncio.sleep(1)
    except (WebSocketDisconnect, RuntimeError, OSError):
        pass


@app.get("/api/reports/{key}/{fmt}")
def export(key: str, fmt: Literal["csv", "json", "pdf", "pt"]):
    import io, csv

    row = details(key)
    if fmt == "pt":
        return FileResponse(model_path(key), filename=key + ".pt")
    if fmt == "json":
        return Response(json.dumps(row), media_type="application/json")
    if fmt == "csv":
        raw = root / key / "raw.csv"
        if raw.exists():
            return FileResponse(raw, filename=key + ".csv")
        rows = row.get("frames") or row.get("metrics")
        if not rows:
            raise HTTPException(409, "Aucune mesure")
        buf = io.StringIO()
        w = csv.DictWriter(
            buf, fieldnames=list(dict.fromkeys(k for r in rows for k in r))
        )
        w.writeheader()
        w.writerows(rows)
        return Response(buf.getvalue(), media_type="text/csv")
    from reportlab.pdfgen.canvas import Canvas
    import textwrap

    stream = io.BytesIO()
    pdf = Canvas(stream)
    y = 0

    def line(s):
        nonlocal y
        for fragment in textwrap.wrap(s, 86):
            if y < 55:
                if y:
                    pdf.showPage()
                pdf.setFillColorRGB(0.06, 0.12, 0.2)
                pdf.rect(0, 770, 600, 80, fill=1, stroke=0)
                pdf.setFillColorRGB(0.3, 0.88, 0.99)
                pdf.setFont("Helvetica-Bold", 17)
                pdf.drawString(
                    40, 800, "SENTINEL   /   MARL      +      Hamza & Haitam"
                )
                pdf.setFillColorRGB(0.06, 0.12, 0.2)
                pdf.setFont("Helvetica", 10)
                y = 740
            pdf.drawString(40, y, fragment)
            y -= 16

    line(
        "Synthèse expérimentale    "
        + key
        + "    "
        + time.strftime("%d/%m/%Y", time.localtime(row["stamp"]))
    )
    line(
        "Statut "
        + row["status"]
        + " | Simulation abstraite. Comparaisons limitées aux conditions mesurées."
    )
    line("Paramètres " + json.dumps(row["config"], ensure_ascii=False))
    for r in row.get("summary", []):
        line(
            f"{r['method']} / {r['study']} / {r['size']} zones / {r['count']} épisodes / retour {r['reward']:.2f} / disponibilité {r['uptime']:.1%} / succès {r['success']:.1%} / demi-largeur IC 95 % du retour {r['reward_ci'] if r['reward_ci'] is not None else 'indisponible'}"
        )
    trace = row.get("metrics") or row.get("frames") or []
    values = [r["reward"] for r in trace if "reward" in r]
    if values:
        line(
            f"Récompense sur {len(values)} mesures, de {min(values):.3f} à {max(values):.3f}"
        )
        if y > 170:
            pdf.setStrokeColorRGB(0, 0.45, 0.56)
            pts = [
                (
                    45 + 490 * i / max(1, len(values) - 1),
                    y
                    - 105
                    + 90 * (v - min(values)) / max(0.00001, max(values) - min(values)),
                )
                for i, v in enumerate(values)
            ]
            for a, b in zip(pts, pts[1:]):
                pdf.line(*a, *b)
    pdf.save()
    return Response(stream.getvalue(), media_type="application/pdf")


@app.get("/api/pilot")
def pilot():
    path = Path("docs/pilot/summary.json")
    return json.loads(path.read_text()) if path.exists() else []


if Path("frontend/dist").exists():
    app.mount("/", StaticFiles(directory="frontend/dist", html=True), name="ui")
