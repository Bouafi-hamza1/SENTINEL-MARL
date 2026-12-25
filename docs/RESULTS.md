# Résultats mesurés sur CPU

Les quatre séries comportent 7 365 évaluations, ablations et références comprises. Le comptage concerne les épisodes simulés, sans compter les trajectoires d’entraînement. La somme des lignes des quatre CSV peut être vérifiée avec `python -m research.evaluation.audit` sur une copie des données. Ce programme régénère les agrégats.

| Série | Conditions | Épisodes | Données |
|---|---:|---:|---|
| Pilote | 69 | 1 285 | [Mesures](pilot/raw.csv) · [Synthèse](pilot/summary.json) |
| Sans imitation | 7 | 2 700 | [Mesures](validation/raw.csv) · [Synthèse](validation/summary.json) |
| Transfert après imitation | 11 | 780 | [Mesures](imitation/raw.csv) · [Synthèse](imitation/summary.json) |
| Comparaison appariée avec imitation | 6 | 2 600 | [Mesures](paired/raw.csv) · [Synthèse](paired/summary.json) |

## Comparaison principale après imitation

Chaque politique apprise a bénéficié du même budget de démonstrations et de 1 024 pas de renforcement, sur cinq graines. Chaque checkpoint est évalué sur les mêmes 100 scénarios de 32 pas. Les règles fixes sont évaluées une fois par scénario. Les ablations conservent les poids.

| Politique | Épisodes | Succès | Retour | Disponibilité | Part compromise |
|---|---:|---:|---:|---:|---:|
| Règles fixes | 100 | 38 % | −5,46 | 94,85 % | 1,83 % |
| PPO centralisé | 500 | 49 % | −5,02 | 95,45 % | 1,99 % |
| MAPPO | 500 | 37,6 % | −5,56 | 94,76 % | 2,04 % |
| MAPPO-COMM | 500 | 42 % | −5,36 | 95,00 % | 1,98 % |
| Canal mis à zéro | 500 | 32,8 % | −5,57 | 94,45 % | 1,93 % |
| Messages décalés | 500 | 41,4 % | −5,37 | 94,95 % | 1,95 % |

![Taux de réussite mesurés](paired/success.svg)

[Différences par paire](paired/contrasts.csv) · Pour reproduire la figure et les intervalles, exécuter `python -m research.evaluation.figure` à la racine du dépôt.

Chaque différence ci-dessous est calculée par graine puis agrégée sur cinq paires. Intervalles bilatéraux de Student à 95 %, quatre degrés de liberté, en points de pourcentage. Ces intervalles conditionnent sur les scénarios choisis.

| MAPPO-COMM moins… | Écart | Intervalle |
|---|---:|---:|
| PPO | −7,0 | [−19,04 ; +5,04] |
| MAPPO | +4,4 | [−6,86 ; +15,66] |
| Canal à zéro | +9,2 | [−1,60 ; +20,00] |
| Messages décalés | +0,6 | [−1,07 ; +2,27] |

Les écarts observés sont compatibles avec zéro. Le canal influence des décisions. Sa valeur informative reste à établir, surtout face au faible effet du décalage des messages.

## Autres études

Sans imitation sur 100 autres scénarios, les trois modèles appris obtiennent 0 % de succès. Les règles fixes atteignent 42 %. La disponibilité de 100 % pour les deux modèles décentralisés coexiste avec environ 24 % de machines compromises. La disponibilité seule ne mesure donc pas la défense.

Dans l’étude exploratoire guidée, le succès de MAPPO-COMM atteint 61 % à quatre zones, 62 % en transfert vers huit, 63 % après réentraînement à huit, 43 % en profil intermittent et 54 % en anneau. Les règles atteignent respectivement 60 %, 70 % en transfert, 35 % en intermittent et 55 % en anneau. L’étude utilise 20 scénarios. Les niveaux ne sont pas directement comparables avec les autres séries.

Dans le pilote, les charges de messages de MAPPO-COMM aux tailles 2, 4, 8 et 16 valent 128, 384, 896 et 1 920 octets par pas. À quatre zones, les dimensions 4, 8, 16 et 32 donnent respectivement 96, 192, 384 et 768 octets. Le p95 de décision moyen passe de 0,46 ms à quatre zones à 3,18 ms en transfert à seize sur ce poste. Les temps dépendent de la charge concurrente. Le pic mémoire concerne tout le processus depuis son démarrage.

## Contrôle du seuil

Certaines sommes flottantes représentaient 95 % comme 0,9499999999999998. L’audit calcule le nombre entier d’hôtes-pas disponibles et rétablit le seuil inclusif. Les listes threshold.json documentent les lignes initialement classées à zéro, avec en-tête en ligne 1. Trois corrections concernent validation, neuf imitation et 51 paired. Aucun poids, état ou retour n’a changé. Les journaux historiques d’entraînement restent bruts.
