# SENTINEL-MARL — Master prompt for Claude Code

**Authors** Hamza & Haitam  
**Subject 1** Défense cyber autonome par RL multi-agents (MARL) sur un réseau d’entreprise  
**Working language** French for the interface, progress updates, explanations, report and documentation. English for code identifiers and technical filenames.

## 1. Mission and execution contract

Act as the lead research engineer, full-stack developer and product designer. Work directly in the current repository. Build, run, inspect, test and document the application. Start immediately with phase 0 and continue beyond planning. Preserve this file as the project specification. It is self-contained even if sujets.pdf is missing.

The academic question is whether one defender per subnet can coordinate through learned messages to contain simulated lateral movement while keeping enterprise services available. Compare against a centralized defender. Evaluate decentralized policies on larger networks and previously unseen incident behaviors. The subject allows MAPPO or QMIX. Use MAPPO for this implementation. PPO, the UI, the specific metrics, sizes and engineering choices below are project decisions. Do not attribute those decisions to the professor. No particular model is guaranteed to win.

Keep all incidents inside a fictional graph simulator with stochastic state transitions. Use no real network targets, host discovery, credentials, exploit code or device control. Bind local services to loopback by default. Keep all data local. Avoid paid APIs. Preserve existing work and secrets. Ask before destructive changes, external publication or actions that require missing authorization. Continue independent work during genuine blockers.

## 2. Integrated Goal Set

**Primary goal** Deliver a locally runnable, visually polished French application and a reproducible research pipeline. Demonstrate how fragmentary local observations become coordinated defensive decisions. Make every scientific conclusion traceable to measured data.

| ID | Goal | Evidence required to close the goal |
|---|---|---|
| G01 | Configurable simulation | Parallel API tests, deterministic seeded episode, valid actions, replay and transition tests |
| G02 | Genuine learning | Finite losses, changed parameters after optimization, saved and restored inference, measured learning curves |
| G03 | Centralized comparison | PPO using combined observations, documented action and training budgets, paired evaluations |
| G04 | Decentralized MAPPO | Shared actor, training-only central critic, inference test without global state |
| G05 | Learned communication | Nonzero encoder gradients on a controlled batch, changed weights, ablations and traffic measurements |
| G06 | Scalability | Runs at 2, 4, 8 and 16 subnets, timing and memory records, separate transfer and retraining results |
| G07 | Generalization | Frozen split manifests and evaluation on held-out behaviors without tuning |
| G08 | Visual quality | Eleven connected views, working controls, browser checks and screenshots |
| G09 | Reproducibility | CLI, locked dependencies, seeds, raw records, uncertainty, configuration and checkpoint provenance |
| G10 | Academic delivery | French report, verified references, diagrams, installation, demo guide and 30 answered jury questions |

Track each goal as TODO, IN PROGRESS, IMPLEMENTED, TESTED, VERIFIED or BLOCKED in PROJECT_STATUS.md. Link evidence and specify the next action. Distinguish code readiness from completed experiments. Never mark a planned experiment as completed. A short run proves pipeline execution only. If time or hardware limits full training, supply tested commands for remaining runs, observed throughput and a qualified runtime estimate.

## 3. Architecture and dependencies

Use a modular monorepo. Prefer Python 3.11 or 3.12, PyTorch, NumPy, PettingZoo Parallel API, Gymnasium spaces, NetworkX, TensorBoard, Pandas, SciPy, Matplotlib and Seaborn. Use FastAPI, Uvicorn, Pydantic, SQLAlchemy and SQLite. Use React, TypeScript, Vite, Tailwind CSS, shadcn/ui, Motion for React, Lucide, React Flow, Apache ECharts, Zustand, TanStack Query and React Router. Test with Pytest, Vitest and Playwright. Support native Windows PowerShell first, Docker Compose second, CPU by default and optional CUDA. Verify compatibility in the workspace, pin dependencies and commit lockfiles where appropriate. Document any necessary substitutions.

```mermaid
flowchart TD
  UI[React dashboard] <-->|REST and WebSocket| API[FastAPI]
  CLI[Research CLI] --> Core[Training and evaluation]
  API --> Manager[Job manager]
  Manager --> Worker[Worker processes]
  Worker --> Core
  Core --> Env[PettingZoo simulation]
  Core --> Models[PyTorch policies]
  API --> DB[(SQLite metadata)]
  Core --> Files[Checkpoints, metrics and replays]
  Files --> API
```

Keep research code independent of web frameworks. Both CLI and workers must call the same training and evaluation functions. Do not duplicate simulation logic in React.

```text
sentinel-marl/
  frontend/src/
    components/{layout,network,charts,agents,simulation,ui}/
    pages/ hooks/ services/ stores/ types/ utils/ styles/
  backend/app/
    api/ websocket/ services/ schemas/ database/ workers/ main.py
  backend/tests/
  research/
    environment/{network,host,subnet,incident_process,observations,actions,rewards,cyber_env}.py
    agents/{random_agent,heuristic_agent,centralized_ppo,mappo,mappo_comm}.py
    networks/{encoder,actor,critic,communication,attention}.py
    training/{rollout_buffer,trainer,train_ppo,train_mappo,checkpoint}.py
    evaluation/{metrics,benchmark,scalability,generalization,ablation,statistics}.py
    tests/
  configs/{environment,algorithms,training,validation,evaluation}/
  experiments/ checkpoints/ results/ notebooks/ docs/ scripts/
  pyproject.toml docker-compose.yml .gitignore README.md
  MASTER_PROMPT.md ROADMAP.md PROJECT_STATUS.md CHANGELOG.md
```

Use the current folder as repository root if already suitable. The tree describes responsibilities. Create modules with working implementations. Exclude caches, large outputs, environments and secrets from version control. Provide small example configurations and generated artifact manifests.

## 4. Simulation and observation contract

Default enterprise comprises Ressources humaines, Finance, Informatique and Infrastructure critique, with five virtual hosts each. Support custom names, graph connections, critical assets and sizes through validated YAML and UI controls. Provide quick mode with two subnets of three hosts. Research sizes use five hosts per subnet.

Represent a virtual host with ID, label, subnet, category, criticality, hidden health, alert history, service availability, isolation flag and recovery timer. Separate health from isolation so a compromised machine can remain compromised while isolated. Suspicion belongs to the observation layer. Model alert noise, false positives and delays. Specify exactly how isolation affects propagation and availability, how recovery finishes and when reconnection is possible.

Maintain distinct schemas for hidden simulator state, local observations, training critic inputs and researcher view. Each agent sees only local observations, valid local actions and permitted messages. Masks, IDs, ordering and rewards must not accidentally reveal hidden information to the actor. Ground truth is for evaluation, researcher visualization and training critic only.

Implement reset(seed, options), step(actions), observation_space(agent), action_space(agent), state(), render() and close(). Follow the installed PettingZoo Parallel API. Define possible_agents, active agents, boundaries and stable tensor shapes. Seed all random streams. Use independent scenario and policy randomness. Document the order of simultaneous actions, timers, abstract propagation, observations, rewards and logging. Treat time limits as truncations and genuine terminal outcomes as terminations. Use a configurable horizon, initially 100 steps.

Actions per subnet are WAIT or one targeted MONITOR, INSPECT_HOST, ISOLATE_HOST, RESTORE_HOST or RECONNECT_HOST. Define costs, effects, validity and duration. WAIT always remains legal. Offer at most one action per subnet per step to every method, including centralized PPO. Invalid requests must produce clear validation errors. Test duplicate interventions, unavailable hosts, reconnection and recovery boundaries.

## 5. Cooperative objective

Start from this configurable shared reward, calculated once per team step.

```text
r_t = -(w1*C_t + w2*K_t + w3*D_t + w4*A_t + w5*F_t + w6*M_t)
```

C is the fraction of compromised ordinary hosts, K the fraction of compromised critical hosts, D the fraction of unavailable services, A the intervention cost divided by the maximum team cost, F the fraction of healthy hosts unnecessarily isolated and M the communication cost normalized by a declared capacity. Define empty-denominator behavior. Set w6 to zero for the initial quality comparison and report traffic separately. Study communication penalties in a separate configuration. Log all components and weights. Never sum the same team reward once per agent in episode totals.

Validate against permanent isolation, constant waiting, repeated restoration and unnecessary intervention. Explain the trade-off between safety and availability. Fit weights only on training and validation scenarios. Document undesirable behavior even if reward improves.

## 6. Models and optimization

Implement five selectable methods.

1. Random selects uniformly among valid actions.
2. Heuristic uses documented observable alert rules and no hidden state.
3. Centralized PPO reads combined observable features and outputs a masked categorical action per subnet. Use a shared per-subnet head conditioned on global observable context for variable sizes.
4. MAPPO shares local actor parameters. A centralized value critic estimates team return during training. No messages.
5. MAPPO-COMM adds a learned neural channel. Keep other choices comparable and report parameter counts.

Use masked host encoders and permutation-invariant pooling over variable-size sets. Preserve host identity for targeted logits. Avoid fixed layers tied to the training number of subnets. Use a pooled global critic. For MAPPO without messages, changing another subnet's hidden state while fixing local observations and masks must leave local logits unchanged.

Collect on-policy rollouts with observations, masks, sampled actions, old log probabilities, values, team rewards, termination and truncation flags, graph context and final observations. Implement GAE, bootstrap at valid truncations, prevent returns crossing episode boundaries, normalize advantages, use clipped PPO loss, value loss, entropy bonus, mini-batches and gradient clipping. Document per-agent versus joint ratios and loss reductions. Log approximate KL, clipping fraction, entropy, gradient norm, throughput, actor and critic losses. Separate deterministic evaluation from exploratory training.

Initial values for tuning are learning rate 0.0003, gamma 0.99, GAE lambda 0.95, clip 0.2, entropy coefficient 0.01, value coefficient 0.5, max gradient norm 0.5, hidden width 128, five optimization epochs and rollout length 256. Choose and document a compatible mini-batch size. Allow short smoke configurations. Detect non-finite values and save actionable diagnostics.

Save model and optimizer states, training counters, normalizers, RNG states, architecture version and config hash. Validate shapes and metadata. Load only trusted local artifacts. Verify resume and inference round trips.

## 7. Learned message protocol

Implement one explicit communication round per decision.

```text
o_i -> shared encoder -> h_i -> message encoder -> m_i
incoming allowed messages -> masked aggregation -> c_i
[h_i, c_i] -> shared actor -> masked action distribution
global simulation state -> centralized critic during training
```

Generate messages from local observations before action selection. Specify sender and receiver sets, exclude self-messages, and return a zero context for isolated agents. Use topology-limited neighbors, mean aggregation first and optional attention with local queries. Start at dimension 16 and support 4, 8, 16 and 32. Use no global communication coordinator at inference.

Keep complete agent groups for each sampled time step during optimization. Recompute messages and aggregation from stored observations and graph masks with gradients enabled. Freeze old log probabilities. Test gradients from the receiving actor loss to the sender encoder with a controlled non-degenerate example. Verify changes after optimizer steps. Do not label fixed alert rules as learned communication.

Log directed deliveries, payload dimensions, estimated payload bytes per step, vector norms and attention weights when available. Distinguish estimated payload from actual transport traffic. Test zeroed and shuffled messages with fixed weights. Never assign invented semantic translations to latent vectors.

## 8. Reproducible experiments

Before final runs, freeze a protocol with primary metrics, success threshold, scenario IDs, training budgets and checkpoint selection rule. Store immutable versioned manifests for training, validation and held-out test. Keep evaluation seeds independent from training. Select weights and checkpoints on validation data only. Split by behavior family as well as random seed. Record baseline conditions and justify choices in French.

| Study | Design |
|---|---|
| A — Comparison | Five methods on paired scenario seeds, identical horizons and intervention budgets |
| B — Scale | 2, 4, 8, 16 subnets with 10, 20, 40, 80 hosts. Train separately per size, then separately evaluate a fixed four-subnet checkpoint without updates |
| C — Generalization | Train on slow and moderate stochastic incidents with variable duration. Reserve distinct temporal patterns, persistence, spatial distributions and unseen graphs for final tests |
| D — Communication | Retrain without messages, compare full learned channel and separately evaluate the same trained checkpoint with zeroed or shuffled messages |
| E — Capacity | Train comparable models with message dimensions 4, 8, 16 and 32 |
| F — Robustness | Vary alert delay and observation noise. Include a clean reference condition |

Report time-averaged compromised fraction, critical compromise incidence, service uptime in service-steps, false isolation rate, team return, containment time, communication cost, median and p95 inference latency, peak memory and training throughput. Define numerators, denominators, units and missing values. As an initial operational definition, count success when no critical host was compromised, no active compromise remains at the horizon and uptime is at least 95%. Make this threshold configurable and label it as a project choice. Report component metrics separately. Account for uncontained episodes as censored observations and report their share.

Target five independent training seeds per learned condition for the full study and a configurable paired evaluation set, initially 100 episodes per trained seed. Record actual counts. Match environment steps across learned models, report agent decisions and compute separately. Reuse exogenous event streams for paired comparisons where feasible. Aggregate episode outcomes per training seed before estimating variability between trained policies. Report mean, sample standard deviation and appropriate 95% intervals with method and limitations. Use paired differences where justified. Never treat episodes from a single checkpoint as independent training runs. Report uncertainty as unavailable when unsupported.

Store raw records, split ID, config snapshot, code version, dependencies, hardware, checkpoint ID, date, wall time and seed manifest. Measure latency after warmup on the same hardware and synchronize CUDA timing. Distinguish inference time from UI and logging time. Include negative results.

## 9. Application services and persistence

Use REST under /api for health, simulations, agents, training, experiments, checkpoints, metrics, replays, reports and settings. Generate typed frontend contracts from OpenAPI or test schema compatibility. Support creation, validation, listing, selection, lifecycle changes and exports. Use structured errors with recovery guidance.

Stream simulation snapshots and deltas, decisions, communication activity, training metrics, job progress and events over WebSocket. Include schema version, run ID, sequence number, step, timestamp, event type and payload. Detect gaps, reconnect with backoff and request a fresh snapshot. Bound queues and throttle rendering independently from simulation speed. Keep authoritative state in Python.

Run training and benchmarks in separate worker processes compatible with Windows spawn. Implement queued, running, pausing, paused, cancelling, cancelled, completed and failed states. Pause at safe boundaries. Preserve checkpoints on stop. Recover stale jobs after restart. Avoid blocking the API or spawning workers twice. Enforce resource limits and support cancellation.

Use SQLite and SQLAlchemy for metadata, migrations, configuration versions, episode indexes, run summaries, model registry, decisions and replay references. Store larger traces in JSONL or Parquet, metrics in CSV and checkpoints in dedicated directories. Use unique run IDs and atomic writes. Persist snapshots plus ordered deltas for exact replay. Verify reconstructed states against saved episode hashes. Never silently overwrite results.

## 10. Visual direction

Build a desktop-first French research console opening directly on Vue d’ensemble. Use original typography and spacing inspired by professional infrastructure monitoring tools. Make the live topology the main visual feature. Prioritize a readable demo on a 1366 × 768 projector.

| Role | Color |
|---|---|
| Canvas / secondary | #080D16 / #0D1421 |
| Panel / raised panel / border | #111B2B / #162235 / #223149 |
| Interaction / selection | #22D3EE / #3B82F6 |
| Learned communication | #A78BFA |
| Healthy / warning / critical | #34D399 / #FBBF24 / #F87171 |
| Text / secondary text | #F1F5F9 / #94A3B8 |

Use Inter or Geist, JetBrains Mono for IDs, tabular figures, Lucide line icons, 8 px spacing rhythm, 12 px panel radii and fine borders. Bundle fonts locally with fallbacks. Use subtle motion and restrained gradients. Avoid neon glow, decorative gauges, oversized headings, repeated generic cards and emoji. Pair state colors with icons, text and line patterns. Provide keyboard navigation, visible focus, reduced motion, sufficient contrast and accessible chart summaries. Dark default, optional light theme.

Desktop layout uses a collapsible sidebar around 224 px, compact header with breadcrumb, selected model, connection state and available measured resources. Use a 12-column grid. Place the page title and primary action first, a compact metrics strip below, then a large topology occupying roughly two thirds beside a live incident timeline. Place trend and comparison charts below. Use a right-side context drawer for selected resources. Collapse navigation on narrow screens, stack panels, provide a mobile list alternative for topology and keep controls reachable.

Organize navigation into Supervision, Recherche, Données and Système. Use French formatting, explicit units, tooltips, consistent model colors, legends, sample counts and synchronized filters. Show clear offline, loading, no data, missing checkpoint, failed job and retry states. Persist selected run across views.

## 11. Eleven connected views

1. **Vue d’ensemble** — Show healthy, compromised and isolated counts, critical service availability, active agents, model status, time step, team return and reward breakdown. Define any health score visibly. Include the live map, recent decisions, incident feed, reward trend and quick controls.
2. **Réseau en direct** — Group hosts by department. Use distinct icons for servers, workstations and agents. Represent physical adjacency with thin muted edges and learned traffic with directional violet pulses. Keep stable positions, route links around labels, cluster large topologies and expand on demand. Include pan, zoom, minimap, fit, fullscreen, filters, legend, host drawer, step, play, pause, reset, speed and timeline. Toggle researcher ground truth and one agent’s observable view. Never leak hidden data into the latter through tooltips or filters.
3. **Agents intelligents** — Show each subnet, model, observations, last action, valid action probability bars, action history, latency, reward components and messages. Display a labeled encoder-to-actor diagram with actual tensor dimensions. Identify shared rewards and avoid invented individual credit.
4. **Entraînement** — Configure algorithm, steps, learning rate, discount, batch, epochs, message size, agents, environment, seed and device. Implement start, pause, resume, stop, save and load. Plot raw and smoothed reward, actor and critic losses, entropy, KL, gradient norm, success, uptime and steps per second. Estimate remaining time only from measured throughput.
5. **Centre d’expérimentation** — Select models, checkpoints, sizes, scenarios, seeds, episodes and channel settings. Preview run count and estimated cost. Queue, cancel, duplicate, retry and inspect reproducible runs.
6. **Comparaison des modèles** — Sortable results with confidence intervals, sample sizes, grouped bars, aligned learning curves, quality versus availability and cost trade-offs. Filter by method, seed, size and scenario. Warn when conditions are incompatible.
7. **Généralisation et scalabilité** — Compare validation and unseen profiles, performance change, latency, memory, traffic and heatmaps. Give zero-shot and retrained studies distinct tabs.
8. **Communication inter-agents** — Link graph, timeline, sender-receiver matrix, vector magnitudes, optional attention heatmap, dimension and ablation comparisons. Explain latent messages in French. Hide unavailable measures with an explanation.
9. **Historique et replay** — Choose an episode, scrub the timeline, play, pause, step both ways, change speed, filter events and inspect state and decisions at the selected step. Show the configuration and final summary.
10. **Rapports** — Export real CSV, JSON, PNG charts and a French PDF summary with authors, date, configuration, method, sample counts, figures, uncertainty and limitations. Test that exports open correctly.
11. **Paramètres** — Manage theme, French locale, defaults, reward weights, simulation speed, reproducibility, storage and model metadata. Version changes and preserve historical configurations.

## 12. Scientific integrity and run modes

Never fabricate results, curves, training progress, references, probabilities or model rankings. Timers can control playback only. Explicitly label Non entraîné, En cours, Checkpoint entraîné and Évaluation terminée. Every plotted measurement must identify its run. Keep sample fixtures isolated from real experiments and exports. Prefer an honest empty state with a working action to produce the missing data.

- **Quick** uses two agents, six hosts, small networks and short CPU runs for debugging.
- **Demo** uses four agents, twenty hosts and a selectable recorded episode or real inference. If no checkpoint exists, default to a named heuristic and explain how to train. Any optional synthetic fixture must display “Données de démonstration — résultats non expérimentaux” permanently.
- **Research** uses configurable long jobs, multiple seeds, full benchmark matrices, statistical analysis and exports. Provide a dry-run command before expensive sweeps. Avoid launching unbounded jobs.

## 13. Tests and visual acceptance

Automate the following checks and record actual commands, exit codes and evidence.

- **Environment** — Parallel API compliance, seeded reset, simultaneous transitions, isolation and recovery, valid masks, observation boundaries, hidden-state independence, reward arithmetic, termination and truncation.
- **Learning** — Shapes, normalized distributions, impossible actions at zero probability, hand-checked PPO and GAE examples, finite losses, changing parameters, differentiable communication, decentralized inference without critic, variable-size transfer and checkpoint restoration.
- **Research** — Split disjointness, paired seed alignment, metric denominators, missing observations, confidence interval handling, duplicate prevention, export provenance and reproducible replay.
- **API** — Lifecycle, invalid input, WebSocket reconnect, persistence, cancellation, restart recovery and missing checkpoints.
- **UI** — Navigation, controls, validation, loading, errors, empty states, chart formatting, filters and responsive layouts.
- **End to end** — Start services, create a simulation, step and pause, launch short training, save and reload a checkpoint, evaluate, inspect measured results, replay and export. Test all three learned methods on small configurations.

Use Playwright to inspect each page with meaningful state and capture screenshots at 1920×1080, 1440×900, 1366×768, 1024×768 and 390×844. Inspect actual captures for overflow, clipping, contrast, collisions, keyboard access, broken charts, unreadable edges and console errors. Correct defects and repeat. Keep a screenshot index in docs. Report any unavailable browser checks explicitly.

## 14. Documentation and academic report

Write README.md and the following French documents in docs/ with usable examples.

- INSTALLATION.md, USER_GUIDE.md and DEMO_GUIDE.md for setup, troubleshooting, live demo and recorded fallback.
- ARCHITECTURE.md and SIMULATION.md with Mermaid component, class, sequence, training, communication and database diagrams.
- MATHEMATICS.md, MAPPO.md and COMMUNICATION.md with notation, MDP, partial observability, cooperative Dec-POMDP, policy gradients, actor-critic, clipped PPO, GAE, CTDE, message gradients, reward terms and metric formulas.
- EXPERIMENTS.md, RESULTS.md, LIMITATIONS.md and REFERENCES.md with exact commands and evidence. Distinguish simulated findings from deployment claims.
- RAPPORT.md covering introduction, problem, literature, mathematical foundations, simulator design, software architecture, algorithm implementation, learned communication, protocol, results and discussion, limitations, future work, conclusion, bibliography and appendices.
- QUESTIONS_JURY.md with at least 30 answered technical questions in French, including why MAPPO, what the critic sees, what evidence demonstrates communication, fairness of budgets, generalization, negative results and limitations.

Verify titles, authors, publication details and links against original sources before citing. Starting points include Proximal Policy Optimization Algorithms, The Surprising Effectiveness of PPO in Cooperative Multi-Agent Games, QMIX, Learning Multiagent Communication with Backpropagation and Learning to Communicate with Deep Multi-Agent Reinforcement Learning. Mark unverifiable items as pending. Do not invent citations.

## 15. Execution plan and continuity

Work through these phases in order. At each phase boundary run the smallest useful test, fix regressions and update PROJECT_STATUS.md, ROADMAP.md and CHANGELOG.md. Do not stop after each phase for routine confirmation.

| Phase | Deliverable and gate |
|---|---|
| 0 | Inspect repository, local instructions, toolchain, compute and disk. Record assumptions, risks and goal checklist |
| 1 | Install compatible locked dependencies, configure linting, scripts and import tests |
| 2 | Build the simulator and pass deterministic environment tests |
| 3 | Implement random, heuristic and centralized PPO, verify updates |
| 4 | Implement MAPPO and validate decentralized inference |
| 5 | Add trainable communication, gradient tests and ablations |
| 6 | Build API, workers, persistence and streamed state |
| 7 | Create design tokens, shell, reusable components and responsive layouts |
| 8 | Connect all eleven pages, live topology, replay and exports |
| 9 | Run smoke experiments, then feasible measured benchmarks and analysis |
| 10 | Run end-to-end and visual audits, fix issues and capture evidence |
| 11 | Complete French documentation, test clean setup and prepare delivery |

PROJECT_STATUS.md must contain the current phase, goal statuses, completed and remaining work, architecture decisions, important paths, verified commands, test results, experiment IDs, blockers and exact next action. Update before a context reset. In a new session read MASTER_PROMPT.md, PROJECT_STATUS.md, ROADMAP.md, CHANGELOG.md and README.md if present. Inspect existing code and rerun relevant tests before resuming from the first incomplete gate. Preserve working features and existing checkpoints.

## 16. Startup contract and final acceptance

Make these commands work from the repository root or document the exact tested equivalents. PowerShell scripts must use the project virtual environment, handle paths containing spaces and print the local URL. Provide a clean shutdown command. Include Python package entry points and sample YAML files.

```powershell
.\scripts\setup.ps1
.\scripts\start.ps1
.\scripts\test.ps1
.\scripts\stop.ps1
docker compose up --build
```

Docker is an alternative launch path. Run research commands in the activated environment.

```powershell
python -m research.training.train_ppo --config configs/training/quick_ppo.yaml
python -m research.training.train_mappo --config configs/training/quick_mappo.yaml
python -m research.training.train_mappo --config configs/training/quick_comm.yaml
python -m research.evaluation.benchmark --config configs/evaluation/research.yaml --dry-run
python -m research.evaluation.benchmark --config configs/evaluation/quick.yaml
```

Before declaring completion verify the following items and record evidence in PROJECT_STATUS.md.

- [ ] A clean setup starts the UI and API and the browser receives live events.
- [ ] Multiple agents operate simultaneously and all simulation controls work.
- [ ] PPO, MAPPO and MAPPO-COMM update parameters and reload checkpoints.
- [ ] Learned messages receive gradients and can be disabled or shuffled.
- [ ] Model inference, metrics and replay match persisted data.
- [ ] Comparison, scalability, generalization and ablation pipelines run.
- [ ] Train, validation and test scenarios remain separated.
- [ ] Actual results and unfinished studies are clearly distinguished.
- [ ] All eleven pages, exports and failure states have been checked.
- [ ] Automated tests, visual checks and installation checks have recorded outcomes.
- [ ] Documentation, research report and jury preparation are available in French.

Deliver a concise French handover with working paths, architecture, setup, exact launch and shutdown commands, model training, experiment and comparison instructions, measured results, test evidence, unresolved limitations, pending computation and a suggested live demo. Demonstrate one episode, inspect one decision and its messages, replay the same step, then compare measured outcomes where available.

**Begin now.** Inspect the workspace, persist the roadmap and goal checklist, then implement, test and iterate until the acceptance gates are met or a genuine blocker remains.
