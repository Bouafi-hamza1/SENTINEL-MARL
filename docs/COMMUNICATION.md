# Canal différentiable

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
