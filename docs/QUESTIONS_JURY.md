# Préparation à la soutenance

1. **Quelle question testez-vous ?** La coordination locale par messages permet-elle de contenir des incidents en maintenant les services, y compris hors distribution ?
2. **Pourquoi un simulateur ?** Il donne un état caché contrôlé, des décisions répétables et des comparaisons appariées.
3. **Que signifie mouvement latéral ici ?** Une propagation abstraite entre sommets voisins sur un graphe fictif.
4. **Pourquoi un agent par zone ?** Pour limiter la visibilité locale et partager les calculs de décision.
5. **Pourquoi un Dec-POMDP ?** Les actions sont distribuées, la perception est partielle et le gain est commun.
6. **Quelle est la différence entre alerte et compromission ?** Une alerte est un signal bruité. La compromission est un état caché.
7. **Quels sont les choix possibles ?** Attendre ou cibler un hôte avec une des cinq actions de défense.
8. **Pourquoi un masque ?** Pour donner une probabilité nulle aux actions impossibles selon les seules informations observables.
9. **Pourquoi ne pas tout isoler ?** L’isolement coûte des points, dégrade la disponibilité et peut faire échouer l’épisode.
10. **Pourquoi PPO ?** Son objectif écrêté permet de contrôler les changements de politique sur des trajectoires récentes.
11. **Pourquoi MAPPO ?** Il adapte cette famille aux décisions coopératives et autorise un critique informé pendant l’entraînement.
12. **Pourquoi pas QMIX ?** Le sujet laisse le choix. MAPPO facilite la comparaison avec PPO et le passage du gradient par le canal.
13. **Comment fonctionne le critique ?** Il estime le retour à partir d’une représentation agrégée de l’état global.
14. **Le critique est-il requis en exploitation ?** Non. Le chemin predict utilise l’acteur et, si prévu, les messages.
15. **Quel rôle joue GAE ?** Il combine des erreurs temporelles à diverses profondeurs pour estimer l’avantage.
16. **Pourquoi distinguer terminaison et troncature ?** À la limite de temps la valeur de l’état suivant peut encore servir à la cible.
17. **Pourquoi partager les paramètres ?** L’encodeur réutilise la même règle de décision d’une zone à l’autre et accepte des tailles variables.
18. **Que contient le message ?** Une projection apprise de l’encodage local, sans vocabulaire fixé.
19. **Comment vérifier l’apprentissage du canal ?** Contrôler les gradients du récepteur vers l’émetteur et les variations des poids après optimisation.
20. **Pourquoi tester les messages nuls ?** Pour observer l’effet d’une suppression de contenu à paramètres constants.
21. **Pourquoi décaler les messages ?** Pour tester si la provenance précise apporte une information utile.
22. **Les messages sont-ils indispensables ?** Les intervalles des différences incluent zéro. Le bénéfice demeure incertain.
23. **Pourquoi une heuristique ?** Elle donne un repère simple et permet de détecter les politiques apprises faibles.
24. **Pourquoi l’imitation ?** Les premières politiques conservaient la disponibilité sans contenir les incidents. L’imitation fournit des exemples d’action avant PPO.
25. **L’imitation remplace-t-elle le RL ?** Une perte supervisée initialise les poids. Les mises à jour suivantes utilisent les trajectoires PPO.
26. **Comment assurez-vous l’équité ?** Même budget par zone, mêmes scénarios et même préparation dans chaque comparaison.
27. **Quel est le meilleur résultat moyen apparié ?** PPO centralisé avec 49 % de succès sur la série guidée. Les intervalles invitent à la prudence.
28. **Pourquoi seulement cinq valeurs indépendantes pour l’intervalle ?** Les 100 scénarios d’une graine partagent les mêmes paramètres appris.
29. **Qu’est-ce qu’un scénario inédit ?** Une dynamique ou une topologie exclue de l’entraînement et du réglage.
30. **Que signifie transfert ?** Appliquer des poids gelés à une taille différente sans optimisation supplémentaire.
31. **Le passage à l’échelle est-il démontré ?** L’exécution a été testée jusqu’à seize zones. La qualité de défense à grande échelle mérite des expériences supplémentaires.
32. **Comment vérifier un replay ?** Rejouer les décisions, recalculer les empreintes des états et les comparer à celles du journal.
33. **Quelle erreur de mesure avez-vous corrigée ?** L’addition de fractions binaires pouvait faire échouer le seuil exact de 95 %. Le comptage entier élimine ce biais.
34. **Quelle serait votre prochaine étude ?** Croiser imitation, taille, dimension du canal et densité initiale à budget plus long sur de nouvelles graines.
