// Le guide sans réseau. Quand le serveur ne répond pas, ce programme fabrique la page lui-même, avec le même code
// (rendu.js) et les données gardées. Il ne touche qu'à ses propres caches « guide-… », jamais à ceux de l'application.
/* global Rendu, Recherche */
const VERSION = '__VERSION__';
const CACHE = `guide-${VERSION}`;
importScripts(`/guide/calculs.js?v=${VERSION}`, `/guide/recherche.js?v=${VERSION}`, `/guide/dessin.js?v=${VERSION}`, `/guide/rendu.js?v=${VERSION}`);

const BASE = ['style.css', 'app.js', 'calculs.js', 'recherche.js', 'dessin.js', 'rendu.js', 'icone.svg', 'manifest.webmanifest', 'polices/overpass-latin-wght-normal.woff2', 'polices/atkinson-hyperlegible-latin-400-normal.woff2', 'polices/atkinson-hyperlegible-latin-700-normal.woff2', 'd/sommaire-complet.json'];
const anciens = async () => (await caches.keys()).filter((k) => k.startsWith('guide-') && k !== CACHE);

self.addEventListener('install', (ev) => ev.waitUntil((async () => {
  const cache = await caches.open(CACHE);
  let fichiers = BASE; let complet = false;
  for (const k of await anciens()) if (await (await caches.open(k)).match('/guide/complet')) complet = true;
  if (complet) fichiers = (await (await fetch('/guide/d/liste.json', { cache: 'no-cache' })).json()).fichiers;
  await cache.addAll(fichiers.map((f) => new Request(`/guide/${f}`, { cache: 'no-cache' })));
  if (complet) await cache.put('/guide/complet', new Response(VERSION));
  self.skipWaiting();
})()));
self.addEventListener('activate', (ev) => ev.waitUntil((async () => { for (const k of await anciens()) await caches.delete(k); await self.clients.claim(); })()));

const sansVersion = (url) => { const u = new URL(url); return u.pathname; };
async function fichier(chemin) {
  const cache = await caches.open(CACHE);
  const la = await cache.match(chemin);
  if (la) return la;
  const r = await fetch(`${chemin}?v=${VERSION}`);
  if (r.ok) await cache.put(chemin, r.clone());
  return r;
}
const json = async (f) => { const r = await fichier(`/guide/d/${f}`); if (!r.ok) throw new Error(f); return r.json(); };
let index; let moteurs;
const lireIndex = () => (index = index || json('index.json').catch((e) => { index = null; throw e; }));
const D = {
  sommaire: () => json('sommaire-complet.json'), theme: (t) => json(`themes/${t}.json`), marque: (m) => json(`marques/${m}.json`), pays: () => json('pays.json'), codes: () => json('codes.json'), soleil: () => json('soleil.json'),
  themeDe: async (g, i) => ((await lireIndex()).find((x) => x[0] === g && x[1] === i) || [])[3],
  parType: async (t) => (await lireIndex()).filter((x) => x[6] === t).map((x) => [x[0], x[1], x[2], x[3]]).sort((a, b) => a[2].localeCompare(b[2], 'fr')),
  chercher: async (q) => { moteurs = moteurs || Promise.all([lireIndex(), json('codes.json')]).then(([i, c]) => [Recherche.creer(i), Recherche.creerCodes(c)]); const [t, c] = await moteurs; return { resultats: t.chercher(q, 20), codes: c.chercher(q) }; },
};
async function pageLocale(url) {
  let p;
  try { p = await Rendu.page(url.pathname, url.searchParams, D); } catch {
    p = { titre: 'Pas de réseau', description: '', html: '<h1>Pas de réseau</h1><p>Cette page n’est pas encore sur votre téléphone. Quand vous aurez du réseau, ouvrez <a href="/guide/hors-ligne">Garder le guide sans réseau</a> : tout marchera ensuite sans internet.</p>' };
  }
  return new Response(Rendu.coquille(p, { version: VERSION }), { status: p.statut || 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
}
async function naviguer(req) {
  const url = new URL(req.url);
  const cache = await caches.open(CACHE);
  const complet = await cache.match('/guide/complet');
  // Réseau lent en pleine campagne : si tout le guide est déjà là, on n'attend pas plus de deux secondes.
  const reseau = fetch(req);
  const limite = new Promise((ok) => { setTimeout(ok, complet ? 2000 : 12000); });
  try {
    const r = await Promise.race([reseau, limite]);
    if (r && r.status < 500) return r;
  } catch { /* pas de réseau */ }
  reseau.catch(() => {});
  return pageLocale(url);
}
self.addEventListener('fetch', (ev) => {
  const { request } = ev; const url = new URL(request.url);
  if (request.method !== 'GET' || url.origin !== location.origin || !url.pathname.startsWith('/guide/')) return;
  if (request.mode === 'navigate') { ev.respondWith(naviguer(request)); return; }
  // Une page ouverte avec une version plus récente prend ses fichiers au serveur.
  const v = url.searchParams.get('v');
  if (url.pathname === '/guide/d/liste.json' || (v && v !== VERSION) || request.cache === 'no-cache' || request.cache === 'reload') { if (v && v !== VERSION) ev.respondWith(fetch(request).catch(() => fichier(sansVersion(request.url)))); return; }
  ev.respondWith(fichier(url.pathname));
});
