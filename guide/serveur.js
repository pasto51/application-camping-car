'use strict';
// Serveur du guide (/guide/…) : une annexe, sans compte et sans base de données. Il lit guide/donnees/ (préparé par
// construire.js) et n'écrit rien. Branché en une ligne dans server/app.js ; retirer cette ligne suffit à l'éteindre.

const fs = require('node:fs');
const path = require('node:path');
const zlib = require('node:zlib');
const crypto = require('node:crypto');
const { THEMES, ZONES, FREQUENTES, URGENCES } = require('./themes');
const Rendu = require('./public/rendu');
const Recherche = require('./public/recherche');

const PUBLIC = path.join(__dirname, 'public');
const DONNEES = path.join(__dirname, 'donnees');
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8' };
const CSP = "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'self'; manifest-src 'self'; worker-src 'self'; form-action 'self' mailto:; base-uri 'none'; frame-ancestors 'none'";

function lister(dossier, prefixe = '') {
  return fs.readdirSync(dossier, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? lister(path.join(dossier, f.name), `${prefixe}${f.name}/`) : [`${prefixe}${f.name}`])).sort();
}

// Garde en mémoire les dernières choses lues, pas tout le guide.
function memoire(taille, lire) {
  const m = new Map();
  return (cle) => {
    if (m.has(cle)) { const v = m.get(cle); m.delete(cle); m.set(cle, v); return v; }
    const v = lire(cle);
    m.set(cle, v);
    if (m.size > taille) m.delete(m.keys().next().value);
    return v;
  };
}

// Rien n'est lu avant la première visite : le guide ne ralentit pas le démarrage de l'application et, s'il lui manque
// un fichier, seule l'adresse /guide/ répond par une erreur.
function createGuide(options = {}) {
  let guide;
  return {
    concerne: (chemin) => chemin === '/guide' || chemin.startsWith('/guide/'),
    handle: (req, res, url) => (guide = guide || preparer(options)).handle(req, res, url),
  };
}

// indexer : à mettre à vrai le jour où le guide doit être trouvé dans Google.
function preparer({ indexer = false } = {}) {
  const publics = lister(PUBLIC); const donnees = lister(DONNEES);
  const empreinte = crypto.createHash('sha256');
  for (const f of publics) empreinte.update(f).update(fs.readFileSync(path.join(PUBLIC, f)));
  for (const f of donnees) empreinte.update(f).update(fs.readFileSync(path.join(DONNEES, f)));
  const version = empreinte.digest('hex').slice(0, 12);

  // Seuls les fichiers listés au démarrage sont servis : aucune adresse ne peut sortir de ces deux dossiers.
  const connus = new Map([...publics.map((f) => [f, path.join(PUBLIC, f)]), ...donnees.map((f) => [`d/${f}`, path.join(DONNEES, f)])]);
  const lireJson = (f) => JSON.parse(fs.readFileSync(path.join(DONNEES, f), 'utf8'));
  const compresser = memoire(24, (f) => {
    let brut = fs.readFileSync(connus.get(f));
    if (f === 'sw.js') brut = Buffer.from(brut.toString('utf8').replace('__VERSION__', version));
    return { brut, gz: /\.(js|css|json|svg|webmanifest|txt)$/.test(f) ? zlib.gzipSync(brut) : null };
  });

  const theme = memoire(8, (id) => lireJson(`themes/${id}.json`));
  const marque = memoire(12, (id) => lireJson(`marques/${id}.json`));
  let sommaire; let pays; let codes; let soleil; let ou; let index; let moteur; let moteurCodes;
  const lireIndex = () => (index = index || lireJson('index.json'));
  const D = {
    sommaire: () => (sommaire = sommaire || { ...lireJson('sommaire.json'), listeThemes: THEMES, zones: ZONES, frequentes: FREQUENTES, urgences: URGENCES }),
    theme, marque,
    pays: () => (pays = pays || lireJson('pays.json')),
    codes: () => (codes = codes || lireJson('codes.json')),
    soleil: () => (soleil = soleil || lireJson('soleil.json')),
    themeDe(genre, id) {
      if (!ou) ou = new Map(lireIndex().map((x) => [`${x[0]}/${x[1]}`, x[3]]));
      return ou.get(`${genre}/${id}`);
    },
    parType: (type) => lireIndex().filter((x) => x[6] === type).map((x) => [x[0], x[1], x[2], x[3]]).sort((a, b) => a[2].localeCompare(b[2], 'fr')),
    // Seulement pour un navigateur sans JavaScript : sinon la recherche se fait dans le téléphone.
    chercher(q) {
      moteur = moteur || Recherche.creer(lireIndex());
      moteurCodes = moteurCodes || Recherche.creerCodes(D.codes());
      return { resultats: moteur.chercher(q, 20), codes: moteurCodes.chercher(q) };
    },
  };
  // La liste complète, pour « garder le guide sans réseau ».
  const liste = Buffer.from(JSON.stringify({
    version,
    fichiers: ['d/sommaire-complet.json', ...connus.keys()].filter((f) => !/^(sw\.js|polices\/LICENCES\.txt|d\/sommaire\.json)$/.test(f)),
    octets: [...connus.values()].reduce((n, f) => n + fs.statSync(f).size, 0),
  }));

  function repondre(req, res, statut, corps, type, cache, gz) {
    const entetes = { 'Content-Type': type, 'Cache-Control': cache, Vary: 'Accept-Encoding', ...(indexer ? {} : { 'X-Robots-Tag': 'noindex, nofollow' }) };
    if (type.startsWith('text/html')) entetes['Content-Security-Policy'] = CSP;
    if (/\bgzip\b/.test(req.headers['accept-encoding'] || '') && (gz || (corps.length > 1400 && /^(text|application\/json)/.test(type)))) { corps = gz || zlib.gzipSync(corps); entetes['Content-Encoding'] = 'gzip'; }
    entetes['Content-Length'] = corps.length;
    res.writeHead(statut, entetes);
    res.end(req.method === 'HEAD' ? undefined : corps);
  }

  async function handle(req, res, url) {
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, { Allow: 'GET, HEAD' }); return res.end(); }
    if (url.pathname === '/guide') { res.writeHead(301, { Location: '/guide/' }); return res.end(); }
    const f = url.pathname.slice('/guide/'.length);
    const JSON_ = TYPES['.json'];
    if (f === 'd/liste.json') return repondre(req, res, 200, liste, JSON_, 'no-cache');
    if (f === 'd/sommaire-complet.json') return repondre(req, res, 200, Buffer.from(JSON.stringify(D.sommaire())), JSON_, 'no-cache');
    if (connus.has(f)) {
      const { brut, gz } = compresser(f);
      const fige = url.searchParams.get('v') === version || f.endsWith('.woff2');
      const etiquette = `"${version}"`;
      if (!fige && req.headers['if-none-match'] === etiquette) { res.writeHead(304, { ETag: etiquette, 'Cache-Control': 'no-cache' }); return res.end(); }
      res.setHeader('ETag', etiquette);
      return repondre(req, res, 200, brut, TYPES[path.extname(f)] || 'application/octet-stream', fige ? 'public, max-age=31536000, immutable' : 'no-cache', gz);
    }
    let p;
    try {
      p = await Rendu.page(url.pathname, url.searchParams, D);
    } catch (err) {
      if (!(err instanceof URIError)) throw err;
      p = await Rendu.page('/guide/introuvable', url.searchParams, D);
    }
    repondre(req, res, p.statut || 200, Buffer.from(Rendu.coquille(p, { version, indexer })), TYPES['.html'], 'no-cache');
  }
  return { handle, version, fichiers: [...connus.keys()], donnees: D };
}

module.exports = { createGuide, preparer };
