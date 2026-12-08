# Écrire un module Sigma Tools

Sigma Tools est une **base** : le noyau (`core/`, `app.html`, `sw.js`) n'a jamais besoin d'être modifié. Chaque outil est un dossier dans `modules/`.

## Deux façons d'ajouter un module

**Depuis l'application (détection automatique).** Ouvre l'onglet « ⚙ Modules » et dépose un fichier `.js` dans « Ajouter un module ». Sigma Tools lit le fichier (dans un cadre isolé), détecte son nom, son icône et sa description, te demande confirmation, puis l'ajoute et ouvre son onglet. Le module est gardé sur cet appareil et marche hors ligne. Il se supprime depuis la même page. Essaie avec `exemples/chrono.js`.
Un module importé tient en **un seul fichier** et décrit lui-même son identité :

```js
Sigma.register({
  id: 'chrono', name: 'Chrono', icon: '⏱️', description: 'Chronomètre.', version: '1.0.0', order: 60,
  mount(api) { /* … */ }
});
```

**Depuis le projet GitHub (détection au déploiement).** Pour un module partagé par tous les appareils, ou composé de plusieurs fichiers, suis les étapes ci-dessous.

## Ajouter un module au projet en 3 étapes

1. Copie `modules/_template/` en `modules/mon-outil/` (un nom sans `_` au début).
2. Adapte `module.json` (nom, icône, description) et `module.js` (ton outil).
3. Envoie sur GitHub. Render lance `node scripts/build-modules.js` : le module apparaît dans la barre d'onglets, et il est mis en cache pour le mode hors ligne.

En local : `node scripts/build-modules.js` met à jour `modules/modules.json`.
Pour retirer un module, supprime son dossier. L'utilisateur peut aussi masquer un module depuis l'onglet « ⚙ Modules ».

## module.json

| Champ | Rôle |
| --- | --- |
| `id` | identifiant unique (lettres, chiffres, tirets) |
| `name` | texte de l'onglet |
| `icon`, `description`, `version` | affichés dans « ⚙ Modules » |
| `order` | place dans la barre (petit = à gauche) |
| `api` | version de l'API visée (actuellement `1`) |
| `entry` | fichier d'entrée, `module.js` par défaut |

## module.js

```js
Sigma.register({
  id: 'mon-outil',
  mount(api) {
    api.el.innerHTML = `<h2>Mon outil</h2>…`;
  }
});
```

`mount` est appelé une seule fois, à la première ouverture de l'onglet (le fichier n'est chargé qu'à ce moment-là).

| Dans `api` | Rôle |
| --- | --- |
| `el` | ton panneau, une `<section>` à remplir |
| `$(id)` / `q(sélecteur)` | retrouve un élément de ton panneau |
| `store.get / set / remove` | mémoire privée à ton module (le navigateur de l'appareil) |
| `copy(texte, bouton)` | copie dans le presse-papiers |
| `rnd(n)` | entier aléatoire sûr de 0 à n-1 |
| `SETS` | jeux de caractères (`lower`, `upper`, `digits`, `symbols`) |
| `css(texte)` | ajoute les styles de ton module |
| `on('show' \| 'hide', fn)` | réagit à l'ouverture et à la fermeture de l'onglet |

Les couleurs sont des variables du thème, ce qui donne le mode sombre sans effort : `var(--bg)`, `--card`, `--ink`, `--mute`, `--line`, `--acc`, `--onacc`, `--hi`, `--ok`. Les classes `btn`, `btn alt`, `field`, `hint`, `msg`, `row` sont déjà stylées.

## Bon à savoir

- Un module qui plante est isolé : un message s'affiche dans son onglet, les autres continuent de marcher.
- N'ajoute que des modules en lesquels tu as confiance (c'est valable pour l'import comme pour le dépôt) : un module s'exécute avec les mêmes droits que le reste de l'application, coffre compris.
- Un module qui a besoin d'internet doit le dire à l'utilisateur : seuls les fichiers du dossier du module sont disponibles hors ligne.
