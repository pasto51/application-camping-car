# Le Grand Guide du camping-car (`/guide/`)

Une version annexe, gratuite et sans compte : un guide qui répond à tous les problèmes des camping-caristes (pannes, manques, projets de voyage, « comment faire »). L'application d'origine (`/app/`), le back-office et leurs données ne sont pas touchés.

## Ce qu'il contient

1 123 fiches, 263 dépannages pas à pas, 2 624 codes d'erreur (81 marques), 1 150 notices (liens vers les fabricants), 139 tableaux de chiffres, 44 pays et régions, 871 vidéos (liens), 4 calculateurs (batterie, eau, gaz, poids), des phrases à montrer en huit langues et une page « Urgence ».

## Où sont les choses

| Dossier | Rôle |
|---|---|
| `docs/guide-recherche/` | La recherche : tout le contenu, avec les sources. **C'est ici qu'on corrige ou qu'on ajoute.** |
| `guide/construire.js` | Transforme la recherche (et les diagnostics, codes et notices de l'application) en fichiers prêts à lire |
| `guide/donnees/` | Le résultat, à ne jamais modifier à la main, à enregistrer dans Git |
| `guide/themes.js` | Les thèmes, les zones du dessin, les pannes de l'accueil, les urgences |
| `guide/public/` | Les pages (`rendu.js`), la recherche, les calculs, le dessin, le style, le mode sans réseau (`sw.js`) |
| `guide/serveur.js` | Sert `/guide/…` ; branché en une ligne dans `server/app.js` |

## Changer le contenu

1. Corriger la fiche dans `docs/guide-recherche/` (règles d'écriture : `CONSIGNES.md`).
2. `node --no-warnings guide/construire.js`
3. `npm test` (ouvre toutes les pages, suit tous les liens, rejoue 176 vraies questions).
4. Enregistrer `docs/guide-recherche/` **et** `guide/donnees/`.

Les diagnostics repris sont ceux du code (`server/`), pas les modifications faites ensuite au back-office.

## Règles

- Les mêmes que l'application : solution vendue en magasin, pas de remède maison, rien à démonter sur le gaz ou le 230 V, pas de référence de pièce, notices en liens seulement, lithium toujours avec un booster.
- Aucune donnée personnelle : la recherche se fait dans le téléphone (la question reste après le `#` de l'adresse), les pages gardées et les réglages des calculateurs restent dans le navigateur. Aucun outil de mesure, aucun cookie.
- Les sites qui refusent les robots ne sont ni lus ni cités (`sites-ecartes.json`, vérifié par les tests).
- Les vidéos n'ont pas été visionnées : elles sont proposées d'après leur titre.
- **Invisible dans Google** tant que Florian ne l'a pas décidé. Pour l'ouvrir : `createGuide({ indexer: true })` dans `server/app.js`.

## À faire relire avant une grande diffusion

- Les fiches de santé et de premiers secours, par un professionnel de santé.
- Les phrases en langues étrangères, d'abord l'arabe et le néerlandais, par quelqu'un qui les parle.
