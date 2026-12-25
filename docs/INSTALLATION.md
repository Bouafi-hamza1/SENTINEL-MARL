# Installation et contrôle

Windows 11, Python 3.12 x64, uv ou pip, Node 24 et npm. Ouvrir PowerShell dans le dossier contenant MASTER_PROMPT.md. Réserver plusieurs Go pour les bibliothèques. Internet sert à l’installation initiale. Aucun secret de service n'est requis.

```powershell
.\scripts\setup.ps1
.\scripts\test.ps1
.\scripts\start.ps1
Invoke-RestMethod http://127.0.0.1:8000/api/health
.\scripts\stop.ps1
```

Le serveur unique sert frontend/dist et /api. Le premier démarrage installe les exemples mesurés dans results/local. En cas de port occupé, utiliser `scripts/start.ps1 -Port 8100`. Si un autre serveur tourne déjà dans ce projet, arrêter d’abord celui-ci. Pour le développement, démarrer Uvicorn au premier plan avec `.env-local/Scripts/python.exe -m uvicorn backend.app.main:app` et lancer `npm run dev` dans frontend dans un second terminal. Le proxy Vite utilise 8000. L’API interactive est à /docs. Arrêt au premier plan par Ctrl+C.

Sur Linux, créer un environnement Python 3.12, installer requirements.txt, exécuter npm ci puis npm run build dans frontend. À la racine, lancer python -m uvicorn backend.app.main:app. Autre option avec Docker Desktop démarré, `docker compose up --build`, puis `docker compose down`. Le volume ./results conserve les données. Arrêter le serveur Windows avant de démarrer Docker pour éviter les conflits de port et d’écriture. L’image cible Linux x86-64 et utilise la distribution CPU de PyTorch. La composition est limitée à l’adresse locale.

Pour les tests navigateur, installer Chromium avec `npx playwright install chromium` dans frontend. Fixer SENTINEL_HOME à results/audit et SENTINEL_EXAMPLES à 1 avant de démarrer un serveur de test sur le port 8012. Dans frontend, exécuter `npm run e2e`. BASE_URL permet de changer l’adresse. Le test crée de vrais travaux. Ne pas viser un serveur partagé.

## Dépannage

- Serveur inaccessible — vérifier results/api.log et results/requests.log. Un processus lancé avant une mise à jour doit être redémarré.
- Erreur de mémoire — réduire la collecte, la taille des lots et les zones. Sur cette machine les essais utilisent PyTorch CPU. Pour CUDA il faut une distribution PyTorch compatible, hors configuration validée.
- Modèle absent — consulter results/local/ID/worker.log. Le premier checkpoint arrive après la première collecte optimisée. Les exports de poids sont réservés aux modèles locaux de confiance.
- Configuration SQL — schéma initial version 1. Les paramètres historiques sont des instantanés JSON. Sauvegarder ensemble base et répertoires une fois le serveur arrêté.
