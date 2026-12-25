# Avancement — phase 2 en cours

G01 en cours. Le simulateur PettingZoo et la politique heuristique fonctionnent. Cinq tests réussis avec Python 3.12 sous Windows via python -m pytest -q. La démo produit une trace agrégée, sans replay complet.

G02 à G10 restent à réaliser. Aucun modèle entraîné ni résultat scientifique disponible.

## Feuille de route
1. Compléter G01 avec configuration YAML, délais, historique et replay vérifié.
2. Ajouter la politique aléatoire puis PPO centralisé, MAPPO et communication apprise.
3. Brancher FastAPI, les workers et le tableau de bord React.
4. Évaluer les modèles, vérifier l’interface et documenter les expériences.
Phase 2 — 7 tests réussis, traces JSON vérifiables, profils et délais configurables.
Phases 3–5 — PPO, MAPPO et communication testés sur CPU. 12 tests, dont reprise déterministe, masques et gradients. Évaluation en attente.
Phase 6 — API, persistance SQLite, traces et export PDF testés. 13 tests réussis. Pilote en cours.
Phases 7–9 — 11 vues, 55 captures Chromium sans débordement global. Pilote complet de 1 285 épisodes. Évaluation complémentaire en cours.
Phase 9 — 7 365 épisodes sur quatre protocoles. 16 tests Python, 2 tests Vitest. Voir docs/paired et docs/validation.
