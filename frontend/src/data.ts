export type Row = Record<string, any>;
export type Run = {
  id: string;
  kind: string;
  status: string;
  detail: string;
  stamp: number;
  checkpoint?: boolean;
  config: Row;
  frames?: Row[];
  metrics?: Row[];
  summary?: Row[];
  progress?: Row[];
};
export const names = [
  "Ressources humaines",
  "Finance",
  "Informatique",
  "Infrastructure critique",
];
export const actions = [
  "Surveiller",
  "Inspecter",
  "Isoler",
  "Restaurer",
  "Reconnecter",
];
export function action(x: number, h: number) {
  return x
    ? actions[Math.floor((x - 1) / h)] + " · H" + (((x - 1) % h) + 1)
    : "Attendre";
}
export const pct = (x: number) =>
  x == null
    ? "—"
    : (100 * x).toLocaleString("fr", { maximumFractionDigits: 1 }) + " %";
export const label: Row = {
  paired: "Comparaison après imitation",
  imitation: "Transfert après imitation",
  pilot: "Pilote",
  guided: "MAPPO-COMM + imitation",
  ppo: "PPO centralisé",
  mappo: "MAPPO",
  comm: "MAPPO-COMM",
  heuristic: "Règles fixes",
  random: "Aléatoire",
  active: "En cours",
  completed: "Terminé",
  failed: "Échec",
  cancelled: "Annulé",
  paused: "En pause",
  queued: "En attente",
  running: "En cours",
  pausing: "Mise en pause",
  cancelling: "Annulation",
  reference: "Référence",
  transfer: "Transfert",
  retrain: "Réentraînement",
  pulse: "Intermittent",
  noisy: "Bruit",
  clean: "Sans bruit",
  normal: "Standard",
  cluster: "Foyer multiple",
  persistent: "Accéléré",
  slow: "Lent",
  zero: "Canal coupé",
  shuffle: "Permutation",
  unseen_graph: "Anneau",
  persistence: "Accéléré",
  path: "Chaîne",
  ring: "Anneau",
  validation: "Validation",
  health: "Hôtes ordinaires",
  critical: "Critiques",
  actions: "Interventions",
  downtime: "Indisponibilité",
  messages: "Messages",
  unnecessary: "Isolement inutile",
  training: "Entraînement",
  simulation: "Simulation",
  experiment: "Étude",
};
export const defaultEnv = {
  subnets: 4,
  hosts: 5,
  horizon: 100,
  delay: 0,
  noise: 0.04,
  spread: 0.12,
  topology: "path",
  profile: "normal",
  weights: [1, 2, 1, 0.5, 0.2, 0],
};
export async function api(path: string, body?: unknown) {
  const r = await fetch(
    "/api/" + path,
    body === undefined
      ? {}
      : {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        },
  );
  if (!r.ok) {
    const e = await r.json().catch(() => ({}));
    throw Error(
      typeof e.detail == "string"
        ? e.detail
        : e.detail?.[0]?.loc?.join(" · ") + " — valeur invalide",
    );
  }
  return r.json();
}
