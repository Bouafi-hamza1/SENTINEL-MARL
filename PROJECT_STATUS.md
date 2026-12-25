# État de livraison

Phase 11. Le client et le service local sont utilisables. Les études fournies sont des expériences à budget court. Les conclusions portent sur les configurations décrites dans les manifestes.

| Objectif | État | Éléments de contrôle |
|---|---|---|
| G01 | VERIFIED | API parallèle, masques, transitions, isolation, capteurs, empreintes de replay |
| G02 | VERIFIED | Tests de changement des paramètres, pertes et reprise déterministe, journaux de 4 checkpoints |
| G03 | VERIFIED | PPO factorisé et scénarios communs dans docs/paired |
| G04 | VERIFIED | Inférence locale sans critique et transfert vers 8 et 16 zones |
| G05 | VERIFIED | Test du gradient, canal nul, rotation des émetteurs, charge utile |
| G06 | TESTED | 2, 4, 8 et 16 zones, transfert et réentraînement. Le pic mémoire est celui du processus |
| G07 | TESTED | Profils, graphes et retards réservés. La résistance générale reste à démontrer |
| G08 | TESTED | 11 vues × 5 formats Chromium, captures dans docs/screenshots |
| G09 | VERIFIED | Commandes CLI, fichiers verrouillés, CSV et contrôle du seuil de 95 % |
| G10 | VERIFIED | Rapport français, références, diagrammes, guide et 34 questions de soutenance |

## Vérifications

- Python 3.12 CPU, 24 tests Pytest réussis. Un avertissement de dépréciation concerne le client httpx de Starlette.
- Deux tests Vitest réussis, TypeScript et compilation Vite validés. Des avertissements du bundler concernent les directives use client de certaines dépendances.
- Parcours Chromium de bout en bout avec apprentissage, restauration, prédiction, vérification, expérience et exports. Pause, reprise et annulation contrôlées via API.
- Installation depuis une archive Git propre sous Windows. Démarrage du serveur, lecture des huit exemples et arrêt contrôlés.
- La configuration research de 25 600 pas par modèle a été vérifiée en mode planification. Les quatre séries fournies emploient 1 024 pas. Voir docs/EXPERIMENTS.md et docs/LIMITATIONS.md.

## Évolutions scientifiques possibles

Étendre le budget et la densité des incidents sur de nouvelles graines. La disponibilité CUDA et le comportement en environnement distribué restent à mesurer. Les modèles restent destinés à une simulation locale.
- Docker Compose Linux amd64, image PyTorch CPU construite. API, chargement du modèle guidé et 24 tests réussis dans le conteneur après correction des exclusions Docker.
