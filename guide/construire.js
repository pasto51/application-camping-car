'use strict';
// Construit les données du guide (guide/donnees/) à partir de :
//   - la recherche : docs/guide-recherche/*.json
//   - les diagnostics, codes d'erreur et notices de l'application (base neuve, créée le temps de la construction)
// À relancer après toute correction de la recherche : node guide/construire.js
// Le serveur du guide lit seulement guide/donnees/ : rien n'est construit sur l'hébergement.

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { THEMES, ZONES, FREQUENTES, URGENCES, themeDiag, PAR_ID } = require('./themes');
const Recherche = require('./public/recherche');

const SOURCE = path.join(__dirname, '..', 'docs', 'guide-recherche');
const SORTIE = path.join(__dirname, 'donnees');

const lire = (nom) => JSON.parse(fs.readFileSync(path.join(SOURCE, nom), 'utf8'));
const fichiers = (debut) => fs.readdirSync(SOURCE).filter((f) => f.startsWith(debut) && f.endsWith('.json')).sort();
const uniques = (liste) => [...new Set(liste)];
const slug = (s) => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);
const alertes = [];

// ---------- Contenu de l'application (base neuve, jamais celle du serveur) ----------
function lireAppli() {
  const dossier = fs.mkdtempSync(path.join(os.tmpdir(), 'guide-'));
  try {
    require('../server/app').createApp({ dataDir: dossier, dbFile: path.join(dossier, 'app.db'), adminEmail: '', adminPassword: '', log: () => {} });
    const db = new DatabaseSync(path.join(dossier, 'app.db'), { readOnly: true });
    const diagnostics = db.prepare('SELECT id, data FROM diagnostics ORDER BY sort').all().map((r) => ({ ...JSON.parse(r.data), id: r.id }));
    const catalogue = (cle) => JSON.parse(db.prepare('SELECT value FROM catalog WHERE key = ?').get(cle).value);
    const res = { diagnostics, codes: catalogue('codes'), notices: catalogue('notices') };
    db.close();
    return res;
  } finally {
    fs.rmSync(dossier, { recursive: true, force: true });
  }
}

// ---------- Sites écartés : jamais lus, jamais cités ----------
const ecartes = lire('sites-ecartes.json');
const estEcarte = (url) => {
  try {
    const h = new URL(url).hostname.toLowerCase();
    return ecartes.some((s) => h === s || h.endsWith(`.${s}`));
  } catch { return true; }
};
const nettoyerSources = (liste) => (liste || []).map((s) => (typeof s === 'string' ? { url: s } : s))
  .filter((s) => /^https?:\/\//.test(s.url || '') && !estEcarte(s.url))
  .map((s) => ({ url: s.url, titre: s.titre || new URL(s.url).hostname.replace(/^www\./, ''), ...(s.langue && s.langue !== 'fr' ? { langue: s.langue } : {}) }));

// ---------- Pannes pas à pas ----------
// Feuille : { c: cause, g: geste, p: produit, s: sécurité, a: atelier, u: urgent } ; nœud : { q: question, r: [réponses], n: [suites] }
function feuille(f) {
  const res = { c: f.cause || '', g: f.geste || '' };
  if (f.prod && !/^aucun/i.test(f.prod)) res.p = f.prod;
  if (f.sec) res.s = f.sec;
  if (f.pro || f.rdv === 'atelier') res.a = 1;
  if (f.urgent) res.u = 1;
  return res;
}
function noeud(t) {
  return Array.isArray(t.o) && t.o.length ? { q: t.t, r: t.o, n: t.n.map(noeud) } : feuille(t);
}
// Deux diagnostics de l'appli sont encore des listes de causes : on les déroule en questions, de la plus simple à la plus technique.
const FIN = { nowater: ['Rien de tout cela : il faut un contrôle du circuit.', 'L’atelier contrôle la pompe, ses branchements et les tuyaux.'], antman: ['Rien de tout cela : il faut tester l’antenne.', 'L’atelier teste le bloc de réception et le câble avec un appareil de mesure.'] };
function deroulerCauses(d) {
  const causes = Object.fromEntries(d.elim.causes.map((c) => [c.k, c]));
  const suite = (cles) => {
    const c = cles.map((k) => causes[k]).sort((a, b) => a.p - b.p);
    return c.reduceRight((reste, x) => ({ q: x.test, r: [`Oui : ${x.yes.charAt(0).toLowerCase()}${x.yes.slice(1)}`, 'Non, tout est normal de ce côté'], n: [feuille(x.r), reste] }), { c: FIN[d.id][0], g: FIN[d.id][1], a: 1 });
  };
  const toutes = d.elim.causes.map((c) => c.k);
  const cles = (k) => (Array.isArray(k) ? k : k && k.no ? toutes.filter((x) => !k.no.includes(x)) : toutes);
  const [q1, q2] = d.elim.qs;
  return {
    q: q1.t, r: q1.o,
    n: q1.k.map((k1) => {
      const ici = cles(k1);
      if (ici.length < 4) return suite(ici);
      return { q: q2.t, r: q2.o, n: q2.k.map((k2) => suite(ici.filter((x) => cles(k2).includes(x)))) };
    }),
  };
}

// ---------- Construction ----------
function construire() {
  const appli = lireAppli();
  const fusions = lire('fusions.json');
  const vrai = (id) => { let i = id; while (fusions[i]) i = fusions[i]; return i; };

  // 1. Fiches : fusion des doublons, mots de liaison, sources autorisées seulement
  const brutes = fichiers('fiches-').flatMap(lire);
  const fiches = new Map(brutes.filter((f) => !fusions[f.id]).map((f) => [f.id, { ...f, mots: [...f.mots], voir: [...f.voir], chiffres: [...f.chiffres], sources: [...f.sources] }]));
  for (const f of brutes.filter((x) => fusions[x.id])) {
    const garde = fiches.get(vrai(f.id));
    if (!garde) { alertes.push(`fusion sans fiche : ${f.id}`); continue; }
    garde.mots.push(f.titre, ...f.mots);
    garde.sources.push(...f.sources);
    garde.voir.push(...f.voir);
    if (!garde.chiffres.length) garde.chiffres.push(...f.chiffres);
    if (!garde.attention) garde.attention = f.attention;
  }
  const liens = new Map();
  for (const l of fichiers('liens-').flatMap(lire)) liens.set(vrai(l.id), [...(liens.get(vrai(l.id)) || []), ...l.mots]);

  const tableaux = fichiers('tables-').flatMap((f) => lire(f).map((t) => ({ ...t, theme: { climat: 'climat', eau: 'eau', energie: 'energie', entretien: 'entretien', gaz: 'gaz', porteur: 'porteur', securite: 'securite', vie: 'vie', voyage: 'voyage' }[f.slice(7, -5)] || 'vie', sources: nettoyerSources(t.sources) })));
  const pays = [...lire('pays-sud.json'), ...lire('pays-nord-est.json')].map((p) => ({ ...p, sources: nettoyerSources(p.sources) }));

  // 2. Pannes de l'appli
  const pannes = new Map();
  for (const d of appli.diagnostics) {
    const arbre = d.elim ? deroulerCauses(d) : noeud(d.tree);
    pannes.set(d.id, { id: d.id, theme: themeDiag(d), titre: d.label, kw: d.kw || '', arbre, ...(d.urgent ? { urgent: 1 } : {}), sources: nettoyerSources(d.sources) });
  }
  for (const id of Object.keys(PAR_ID)) if (!pannes.has(id)) alertes.push(`thème pour une panne inconnue : ${id}`);

  const ou = (id) => (fiches.has(id) ? 'f' : pannes.has(id) ? 'p' : pays.some((p) => p.id === id) ? 'y' : tableaux.some((t) => t.id === id) ? 't' : null);
  const titreDe = (id) => fiches.get(id)?.titre || pannes.get(id)?.titre || pays.find((p) => p.id === id)?.pays || tableaux.find((t) => t.id === id)?.titre;

  // 3. Liens « voir aussi » dans les deux sens
  const versPanne = new Map();
  for (const f of fiches.values()) {
    f.mots = uniques([...f.mots, ...(liens.get(f.id) || [])]);
    f.voir = uniques(f.voir.map(vrai)).filter((id) => { if (id === f.id) return false; if (!ou(id)) { alertes.push(`voir inconnu : ${f.id} → ${id}`); return false; } return true; });
    f.sources = nettoyerSources(f.sources).filter((s, i, l) => l.findIndex((x) => x.url === s.url) === i);
    if (!f.sources.length) alertes.push(`fiche sans source : ${f.id}`);
    for (const id of f.voir) if (pannes.has(id)) versPanne.set(id, [...(versPanne.get(id) || []), f.id]);
  }
  for (const id of liens.keys()) if (!ou(id)) alertes.push(`liens vers inconnu : ${id}`);
  for (const p of pannes.values()) {
    p.voir = (versPanne.get(p.id) || []).slice(0, 8);
    p.mots = uniques([...(liens.get(p.id) || [])]);
  }
  for (const z of ZONES) for (const id of z.ids) if (!ou(id)) alertes.push(`zone ${z.id} : ${id} inconnu`);
  for (const id of [...FREQUENTES, ...URGENCES.map((u) => u.id)]) if (!ou(id)) alertes.push(`accueil : ${id} inconnu`);

  // 4. Codes d'erreur : ceux de l'appli d'abord (déjà validés), puis la recherche ; les codes au sens identique sont réunis
  const cle = (c) => `${c.brand}|${Recherche.code(c.code)}`;
  const deja = new Set(appli.codes.map(cle));
  const groupes = new Map();
  for (const c of [...appli.codes, ...fichiers('codes-').flatMap(lire).filter((x) => !deja.has(cle(x)))]) {
    const g = [c.brand, c.appliance, c.meaning, c.steps.join('|'), c.workshop].join('§');
    if (!groupes.has(g)) groupes.set(g, { ...c, codes: [], source: [] });
    const x = groupes.get(g);
    if (!x.codes.some((y) => y.c === c.code)) x.codes.push({ c: c.code, a: (c.aliases || []).filter((a) => Recherche.code(a) !== Recherche.code(c.code)) });
    if (c.source && !estEcarte(c.source)) x.source.push(c.source);
    if (c.models && x.models && !x.models.includes(c.models) && x.models.length < 200) x.models += `, ${c.models}`;
  }
  const marques = new Map();
  const MEME_MARQUE = { 'Mercedes-Benz': 'Mercedes', 'Pössl / E-BOX': 'Pössl', 'Lippert (Happijac)': 'Lippert', 'Lippert (LCI)': 'Lippert', 'Schaudt / Lippert': 'Schaudt', 'Teleco / Telair': 'Teleco', 'ten Haaft (Oyster)': 'Ten Haaft', 'Victron Energy': 'Victron' };
  const marque = (n) => MEME_MARQUE[n] || n;
  for (const g of groupes.values()) {
    const m = slug(marque(g.brand));
    if (!marques.has(m)) marques.set(m, { id: m, nom: marque(g.brand), codes: [], notices: [] });
    const liste = marques.get(m).codes;
    let id = slug(`${m}-${g.codes[0].c}`);
    for (let n = 2; liste.some((x) => x.id === id); n++) id = `${slug(`${m}-${g.codes[0].c}`)}-${n}`;
    liste.push({ id, codes: g.codes, appareil: g.appliance || '', modeles: g.models || '', genre: g.kind || '', sens: g.meaning, etapes: g.steps, atelier: g.workshop || '', produit: /^aucun/i.test(g.product || '') ? '' : g.product || '', attention: g.safety || '', couleur: g.couleur || '', rouler: g.rouler || '', sources: uniques(g.source) });
  }

  for (const m of marques.values()) m.codes.sort((a, b) => a.appareil.localeCompare(b.appareil, 'fr') || a.codes[0].c.localeCompare(b.codes[0].c, 'fr', { numeric: true }));

  // 5. Notices : liens vers les fabricants seulement
  const notices = [...appli.notices, ...lire('notices.json')].filter((n, i, l) => /^https?:/.test(n.url) && !estEcarte(n.url) && l.findIndex((x) => x.url === n.url) === i);
  for (const n of notices) {
    const m = slug(marque(n.brand));
    if (!marques.has(m)) marques.set(m, { id: m, nom: marque(n.brand), codes: [], notices: [] });
    marques.get(m).notices.push({ modele: n.model, titre: n.title, langue: n.lang, url: n.url, ...(n.pro ? { pro: 1 } : {}), ...(n.type === 'guide' ? { guide: 1 } : {}) });
  }
  const listeMarques = [...marques.values()].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));

  // 6. Index de recherche : [genre, id, titre, thème, mots (séparés par |), réponse]
  const index = [
    ...[...fiches.values()].map((f) => ['f', f.id, f.titre, f.theme, f.mots.join('|'), f.reponse, f.type]),
    ...[...pannes.values()].map((p) => ['p', p.id, p.titre, p.theme, [...p.mots, p.kw].join('|'), (p.arbre.r || []).join(' '), 'panne']),
    ...tableaux.map((t) => ['t', t.id, t.titre, t.theme, '', t.colonnes.join(' '), 'tableau']),
    ...pays.map((p) => ['y', p.id, p.pays, 'voyage', (liens.get(p.id) || []).join('|'), '', 'pays']),
  ];
  const indexCodes = listeMarques.filter((m) => m.codes.length || m.notices.length).map((m) => ({
    id: m.id, nom: m.nom, n: m.notices.length,
    codes: m.codes.map((c) => [c.id, c.codes.map((x) => [x.c, ...x.a].join('|')).join('||'), c.appareil, c.sens.length > 150 ? `${c.sens.slice(0, 147)}…` : c.sens]),
  }));

  // 7. Vidéos : rattachées à la fiche qui répond à la même question (titres relevés sur YouTube, vidéos non visionnées)
  const moteur = Recherche.creer(index);
  const videos = lire('videos.json').filter((v) => /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/.test(v.url));
  let rattachees = 0;
  for (const v of videos.sort((a, b) => (b.langue === 'fr') - (a.langue === 'fr') || (b.vues || 0) - (a.vues || 0))) {
    const x = { titre: v.titre, chaine: v.chaine, url: v.url, duree: v.duree || '', langue: v.langue || 'fr' };
    v.court = x;
    const r = moteur.chercher(v.pour || v.titre, 3).find((y) => (y.genre === 'f' || y.genre === 'p') && y.note > 0.62);
    const cible = r && (r.genre === 'f' ? fiches.get(r.id) : pannes.get(r.id));
    if (cible && cible.theme === v.theme) { (cible.videos = cible.videos || []).length < 3 && cible.videos.push(x) && rattachees++; }
  }

  // ---------- Écriture ----------
  fs.rmSync(SORTIE, { recursive: true, force: true });
  fs.mkdirSync(path.join(SORTIE, 'themes'), { recursive: true });
  fs.mkdirSync(path.join(SORTIE, 'marques'), { recursive: true });
  const ecrire = (nom, donnees) => fs.writeFileSync(path.join(SORTIE, nom), JSON.stringify(donnees));

  const voirLiens = (ids) => ids.map((id) => [ou(id), id, titreDe(id)]);
  const parTheme = Object.fromEntries(THEMES.map((t) => [t.id, { id: t.id, fiches: {}, pannes: {}, tableaux: {}, videos: [] }]));
  for (const f of fiches.values()) {
    if (!parTheme[f.theme]) { alertes.push(`thème inconnu : ${f.theme} (${f.id})`); continue; }
    parTheme[f.theme].fiches[f.id] = { id: f.id, type: f.type, titre: f.titre, reponse: f.reponse, verifier: f.verifier, etapes: f.etapes, solutions: f.solutions, chiffres: f.chiffres, attention: f.attention, astuce: f.astuce, voir: voirLiens(f.voir), sources: f.sources, confiance: f.confiance, ...(f.videos ? { videos: f.videos } : {}) };
  }
  for (const p of pannes.values()) parTheme[p.theme].pannes[p.id] = { id: p.id, titre: p.titre, arbre: p.arbre, ...(p.urgent ? { urgent: 1 } : {}), voir: voirLiens(p.voir), sources: p.sources, ...(p.videos ? { videos: p.videos } : {}) };
  for (const t of tableaux) parTheme[t.theme].tableaux[t.id] = { id: t.id, titre: t.titre, colonnes: t.colonnes, lignes: t.lignes, notes: t.notes, sources: t.sources };
  for (const v of videos) if (parTheme[v.theme]) parTheme[v.theme].videos.push({ ...v.court, sujet: v.sujet });
  for (const t of THEMES) ecrire(`themes/${t.id}.json`, parTheme[t.id]);
  for (const m of listeMarques) ecrire(`marques/${m.id}.json`, m);
  ecrire('pays.json', pays);
  ecrire('index.json', index);
  ecrire('codes.json', indexCodes);
  const soleil = lire('climat-et-soleil.json');
  ecrire('soleil.json', { source: soleil.source, villes: Object.fromEntries(Object.entries(soleil.villes).map(([n, v]) => [n, { s: v.soleil_kwh_m2_jour.map((x) => Math.round(x * 100) / 100), t: (v.t_moy || []).map(Math.round) }])) });

  const nCodes = listeMarques.reduce((n, m) => n + m.codes.reduce((k, c) => k + c.codes.length, 0), 0);
  ecrire('sommaire.json', {
    fiches: fiches.size, pannes: pannes.size, codes: nCodes, notices: notices.length, tableaux: tableaux.length, pays: pays.length, videos: videos.length,
    marques: listeMarques.filter((m) => m.codes.length).length,
    themes: Object.fromEntries(THEMES.map((t) => [t.id, Object.keys(parTheme[t.id].fiches).length + Object.keys(parTheme[t.id].pannes).length])),
    titres: Object.fromEntries(uniques([...ZONES.flatMap((z) => z.ids), ...FREQUENTES, ...URGENCES.map((u) => u.id)]).filter(ou).map((id) => [id, [ou(id), titreDe(id)]])),
  });
  return { fiches: fiches.size, pannes: pannes.size, codes: nCodes, groupes: groupes.size, notices: notices.length, tableaux: tableaux.length, pays: pays.length, videos: videos.length, rattachees };
}

if (require.main === module) {
  console.log(construire());
  if (alertes.length) console.log(`\n${alertes.length} alertes :\n- ${alertes.join('\n- ')}`);
}
module.exports = { construire, alertes };
