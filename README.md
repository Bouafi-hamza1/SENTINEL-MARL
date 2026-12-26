# SENTINEL-MARL

**Hamza & Haitam · Défense autonome multi-agents sur un réseau d’entreprise simulé**

Une console locale pour entraîner, observer et comparer cinq méthodes de défense sur un graphe fictif. Les politiques prennent leurs décisions à partir de signaux imparfaits. Le simulateur conserve la vérité terrain pour mesurer les dommages et la continuité du service.

![Vue générale d’une exécution technique dans Chromium](docs/screenshots/dashboard.png)

[Rapport](docs/RAPPORT.md) · [Résultats](docs/RESULTS.md) · [Protocole](docs/EXPERIMENTS.md) · [55 captures](docs/screenshots/README.md) · [Guide de démonstration](docs/DEMO_GUIDE.md)

## Lancer sous Windows

Prérequis vérifiés avec Python 3.12, uv, Node 24 et PowerShell. Depuis la racine du dépôt, exécuter une fois la préparation puis le démarrage.

```powershell
.\scripts\setup.ps1
.\scripts\start.ps1
```

Ouvrir [la console locale](http://127.0.0.1:8000). L’application fonctionne sur CPU sans clé API. Pour quitter, terminer les travaux actifs puis lancer `.\scripts\stop.ps1`. Le script `.\scripts\test.ps1` vérifie le moteur et le client. Les instructions [d’installation](docs/INSTALLATION.md) couvrent aussi Docker Compose et le mode de développement.

## Simulation guidée pour débuter

Après le démarrage, ouvrir [la vue guidée](http://127.0.0.1:8000/simple.html). Le modèle MAPPO-COMM avec imitation contrôle deux services de trois machines. Cliquer sur Premier pas, puis sur État réel pour comparer les alertes et les compromissions. Les trois scénarios sont sélectionnés à des fins pédagogiques. Les critères de réussite restent ceux du projet. Le bouton Mode avancé donne accès aux expériences.

![Deux machines compromises et une seule alerte](docs/screenshots/guide.png)

## Première expérience

1. Aller dans **Réseau en direct**. Choisir quatre zones de cinq machines, un horizon de 32 pas et la graine 9000000.
2. Sélectionner **Poids · MAPPO-COMM + imitation**, créer l’épisode et avancer de quelques pas.
3. Ouvrir **Agents intelligents** puis **Communication** pour suivre les choix possibles et les messages des voisins.
4. Ouvrir **Comparaison**, choisir **Comparaison après imitation**, puis le scénario de référence. L’étude complète est consultable dès l’installation.
5. Exporter les résultats depuis **Rapports**. Lancer une étude rapide pour produire ses propres mesures.

## Résultats et périmètre

Quatre protocoles totalisent 7 365 épisodes d’évaluation. La dernière comparaison applique la même initialisation supervisée par imitation à PPO, MAPPO et MAPPO-COMM, puis 1 024 pas d’apprentissage par renforcement. Le succès cumule protection des services critiques, confinement final et disponibilité d’au moins 95 %.

| Méthode | Succès sur 100 scénarios communs |
|---|---:|
| PPO centralisé | 49,0 % |
| MAPPO avec communication | 42,0 % |
| Règles fixes | 38,0 % |
| MAPPO sans communication | 37,6 % |

Les politiques apprises sont moyennées sur cinq graines. Les différences appariées entre MAPPO-COMM et les deux autres modèles appris restent incertaines. La série sans imitation atteint 0 % de succès après ce budget court. La [discussion des limites](docs/LIMITATIONS.md) explique notamment le risque de favoriser l’inaction.

## Organisation

| Répertoire | Contenu |
|---|---|
| research | PettingZoo, NetworkX, PyTorch, entraînement et statistiques |
| backend | FastAPI, SQLAlchemy, SQLite, WebSocket et processus de calcul |
| frontend | React, TypeScript, React Flow et ECharts |
| configs | Paramètres d’entraînement et protocoles YAML |
| docs/models | Quatre checkpoints CPU reproductibles de la graine 7 |
| docs/{pilot,validation,imitation,paired} | Mesures brutes, moyennes et manifestes |
| results/local | Journaux et modèles produits sur ce poste, hors Git |

Consulter [l’architecture](docs/ARCHITECTURE.md), [le guide utilisateur](docs/USER_GUIDE.md), [les questions de soutenance](docs/QUESTIONS_JURY.md) et [l’état des validations](PROJECT_STATUS.md).

