# TalcoAwake
PWA anti-endormissement : appuie sur le bouton avant la fin de la barre, sinon bips en crescendo, puis sirène d'alerte + vibration + notification.

## Fonctions
- **Heure** toujours affichée en haut de l'écran (secondes, 12 h/24 h et date en option).
- **Alarme** : heure et minute, sonnerie au choix (sirène de bombe, bips, cloche, klaxon), une fois, chaque jour ou lundi-vendredi, avec report.
- **Délai entre deux appuis** : de 1 s à 60 s ou de 1 min à 60 min.
- **Sons en crescendo** : bips d'avertissement, bips d'alarme, puis sirène type alerte aérienne après quelques secondes (réglable).
- **Notifications** : alerte plein écran, notification système avec boutons, messages dans l'app.
- **Hors connexion** : tous les fichiers (images de démarrage comprises) sont téléchargés à l'installation de la PWA.

## Notes
- Mise à jour : changer `v` dans `js/files.js` (ex. `talcoawake-v5`).
- Une alarme à heure précise sonne tant que l'app reste ouverte (écran allumé grâce à l'option « Garder l'écran allumé »). Un navigateur peut suspendre une page quand le téléphone est verrouillé.
- Sans serveur, `index.html` s'ouvre aussi directement en hors-connexion (sans installation PWA).

## Déploiement GitHub Pages
1. Dépose tout le contenu du dossier à la racine d'un dépôt GitHub (branche `main`), y compris `.github/workflows/pages.yml`.
2. Réglages du dépôt > Pages > Source : **GitHub Actions**.
3. Après le push, l'action publie le site en https ; ouvre l'adresse sur ton téléphone et installe l'app (Partager > Sur l'écran d'accueil).
