'use strict';
// Le Grand Guide (/guide/) : toutes ses pages s'ouvrent, tous ses liens mènent quelque part, la recherche trouve,
// et l'application d'origine n'est pas touchée.

const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createApp } = require('../server/app');
const Rendu = require('../guide/public/rendu');
const Recherche = require('../guide/public/recherche');
const Calculs = require('../guide/public/calculs');
const { preparer } = require('../guide/serveur');

const RACINE = path.join(__dirname, '..');
const RECHERCHE = path.join(RACINE, 'docs', 'guide-recherche');
const lire = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
let app; let base; let dossier;

before(async () => {
  dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'guide-test-'));
  app = createApp({ dataDir: dossier, secret: 'test-secret', adminEmail: 'admin@test.fr', adminPassword: 'motdepasse123', log: () => {} });
  await new Promise((r) => { app.server.listen(0, r); });
  base = `http://127.0.0.1:${app.server.address().port}`;
});
after(async () => { await new Promise((r) => { app.server.close(r); app.server.closeAllConnections(); }); app.db.close(); fs.rmSync(dossier, { recursive: true, force: true }); });

test('toutes les pages du guide s’ouvrent et aucun lien interne n’est cassé', async () => {
  const { donnees: D } = preparer();
  const vues = new Set(['/guide/']); const file = ['/guide/']; const casses = []; let ancres = 0;
  while (file.length) {
    const adresse = file.pop(); const u = new URL(adresse, 'http://x');
    const p = await Rendu.page(u.pathname, u.searchParams, D);
    if (p.statut && p.statut !== 200) { casses.push(adresse); continue; }
    assert.ok((p.titre || adresse === '/guide/') && /<h1/.test(p.html), `${adresse} : titre manquant`);
    assert.ok(!/undefined|\[object Object\]|>null</.test(p.html), `${adresse} : trou dans la page`);
    const ids = new Set([...p.html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
    for (const [, h] of p.html.matchAll(/href="([^"]+)"/g)) {
      const lien = h.replace(/&amp;/g, '&').replace(/&#39;/g, "'");
      if (lien.startsWith('#')) { ancres++; assert.ok(ids.has(lien.slice(1)), `${adresse} : ancre ${lien}`); continue; }
      if (lien.startsWith('?')) { const but = u.pathname + lien; if (!vues.has(but)) { vues.add(but); file.push(but); } continue; }
      if (!lien.startsWith('/')) { assert.match(lien, /^(https?:\/\/|mailto:|tel:)/, `${adresse} : ${lien}`); continue; }
      assert.ok(lien.startsWith('/guide/'), `${adresse} sort du guide : ${lien}`);
      const but = lien.split('#')[0];
      if (!vues.has(but)) { vues.add(but); file.push(but); }
    }
  }
  assert.deepEqual(casses, []);
  const S = D.sommaire();
  const ouvertes = (r) => [...vues].filter((v) => v.startsWith(`/guide/${r}/`) && !v.includes('?')).length;
  assert.equal(ouvertes('f'), S.fiches, 'toutes les fiches sont atteintes depuis l’accueil');
  assert.equal(ouvertes('p'), S.pannes, 'tous les dépannages sont atteints depuis l’accueil');
  assert.equal(ouvertes('t'), S.tableaux);
  assert.equal(ouvertes('pays'), S.pays);
  assert.ok(ancres > 100);
});

test('la recherche trouve la bonne réponse aux questions réelles', () => {
  const moteur = Recherche.creer(lire(path.join(RACINE, 'guide/donnees/index.json')));
  const fusions = lire(path.join(RECHERCHE, 'fusions.json'));
  const questions = lire(path.join(RECHERCHE, 'questions-test.json'));
  let premier = 0; let trois = 0;
  for (const q of questions) {
    const rang = moteur.chercher(q.question, 10).findIndex((r) => q.attendu.map((x) => fusions[x] || x).includes(r.id));
    if (rang === 0) premier++;
    if (rang >= 0 && rang < 3) trois++;
  }
  assert.ok(trois / questions.length > 0.95, `dans les trois premières : ${trois} sur ${questions.length}`);
  assert.ok(premier / questions.length > 0.84, `en tête : ${premier} sur ${questions.length}`);
  // Les trois exemples donnés au départ du projet.
  assert.equal(moteur.chercher('je n’ai pas assez de batterie pour ma télé')[0].id, 'batterie-tele');
  assert.equal(moteur.chercher('je pars au pôle nord')[0].id, 'grand-froid-preparer');
});

test('un code d’erreur est reconnu comme on le tape, et la marque citée compte', () => {
  const codes = Recherche.creerCodes(lire(path.join(RACINE, 'guide/donnees/codes.json')));
  const premier = (q) => { const c = codes.chercher(q).codes[0]; return c && `${c.nom} ${c.code}`; };
  assert.equal(premier('E517H'), 'Truma E 517 H');
  assert.equal(premier('mon truma affiche w 412 h'), 'Truma W 412 H');
  assert.equal(premier('erreur 38 victron'), 'Victron Err 38');
  assert.match(premier('code 12 webasto'), /^Webasto/);
  assert.equal(premier('fiat ducato voyant orange'), undefined);
  assert.equal(premier('ma batterie est à 12 volts'), undefined);
});

test('le serveur du guide : adresses, sécurité, fichiers', async () => {
  const r = await fetch(`${base}/guide`, { redirect: 'manual' });
  assert.equal(r.status, 301); assert.equal(r.headers.get('location'), '/guide/');
  const accueil = await fetch(`${base}/guide/`);
  assert.equal(accueil.status, 200);
  assert.match(accueil.headers.get('content-security-policy'), /script-src 'self'/);
  assert.match(accueil.headers.get('x-robots-tag'), /noindex/);
  assert.equal(accueil.headers.get('set-cookie'), null);
  assert.ok(!/<script(?![^>]* src=)|\son\w+=|style="/.test(await accueil.text()), 'aucun script ni style écrit dans la page');
  for (const f of ['../server/app.js', '..%2fserver%2fapp.js', 'd/../../../package.json', 'construire.js', 'serveur.js', '%E0%A4%A']) assert.equal((await fetch(`${base}/guide/${f}`)).status, 404, f);
  assert.equal((await fetch(`${base}/guide/`, { method: 'POST' })).status, 405);
  const liste = await (await fetch(`${base}/guide/d/liste.json`)).json();
  for (const f of liste.fichiers) { const x = await fetch(`${base}/guide/${f}`); assert.equal(x.status, 200, f); assert.ok(!/octet-stream/.test(x.headers.get('content-type')), f); await x.arrayBuffer(); }
  assert.match(await (await fetch(`${base}/guide/sw.js`)).text(), new RegExp(liste.version));
});

test('la question tapée est toujours échappée', async () => {
  const html = await (await fetch(`${base}/guide/recherche?q=${encodeURIComponent('"><img src=x onerror=alert(1)>')}`)).text();
  assert.ok(!html.includes('<img src=x')); assert.ok(html.includes('&lt;img'));
});

test('les règles du projet sont tenues dans les données', () => {
  const dossierD = path.join(RACINE, 'guide/donnees');
  const tout = fs.readdirSync(dossierD, { recursive: true }).filter((f) => f.endsWith('.json')).map((f) => fs.readFileSync(path.join(dossierD, f), 'utf8')).join('\n');
  const adresses = new Set([...tout.matchAll(/https?:\/\/([a-z0-9.-]+)/gi)].map((m) => m[1].toLowerCase()));
  const ecartes = lire(path.join(RECHERCHE, 'sites-ecartes.json'));
  const noms = (Array.isArray(ecartes) ? ecartes : ecartes.sites || Object.keys(ecartes)).map((x) => (typeof x === 'string' ? x : x.site || x.domaine)).filter(Boolean);
  assert.ok(noms.length > 50);
  assert.deepEqual([...adresses].filter((a) => noms.some((n) => a === n || a.endsWith(`.${n}`))), [], 'aucun site qui refuse les robots n’est cité');
});

test('les calculs restent justes', () => {
  const g = Calculs.gaz({ kg: 13, bouteilles: 1, dehors: 5, isolation: 'moyenne' });
  assert.equal(g.parPoste.chauffage, 2100); assert.equal(g.parJour, 2592); assert.equal(Calculs.jours(g.jours), '5 jours');
  const tele = Calculs.APPAREILS.find((a) => /^Télé 12 V/.test(a.nom));
  const el = Calculs.electricite({ usage: { [tele.id]: 3 }, ah: 100, watts: 0 });
  assert.equal(el.besoin, tele.w * 3); assert.equal(el.jours, 100 * 12 * Calculs.BATTERIES.agm.part / (tele.w * 3));
  assert.ok(Calculs.electricite({ usage: { [tele.id]: 3 }, type: 'lithium' }).jours > el.jours);
  const w = Calculs.eau({ propre: 100, grises: 90, personnes: 2, usage: 'courant' });
  assert.equal(w.parJour, 24); assert.equal(w.limite, 'propre');
  assert.deepEqual(Calculs.poids({ ptac: 3500, vide: 3000, charges: { adultes: 1, eau: 100 } }), { charge: 175, total: 3175, reste: 325 });
});

test('le guide ne change ni la version ni les fichiers de l’application', async () => {
  assert.ok(!fs.existsSync(path.join(RACINE, 'public', 'guide')), 'le guide vit à part de public/');
  for (const a of ['/app/', '/admin/']) assert.equal((await fetch(base + a)).status, 200, a);
});
