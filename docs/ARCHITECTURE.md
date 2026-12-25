# Architecture d’exécution

Le client React TypeScript gère les paramètres, la session et la visualisation. Les données proviennent du service FastAPI via REST. Les notifications WebSocket /api/live transportent des révisions légères, numérotées et datées. Les mesures sont relues par identifiant. Les commandes d’avancement renvoient l’état directement. En cas de déconnexion, le client réouvre la liaison et relit le registre. L’API utilise une instance unique de serveur.

```mermaid
flowchart LR
 UI[React et React Flow] <-->|HTTP et WS| API[FastAPI]
 API --> DB[(SQLite)]
 API --> Manager[Ordonnanceur]
 Manager --> W[Processus Python]
 W --> Lib[Modules research]
 CLI --> Lib
 API --> Lib
 Lib --> FS[CSV, JSONL et poids]
```

```mermaid
classDiagram
 Episode *-- CyberEnv
 Episode --> Policy
 CyberEnv --|> ParallelEnv
 Policy --|> Module
 class Episode {
   decide()
   advance()
   snapshot()
 }
 class CyberEnv {
   reset()
   observe()
   step()
   state()
 }
 class Policy {
   forward()
   assess()
   predict()
 }
```

```mermaid
sequenceDiagram
 participant Vue
 participant API
 participant Episode
 participant Acteur
 Vue->>API: POST simulations
 API->>Episode: reset(seed)
 API-->>Vue: état initial et id
 Vue->>API: POST simulations/id/step
 API->>Episode: advance
 Episode->>Acteur: observations, masques et liens
 Acteur-->>Episode: choix et probabilités
 Episode->>Episode: transitions synchrones
 Episode-->>API: état et récompense
 API->>API: ajouter au journal
 API-->>Vue: pas suivant
```

La table runs contient les métadonnées. Les entités dépendantes ci-dessous sont des fichiers associés par répertoire. La reprise sauvegarde les tenseurs et l’optimiseur dans un fichier temporaire renommé atomiquement. Un seul travail actif limite les conflits. La pause s’applique au prochain point de contrôle.

```mermaid
erDiagram
 RUNS ||--o{ FRAME : frames_jsonl
 RUNS ||--o{ METRIC : metrics_jsonl
 RUNS ||--o| CHECKPOINT : latest_pt
 RUNS ||--o{ EVALUATION : raw_csv
 RUNS {
 string id PK
 string kind
 string config
 string status
 float stamp
 string detail
 }
 FRAME { int t
 string hash }
 METRIC { int step
 float reward }
 CHECKPOINT { int version }
 EVALUATION { int seed
 int scenario }
```
