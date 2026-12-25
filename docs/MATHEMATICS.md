# Formalisation

Un MDP associe à un état global $s_t$ une transition $P(s_{t+1}|s_t,a_t)$ et un gain. Ici les décisions individuelles reposent sur des observations locales. Le modèle est un Dec-POMDP coopératif $(I,S,\{A_i\},P,r,\{O_i\},Z,\gamma)$. L’état markovien complet inclut horloge, capteurs différés et temporisations. Le critique n’en voit qu’une projection. Les acteurs sont réactifs, sans mémoire explicite.

Pour un épisode de durée $T$, $J(\theta)=\mathbb E[\sum_{t=0}^{T-1}\gamma^t r_t]$. Le gradient de politique estime $\mathbb E[\nabla_\theta\log\pi_\theta(a_t|o_t)\hat A_t]$. L’acteur modifie la loi des actions. Le critique approxime la valeur de la trajectoire future.

## Récompense

$$r_t=-\left(C_t+2K_t+D_t+0{,}5F_t+0{,}2A_t+0M_t\right).$$

C et K sont respectivement les parts compromises des machines ordinaires et critiques. D est la part déconnectée, F la part totale saine mais isolée. A divise le coût de l’équipe par $0{,}1n$. M divise les octets logiques par $128n(n-1)$. Un dénominateur nul est remplacé par un. Chaque terme est journalisé après pondération. Les coefficients viennent du vecteur weights. Le retour présenté est la somme non actualisée comptée une fois par équipe. La disponibilité sur l’épisode est calculée en hôtes-pas. Le seuil de succès se teste exactement par $20N_{disponible}\geq19N_{total}$.

## Avantage et optimisation

$$\delta_t=r_t+\gamma(1-d_t)V(s_{t+1})-V(s_t),\qquad
\hat A_t=\delta_t+\gamma\lambda(1-b_t)\hat A_{t+1}.$$

$d_t$ indique une terminaison véritable, $b_t$ une frontière d’épisode, troncature comprise. Le dernier état d’une troncature garde sa valeur. À la fin du lot, le résidu futur d’avantage est nul. La cible de valeur est $\hat A_t+V_{\rm ancien}(s_t)$. Seul l’avantage de l’acteur est ensuite normalisé.

$$\rho_t=\exp(\log\pi_\theta-\log\pi_{\rm ancienne}),\qquad
L=-\mathbb E[\min(\rho_t\hat A_t,\mathrm{clip}(\rho_t,1-\epsilon,1+\epsilon)\hat A_t)]
+c_v\mathbb E[(V_\phi-\hat V)^2]-c_H\mathbb E[H(\pi_\theta)].$$

PPO utilise le rapport joint factorisé. MAPPO utilise des rapports individuels moyennés pour la même récompense d’équipe. La différence de réduction fait partie des limites de la comparaison.
