import { useEffect, useState, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  ShieldCheck,
  ArrowRight,
  ArrowLeft,
  RotateCcw,
  Play,
  Pause,
  MessageCircle,
  Check,
  X,
  ShieldAlert,
  Unplug,
  Wrench,
  Eye,
  EyeOff,
  Bell,
  BookOpen,
  ArrowUpRight,
  HelpCircle,
  ChevronDown,
  Activity,
} from "lucide-react";
import { Bot, Gamepad2, Users, Trophy } from "lucide-react";
import { api, action, actions, Row, pct } from "./data";
import "@fontsource-variable/inter";
import "./lesson.css";
import "./arena.css";
import { Rig, Signal, Circuit, events } from "./stage";
import { Clapperboard } from "lucide-react";

const titles = ["Bureaux", "Finance"];
const names = [
  "Poste 1",
  "Poste 2",
  "Serveur A",
  "Poste 3",
  "Poste 4",
  "Serveur B",
];
const lessons = [
  { title: "Isoler et réparer", seed: 38, spread: 0.48, noise: 0, horizon: 8 },
  {
    title: "Entre deux services",
    seed: 12,
    spread: 0.38,
    noise: 0,
    horizon: 12,
  },
  {
    title: "Les fausses alertes",
    seed: 42,
    spread: 0.12,
    noise: 0.2,
    horizon: 12,
  },
];
const labels = {
  ok: "Sain",
  bad: "Compromis",
  blocked: "Isolé",
  repair: "Réparation",
  unknown: "Sans alerte",
  alert: "Alerte",
};
const icons = {
  ok: Check,
  bad: ShieldAlert,
  blocked: Unplug,
  repair: Wrench,
  unknown: EyeOff,
  alert: Bell,
};
function status(f: Row, i: number, local: boolean) {
  const [bad, off, busy] = f.state[i];
  return busy
    ? "repair"
    : off
      ? "blocked"
      : local
        ? f.alerts[i]
          ? "alert"
          : "unknown"
        : bad
          ? "bad"
          : "ok";
}
function choice(f: Row, z: number) {
  const a = f.actions?.["zone_" + z] || 0;
  return a
    ? action(a, 3).split(" · ")[0] + " · " + names[3 * z + ((a - 1) % 3)]
    : "Attendre";
}
function count(f: Row, index: number) {
  return f.state.filter((x: number[]) => x[index]).length;
}

function explain(f: Row, p: Row, frames: Row[], end: boolean, local: boolean) {
  if (local && !end)
    return [
      "Ce que les agents observent",
      "Chaque agent voit les signaux de son service et reçoit un message de son voisin. Une alerte peut être fausse. Une machine sans alerte peut aussi être compromise.",
    ];
  const ids = names.map((_, i) => i);
  if (!p)
    return [
      "Une machine est compromise",
      names[f.state.findIndex((x: number[]) => x[0])] +
        " est en rouge. Aucune alerte au départ. Avance d’un pas pour voir si le problème se propage.",
    ];
  if (end) {
    const uptime =
      1 - frames.slice(1).reduce((s, t) => s + count(t, 1), 0) / (6 * f.t);
    const critical = frames.some((t) =>
      t.state.some((x: number[]) => x[0] && x[3]),
    );
    const clean = count(f, 0) === 0;
    return [
      clean ? "Le réseau est assaini" : "Il reste des machines compromises",
      "Disponibilité moyenne " +
        (100 * uptime).toFixed(1).replace(".", ",") +
        " %. " +
        (critical
          ? "Un serveur critique a été touché. "
          : "Aucun serveur critique touché. ") +
        (critical || !clean || uptime < 0.95
          ? "Objectif incomplet. Il faut aussi garder au moins 95 % de disponibilité et éviter toute compromission des serveurs."
          : "Les trois critères de réussite sont remplis."),
    ];
  }
  const news = ids.filter((i) => f.state[i][0] && !p.state[i][0]);
  const fixed = ids.filter((i) => !f.state[i][0] && p.state[i][0]);
  const isolated = ids.filter((i) => f.state[i][1] && !p.state[i][1]);
  const online = ids.filter((i) => !f.state[i][1] && p.state[i][1]);
  const repair = ids.filter((i) => f.state[i][2] && !p.state[i][2]);
  const list = (arr: number[]) => arr.map((i) => names[i]).join(" et ");
  if (news.length)
    return [
      "Le problème se propage",
      list(news) +
        (news.length > 1
          ? " sont maintenant compromis. "
          : " est maintenant compromis. ") +
        (news.some((i) => p.state[i === 2 ? 3 : 2]?.[0] && (i === 2 || i === 3))
          ? "L’incident a traversé la liaison entre les deux services."
          : "Les agents ne voient que les alertes. Regarde les petites cloches au-dessus des machines."),
    ];
  if (isolated.length)
    return [
      "L’agent coupe la connexion",
      list(isolated) +
        (isolated.length > 1 ? " sont isolés. " : " est isolé. ") +
        (isolated.some((i) => !f.state[i][0])
          ? "Une machine saine a été isolée. Sa disponibilité diminue."
          : "La propagation est bloquée sur ces connexions. La machine reste compromise jusqu’à sa réparation."),
    ];
  if (fixed.length)
    return [
      "La réparation est terminée",
      list(fixed) +
        (fixed.length > 1 ? " sont nettoyés. " : " est nettoyé. ") +
        "Il faut encore rétablir la connexion pour remettre le service en ligne.",
    ];
  if (repair.length)
    return [
      "La réparation commence",
      list(repair) +
        " reste hors ligne pendant la restauration. La réparation dure deux étapes, celle-ci comprise.",
    ];
  if (online.length)
    return [
      "Retour en ligne",
      list(online) +
        (online.length > 1 ? " sont reconnectés. " : " est reconnecté. ") +
        (count(f, 0)
          ? "Il reste une menace sur le réseau."
          : "Les utilisateurs peuvent à nouveau travailler sur cette machine."),
    ];
  return [
    count(f, 0)
      ? "Les agents observent le réseau"
      : "Aucune compromission en cours",
    "Décision des Bureaux : " +
      choice(f, 0) +
      ". Décision de la Finance : " +
      choice(f, 1) +
      ". Les alertes affichées serviront à la prochaine décision.",
  ];
}

const modes = [
  {
    id: "auto",
    label: "Automatique",
    icon: Bot,
    hint: "L’IA gère les deux services. Avance pas à pas ou lance la lecture.",
  },
  {
    id: "manual",
    label: "Manuel",
    icon: Gamepad2,
    hint: "Clique sur une machine pour agir. Tu commandes les deux services, une action par service et par tour.",
  },
  {
    id: "coop",
    label: "Coopératif",
    icon: Users,
    hint: "Tu gères les Bureaux. Clique sur une machine pour agir. L’IA gère la Finance en parallèle.",
  },
  {
    id: "duel",
    label: "Humain vs IA",
    icon: Trophy,
    hint: "Tu joues les deux services sur les mêmes conditions de départ que l’IA. Clique sur une machine. Résultats au dernier tour.",
  },
] as const;
type Mode = (typeof modes)[number]["id"];
function summary(rows: Row[]) {
  const uptime =
    1 -
    rows.slice(1).reduce((n, r) => n + count(r, 1), 0) /
      (6 * (rows.length - 1));
  const critical = rows.some((r) =>
    r.state.some((x: number[]) => x[0] && x[3]),
  );
  const bad = count(rows[rows.length - 1], 0);
  const criteria = Number(!critical) + Number(!bad) + Number(uptime >= 0.95);
  return { uptime, critical, bad, criteria };
}
function Duel({ rows, rival }: { rows: Row[]; rival: Row[] }) {
  const a = summary(rows),
    b = summary(rival);
  const diff = a.criteria - b.criteria || b.bad - a.bad || a.uptime - b.uptime;
  return (
    <section className="duel" aria-live="polite">
      <h2>
        <Trophy />{" "}
        {diff > 0
          ? "Tu remportes le duel"
          : diff < 0
            ? "L’IA remporte le duel"
            : "Égalité"}
      </h2>
      <div className="scores">
        {[a, b].map((x, i) => (
          <div key={i}>
            <strong>
              {i ? "IA" : "Toi"} · {x.criteria}/3 objectifs
            </strong>
            <p>
              {x.bad} compromis à la fin ·{" "}
              {x.critical ? "Serveur touché" : "Serveurs protégés"}
            </p>
            <meter
              min={0}
              max={1}
              value={x.uptime}
              aria-label="Disponibilité"
            />{" "}
            {pct(x.uptime)} en ligne en moyenne
          </div>
        ))}
      </div>
      <small>
        Un point par objectif. En cas d’égalité, moins de machines compromises à
        la fin, puis meilleure disponibilité moyenne.
      </small>
      <details>
        <summary>Comparer les décisions tour par tour</summary>
        {rows.slice(1).map((r, i) => (
          <p key={i}>
            <b>Tour {i + 1}</b> · Bureaux / Finance
            <br />
            Toi — {choice(r, 0)} / {choice(r, 1)}
            <br />
            IA — {choice(rival[i + 1], 0)} / {choice(rival[i + 1], 1)}
          </p>
        ))}
      </details>
    </section>
  );
}
function App() {
  const [mode, setMode] = useState<Mode>("auto");
  const [picks, pick] = useState([0, 0]);
  const human = (z: number) => mode !== "auto" && (mode !== "coop" || z === 0);
  function plan(z: number, a: number) {
    pick((old) => old.map((v, i) => (i === z ? a : v)));
    select(-1);
  }
  const [lesson, setLesson] = useState(0),
    [frames, store] = useState<Row[]>([]),
    [index, go] = useState(0);
  const [playing, play] = useState(false),
    [local, view] = useState(false),
    [selected, select] = useState(-1),
    [speed, pace] = useState(3500);
  const [error, fail] = useState(""),
    [busy, wait] = useState(false),
    [help, show] = useState(false);
  const id = useRef(""),
    version = useRef(0),
    pending = useRef(false);
  const l = lessons[lesson],
    f = frames[index],
    p = frames[index - 1],
    end = index === l.horizon;
  const live = !end && index === frames.length - 1;
  const complete = frames.length === l.horizon + 1;
  const locked = mode === "duel" && !complete;
  const [cinema, screen] = useState(false);
  const event = f ? events(f, p, local, names) : null;
  async function reset(n: number, control: Mode = mode) {
    setMode(control);
    pick([0, 0]);
    show(false);
    const rev = ++version.current;
    pending.current = false;
    play(false);
    go(0);
    select(-1);
    view(control === "duel");
    setLesson(n);
    fail("");
    store([]);
    wait(true);
    const { title, seed, ...cfg } = lessons[n];
    try {
      const sim = await api("simulations", {
        seed,
        env: { subnets: 2, hosts: 3, ...cfg },
        policy: "guided",
        control,
      });
      if (rev === version.current) {
        id.current = sim.id;
        store(sim.frames);
      }
    } catch {
      if (rev === version.current)
        fail(
          "Le serveur ou le modèle guidé est indisponible. Relance le serveur puis réessaie.",
        );
    } finally {
      if (rev === version.current) wait(false);
    }
  }
  async function next() {
    if (!f || pending.current || end) return;
    select(-1);
    if (index < frames.length - 1) {
      go(index + 1);
      return;
    }
    const rev = version.current;
    pending.current = true;
    wait(true);
    try {
      const frame = await api("simulations/" + id.current + "/step", {
        turn: index,
        actions: Object.fromEntries(
          picks.flatMap((a, z) => (human(z) ? [["zone_" + z, a]] : [])),
        ),
      });
      if (rev === version.current) {
        store([...frames, frame]);
        pick([0, 0]);
        if (mode === "duel" && frame.rival) view(false);
        go(index + 1);
      }
    } catch {
      if (rev === version.current) {
        play(false);
        fail(
          "L’épisode a été interrompu. Recommence pour retrouver le même scénario.",
        );
      }
    } finally {
      if (rev === version.current) {
        pending.current = false;
        wait(false);
      }
    }
  }
  function jump(n: number) {
    play(false);
    select(-1);
    if (locked) view(true);
    go(n);
  }
  useEffect(() => {
    void reset(0);
  }, []);
  useEffect(() => {
    if (end) play(false);
    if (!playing || busy || end) return;
    const h = setTimeout(next, speed);
    return () => clearTimeout(h);
  }, [playing, index, speed, busy, end]);
  useEffect(() => {
    function key(e: KeyboardEvent) {
      if (
        e.target instanceof HTMLSelectElement ||
        e.target instanceof HTMLInputElement
      )
        return;
      if (e.key === "Escape") {
        select(-1);
        show(false);
      }
      if (
        !busy &&
        !help &&
        selected < 0 &&
        (mode === "auto" || !live) &&
        e.key === "ArrowRight"
      ) {
        play(false);
        void next();
      }
      if (!busy && e.key === "ArrowLeft") jump(Math.max(0, index - 1));
    }
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  const [title, description] = f
    ? explain(f, p, frames, end, local)
    : ["Préparation du réseau", "Chargement des poids du modèle entraîné…"];
  function host(i: number) {
    const state = status(f, i, local),
      Icon = icons[state],
      server = f.state[i][3];
    const info = labels[state];
    const order = picks[Math.floor(i / 3)];
    return (
      <button
        key={i}
        className={
          "host " +
          state +
          (live && order > 0 && (order - 1) % 3 === i % 3 ? " chosen" : "")
        }
        onClick={() => {
          play(false);
          select(i);
        }}
        aria-label={names[i] + " · " + info}
      >
        <div className="device" key={index + "-" + local}>
          <div
            key={index + "-" + local}
            className={
              "effect " +
              (event?.hits.some((h) => h.to === i)
                ? "impact"
                : event?.orders.some((o) => o.i === i)
                  ? "defend"
                  : event?.targets.includes(i)
                    ? "detected"
                    : "")
            }
          />
          {f.alerts[i] === 1 && <Bell aria-label="Alerte" className="bell" />}
          <Rig server={!!server} state={state} />
        </div>
        <b>{names[i]}</b>
        <span>
          <Icon size={14} />
          {info}
        </span>
      </button>
    );
  }
  const s = selected >= 0 && f ? f.state[selected] : null;
  return (
    <>
      <header>
        <div>
          <ShieldCheck size={29} />
          Sentinel <em>Cyberdéfense</em>
        </div>
        <button
          className="cinema"
          aria-pressed={cinema}
          onClick={() => screen(!cinema)}
        >
          <Clapperboard />
          {cinema ? "Quitter le cinéma" : "Cinéma"}
        </button>
        <a href="/#/0">
          Mode avancé <ArrowUpRight size={17} />
        </a>
      </header>
      <main className={cinema ? "theater" : ""}>
        {cinema && (
          <div className="slate">
            <span>{modes.find((m) => m.id === mode)?.label}</span> {l.title}
          </div>
        )}
        <div className="heading">
          <h1>Défends le réseau</h1>
          <label>
            Scénario{" "}
            <select value={lesson} onChange={(e) => reset(+e.target.value)}>
              {lessons.map((x, i) => (
                <option key={i} value={i}>
                  {i + 1}. {x.title}
                </option>
              ))}
            </select>
          </label>
        </div>
        <nav className="modes" aria-label="Mode de jeu">
          {modes.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              aria-pressed={mode === id}
              onClick={() => {
                if (mode !== id) void reset(lesson, id);
              }}
            >
              <Icon />
              {label}
            </button>
          ))}
        </nav>
        <div className="hint">
          {modes.find((m) => m.id === mode)?.hint}{" "}
          {mode !== "auto" && "Sans choix, le service attend."}
        </div>
        {error ? (
          <div role="alert">
            {error} <button onClick={() => reset(lesson)}>Recommencer</button>
          </div>
        ) : (
          <>
            <div className="board">
              <div className="tools">
                <button
                  className="eye"
                  disabled={locked}
                  onClick={() => {
                    view(!local);
                    select(-1);
                    play(false);
                  }}
                >
                  {local ? <EyeOff /> : <Eye />}
                  {local ? "Alertes des agents" : "État réel"}
                  <ChevronDown size={14} />
                </button>
                {f && (
                  <div className="metrics">
                    {local ? (
                      <span>{f.alerts.filter(Boolean).length} alerte(s)</span>
                    ) : (
                      <>
                        <span className="red">{count(f, 0)} compromis</span>
                        <span>{6 - count(f, 1)} / 6 en ligne</span>
                      </>
                    )}
                    <button
                      title="Comprendre les symboles"
                      onClick={() => {
                        show(!help);
                        play(false);
                      }}
                    >
                      <HelpCircle />
                    </button>
                  </div>
                )}
              </div>
              {help && (
                <div className="help">
                  <button onClick={() => show(false)}>
                    <X />
                  </button>
                  <b>Comment lire la carte ?</b>
                  <p>
                    Chaque service a deux ordinateurs et un serveur critique. La
                    cloche orange indique un signal reçu par l’agent. Le rouge
                    signale une vraie compromission. Une machine isolée peut
                    rester compromise.
                  </p>
                  <p>
                    Chaque agent peut agir une fois par étape. En duel, seules
                    les alertes sont visibles avant le bilan. Clique sur une
                    machine pour l’examiner.
                  </p>
                </div>
              )}
              {f ? (
                <div className="rooms">
                  {event && (
                    <Circuit
                      key={index + "-" + local}
                      event={event}
                      frame={f}
                    />
                  )}
                  {[0, 1].map((z) => (
                    <article key={z}>
                      <div className="zone">
                        <div>
                          <ShieldCheck />{" "}
                          {human(z) ? "Toi" : "IA · Agent " + (z + 1)}
                        </div>
                        <h2>{titles[z]}</h2>
                      </div>
                      <div className="devices">
                        {[0, 1, 2].map((j) => host(z * 3 + j))}
                      </div>
                      <div className="decision">
                        <Activity />{" "}
                        {index
                          ? "Décision : " + choice(f, z)
                          : "En attente du premier signal"}
                      </div>
                      {live && human(z) && (
                        <div className="planned">
                          <span>
                            À jouer ·{" "}
                            {choice(
                              { actions: { ["zone_" + z]: picks[z] } },
                              z,
                            )}
                          </span>
                          {picks[z] !== 0 && (
                            <button
                              disabled={busy}
                              onClick={() => plan(z, 0)}
                              aria-label={"Annuler " + titles[z]}
                            >
                              <X />
                            </button>
                          )}
                        </div>
                      )}
                    </article>
                  ))}
                  <div
                    hidden={!f.messages}
                    className={"link " + (f.messages ? "sent" : "")}
                    title="Échange entre les agents"
                  >
                    <MessageCircle size={20} />
                  </div>
                </div>
              ) : (
                <div className="loading">Connexion au simulateur…</div>
              )}
              {event && (
                <Signal key={index + "-" + local} event={event} t={index} />
              )}
              {s && (
                <div className="detail">
                  <button onClick={() => select(-1)} aria-label="Fermer">
                    <X />
                  </button>
                  <strong>
                    {names[selected]} · {titles[Math.floor(selected / 3)]}
                  </strong>
                  <p>
                    {s[3] ? "Serveur critique" : "Ordinateur"} ·{" "}
                    {s[1] ? "Hors ligne" : "En ligne"} ·{" "}
                    {f.alerts[selected] ? "Alerte reçue" : "Aucune alerte"}
                    {!local && (s[0] ? " · Compromis" : " · Sain")}
                    {s[2] ? " · Réparation en cours" : ""}
                  </p>
                  {live && human(Math.floor(selected / 3)) && (
                    <div className="orders">
                      {actions.map((name, k) => (
                        <button
                          key={name}
                          disabled={
                            busy ||
                            !!s[2] ||
                            (k === 2 ? !!s[1] : k > 2 && !s[1])
                          }
                          onClick={() =>
                            plan(
                              Math.floor(selected / 3),
                              1 + 3 * k + (selected % 3),
                            )
                          }
                        >
                          {name}
                        </button>
                      ))}
                      <button
                        disabled={busy}
                        onClick={() => plan(Math.floor(selected / 3), 0)}
                      >
                        Attendre
                      </button>
                      <small>
                        Surveiller et inspecter améliorent la détection ce tour.
                        Isole avant de restaurer. Après deux tours de
                        réparation, reconnecte.
                      </small>
                    </div>
                  )}
                </div>
              )}
            </div>
            {end && f?.rival && <Duel rows={frames} rival={f.rival} />}
            <div className="lesson" aria-live="polite">
              <BookOpen />
              <div>
                <strong>{title}</strong>
                <p>{description}</p>
              </div>
            </div>
            <div className="controls">
              <div className="timeline">
                <b>
                  Étape {index} / {l.horizon}
                </b>
                <input
                  type="range"
                  aria-label="Étapes déjà observées"
                  min="0"
                  max={l.horizon}
                  value={index}
                  disabled={busy}
                  onChange={(e) =>
                    jump(Math.min(+e.target.value, frames.length - 1))
                  }
                />
                <button onClick={() => reset(lesson)} title="Recommencer">
                  <RotateCcw />
                  Recommencer
                </button>
              </div>
              <div className="buttons">
                <button
                  disabled={!index || busy}
                  onClick={() => jump(index - 1)}
                >
                  <ArrowLeft />
                  Précédent
                </button>
                {mode === "auto" || complete ? (
                  <>
                    <button
                      className="auto"
                      disabled={!f}
                      onClick={() => {
                        select(-1);
                        if (end) {
                          view(false);
                          screen(true);
                          window.scrollTo(0, 0);
                          go(0);
                        }
                        play(!playing);
                      }}
                    >
                      {playing ? <Pause /> : end ? <Clapperboard /> : <Play />}
                      {playing
                        ? "Pause"
                        : end
                          ? "Revoir le film"
                          : "Lecture auto"}
                    </button>
                    <select
                      aria-label="Vitesse"
                      value={speed}
                      onChange={(e) => pace(+e.target.value)}
                    >
                      <option value={5000}>Lente</option>
                      <option value={3500}>Normale</option>
                      <option value={1300}>Rapide</option>
                    </select>
                  </>
                ) : (
                  <small>
                    {live
                      ? "Une action par service"
                      : end
                        ? "Partie terminée"
                        : "Historique · lecture seule"}
                  </small>
                )}
                <button
                  disabled={busy || !f}
                  className="primary"
                  onClick={() => {
                    play(false);
                    if (end) reset((lesson + 1) % 3);
                    else next();
                  }}
                >
                  {end
                    ? "Autre scénario"
                    : live && mode !== "auto"
                      ? "Valider le tour"
                      : index
                        ? "Suivant"
                        : "Premier pas"}
                  <ArrowRight />
                </button>
              </div>
            </div>
          </>
        )}
        <footer>
          Simulation locale ·{" "}
          {mode === "manual" ? "Manuel" : "MAPPO-COMM avec imitation"} · Graine{" "}
          {l.seed} · <a href="/#/3">Entraînement</a>
        </footer>
      </main>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
