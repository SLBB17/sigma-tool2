# Sigma Tools

Base d'outils gratuite, modulaire, installable et utilisable hors ligne (HTML, CSS, JavaScript, sans serveur). Un bouton mène à Sigma Chat : https://sigma-chat2.onrender.com

## Structure

- `index.html` : page de présentation
- `app.html` : coque de l'application (ne change pas)
- `core/` : le noyau (thème, navigation, chargement des modules)
- `modules/` : un dossier par outil (mots de passe, texte, calculatrice, QR code, coffre) + `_template/`
- `scripts/build-modules.js` : génère la liste des modules et la version du cache
- `sw.js`, `manifest.webmanifest`, `icons/` : installation et hors ligne
- `exemples/` : un module d'exemple à importer (chrono)
- `MODULES.md` : **comment ajouter un module sans toucher au noyau**, par import dans l'application ou par le dépôt

## 1. Envoyer sur GitHub

1. Crée un dépôt (par exemple `sigma-tools`) sur github.com.
2. Envoie **le contenu** du dossier (`index.html` à la racine) : « uploading an existing file », ou en ligne de commande :

```
git init
git add .
git commit -m "Sigma Tools"
git branch -M main
git remote add origin https://github.com/TON-COMPTE/sigma-tools.git
git push -u origin main
```

## 2. Déployer sur Render

Sur render.com : **New +**, puis **Static Site**, ton dépôt.

- Build Command : `node scripts/build-modules.js`
- Publish Directory : `.`

(ou **New +**, puis **Blueprint**, qui lit `render.yaml`.)

## 3. Tester

1. Ouvre l'adresse, puis « Ouvrir Sigma Tools » : les cinq outils et l'onglet « ⚙ Modules » doivent apparaître.
2. Installation : bouton « Installer » (Chrome ou Edge, Android) ou Partager puis « Sur l'écran d'accueil » (iPhone).
3. Hors ligne : recharge une fois, coupe le wifi, rouvre l'application.

## 4. Ajouter ou mettre à jour

Ajoute un dossier dans `modules/` (voir `MODULES.md`) ou modifie un fichier, puis envoie sur GitHub. Render relance le build, qui met à jour la liste des modules et la version du cache : les appareils installés se mettent à jour tout seuls. Sans build (hébergement simple), lance `node scripts/build-modules.js` toi-même avant d'envoyer.
