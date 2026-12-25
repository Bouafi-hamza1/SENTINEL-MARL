# De la collecte à l’exécution

```mermaid
flowchart LR
 E[Environnement] --> O[Observations locales]
 O --> A[Acteur partagé]
 A --> E
 E --> V[Critique central]
 A --> B[Lot de trajectoires]
 V --> B
 B --> G[GAE]
 G --> P[Objectif PPO]
 P --> A
 P --> V
```

Le tenseur d’observation a pour axes temps, zones, hôtes et quatre signaux. L’encodeur partagé applique deux couches tanh à chaque hôte. Le contexte de zone est la moyenne des encodages. PPO ajoute la moyenne globale des zones observables. MAPPO utilise uniquement le contexte local. MAPPO-COMM le complète par les messages reçus. Le score d’attente résulte de la moyenne de la première sortie. Les autres sorties produisent les cinq familles de choix ciblés. Un masque exclut les actions impossibles.

Le critique évalue la moyenne des représentations des hôtes à partir d’informations privilégiées, sans transmettre son résultat à l’acteur en évaluation. Le partage des poids permet de faire varier le nombre d’hôtes et de zones. Il ne garantit aucune conservation des performances. Avec largeur 32, dimension 16 et agrégation moyenne, les modèles complets contiennent 5 767 paramètres pour PPO, 4 743 pour MAPPO et 5 783 pour MAPPO-COMM.

L’étude appariée utilise Adam à 0,0003, gamma 0,99, lambda 0,95, écrêtage 0,2, coefficient de valeur 0,5, entropie 0,01 et norme maximale du gradient 0,5. Huit lots de 128 pas chacun, trois passes et des mini-lots de 64 pas forment 1 024 pas. Le tirage de mini-lots conserve les équipes entières. Les profils normal et lent alternent. En évaluation, le choix est déterministe par maximum. À une frontière de collecte, un nouvel épisode commence. Préférer des horizons divisant la collecte pour les séries comparables.

L’option imitation génère huit trajectoires de 32 pas sur des graines distinctes avec le défenseur à règles. Pendant 40 passes de huit mini-lots, Adam à 0,005 réduit la log-vraisemblance négative des actions observées. Un optimiseur neuf assure ensuite l’apprentissage par renforcement. Aucune règle de décision n’intervient pendant l’inférence du modèle guidé.
