# SENTINEL-MARL
**Hamza & Haitam** · Défense coopérative sur un réseau fictif

Première version du simulateur. Quatre agents défendent chacun cinq machines sur un graphe en chaîne. Chaque zone comprend une ressource critique. La démo exécute 100 étapes avec une graine fixe (42) et une politique à règles fixes. Aucune connexion à un réseau réel.

## Démarrage sous Windows avec Python 3.12

```powershell
python -m venv .venv
.venv\Scripts\python.exe -m pip install -r requirements.txt
.venv\Scripts\python.exe -m pytest -q
.venv\Scripts\python.exe -m research.demo
```

La sortie CSV contient le temps, le nombre de machines compromises, le nombre de machines isolées et la récompense commune. Une machine compromise peut être isolée. La récompense pénalise la fraction compromise, la fraction critique compromise, les indisponibilités, les isolements inutiles et le coût moyen des interventions. Les ressources critiques ont donc un poids supplémentaire.

Chaque agent observe les alertes bruitées, l’isolement, la restauration et la criticité de ses machines. L’action 0 attend. Les cinq blocs suivants ciblent successivement chaque hôte pour surveiller, inspecter, isoler, restaurer ou reconnecter. Une restauration dure deux étapes. Le simulateur applique les décisions avant une propagation synchrone limitée à une arête par étape.

Voir [l’avancement](PROJECT_STATUS.md) et le [cahier des charges](MASTER_PROMPT.md).
