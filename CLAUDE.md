# Compagnon de bord — notes pour le travail sur ce projet

Application pour camping-cars : appli client (PWA, `public/app`), back-office web (`public/admin`), relevé véhicule sur téléphone (`public/admin/releve`), serveur Node sans dépendance (`server/`). Hébergement : alwaysdata (compte appvdl).

## L'utilisateur

- Débutant en informatique : expliquer en français simple, sans jargon, avec les commandes exactes à copier.
- Après chaque changement poussé, lui donner la mise à jour : `cd ~/application-camping-car && git pull && echo OK`, puis **Web → Sites → Redémarrer** sur alwaysdata.

## Règles qu'il a fixées

- **VIN** : jamais stocké sur le serveur. Saisi à la mise en main, il reste sur le téléphone du client et part seulement dans l'e-mail d'une demande de pièce.
- **Immatriculation** : aucune, nulle part.
- **Équipements** : ne jamais pré-cocher d'équipements « de série ». C'est lui qui coche pour chaque véhicule (relevé).
- **Ensembles et éléments** : un équipement peut être un élément d'un ensemble (`grp`, `role` : toujours là / option / un seul au choix `pick`). Les éléments s'affichent sous leur ensemble (appli, plan, relevé) ; « toujours là » est coché avec l'ensemble. Dates à suivre (`dated` : date limite, fabrication + ans, ou tous les X mois) relevées par le client (`cdb_dates`) et rappelées dans le carnet. Liste validée : `server/equipment-groups.js` (doc : `docs/EQUIPEMENTS-ENSEMBLES.md`). Pas de date pour le GPL.
- **Plans** : dessinés dans notre style, jamais copiés des catalogues.
- **Diagnostics = solution magasin** : chaque fin de parcours met en avant un produit vendu en magasin d'accessoires de camping-car (produit spécialisé), jamais de remède maison (vinaigre, bicarbonate, savon, chiffon, ruban adhésif, « système D »). Pas de référence de pièce. « Aucun produit nécessaire » seulement si aucun produit n'a de sens.
- **Diagnostics en entonnoir** : d'abord le symptôme, puis des vérifications une par une, de la plus simple et la plus probable à la plus technique (« Faites ceci. Est-ce réglé ? »). Chaque vérification qui trouve la cause finit le parcours sur une seule cause ; l'atelier vient en dernier, quand rien n'a suffi. Briques : `server/diag-helpers.js` (`funnel`, `ask`, `buy`, `shop`).
- **Diagnostics et types** : une question dont l'appli connaît déjà la réponse (type de frigo, de pompe, gaz, batterie AGM/gel/lithium…) porte `vk`/`vv` et se répond toute seule ; un diagnostic propre à un type porte `vonly` ; une ligne de liste propre à un type porte `variant`. Le choix d'un ensemble « un seul au choix » vaut aussi comme type (entrée VARIANTS `pick`). Pour tout nouveau diagnostic, brancher ainsi ses questions de type (`server/diag-types.js`).
- **Codes d’erreur des appareils** (Truma, Dometic, Thetford, Alde, Webasto, Eberspächer) : tapé dans « J’ai un souci » (« E122H », « F01 », « Gas failure »…), un code ouvre directement sa solution, sans chaîne de questions : ce qu’il veut dire, les vérifications dans l’ordre, l’atelier, un produit magasin. Liste dans le catalogue (`codes`, `server/codes.js`, données `server/seed/codes/*.json` avec la source de chaque code), modifiable au back-office (« Codes d’erreur »). Mêmes règles que les diagnostics (rien à démonter, pas de remède maison, pas de référence).
- **Notices des appareils** : seulement des liens vers les fichiers des fabricants (jamais de copie sur le serveur), dans le catalogue (`notices`, `server/notices.js`, `server/seed/notices.json`), modifiables au back-office (« Notices »). L'appli montre « Ma notice » dans la fiche de l'appareil (d'après le modèle noté) et la notice sous la solution d'un code d'erreur.
- **Pas de diagnostic groupe électrogène** (ne l'intéresse pas).
- **Batterie lithium** : toujours avec un booster de charge (DC-DC), posé par l'atelier ou le magasin. Cocher « lithium » coche « Charge de la batterie cellule en roulant » en type booster (`server/booster-lithium.js`) ; la panne du booster finit à l'atelier ou au magasin, jamais sur le câblage par le client.
- **Pas de poêle Truma S (S 3004 / S 5004)** ni de refonte du diagnostic attelage : il ne les veut pas.
- **Avertissement des diagnostics** : avant le premier diagnostic, le client coche « ces diagnostics sont une aide et ne remplacent pas l'avis d'un professionnel » (une fois par compte, gardé sur le serveur avec la date : `diag_consent_at`) ; changer le texte → monter `DIAG_CONSENT_VERSION` (`server/routes/public.js`) pour le redemander. Chaque conclusion le rappelle.
- **Éditeur de l'appli** : EI HORS SOL (lui, pas une concession) — coordonnées dans `public/app/legal.html`. Compte client effacé après 3 ans sans utilisation (tâche « comptes-inactifs »), immédiatement sur demande.
- **Statistiques = mesure d'audience** (CNIL, sans consentement) : anonymes (pas d'identifiant client dans `usage_events`), aucun outil tiers, gardées 25 mois au plus (tâche « menage »), refusables par le client (espace client → « Statistiques anonymes », `stats_optout`). Tout changement doit garder ces 4 conditions et la page légale à jour.
- **Offres ciblées** (bandeaux, notifications) : seulement aux clients qui ont accepté les « conseils et offres » ; ciblage par équipement annoncé dans la page légale. Pas d'e-mail publicitaire (il n'en veut pas). Les données clients ne sortent jamais vers une autre société (chaque concession voit seulement ses propres clients).
- **Code postal** du client : demandé à la mise en main, dans l'espace client et une fois sur l'accueil ; visible et cherchable dans le back-office (servira plus tard).
- **Conseils & Astuces** (ancien mini-jeu « Missions ») : astuces publiées depuis le back-office ou partagées par les clients, jamais publiées sans relecture (administrateur ou éditeur de contenu). « Le conseil d’expert » (ancien « conseil du magasin ») suit la règle solution magasin, sur un ton de conseil, jamais vendeur. La démo ne publie jamais d'astuce (elle serait visible des vrais clients).
- **Bandeaux « À la une »** : ciblés (concessions, type de véhicule, ancienneté, garantie, équipement, accord offres, dates). Ceux de la démo visent seulement les concessions de démo, jamais « toutes ».
- **Chat entre camping-caristes** : pas encore développé. L'onglet « Chat » du back-office (`public/admin/chat.js`, administrateur) montre seulement l'idée détaillée, à développer plus tard.
- Demandes : sous garantie ou extension → SAV ; hors garantie ou accessoire → magasin ; atelier (étanchéité, gaz…) → SAV. Un e-mail par service, pas d'e-mail aux commerciaux ni au responsable.

## Le Grand Guide (`/guide/`) — version annexe

- Guide gratuit et sans compte de tous les problèmes des camping-caristes, demandé à part : **ne pas modifier l'application d'origine pour lui**. Mode d'emploi : `docs/GUIDE.md`.
- Le contenu se corrige dans `docs/guide-recherche/`, puis `node --no-warnings guide/construire.js`, puis on enregistre aussi `guide/donnees/` (alwaysdata ne fabrique rien : il fait seulement `git pull`).
- Mêmes règles de contenu que les diagnostics. Aucune donnée personnelle, aucun outil de mesure. Sites qui refusent les robots : ni lus ni cités.
- Pas visible dans Google (`noindex`) tant qu'il ne l'a pas décidé.

## Démo commerciale — à garder à jour

`server/demo.js` crée une démo réelle (3 concessions, équipes, clients, demandes) qui sert à **vendre l'application aux concessions**. Guide de présentation : `docs/DEMO-PRESENTATION.md`.

- **À chaque nouvelle fonctionnalité visible**, mettre à jour `server/demo.js` pour qu'elle apparaisse dans la démo (données d'exemple, nouveau rôle, nouveau type de demande…), puis `docs/DEMO-PRESENTATION.md` si le déroulé change.
- La démo ne doit jamais toucher aux vraies données : seulement les codes DEMONANT, DEMORENN, DEMOVANN et les comptes en `@demo.test` (pas DEMO2026, créée à l'installation).
- La vérifier après modification : `DATA_DIR=<dossier temporaire> node server/demo.js` doit finir sans erreur et afficher la bonne répartition des demandes.

## Sauvegardes

- Sauvegarde complète de tout le site (base + photos + clés + code + réglages du serveur + LISEZ-MOI), **téléchargée directement** depuis Paramètres → Sauvegardes : fabriquée au clic, **jamais stockée sur le serveur** (il ne veut pas de fichiers de sauvegarde qui encombrent) ; seule la date du dernier téléchargement est gardée. Elle suffit seule à remonter le site sur un nouveau serveur, même sans GitHub. Il veut pouvoir tout relancer si un pirate bloque le serveur : alerte au tableau de bord si aucune n'a été téléchargée depuis 30 jours. Mode d'emploi : `docs/SAUVEGARDE-ET-RESTAURATION.md`.
- Versions figées du code (identifiants de commit, la session ne peut pas pousser de tag) : 9 octobre 2026 = `43636a525d`. En noter une nouvelle quand l'utilisateur demande de figer une version.

## Sécurité (audit du 9 octobre 2026 : `docs/AUDIT-SECURITE.md`)

- Tout texte venant d'un utilisateur s'affiche avec `esc()` ; toute donnée structurée (zones du plan, variantes…) est reconstruite champ par champ côté serveur.
- Corps de requête : 256 Ko sans session, 40 Mo seulement avec une session valide.
- Adresse du site dans les e-mails : `publicOrigin()` (jamais un en-tête inventé) ; `site_origin` enregistré après un bon mot de passe.
- Limites anti-abus par vraie adresse (`clientIp`) et par compte ou client.

## Vérifier avant de pousser

- `npm test` (il lance aussi `tools/check-equipment-links.js` : aucun diagnostic, ligne de liste, motif ou entretien ne doit viser un équipement que personne ne peut cocher ; à relancer après tout retrait ou regroupement d'équipements).
- Pour l'interface : lancer le serveur (`DATA_DIR=… PORT=3997 ADMIN_EMAIL=… ADMIN_PASSWORD=… node server/index.js`) et passer dans un navigateur (Playwright).
- Branche de travail : `claude/app-vehicles-cloud-backoffice-gaifle`.
