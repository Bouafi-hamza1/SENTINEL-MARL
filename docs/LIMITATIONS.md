# Limites et validité

- Les incidents sont des transitions stochastiques. Un résultat sur ce graphe ne valide aucun déploiement sur un réseau réel.
- Les capteurs, coûts et fenêtres sont stylisés. L’horizon 32 et le seuil de 95 % amplifient l’effet de quelques pas d’indisponibilité. Une ressource critique initialement touchée exclut le succès.
- Les cinq graines décrivent la variabilité d’apprentissage sur les mêmes scénarios. La taille effective pour la comparaison par graine est cinq. Les études successives utilisent des scénarios distincts. Une attribution causale du gain à l’imitation demanderait une comparaison avec et sans imitation sur le même jeu entièrement réservé.
- L’agrégation moyenne perd l’identité fine des machines. Les acteurs réactifs ne disposent pas d’un historique récurrent. Le critique ne reçoit pas la file des alertes différées.
- L’importance des messages reste incertaine. Un vecteur nul peut déplacer la distribution des entrées de l’acteur. La permutation testée est une rotation déterministe. Les poids d’attention ne sont pas une explication causale.
- Le nombre initial d’incidents reste en général fixe. La part compromise peut donc baisser mécaniquement quand le réseau grandit. Valider aussi à densité constante. Le calcul des messages emploie une matrice dense et le volume comptabilisé exclut les en-têtes.
- Les 1 024 pas ne démontrent aucune convergence. La grande configuration research reste disponible séparément. À 176 pas par seconde, 1 920 000 pas représentent environ trois heures pour le seul apprentissage, avant évaluation. Le débit du grand modèle dépend du matériel.
- La console est monoposte et locale. Les services ne comportent ni gestion d’accès multi-utilisateur ni déploiement de production. Les notifications WS signalent les changements et les clients relisent les mesures via HTTP. Les exports PDF sont des synthèses. Les données détaillées restent dans CSV et JSON.
- Les vérifications portent sur Windows et Chromium. CUDA et le lancement complet de Docker restent à valider. Le fichier Compose a été contrôlé statiquement.
