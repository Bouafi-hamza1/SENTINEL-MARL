import { useState } from "react";
import { api, Row, Run, pct, label } from "./data";
import { Chart, fields } from "./widgets";
import { Play, Pause, Square, Copy } from "lucide-react";

export function SelectRun({
  list,
  id,
  select,
}: {
  list: Run[];
  id: string;
  select: (id: string) => void;
}) {
  return (
    <select
      aria-label="Exécution"
      value={id}
      onChange={(e) => select(e.target.value)}
    >
      <option value="">Choisir une exécution</option>
      {list.map((j) => (
        <option key={j.id} value={j.id}>
          {label[j.kind]} · {label[j.id] || j.id.slice(0, 7)} ·{" "}
          {label[j.status]}
        </option>
      ))}
    </select>
  );
}
export function Job({
  train,
  env,
  runs,
  job,
  select,
  refresh,
}: {
  train: boolean;
  env: Row;
  runs: Run[];
  job?: Run;
  select: (s: string) => void;
  refresh: () => void;
}) {
  const [cfg, set] = useState<Row>({
    algorithm: "comm",
    seed: 7,
    steps: 1024,
    dim: 16,
    hidden: 64,
    epochs: 5,
    batch: 64,
    rollout: 256,
    lr: 0.0003,
    gamma: 0.99,
    device: "cpu",
    attention: false,
    tensorboard: false,
    imitation: false,
    resume: null,
  });
  const [exp, setExp] = useState<Row>({
    preset: "quick",
    methods: ["random", "heuristic", "ppo", "mappo", "comm"],
    sizes: [4],
    seeds: [7],
    episodes: 2,
    steps: 128,
    dim: 16,
    checkpoint: null,
  });
  const field = fields(cfg, set),
    experiment = fields(exp, setExp);
  const m = job?.metrics || [],
    last = m.at(-1),
    p = job?.progress?.at(-1),
    s = job?.status;
  const kind = train ? "training" : "experiment";
  const toggle = (k: string, v: any) =>
    setExp({
      ...exp,
      [k]: exp[k].includes(v)
        ? exp[k].filter((x: any) => x !== v)
        : [...exp[k], v],
    });
  const launch = async () => {
    const j = await api(
      train ? "training" : "experiments",
      train ? { ...cfg, env } : exp,
    );
    select(j.id);
    refresh();
  };
  const ctl = async (a: string) => {
    await api("jobs/" + job?.id + "/" + a, {});
    refresh();
  };
  const key = train ? "resume" : "checkpoint";
  const o = train ? cfg : exp,
    update = train ? set : setExp;
  return (
    <>
      <section>
        <h3>
          {train ? "Paramètres d’apprentissage" : "Protocole expérimental"}
          <small>
            {train
              ? env.subnets + " agents · " + env.hosts + " hôtes par zone"
              : "Évaluation déterministe"}
          </small>
        </h3>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            void launch();
          }}
        >
          {train ? (
            <div className="form">
              {field("algorithm", "Algorithme", ["ppo", "mappo", "comm"])}
              {field("steps", "Pas", undefined, 1, 16)}
              {field("seed", "Graine")}
              {field("lr", "Taux d’apprentissage", undefined, 0.00001)}
              {field("gamma", "Actualisation", undefined, 0.01)}
              {field("batch", "Taille de lot")}
              {field("epochs", "Époques")}
              {field("rollout", "Collecte")}
              {field("dim", "Dimension", [4, 8, 16, 32])}
              {field("hidden", "Couche cachée", [32, 64, 128])}
              {field("device", "Calcul", ["cpu", "cuda"])}
              {["attention", "tensorboard", "imitation"].map((k) => (
                <label key={k}>
                  {k === "attention"
                    ? "Attention"
                    : k === "imitation"
                      ? "Imitation préalable"
                      : "TensorBoard"}
                  <input
                    type="checkbox"
                    checked={cfg[k]}
                    onChange={() => set({ ...cfg, [k]: !cfg[k] })}
                  />
                </label>
              ))}
            </div>
          ) : (
            <>
              <div className="form">
                <label>
                  Profil
                  <select
                    value={exp.preset}
                    onChange={(e) => {
                      const preset = e.target.value;
                      setExp({
                        ...exp,
                        preset,
                        methods:
                          preset === "imitation"
                            ? ["heuristic", "comm"]
                            : preset === "paired"
                              ? ["heuristic", "ppo", "mappo", "comm"]
                              : ["random", "heuristic", "ppo", "mappo", "comm"],
                        ...(preset === "quick"
                          ? { seeds: [7], episodes: 2, sizes: [4], steps: 128 }
                          : {
                              seeds: [7, 11, 17, 23, 31],
                              sizes: ["paired", "validation"].includes(preset)
                                ? [4]
                                : preset === "imitation"
                                  ? [4, 8]
                                  : [2, 4, 8, 16],
                              episodes:
                                preset === "pilot"
                                  ? 5
                                  : preset === "imitation"
                                    ? 20
                                    : 100,
                              steps: preset === "research" ? 25600 : 1024,
                            }),
                      });
                    }}
                  >
                    <option value="quick">Rapide</option>
                    <option value="pilot">Pilote</option>
                    <option value="research">Recherche</option>
                    <option value="validation">Évaluation indépendante</option>
                    <option value="imitation">Transfert avec imitation</option>
                    <option value="paired">Comparaison avec imitation</option>
                  </select>
                </label>
                {experiment("episodes", "Épisodes")}
                {experiment("steps", "Pas par entraînement")}
                {experiment("dim", "Dimension", [4, 8, 16, 32])}
              </div>
              {Object.entries({
                methods: ["random", "heuristic", "ppo", "mappo", "comm"],
                sizes: [2, 4, 8, 16],
                seeds: [7, 11, 17, 23, 31],
              }).map(([k, xs]) => (
                <div className="line padded" key={k}>
                  <small>
                    {
                      { methods: "Modèles", sizes: "Zones", seeds: "Graines" }[
                        k
                      ]
                    }
                  </small>
                  {xs.map((x) => (
                    <button
                      type="button"
                      className={exp[k].includes(x) ? "active" : ""}
                      key={x}
                      onClick={() => toggle(k, x)}
                    >
                      {label[x] || x}
                    </button>
                  ))}
                </div>
              ))}
              <p>
                {exp.checkpoint
                  ? "Le checkpoint choisi remplace les modèles et graines sélectionnés."
                  : exp.methods.length +
                    " méthodes · " +
                    exp.sizes.length +
                    " tailles · " +
                    exp.seeds.length +
                    " graines."}{" "}
                {exp.preset !== "quick" &&
                  "Inclut les profils inédits et le bruit. Cette étude peut prendre plusieurs heures."}
              </p>
            </>
          )}
          <div className="line padded">
            <select
              aria-label="Checkpoint"
              value={o[key] || ""}
              onChange={(e) => update({ ...o, [key]: e.target.value || null })}
            >
              <option value="">
                {train ? "Nouveau modèle" : "Entraîner et évaluer"}
              </option>
              {runs
                .filter((j) => j.checkpoint)
                .map((j) => (
                  <option key={j.id} value={j.id}>
                    Checkpoint {label[j.id] || j.id.slice(0, 7)}
                  </option>
                ))}
            </select>
            <button className="primary">
              <Play />
              {train ? "Entraîner" : "Lancer l’étude"}
            </button>
          </div>
        </form>
      </section>
      <section>
        <h3>
          Suivi des travaux
          <SelectRun
            list={runs.filter((j) => j.kind === kind)}
            id={job?.id || ""}
            select={select}
          />
        </h3>
        {job ? (
          <>
            <div className="line padded">
              <code>{label[job.status]}</code>
              {["running", "paused"].includes(s!) && (
                <button
                  onClick={() => ctl(s === "running" ? "pause" : "resume")}
                >
                  {s === "running" ? <Pause /> : <Play />}
                  {s === "running" ? "Pause" : "Reprendre"}
                </button>
              )}
              {["running", "paused", "queued", "pausing"].includes(s!) && (
                <button onClick={() => ctl("cancel")}>
                  <Square />
                  Arrêter
                </button>
              )}
              <button
                onClick={() => {
                  if (train) {
                    const { env, ...rest } = job.config;
                    set({ ...cfg, ...rest, resume: null });
                  } else {
                    const c = job.config;
                    setExp(
                      Object.fromEntries(
                        Object.keys(exp).map((k) => [
                          k,
                          k === "preset"
                            ? ["validation", "imitation", "paired"].includes(
                                job.id,
                              )
                              ? job.id
                              : c.tests
                                ? c.horizon === 100
                                  ? "research"
                                  : "pilot"
                                : "quick"
                            : (c[k] ?? exp[k]),
                        ]),
                      ),
                    );
                  }
                }}
              >
                <Copy />
                Dupliquer les paramètres
              </button>
              {job.checkpoint && (
                <a href={"/api/reports/" + job.id + "/pt"}>
                  Télécharger les poids
                </a>
              )}
            </div>
            <progress
              aria-label="Avancement"
              max={1}
              value={
                s === "completed"
                  ? 1
                  : train
                    ? (last?.step || 0) / job.config.steps
                    : p?.progress || 0
              }
            />
            <p>
              {job.detail ||
                (train && last
                  ? last.step +
                    " / " +
                    job.config.steps +
                    " pas · " +
                    last.speed.toFixed(1) +
                    " pas/s · " +
                    Math.ceil((job.config.steps - last.step) / last.speed) +
                    " s restantes"
                  : p
                    ? label[p.method] + " · " + (label[p.study] || p.study)
                    : "Mesures disponibles à la fin du premier lot.")}
            </p>
          </>
        ) : (
          <p>Les travaux apparaîtront ici après le lancement.</p>
        )}
      </section>
      {m.length > 0 && (
        <div className="grid2">
          {Object.entries({
            reward: "Récompense par pas",
            return: "Retour par épisode",
            actor: "Perte acteur",
            critic: "Perte critique",
            entropy: "Entropie",
            kl: "Divergence KL",
            gradient: "Norme du gradient",
            success: "Taux de succès",
            uptime: "Disponibilité",
            speed: "Pas par seconde",
          }).map(([k, t]) => {
            const valid = m.filter((x) => x[k] != null);
            const v = valid.map((x) => x[k]);
            return (
              <Chart
                key={k}
                title={t}
                values={v}
                labels={valid.map((x) => String(x.step))}
                series={
                  k === "reward"
                    ? [
                        {
                          type: "line",
                          name: "Brut",
                          data: v,
                          color: "#22d3ee",
                        },
                        {
                          type: "line",
                          name: "Moyenne sur 5 lots",
                          data: v.map(
                            (_, i) =>
                              v
                                .slice(Math.max(0, i - 4), i + 1)
                                .reduce((a, b) => a + b, 0) /
                              Math.min(i + 1, 5),
                          ),
                          color: "#a78bfa",
                        },
                      ]
                    : undefined
                }
              />
            );
          })}
        </div>
      )}
      {job?.summary && <Compare data={job.summary} scale={false} />}
    </>
  );
}

export function Compare({ data, scale }: { data: Row[]; scale: boolean }) {
  const [filter, set] = useState(
      scale && data.some((r) => r.study === "transfer")
        ? "transfer"
        : "reference",
    ),
    [method, pick] = useState(""),
    [size, choose] = useState(0);
  const rows = data.filter(
    (r) =>
      (!filter || r.study === filter) &&
      (!method || r.method === method) &&
      (!size || r.size === size),
  );
  const labels = rows.map((r) => r.method + " · " + r.size);
  const conditions = [...new Set(data.map((x) => x.study))].filter(
    (k) => !["transfer", "retrain"].includes(k),
  );
  const methods = [...new Set(data.map((x) => x.method))];
  return (
    <>
      <section>
        <h3>
          Conditions évaluées <small>IC à 95 % par graine</small>
        </h3>
        <div className="line padded">
          <select
            aria-label="Scénario"
            value={filter}
            onChange={(e) => set(e.target.value)}
          >
            <option value="">Tous les scénarios</option>
            {[...new Set(data.map((r) => r.study))].map((x) => (
              <option key={x} value={x}>
                {label[x] || x}
              </option>
            ))}
          </select>
          <select
            aria-label="Méthode"
            value={method}
            onChange={(e) => pick(e.target.value)}
          >
            <option value="">Toutes les méthodes</option>
            {[...new Set(data.map((r) => r.method))].map((x) => (
              <option key={x} value={x}>
                {label[x]}
              </option>
            ))}
          </select>
          <select
            aria-label="Taille"
            value={size}
            onChange={(e) => choose(+e.target.value)}
          >
            <option value={0}>Toutes les tailles</option>
            {[...new Set(data.map((r) => r.size))].map((x) => (
              <option key={x} value={x}>
                {x} zones
              </option>
            ))}
          </select>
        </div>
        <p>
          Comparez à scénario et taille identiques. Le transfert conserve les
          poids du réseau de référence. Les intervalles manquants indiquent une
          seule graine.
        </p>
        <div className="scroll">
          <table>
            <thead>
              <tr>
                {[
                  "Méthode",
                  "Étude",
                  "Zones",
                  "N",
                  "Retour ± IC",
                  "Succès",
                  "Disponibilité",
                  "Compromis",
                  "p95 ms",
                  "Octets/pas",
                ].map((h) => (
                  <th key={h}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i}>
                  <td>{label[r.method]}</td>
                  <td>{label[r.study] || r.study}</td>
                  <td>{r.size}</td>
                  <td>{r.count}</td>
                  <td>
                    {r.reward.toFixed(2)} ± {r.reward_ci?.toFixed(2) || "—"}
                  </td>
                  <td>{pct(r.success)}</td>
                  <td>{pct(r.uptime)}</td>
                  <td>{pct(r.compromised)}</td>
                  <td>{r.p95_ms.toFixed(2)}</td>
                  <td>{r.bytes_step}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      {scale && (
        <section>
          <h3>Hôtes compromis par profil · part moyenne</h3>
          <div className="scroll">
            <table>
              <thead>
                <tr>
                  <th>Condition</th>
                  {methods.map((m) => (
                    <th key={m}>{label[m]}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {conditions.map((k) => (
                  <tr key={k}>
                    <td>{label[k] || k}</td>
                    {methods.map((m) => {
                      const v = data.find(
                        (x) => x.study === k && x.method === m,
                      )?.compromised;
                      return (
                        <td
                          key={m}
                          style={{
                            background:
                              "rgba(248,113,113," +
                              Math.min(0.65, (v || 0) * 1.6) +
                              ")",
                          }}
                        >
                          {pct(v)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      {rows.length ? (
        <div className="grid2">
          {Object.entries(
            scale
              ? {
                  p95_ms: "Latence p95 · ms",
                  peak_mb: "Pic du processus · Mo",
                  bytes_step: "Volume par pas · octets",
                  compromised: "Part compromise",
                }
              : {
                  reward: "Retour moyen",
                  uptime: "Part disponible",
                  critical: "Incidence critique",
                  success: "Part de succès",
                },
          ).map(([k, t]) => (
            <Chart
              key={k}
              title={t}
              values={rows.map((r) => r[k])}
              labels={labels}
              bars
            />
          ))}
        </div>
      ) : (
        <section>Choisissez une condition mesurée dans cette étude.</section>
      )}
    </>
  );
}
