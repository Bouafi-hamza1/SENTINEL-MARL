# Modèle de simulation

Le graphe fictif contient n zones consécutives de h hôtes, en chaîne ou en anneau. En Python, edges remplace les connexions et critical définit les indices critiques. Par défaut le dernier hôte de chaque zone est critique. Un incident initial uniforme peut déjà concerner un service critique. Ce cas compte comme échec même si la restauration est immédiate.

Au pas t, les actions simultanées sont validées avant toute mutation. WAIT vaut 0. L’entier 1 + k h + j cible l’hôte local j, numéroté à partir de zéro. Les coûts de surveillance, inspection, isolement, restauration et reconnexion valent respectivement 0,01, 0,03, 0,05, 0,10 et 0,02. Une restauration occupe deux pas. Seul un hôte isolé et libre peut être restauré ou reconnecté.

Les sources sont figées avant les tirages par arête. Un voisin disponible peut changer d’état avec une probabilité initiale de 0,12. Le profil lent multiplie ce taux par 0,5. Le profil intermittent le triple pendant deux pas sur six, puis le suspend. Le profil persistent augmente le taux de 50 %. Le profil cluster ajoute un foyer initial. Les capteurs détectent normalement une compromission avec probabilité 0,7. Surveiller porte ce taux à 0,9 et inspecter à 1 pour le pas. Les fausses alertes ont une probabilité de 0,04 par défaut. Une file simule le retard.

L’état du critique décrit compromission, isolement, temps restant et criticité. L’observation de l’acteur donne alerte, isolement, restauration en cours et criticité. La remise à zéro efface les alertes. Le masque n’utilise aucune vérité cachée. La troncature intervient à l’horizon, y compris après confinement, pour mesurer le rétablissement. Le replay conserve chaque état complet, ses alertes et les actions. La vérification rejoue ces actions sur la même graine et compare chaque empreinte. Les latences sont exclues des empreintes.

## Jouer dans la vue simplifiée

Ouvre /simple.html. Changer de mode ou de scénario recommence la partie. En automatique, utilise Premier pas ou Lecture auto. En manuel, tu diriges les deux services. En coopératif, tu gères les Bureaux et le modèle pilote la Finance. Clique sur une machine pour préparer une action, puis sur Valider le tour. Un service sans ordre attend. Précédent permet de relire les décisions sans modifier les tours joués.

En Humain vs IA, deux réseaux partent de la même graine. Tu diriges les deux services avec leurs alertes visibles. Le modèle conserve ses observations locales et ses messages. Les trajectoires peuvent diverger dès la première action. Le bilan compare les décisions et accorde un point pour chacun des trois objectifs suivants.

- Aucun serveur compromis pendant la partie.
- Aucune machine compromise au dernier tour.
- Disponibilité moyenne d’au moins 95 %.

En cas d’égalité, le plus petit nombre de machines encore compromises l’emporte, puis la meilleure disponibilité moyenne. Si ces valeurs sont identiques, le duel est nul. Le résultat d’une partie ne mesure pas la performance générale du modèle.
