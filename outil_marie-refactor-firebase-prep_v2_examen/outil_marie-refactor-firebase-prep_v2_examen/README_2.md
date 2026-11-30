# Comment rouler le code (Outil Marie)

Aide-mémoire technique : installer, lancer, tester et déployer le projet.
Pour l'utilisation de l'application elle-même (sections, sauvegarde,
configuration des salles et tarifs), voir [README.md](README.md).

> Commandes vérifiées le 2026-11-16 sous Windows 11 avec Node v24.19.0 et
> npm 11.17.0 — installation, build, 689 tests, typecheck et lint passent.

## 1. Prérequis

| Outil                  | Version                | Note                                                 |
| ---------------------- | ---------------------- | ---------------------------------------------------- |
| **Node.js**            | 22 minimum (24 testée) | La CI GitHub Actions utilise Node 22                 |
| **npm**                | livré avec Node        | `npm ci` en CI, `npm install` en local               |
| **Chrome** ou **Edge** | récent                 | Obligatoire pour la sauvegarde automatique (voir §3) |
| Python 3               | optionnel              | Seulement pour `scripts/process_favicon.py`          |

Il n'y a **aucune** variable d'environnement, aucun fichier `.env`, aucune clé
API ni base de données à configurer : tout tourne dans le navigateur.

## 2. Installation

Toutes les commandes se lancent depuis le dossier qui contient
[package.json](package.json).

```bash
npm install
```

Points à savoir :

- La dépendance `xlsx` n'est **pas** installée depuis npm : elle pointe sur
  l'archive locale [lib/xlsx-0.20.3.tgz](lib/xlsx-0.20.3.tgz). Ne pas
  supprimer ce fichier, sinon l'installation échoue.
- npm 11 affiche un avertissement `allow-scripts` pour `esbuild` et
  `@parcel/watcher`. **C'est sans conséquence** : Vite 8 n'a pas besoin de ces
  scripts, le build et le serveur de dev fonctionnent quand même. Inutile de
  lancer `npm approve-scripts`.
- `npm audit` remonte des vulnérabilités dans les outils de développement.
  Elles ne touchent pas le code livré ; ne pas lancer `npm audit fix --force`
  sans vérifier, ça casse des versions majeures.

## 3. Lancer l'application en développement

```bash
npm run dev
```

⚠️ **L'app n'est pas à la racine du serveur.** Le fichier
[vite.config.js](vite.config.js) fixe `base: "/outil_marie/"` pour coller à
l'URL de GitHub Pages. Il faut donc ouvrir :

```
http://localhost:5173/outil_marie/
```

`http://localhost:5173/` répond une redirection (302) — c'est normal, pas un
bug.

Le rechargement à chaud est actif : toute modification dans [src/](src/) ou
[styles/](styles/) se reflète immédiatement dans le navigateur.

**Utiliser Chrome ou Edge**, pas Firefox ni Safari : la sauvegarde automatique
repose sur la File System Access API, qui n'existe que sur les navigateurs
Chromium. Sur Firefox l'app démarre, mais la section Sauvegarde (Alt+6)
signale que l'autosauvegarde est indisponible.

Pour tester depuis un autre appareil du réseau local :

```bash
npm run dev -- --host
```

## 4. Vérifier le build de production

```bash
npm run build     # génère dist/ (≈ 2 s)
npm run preview   # sert dist/ sur http://localhost:4173/outil_marie/
```

`npm run preview` sert les fichiers réellement déployés : c'est l'étape à faire
avant de pousser sur `main`, parce que certains problèmes (chemins d'assets,
chargement différé des visionneuses PDF/Excel) n'apparaissent qu'en build.

## 5. Contrôles de qualité

À lancer avant toute fusion sur `main` :

```bash
npm test              # 689 tests, ≈ 12 s
npm run typecheck     # TypeScript en mode strict, sans émission
npm run lint          # ESLint sur src/
```

Autres commandes utiles :

```bash
npm run test:coverage # couverture dans coverage/ (rapport HTML)
npm run lint:fix      # corrige automatiquement ce qui peut l'être
npm run format        # Prettier réécrit src/, *.html, *.scss
npm run format:check  # vérifie le formatage sans rien modifier
```

Les tests utilisent le lanceur natif de Node via `tsx`, avec `happy-dom` et un
faux IndexedDB ([test/indexeddb-mock.ts](test/indexeddb-mock.ts)) — aucun
navigateur n'est démarré.

En plus des tests automatisés, suivre
[test/SMOKE_TEST_CHECKLIST.md](test/SMOKE_TEST_CHECKLIST.md) : les
manipulations manuelles à faire dans l'app avant de fusionner.

## 6. Déploiement

Le déploiement est automatique :
[.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml) se
déclenche à chaque push sur `main` (ou manuellement via _workflow_dispatch_).
Il enchaîne `npm ci` → `npm test` → `npm run build`, puis publie `dist/` sur
GitHub Pages. **Un test qui échoue bloque le déploiement.**

Le site est servi sur `https://<utilisateur>.github.io/outil_marie/`. Si un
domaine personnalisé (CNAME) est ajouté plus tard, il faut remettre
`base: "/"` dans [vite.config.js](vite.config.js), sinon tous les assets
tombent en 404.

⚠️ Ce dossier de travail **n'est pas un dépôt git** (pas de `.git`). Le
workflow ne s'y déclenchera pas tel quel : il faut travailler dans le clone git
du projet pour que le déploiement parte.

## 7. Dépannage

| Symptôme                                 | Cause / solution                                                            |
| ---------------------------------------- | --------------------------------------------------------------------------- |
| Page blanche ou 404 sur `localhost:5173` | Ajouter le sous-chemin : `/outil_marie/`                                    |
| `Cannot find module` au démarrage        | `npm install` n'a pas été lancé, ou `node_modules/` est incomplet           |
| L'installation échoue sur `xlsx`         | `lib/xlsx-0.20.3.tgz` a été supprimé ou déplacé                             |
| Port 5173 ou 4173 déjà occupé            | Vite prend le port suivant ; ou forcer : `npm run dev -- --port 5180`       |
| La sauvegarde automatique est grisée     | Navigateur non Chromium → passer sur Chrome ou Edge                         |
| `npm test` ne trouve aucun test          | Lancer depuis la racine du projet, pas depuis `test/` ou `src/`             |
| Comportement bizarre après un `git pull` | Dépendances désynchronisées → refaire `npm install`                         |

Pour tout remettre à neuf :

```bash
rm -rf node_modules dist .vite coverage
npm install
```

## 8. Repères dans le code

| Chemin                                        | Rôle                                                 |
| --------------------------------------------- | ---------------------------------------------------- |
| [index.html](index.html)                      | Point d'entrée HTML (+ en-tête CSP)                  |
| [src/main.tsx](src/main.tsx)                  | Amorçage React                                       |
| [src/App.tsx](src/App.tsx)                    | Coquille de l'app et routage des vues                |
| [src/state/](src/state/)                      | Données et persistance IndexedDB                     |
| [src/services/](src/services/)                | Export Excel, contrats, rapprochement, rapports      |
| [src/components/](src/components/)            | Composants d'interface                               |
| [style.scss](style.scss) + [styles/](styles/) | Styles (les partiels sont importés ici)              |
| [public/](public/)                            | Fichiers copiés tels quels (favicon, logo, gabarits) |

[ARCHITECTURE.md](ARCHITECTURE.md) explique la couche de données, l'état de la
migration React et les points à reprendre pour le passage à Firebase/Firestore
(voir aussi le `TODO(firebase-auth)` dans
[src/state/permissions.ts](src/state/permissions.ts)).
