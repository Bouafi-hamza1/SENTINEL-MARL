import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import { create } from "zustand";
import {
  QueryClient,
  QueryClientProvider,
  useQuery,
} from "@tanstack/react-query";
import { HashRouter, useLocation, Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  LayoutDashboard,
  Network as MapIcon,
  Bot,
  BrainCircuit,
  FlaskConical,
  ChartColumn,
  Scaling,
  Radio,
  History,
  FileChartColumn,
  Settings,
  Menu,
  Shield,
  Play,
  Pause,
  RotateCcw,
  StepForward,
  Activity,
  Monitor,
  ShieldCheck,
  Server,
  ChevronRight,
} from "lucide-react";
import { api, Run, Row, label, pct, action, defaultEnv, names } from "./data";
import { Chart, Network, Feed, fields } from "./widgets";
import { Job, SelectRun, Compare } from "./jobs";
import "@fontsource-variable/inter";
import "@fontsource/jetbrains-mono/400.css";
import "./style.css";

const pages = [
  "Vue d’ensemble",
  "Réseau en direct",
  "Agents intelligents",
  "Entraînement",
  "Expériences",
  "Comparaison",
  "Généralisation",
  "Communication",
  "Historique et replay",
  "Rapports",
  "Paramètres",
];
const icons = [
  LayoutDashboard,
  MapIcon,
  Bot,
  BrainCircuit,
  FlaskConical,
  ChartColumn,
  Scaling,
  Radio,
  History,
  FileChartColumn,
  Settings,
];
const client = new QueryClient({ defaultOptions: { queries: { retry: 1 } } });
const useUi = create<{ error: string }>(() => ({ error: "" }));
window.addEventListener("unhandledrejection", (e) =>
  useUi.setState({ error: e.reason.message }),
);
function useRun(id: string, registry: Run[]) {
  const item = registry.find((x) => x.id === id);
  const q = useQuery<Run>({
    queryKey: ["run", id, item?.status, item?.checkpoint],
    queryFn: () => api("runs/" + id),
    enabled: !!id,
    refetchInterval:
      item &&
      ["running", "queued", "pausing", "cancelling"].includes(item.status)
        ? 1500
        : false,
  });
  return q.data ? { ...q.data, checkpoint: item?.checkpoint } : undefined;
}
function App() {
  const pos = Number(useLocation().pathname.slice(1));
  const page = pages[pos] ? pos : 0;
  const [closed, collapse] = useState(false),
    [online, connect] = useState(false);
  const [theme, toggle] = useState(localStorage.theme || "dark");
  const error = useUi((s) => s.error);
  const [env, change] = useState<Row>(
    () => JSON.parse(localStorage.settings || "null") || defaultEnv,
  );
  const [options, setOpt] = useState<Row>({
    seed: 42,
    policy: "heuristic",
    mode: "normal",
  });
  const [sim, setSim] = useState<Run>();
  const [playing, play] = useState(false),
    [speed, pace] = useState(2);
  const [train, setTrain] = useState(""),
    [study, setStudy] = useState(""),
    [past, pickPast] = useState(""),
    [report, setReport] = useState("");
  const [cursor, seek] = useState(0),
    [auto, replay] = useState(false),
    [verified, check] = useState("");
  const [agent, focus] = useState(0);
  const { data: runs = [], refetch } = useQuery<Run[]>({
    queryKey: ["runs"],
    queryFn: () => api("runs"),
    refetchInterval: 3500,
  });
  const trainId = train || runs.find((r) => r.kind === "training")?.id || "";
  const studyId =
    study ||
    (page === 6 && runs.some((r) => r.id === "pilot")
      ? "pilot"
      : runs.find((r) => r.kind === "experiment")?.id || "");
  const training = useRun(trainId, runs),
    experiment = useRun(studyId, runs),
    archive = useRun(past, runs);
  const [pilot, setPilot] = useState<Row[]>([]);
  const lock = useRef(false);
  const start = async () => {
    play(false);
    focus(0);
    useUi.setState({ error: "" });
    const result = await api("simulations", { env, ...options });
    setSim(result);
    refetch();
  };
  useEffect(() => {
    void start();
    fetch("/api/pilot")
      .then((r) => (r.ok ? r.json() : []))
      .then(setPilot)
      .catch(() => {});
    let stop = false,
      ws: WebSocket,
      timer: number;
    function open() {
      ws = new WebSocket(
        (location.protocol === "https:" ? "wss://" : "ws://") +
          location.host +
          "/api/live",
      );
      ws.onopen = () => {
        connect(true);
        refetch();
      };
      ws.onmessage = (e) => {
        const d = JSON.parse(e.data);
        for (const r of d.events)
          if (r.type !== "frames")
            client.invalidateQueries({ queryKey: ["run", r.run] });
      };
      ws.onclose = () => {
        connect(false);
        if (!stop) timer = window.setTimeout(open, 2500);
      };
    }
    open();
    return () => {
      stop = true;
      clearTimeout(timer);
      ws.close();
    };
  }, []);
  const frames = sim?.frames || [],
    f = frames.at(-1),
    cfg = sim?.config.env || env;
  const advance = async () => {
    if (!sim || lock.current || f?.t >= cfg.horizon) return;
    lock.current = true;
    try {
      const frame = await api("simulations/" + sim.id + "/step", {});
      setSim((old) =>
        old?.id === sim.id ? { ...sim, frames: [...frames, frame] } : old,
      );
      if (frame.t >= cfg.horizon) {
        play(false);
        refetch();
      }
    } catch (e) {
      play(false);
      throw e;
    } finally {
      lock.current = false;
    }
  };
  useEffect(() => {
    if (playing) {
      const id = setTimeout(advance, 1000 / speed);
      return () => clearTimeout(id);
    }
  }, [playing, speed, sim]);
  useEffect(() => {
    if (auto && archive?.frames) {
      if (cursor >= archive.frames.length - 1) {
        replay(false);
        return;
      }
      const t = setTimeout(() => seek(cursor + 1), 1000 / speed);
      return () => clearTimeout(t);
    }
  }, [auto, cursor, archive, speed]);
  useEffect(() => {
    replay(false);
    if (page !== 0 && page !== 1 && page !== 2 && page !== 7) play(false);
  }, [page]);
  const controls = (
    <div className="line">
      <select
        aria-label="Vitesse"
        value={speed}
        onChange={(e) => pace(+e.target.value)}
      >
        {[1, 2, 5, 10].map((v) => (
          <option key={v} value={v}>
            {v}×
          </option>
        ))}
      </select>
      <button title="Réinitialiser" aria-label="Réinitialiser" onClick={start}>
        <RotateCcw />
      </button>
      <button
        aria-label="Pas suivant"
        disabled={playing || !f || f.t >= cfg.horizon}
        onClick={advance}
      >
        <StepForward />
      </button>
      <button
        className="primary"
        disabled={!f || f.t >= cfg.horizon}
        onClick={() => play(!playing)}
      >
        {playing ? (
          <>
            <Pause />
            Pause
          </>
        ) : (
          <>
            <Play />
            Lancer
          </>
        )}
      </button>
    </div>
  );
  const settings = fields(env, change),
    opt = fields(options, setOpt);
  const settingsForm = (
    <section>
      <h3>Simulation · prochain épisode</h3>
      <div className="form">
        {settings("subnets", "Zones", undefined, 1, 1, 16)}
        {settings("hosts", "Hôtes par zone", undefined, 1, 1, 10)}
        {settings("horizon", "Horizon", undefined, 1, 8, 500)}
        {settings("topology", "Graphe", ["path", "ring"])}
        {settings("profile", "Profil", [
          "normal",
          "slow",
          "pulse",
          "cluster",
          "persistent",
        ])}
        {settings("spread", "Propagation", undefined, 0.01, 0, 1)}
        {settings("noise", "Fausses alertes", undefined, 0.01, 0, 1)}
        {settings("delay", "Retard")}
        {opt("seed", "Graine")}
        <label>
          Défenseur
          <select
            value={options.policy}
            onChange={(e) => setOpt({ ...options, policy: e.target.value })}
          >
            <option value="heuristic">Règles fixes</option>
            <option value="random">Aléatoire</option>
            {runs
              .filter((r) => r.checkpoint)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  Poids · {label[r.id] || r.id.slice(0, 7)}
                </option>
              ))}
          </select>
        </label>
        {opt("mode", "Communication", ["normal", "zero", "shuffle"])}
      </div>
      <div className="line padded">
        <button
          onClick={() => {
            change({ ...defaultEnv, subnets: 2, hosts: 3, horizon: 32 });
          }}
        >
          Rapide
        </button>
        <button onClick={() => change(defaultEnv)}>Démonstration</button>
        <button className="primary" onClick={start}>
          Créer l’épisode
        </button>
      </div>
    </section>
  );
  const [seedFilter, filterSeed] = useState("");
  useEffect(() => filterSeed(""), [studyId]);
  const selectedResult = useQuery<Row[]>({
    queryKey: ["seed", studyId, seedFilter],
    queryFn: () => api("results/" + studyId + "/" + seedFilter),
    enabled: !!studyId && !!seedFilter,
  });
  const data = seedFilter
    ? selectedResult.data || []
    : experiment?.summary || (!studyId ? pilot : []);
  const selectStudy = (
    <div className="line">
      <SelectRun
        list={runs.filter((r) => r.kind === "experiment")}
        id={studyId}
        select={setStudy}
      />
      {experiment?.summary && (
        <select
          aria-label="Graine d’entraînement"
          value={seedFilter}
          onChange={(e) => filterSeed(e.target.value)}
        >
          <option value="">Toutes les graines</option>
          {experiment.config.seeds.map((s: number) => (
            <option key={s} value={s}>
              Graine {s}
            </option>
          ))}
        </select>
      )}
      {(!studyId || studyId === "pilot") && pilot.length > 0 && (
        <code>Pilote CPU · horizon 32</code>
      )}
      {studyId === "paired" && (
        <code>Imitation préalable · 100 scénarios · 5 graines</code>
      )}
      {studyId === "imitation" && (
        <code>MAPPO-COMM avec imitation préalable · 20 scénarios</code>
      )}
      {studyId === "validation" && (
        <code>100 scénarios indépendants · 5 graines par modèle appris</code>
      )}
    </div>
  );
  const size = cfg.subnets * cfg.hosts;
  const off = f?.state.filter((r: number[]) => r[1]).length;
  const bad = f?.state.filter((r: number[]) => r[0]).length;
  const metrics = [
    ["Disponibilité", pct(1 - off / size), Activity, "#22d3ee"],
    ["Hôtes sains", size - bad + " / " + size, Monitor, "#34d399"],
    ["Compromis", bad, Server, "#f87171"],
    ["Isolés", off, Shield, "#60a5fa"],
    ["Agents actifs", cfg.subnets, ShieldCheck, "#a78bfa"],
  ] as const;
  const selectAgent = (
    <select
      aria-label="Agent"
      value={agent}
      onChange={(e) => focus(+e.target.value)}
    >
      {Array.from({ length: cfg.subnets }, (_, i) => (
        <option key={i} value={i}>
          A{i + 1} · {names[i] || "Zone " + (i + 1)}
        </option>
      ))}
    </select>
  );
  const snap = archive?.frames?.[cursor];
  const exportKey = report || sim?.id;
  const spec = sim?.config.spec;
  return (
    <div className={"app " + (closed ? "closed " : "") + theme}>
      <nav>
        <div className="brand">
          <ShieldCheck />
          <span>
            SENTINEL <em>MARL</em>
          </span>
        </div>
        {pages.map((title, i) => {
          const Icon = icons[i];
          return (
            <div key={title}>
              {[0, 3, 8, 10].includes(i) && (
                <h4>
                  {
                    (
                      {
                        0: "Supervision",
                        3: "Recherche",
                        8: "Données",
                        10: "Système",
                      } as Row
                    )[i]
                  }
                </h4>
              )}
              <Link
                to={"/" + i}
                title={title}
                className={page === i ? "selected" : ""}
              >
                <Icon />
                <span>{title}</span>
              </Link>
            </div>
          );
        })}
        <footer>
          Hamza & Haitam<small>Laboratoire MARL</small>
        </footer>
      </nav>
      <div className="workspace">
        <header>
          <button aria-label="Menu" onClick={() => collapse(!closed)}>
            <Menu />
          </button>
          <a href="/simple.html">Simulation guidée</a> <ChevronRight />
          {pages[page]}
          <span className={online ? "ok" : "risk"}>
            ● {online ? "Connecté" : "Hors ligne"}
          </span>
        </header>
        <motion.main
          key={page}
          initial={{ opacity: 0.7 }}
          animate={{ opacity: 1 }}
        >
          <div className="heading">
            <div>
              <h1>{pages[page]}</h1>
              {[0, 1, 2, 7].includes(page) && sim && (
                <p>
                  {label[sim.config.policy] ||
                    "Checkpoint " + sim.config.policy.slice(0, 7)}{" "}
                  · {cfg.subnets} zones · Pas {f?.t} / {cfg.horizon} · Graine{" "}
                  {sim.config.seed}
                </p>
              )}
            </div>
            {[0, 1, 2, 7].includes(page) && controls}
          </div>
          {error && (
            <button
              className="error"
              onClick={() => useUi.setState({ error: "" })}
            >
              {error} ×
            </button>
          )}
          {page === 0 && f && (
            <>
              <div className="kpis">
                {metrics.map(([k, v, I, color]) => (
                  <section key={k}>
                    <small>
                      <I style={{ color }} />
                      {k}
                    </small>
                    <strong>{v}</strong>
                  </section>
                ))}
              </div>
              <div className="split">
                <Network frame={f} env={cfg} />
                <Feed frames={frames} h={cfg.hosts} />
              </div>
              {f.t ? (
                <div className="grid2">
                  <Chart
                    title="Récompense collective"
                    values={frames.slice(1).map((r) => r.reward)}
                  />
                  <Chart
                    title="Coûts du dernier pas"
                    values={Object.values(f.terms)}
                    labels={Object.keys(f.terms).map((k) => label[k])}
                    bars
                    color="#a78bfa"
                  />
                </div>
              ) : (
                <section className="intro">
                  L’épisode est prêt. Lancez la simulation pour suivre la
                  récompense collective et les décisions.{" "}
                  <Link to="/1">Configurer le réseau →</Link>
                </section>
              )}
            </>
          )}
          {page === 1 && (
            <>
              {f && <Network frame={f} env={cfg} large key={sim?.id} />}
              {settingsForm}
            </>
          )}
          {page === 2 && f && (
            <>
              <section>
                <h3>Observations locales {selectAgent}</h3>
                {spec && (
                  <div className="line padded">
                    {[
                      cfg.hosts + " hôtes × 4 signaux",
                      "Encodeur · " + spec.hidden,
                      ...(spec.algorithm === "comm"
                        ? [
                            "Message · " + spec.dim,
                            spec.attention ? "Attention" : "Moyenne locale",
                          ]
                        : spec.algorithm === "ppo"
                          ? ["Contexte global"]
                          : []),
                      "Acteur · " + spec.hidden,
                      1 + 5 * cfg.hosts + " choix",
                    ].map((t, i) => (
                      <div key={t} className="line">
                        {i > 0 && <ChevronRight />}
                        <code>{t}</code>
                      </div>
                    ))}
                  </div>
                )}
                <div className="padded">
                  {f.alerts
                    .slice(agent * cfg.hosts, (agent + 1) * cfg.hosts)
                    .map((a: number, i: number) => (
                      <p key={i}>
                        H{i + 1} · {a ? "Alerte" : "Sans alerte"} ·{" "}
                        {f.state[agent * cfg.hosts + i][1]
                          ? "Isolé"
                          : "Connecté"}
                      </p>
                    ))}
                  <code>
                    {f.actions
                      ? action(f.actions["zone_" + agent], cfg.hosts) +
                        " · équipe " +
                        f.latency.toFixed(2) +
                        " ms · récompense " +
                        f.reward.toFixed(3)
                      : "En attente de décision"}
                  </code>
                </div>
              </section>
              {f.actions && (
                <>
                  <Chart
                    title="Probabilités de la dernière décision"
                    values={f.probabilities[agent]}
                    labels={f.probabilities[agent].map((_: any, i: number) =>
                      action(i, cfg.hosts),
                    )}
                    bars
                  />
                  <section>
                    <h3>Historique local</h3>
                    <p>
                      {frames
                        .slice(-12)
                        .filter((v) => v.actions)
                        .map((v) =>
                          action(v.actions["zone_" + agent], cfg.hosts),
                        )
                        .join(" → ")}
                    </p>
                  </section>
                </>
              )}
            </>
          )}
          {[3, 4].includes(page) && (
            <Job
              key={page}
              train={page === 3}
              env={env}
              runs={runs}
              job={page === 3 ? training : experiment}
              select={page === 3 ? setTrain : setStudy}
              refresh={refetch}
            />
          )}
          {[5, 6].includes(page) && (
            <>
              {selectStudy}
              {data.length ? (
                <Compare key={studyId} data={data} scale={page === 6} />
              ) : (
                <section>
                  Pas de résultats pour cette sélection.{" "}
                  <Link to="/4">Lancer une étude →</Link>
                </section>
              )}
            </>
          )}

          {page === 7 && f && (
            <>
              <section>
                <h3>Canal neuronal {selectAgent}</h3>
                <p>
                  {f.messages
                    ? "Observation → encodeur → vecteur de " +
                      f.messages[agent].length +
                      " valeurs → agrégation locale → acteur. Les composantes latentes n’ont pas de traduction sémantique établie."
                    : "Choisissez un checkpoint MAPPO-COMM dans Réseau en direct puis avancez d’un pas."}
                </p>
              </section>
              {f.messages && (
                <>
                  <div className="grid2">
                    <Chart
                      title={
                        "Vecteur émis · norme " +
                        Math.hypot(...f.messages[agent]).toFixed(3)
                      }
                      values={f.messages[agent]}
                      bars
                      color="#a78bfa"
                    />
                    <Chart
                      title="Charge utile estimée · octets"
                      values={frames.slice(1).map((x) => x.bytes)}
                    />
                  </div>
                  <section>
                    <h3>Poids reçus · colonnes émettrices</h3>
                    <p>Agent {agent + 1} · vecteur agrégé</p>
                    <div className="line padded">
                      {f.messages[agent].map((_: number, j: number) => (
                        <code key={j}>
                          {f.attention[agent]
                            .reduce(
                              (s: number, w: number, i: number) =>
                                s + w * f.messages[i][j],
                              0,
                            )
                            .toFixed(2)}
                        </code>
                      ))}
                    </div>
                    <div className="scroll">
                      <table>
                        <tbody>
                          {f.attention.map((row: number[], i: number) => (
                            <tr key={i}>
                              <td>A{i + 1}</td>
                              {row.map((v, j) => (
                                <td
                                  key={j}
                                  style={{
                                    background:
                                      "rgba(139,92,246," + v * 0.6 + ")",
                                  }}
                                >
                                  A{j + 1} · {pct(v)}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </section>
                </>
              )}
              {selectStudy}
              {data.length > 0 && (
                <Compare
                  data={data.filter((r) => r.method === "comm")}
                  scale={false}
                />
              )}
            </>
          )}
          {page === 8 && (
            <>
              <div className="line">
                <SelectRun
                  list={runs.filter((x) => x.kind === "simulation")}
                  id={past}
                  select={(id) => {
                    pickPast(id);
                    seek(0);
                    check("");
                    replay(false);
                  }}
                />
                {snap && (
                  <>
                    <button onClick={() => seek(Math.max(0, cursor - 1))}>
                      −1
                    </button>
                    <button onClick={() => replay(!auto)}>
                      {auto ? "Pause" : "Lecture"}
                    </button>
                    <button
                      onClick={() =>
                        seek(Math.min(archive!.frames!.length - 1, cursor + 1))
                      }
                    >
                      +1
                    </button>
                    <button
                      onClick={async () =>
                        check(
                          (await api("replays/" + past)).verified
                            ? "États vérifiés"
                            : "Trace divergente",
                        )
                      }
                    >
                      Vérifier
                    </button>
                    {verified}
                  </>
                )}
              </div>
              {snap && archive ? (
                <>
                  <input
                    aria-label="Chronologie"
                    type="range"
                    min={0}
                    max={archive.frames!.length - 1}
                    value={cursor}
                    onChange={(e) => seek(+e.target.value)}
                  />
                  <p>
                    Pas {cursor} · Graine {archive.config.seed} ·{" "}
                    {label[archive.config.policy] || archive.config.policy}
                  </p>
                  <div className="split">
                    <Network frame={snap} env={archive.config.env} />
                    <Feed
                      frames={archive.frames!.slice(0, cursor + 1)}
                      h={archive.config.env.hosts}
                    />
                  </div>
                </>
              ) : (
                <p>Choisissez un épisode enregistré.</p>
              )}
            </>
          )}
          {page === 9 && (
            <section>
              <h3>Export des données</h3>
              <div className="line padded">
                <SelectRun
                  list={runs}
                  id={exportKey || ""}
                  select={setReport}
                />
                {exportKey &&
                  ["pdf", "json", "csv"].map((k) => (
                    <a
                      className="btn"
                      key={k}
                      download={exportKey + "." + k}
                      href={"/api/reports/" + exportKey + "/" + k}
                    >
                      {k.toUpperCase()} ↓
                    </a>
                  ))}
              </div>
              <p>Chaque graphique dispose également d’un export PNG.</p>
            </section>
          )}
          {page === 10 && (
            <>
              {settingsForm}
              <section>
                <h3>Poids de la récompense</h3>
                <div className="form">
                  {[
                    "health",
                    "critical",
                    "downtime",
                    "unnecessary",
                    "actions",
                    "messages",
                  ].map((k, i) => (
                    <label key={k}>
                      {label[k]}
                      <input
                        type="number"
                        min={0}
                        step={0.1}
                        value={env.weights[i]}
                        onChange={(e) =>
                          change({
                            ...env,
                            weights: env.weights.map((v: number, j: number) =>
                              i === j ? +e.target.value : v,
                            ),
                          })
                        }
                      />
                    </label>
                  ))}
                </div>
              </section>
              <section>
                <h3>Préférences locales</h3>
                <div className="line padded">
                  <button
                    onClick={() => {
                      localStorage.theme = theme === "dark" ? "light" : "dark";
                      toggle(localStorage.theme);
                    }}
                  >
                    Thème {theme === "dark" ? "clair" : "sombre"}
                  </button>
                  <button
                    onClick={() => {
                      localStorage.settings = JSON.stringify(env);
                      useUi.setState({ error: "Paramètres enregistrés" });
                    }}
                  >
                    Mémoriser la configuration
                  </button>
                </div>
                <p>
                  {runs.length} exécutions locales ·{" "}
                  {runs.filter((r) => r.checkpoint).length} checkpoints ·
                  données dans results/local
                </p>
              </section>
            </>
          )}
        </motion.main>
      </div>
    </div>
  );
}
createRoot(document.getElementById("root")!).render(
  <QueryClientProvider client={client}>
    <HashRouter>
      <App />
    </HashRouter>
  </QueryClientProvider>,
);

