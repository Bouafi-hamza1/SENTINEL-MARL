# SENTINEL-MARL
## Défense cyber autonome par apprentissage par renforcement multi-agents sur un réseau d’entreprise

**Hamza et Haitam · Sujet 1 · Rapport expérimental**

### Résumé

Nous étudions une équipe de défenseurs qui ne voient que leur zone et, selon la variante, les messages des voisins. Notre simulateur mesure simultanément la compromission et l’interruption de service. Les premières politiques maintiennent les machines en ligne sans éliminer la menace. Une seconde série initialise les trois architectures par imitation avant leur optimisation. Sur 100 scénarios appariés et cinq graines, PPO centralisé atteint 49 % de succès, MAPPO avec messages 42 % et MAPPO sans messages 37,6 %. Les intervalles des différences entre politiques restent larges. La contribution principale est un protocole reproductible qui isole les effets du partage d’information et mesure le coût de la coordination.

![Console et état d’un épisode d’essai](screenshots/dashboard.png)

## 1. Introduction

Une décision d’isolement protège potentiellement les voisins tout en retirant un service aux utilisateurs. La récompense et les indicateurs doivent rendre ce compromis visible. Nous étudions des décisions discrètes dans un système abstrait à horizon fini. Aucune opération n’est appliquée à une infrastructure réelle.

## 2. Problématique et hypothèses

Un défenseur central peut exploiter les signaux de toutes les zones. Une organisation locale limite les données nécessaires à chaque décision. Nous posons trois questions. Les messages compensent-ils la perte de contexte global ? Les mêmes poids restent-ils utilisables sur un graphe agrandi ? Que devient la défense si la dynamique des incidents ou les observations changent ?

Un succès exige simultanément l’absence de service critique compromis pendant toute la trajectoire, l’absence de compromission résiduelle et au moins 95 % d’hôtes-pas disponibles. Le critère est plus exigeant qu’un bon retour moyen. Un seul dommage critique peut faire échouer un épisode par ailleurs bien contenu.

## 3. État de l’art

Les travaux de Schulman et coll. sur GAE et PPO proposent des estimateurs d’avantage et une optimisation proximale. Yu et coll. étudient PPO dans des jeux coopératifs. Nous retenons une exécution décentralisée avec un estimateur de valeur commun. QMIX, étudié par Rashid et coll., représente une autre voie en décomposant la valeur d’équipe sous une contrainte de monotonie.

Les travaux de Sukhbaatar et coll. et de Foerster et coll. motivent une communication apprise. Nous utilisons des vecteurs continus et un graphe restreint aux voisins. Un test de gradient vérifie que le réseau peut apprendre ce canal. Une étude d’ablation distincte mesure son utilité empirique. Voir la [bibliographie commentée](REFERENCES.md).

## 4. Fondements mathématiques


Un MDP associe à un état global $s_t$ une transition $P(s_{t+1}|s_t,a_t)$ et un gain. Ici les décisions individuelles reposent sur des observations locales. Le modèle est un Dec-POMDP coopératif $(I,S,\{A_i\},P,r,\{O_i\},Z,\gamma)$. L’état markovien complet inclut horloge, capteurs différés et temporisations. Le critique n’en voit qu’une projection. Les acteurs sont réactifs, sans mémoire explicite.

Pour un épisode de durée $T$, $J(\theta)=\mathbb E[\sum_{t=0}^{T-1}\gamma^t r_t]$. Le gradient de politique estime $\mathbb E[\nabla_\theta\log\pi_\theta(a_t|o_t)\hat A_t]$. L’acteur modifie la loi des actions. Le critique approxime la valeur de la trajectoire future.

### Récompense

$$r_t=-\left(C_t+2K_t+D_t+0{,}5F_t+0{,}2A_t+0M_t\right).$$

C et K sont respectivement les parts compromises des machines ordinaires et critiques. D est la part déconnectée, F la part totale saine mais isolée. A divise le coût de l’équipe par $0{,}1n$. M divise les octets logiques par $128n(n-1)$. Un dénominateur nul est remplacé par un. Chaque terme est journalisé après pondération. Les coefficients viennent du vecteur weights. Le retour présenté est la somme non actualisée comptée une fois par équipe. La disponibilité sur l’épisode est calculée en hôtes-pas. Le seuil de succès se teste exactement par $20N_{disponible}\geq19N_{total}$.

### Avantage et optimisation

$$\delta_t=r_t+\gamma(1-d_t)V(s_{t+1})-V(s_t),\qquad
\hat A_t=\delta_t+\gamma\lambda(1-b_t)\hat A_{t+1}.$$

$d_t$ indique une terminaison véritable, $b_t$ une frontière d’épisode, troncature comprise. Le dernier état d’une troncature garde sa valeur. À la fin du lot, le résidu futur d’avantage est nul. La cible de valeur est $\hat A_t+V_{\rm ancien}(s_t)$. Seul l’avantage de l’acteur est ensuite normalisé.

$$\rho_t=\exp(\log\pi_\theta-\log\pi_{\rm ancienne}),\qquad
L=-\mathbb E[\min(\rho_t\hat A_t,\mathrm{clip}(\rho_t,1-\epsilon,1+\epsilon)\hat A_t)]
+c_v\mathbb E[(V_\phi-\hat V)^2]-c_H\mathbb E[H(\pi_\theta)].$$

PPO utilise le rapport joint factorisé. MAPPO utilise des rapports individuels moyennés pour la même récompense d’équipe. La différence de réduction fait partie des limites de la comparaison.

## 5. Conception de l’environnement

La configuration principale comporte quatre zones de cinq hôtes et un actif critique par zone. Le graphe est une chaîne. L’anneau est réservé au transfert topologique. Chaque hôte peut être compromis tout en étant isolé. Le simulateur conserve les deux propriétés séparément. Les transitions synchrones empêchent une cascade artificielle causée par l’ordre de parcours des sommets.

Chaque action cible un hôte local ou laisse la situation inchangée. L’observation comporte une alerte bruitée, l’isolement, la restauration et la criticité. Une inspection peut accroître temporairement la fiabilité d’un signal. Une restauration nécessite un isolement préalable. La spécification des capteurs et des coûts figure dans [Simulation](SIMULATION.md).

## 6. Architecture logicielle

Le noyau scientifique est utilisable en ligne de commande et par le service FastAPI. Une base SQLite indexe les configurations et les travaux. Chaque simulation possède un journal ordonné. Les calculs longs sont isolés dans un processus de travail. La console React reçoit les mises à jour, propose des contrôles de lecture et distingue le point de vue local de la vue de recherche. La [description technique](ARCHITECTURE.md) détaille les flux et les classes.

## 7. Implémentation des politiques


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

## 8. Communication


$$h_i=\mathrm{moyenne}_j f_\theta(o_{ij}),\quad m_i=\tanh(W h_i+b),\quad c_i=\sum_{j\in N(i)}\alpha_{ij}m_j.$$

Les voisins sont les zones liées par au moins une arête externe. La diagonale est nulle. En moyenne simple, chaque poids vaut l’inverse du degré. En attention, un produit scalaire entre requête et message, divisé par la racine de la dimension, est normalisé par softmax masqué. Un agent sans voisin reçoit zéro. La politique locale consomme son propre encodage et le contexte reçu.

```mermaid
flowchart LR
 A[Signaux de la zone A] --> MA[Message A]
 MA --> B[Agrégation en B]
 B --> AB[Acteur B]
 AB -. gradient .-> MA
```

Les messages sont recalculés lors de la mise à jour. La dérivée de la perte du récepteur traverse les poids de voisinage, le vecteur et la couche de l’émetteur. Le test test_messages vérifie une dérivée non nulle pour un voisin et nulle pour un non-voisin. Les sorties du canal ne représentent pas des phrases.

Le débit estimé à chaque décision vaut quatre octets par flottant multipliés par la dimension et le nombre de liens orientés. En chaîne à quatre agents et dimension 16, on obtient 384 octets. La variante zero conserve la forme des tenseurs et remplace leur contenu par zéro. La variante shuffle réalise une rotation circulaire des émetteurs. La charge affichée reste celle du canal alloué. Mesurer l’absence physique du canal avec MAPPO sans messages. Le graphe est local, mais la matrice du calcul actuel reste dense en mémoire.

## 9. Protocole

Nous procédons en quatre séries indépendantes de scénarios. La première explore le passage à l’échelle, le bruit, les dimensions et les changements de distribution. La deuxième vérifie le comportement sans imitation sur 100 scénarios. La troisième introduit l’imitation et évalue le transfert de la politique guidée. La quatrième compare toutes les architectures apprises à préparation identique sur 100 autres scénarios. Les deux dernières séries sont des extensions exploratoires introduites après observation des premiers échecs.

Pour un indicateur, nous calculons sa moyenne sur les épisodes de chaque graine. La moyenne et l’écart type des cinq moyennes fournissent l’estimation inter-graines. L’intervalle utilise le quantile 2,776 à quatre degrés de liberté. Les contrastes emploient les différences prises deux à deux par graine. Les [commandes et graines](EXPERIMENTS.md) permettent la reproduction.

## 10. Résultats et discussion

Les [tableaux détaillés et données sources](RESULTS.md) couvrent 7 365 épisodes d’évaluation. Sans imitation, le succès reste nul pour les politiques apprises après 1 024 pas. MAPPO et MAPPO-COMM maintiennent 100 % de disponibilité malgré une part moyenne compromise de 24,03 %. La pénalité de service et le délai avant le bénéfice d’une restauration peuvent favoriser l’inaction. Cette explication est une hypothèse à tester en modifiant les coûts sur de nouvelles graines.

![Comparaison appariée sur 100 scénarios](paired/success.svg)

| Variante après imitation | Taux de succès | Retour moyen | Part compromise |
|---|---:|---:|---:|
| Défense à règles | 38 % | −5,46 | 1,83 % |
| PPO | 49 % | −5,02 | 1,99 % |
| MAPPO | 37,6 % | −5,56 | 2,04 % |
| MAPPO-COMM | 42 % | −5,36 | 1,98 % |
| Canal nul | 32,8 % | −5,57 | 1,93 % |
| Émetteurs décalés | 41,4 % | −5,37 | 1,95 % |

L’écart de MAPPO-COMM face à PPO est de −7 points, avec un intervalle de −19,04 à +5,04 points. Le gain face à MAPPO est de 4,4 points, de −6,86 à +15,66. La mise à zéro affiche un recul moyen de 9,2 points alors que la rotation change peu le succès. Le canal peut ainsi servir de contexte général. Il serait prématuré d’en déduire que le récepteur utilise correctement l’identité de chaque voisin.

Le transfert guidé de quatre à huit zones atteint 62 % sur les 20 scénarios exploratoires, contre 63 % avec réentraînement. Le profil intermittent ramène cette mesure à 43 %. La charge de communication en chaîne croît de 128 à 1 920 octets par pas entre deux et seize agents. La taille logique des messages croît linéairement avec les arêtes, tandis que l’implémentation actuelle matérialise une matrice dense.

## 11. Limites et perspectives

Les horizons courts privilégient les effets immédiats. Les profils sont simplifiés et la densité d’incidents initiaux diminue avec la taille. Les règles servant à initialiser le modèle lui transmettent leurs biais. Les scénarios partagés entre graines réduisent le bruit des contrastes, mais ils restreignent l’interprétation des intervalles. Voir [Limites](LIMITATIONS.md).

Une suite pertinente consisterait à réserver de nouvelles distributions, croiser imitation et entraînement depuis zéro sur des scénarios identiques et évaluer un canal économe à densité d’incidents constante. Une représentation temporelle pourrait exploiter les retards de capteurs. Le grand budget reste séparé des résultats présentés.

## Conclusion

L’exécution décentralisée fonctionne à plusieurs tailles et l’apprentissage des messages est vérifiable. PPO centralisé conserve le meilleur succès moyen dans la comparaison guidée. La variabilité observée ne permet pas de conclure à une supériorité générale. Le protocole rend surtout visible un échec important pour la conception d’une défense autonome, la conservation des services peut masquer une propagation non maîtrisée.

## Bibliographie et annexes

[Références](REFERENCES.md) · [Schémas](ARCHITECTURE.md) · [Protocole](EXPERIMENTS.md) · [Résultats](RESULTS.md) · [Captures](screenshots/README.md) · [Questions du jury](QUESTIONS_JURY.md)
