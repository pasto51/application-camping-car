# Plan de développement du guide (annexe, à /guide)

Écrit avant tout code. Développement permis à partir de 20:50 UTC et une fois la recherche finie.

## Ne pas toucher à l'existant
- Dossier à part `guide/` à la racine, PAS dans `public/` : `computeAppVersion()` calcule la version de l'appli sur tout `public/`, donc y ajouter un fichier ferait recharger l'appli chez tous les clients.
- Une seule accroche dans `server/app.js`, comme pour `/cv/` (covoit) : ce qui commence par `/guide` va au guide.
- Aucune écriture dans la base. Diagnostics, codes, notices et astuces existants : lus à la construction, copiés dans les données du guide.
- Le service worker de l'appli efface tous les caches qui ne sont pas à lui (même site) : celui du guide doit savoir se remplir à nouveau, et n'effacer que ses propres caches (préfixe `guide-`).

## Morceaux
- `guide/construire.js` : lit `docs/guide-recherche/*.json` + base neuve de l'appli → `guide/donnees/` (index léger pour la recherche, un fichier par thème, codes, pays, tableaux, notices, vidéos, pannes pas à pas). Applique `fusions.json`, `liens-*.json`, regroupe les codes Truma « défaut interne », vérifie les liens `voir`, les sites écartés, les règles (remède maison, référence de pièce).
- `guide/serveur.js` : fichiers, données compressées, une vraie adresse par fiche (`/guide/f/<id>`) avec le contenu déjà dans la page (partage, lecture sans attendre). `noindex` tant que Florian n'a pas décidé de le rendre public.
- `guide/public/` : page, style, recherche, écrans, hors ligne.

## Écrans
1. Accueil : grande recherche « Dites-le avec vos mots » ; 3 entrées (J'ai une panne / Il me manque quelque chose / Je prépare un voyage) ; Comment faire ; urgences (gaz, monoxyde, feu, accident).
2. Résultats : réponse d'un coup d'œil, triée ; un code d'erreur ouvre directement sa solution.
3. Fiche : réponse, à vérifier, étapes, solutions du moins cher au plus cher (budget, qui), chiffres, attention, voir aussi, sources, fiabilité.
4. Panne pas à pas (arbres existants).
5. Thèmes, pays, codes d'erreur par marque, notices, tableaux, lexique, vidéos.
6. Calculateurs : autonomie électrique, solaire selon le lieu et le mois, eau, gaz.
7. Mes favoris (gardés sur le téléphone), hors ligne.

## Règles
- Avertissement une fois : une aide, pas l'avis d'un professionnel ; santé : ne remplace pas un médecin.
- Aucun compte, aucune donnée envoyée, aucun outil tiers (polices comprises).
- `esc()` sur tout texte. Pas de mention de concession.

## À vérifier avant de livrer
- Les 3 exemples de Florian (télé et batterie, pôle Nord, pas assez de jus) + un lot de questions réelles.
- `npm test` complet ; l'appli et le back-office inchangés (même `appVersion`).
- Passage navigateur sur téléphone, clair et sombre.

## Accueil : ce qui passe en premier
Pannes les plus signalées à l'assistance ANWB, été 2026 (Campingtrend, août 2026) : voyant allumé, crevaison sans roue de secours, moteur qui ne démarre pas, perte de puissance, batterie morte. Fiches : `dash`, `crevaison-sans-roue`, `start`, `p_modedegrade`, `batterie-moteur-vide`. Puis les pannes de la cellule : eau, frigo, chauffage, 12 V, toilettes, gaz.

## Dessin (décidé avant le code)
**Sujet** : le Larousse du camping-cariste. **Pour qui** : souvent plus de 55 ans, sur téléphone, dehors, parfois stressé. **But de l'accueil** : dire son problème, avoir la réponse.
- **Parti pris : la signalisation routière.** La couleur a un sens, comme sur la route : bleu panneau = information, jaune déviation = attention, rouge = danger, vert = c'est bon. Rien d'autre n'est coloré.
  - clair : fond `#EEF3F8`, papier `#FFFFFF`, encre `#10213A`, bleu `#154889`, jaune `#FFC72C`, rouge `#C2182B`, vert `#0B6B3A` ; sombre : fond `#0B1626`, papier `#13233A`, encre `#E9F0F8`, bleu clair `#8DB8F2`.
- **Lettres** : Overpass (née des panneaux d'autoroute) pour les titres, Atkinson Hyperlegible (faite pour les yeux fatigués) pour lire. Fichiers dans le guide, licence libre, aucun appel à Google.
- **Signature : le camping-car en coupe.** Pour qui n'a pas les mots : on touche l'endroit (toit, cabine, cuisine, frigo, toilettes, soute, roues, dessous…) et on voit les problèmes de cet endroit. Dessin fait par nous.
- **Accueil, de haut en bas** : panneau bleu avec la grande recherche ; le camping-car en coupe ; trois entrées (panne, manque, voyage) ; urgences en rouge ; les pannes les plus signalées ; les outils ; les 22 thèmes avec leur nombre de fiches.
- **Fiche** : la réponse d'abord, en gros ; puis à vérifier, étapes numérotées (c'est un vrai ordre), solutions côte à côte avec budget et qui le fait ; chiffres ; attention en jaune ; voir aussi ; sources repliées et fiabilité.
- Textes d'au moins 17 px, boutons d'au moins 48 px, contraste fort au soleil, tout au clavier, mouvements réduits respectés.
- **Hors ligne** : un bouton « Garder tout le guide sur mon téléphone ».
