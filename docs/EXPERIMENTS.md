# Protocole reproductible

Placer le terminal à la racine et activer le Python du projet. Les commandes suivantes fonctionnent sans navigateur.

```powershell
$python = ".env-local/Scripts/python.exe"
& $python -m research.training.train_ppo --config configs/training/quick_ppo.yaml
& $python -m research.training.train_mappo --config configs/training/quick_mappo.yaml
& $python -m research.training.train_mappo --config configs/training/quick_comm.yaml
& $python -m research.evaluation.benchmark --config configs/evaluation/quick.yaml
& $python -m research.evaluation.benchmark --config configs/evaluation/research.yaml --dry-run
```

Pour reproduire une série, remplacer quick.yaml dans la quatrième commande par pilot.yaml, validation.yaml, imitation.yaml ou paired.yaml. Un nouveau dossier results/IDENTIFIANT contient les données. Le manifeste associe configuration, date Unix UTC, plateforme, versions et révision Git. Les premiers manifestes pointent sur le HEAD au lancement, certains changements étaient encore locaux. Les mesures brutes livrées font foi. Les fichiers JSON de configuration des checkpoints sont aussi des entrées YAML acceptables. Pour reprendre un entraînement, augmenter steps dans une copie de la configuration puis ajouter --resume suivi du chemin vers latest.pt.

| Série | Scénarios | But |
|---|---|---|
| pilot | 6 000 000 à 6 000 004, validation séparée à partir de 5 000 000 | 69 conditions A à F. Transfert, réentraînement, ablations, dimensions, bruit et topologie |
| validation | 7 000 000 à 7 000 099 | Contrôle indépendant après entraînement court depuis zéro |
| imitation | 8 000 000 à 8 000 019 | Étude exploratoire de l’initialisation par imitation, transfert et profils inédits |
| paired | 9 000 000 à 9 000 099 | Comparaison appariée après le même préentraînement pour les trois architectures |

Les cinq graines sont 7, 11, 17, 23 et 31. Les états initiaux et les tirages par arête sont communs pour une topologie et un scénario donnés. Les modèles emploient le même nombre d’interventions autorisées et de pas. Les références fixes sont exécutées une seule fois par scénario. Les graines de simulation d’entraînement commencent à 100 000 fois la graine du modèle, celles d’imitation à 90 000 000 plus dix fois la graine. Les profils inédits restent exclus de l’entraînement. La dernière mise à jour est retenue sans sélection sur les scores.

Les fichiers raw.csv conservent une ligne par épisode. summary.json regroupe chaque mesure par graine puis calcule une moyenne, un écart type et une demi-largeur de Student à 95 %. Les scénarios communs ne sont pas 500 entraînements indépendants. Les intervalles n’incluent pas l’incertitude associée à un changement de population de scénarios. La durée de confinement est conditionnelle au confinement réalisé. Le taux censored indique les absences de confinement. Les fausses isolations sont rapportées aux décisions d’isolement et absentes lorsqu’il n’y a aucun isolement.

Le profil research est une extension de calcul. Pour le lancer volontairement, retirer --dry-run après examen des ressources. Il entraîne 75 modèles à 25 600 pas, avec une largeur de 128 et 100 épisodes d’évaluation par graine. Il n’est pas utilisé comme source des tableaux fournis.
