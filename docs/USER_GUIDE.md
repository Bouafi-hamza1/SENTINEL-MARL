# Guide utilisateur

| Vue | Opération vérifiable |
|---|---|
| Vue d’ensemble | Lancer, suspendre, avancer d’un pas. Les cartes affichent l’état actuel. Une machine isolée peut rester compromise. |
| Réseau en direct | Choisir un modèle et créer un épisode. Cliquer sur un hôte pour le détail. La vue agent masque la vérité terrain et les autres zones sur la carte. |
| Agents intelligents | Sélectionner A1 à An. Lire la distribution ayant servi à la dernière décision et les signaux actualisés après cette décision. |
| Entraînement | Régler le budget et la graine. Cocher Imitation préalable pour la variante guidée. La reprise utilise l’architecture et les paramètres du checkpoint et demande un budget total supérieur. |
| Expériences | Choisir un profil, les tailles et les méthodes. Un modèle existant limite l’évaluation à ses propres poids. Les travaux passent dans une file séquentielle. |
| Comparaison | Choisir une étude, un scénario et une taille. Les références sans apprentissage sont communes aux graines. |
| Généralisation | Distinguer transfert sans adaptation et réentraînement. Voir aussi l’anneau et les perturbations des capteurs. |
| Communication | Utiliser MAPPO-COMM, avancer puis examiner vecteurs, poids et volume logique. |
| Historique et replay | Choisir un épisode enregistré, déplacer le curseur et vérifier la cohérence des états. |
| Rapports | Télécharger CSV, JSON ou PDF. Le bouton de chaque graphique fournit un PNG. |
| Paramètres | Régler les coefficients et le thème. Mémoriser les valeurs dans le navigateur. Créer un nouvel épisode pour les appliquer. |

Pour un épisode exécuté en direct, les décisions restent côté serveur. Le bouton Pas suivant avance exactement une fois. La vitesse règle la cadence d’affichage. Le changement vers une vue de recherche suspend la lecture. Le réseau principal conserve les 12 dernières sessions interactives en mémoire. Les autres restent rejouables à partir des traces. Les identifiants pilot, validation, imitation et paired représentent les quatre protocoles préenregistrés.
