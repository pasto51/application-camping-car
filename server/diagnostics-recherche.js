'use strict';

// Breakdowns and worries of camping-car owners found by a wide search (forums, makers' help pages, stores, assistance
// statistics), in six themes: water, electricity, gas / heating / cooling, the cell, the base vehicle, life on board.
// Each new diagnostic is a funnel (simplest check first, one cause per end, the workshop last); each addition puts one
// more check in front of a question or an answer of an existing diagnostic; the new error codes go to the « codes »
// list. Data: server/seed/diag-recherche.json (sources kept with each entry). Applied once (« 2026-12-06-recherche »).

const { applyChanges } = require('./diagnostics-audit');
const { mergeCodes } = require('./codes');

const SOLVED = ['Oui, c’est réglé', 'Non, rien ne change'];
const copy = (x) => JSON.parse(JSON.stringify(x));

// The check put in front of a node: « yes » ends on its cause, « no » goes on to what was there.
const wrap = (c, node) => ({ t: c.q, o: c.o || SOLVED, n: [copy(c.leaf), node] });

function addCheck(tree, add) {
  if (add.apres === 'début') return { tree: wrap(add.check, tree), hit: true };
  let hit = false;
  const visit = (n) => {
    if (!n || n.cause || hit) return n;
    if (String(n.t).startsWith(add.apres)) {
      hit = true;
      return wrap(add.check, n);
    }
    const k = n.o.indexOf(add.apres);
    if (k >= 0) {
      hit = true;
      n.n[k] = wrap(add.check, n.n[k]);
      return n;
    }
    n.n = n.n.map(visit);
    return n;
  };
  const out = visit(tree);
  return { tree: out, hit };
}

function applyRecherche(db, data = require('./seed/diag-recherche.json')) {
  let n = applyChanges(db, { news: data.news || [] });
  const missed = [...(applyChanges.missed || [])];
  for (const add of data.adds || []) {
    const row = db.prepare('SELECT data FROM diagnostics WHERE id = ?').get(add.diag);
    if (!row) { missed.push(`${add.diag} (absent)`); continue; }
    const d = JSON.parse(row.data);
    if (!d.tree) { missed.push(`${add.diag} (liste de causes)`); continue; }
    const { tree, hit } = addCheck(d.tree, add);
    if (!hit) { missed.push(`${add.diag} : ${String(add.apres).slice(0, 50)}`); continue; }
    d.tree = tree;
    if (add.kw && !String(d.kw || '').includes(add.kw)) d.kw = `${d.kw || ''} ${add.kw}`.trim();
    db.prepare("UPDATE diagnostics SET data = ?, updated_at = datetime('now') WHERE id = ?").run(JSON.stringify(d), d.id);
    n++;
  }
  if (data.codes && data.codes.length) n += mergeCodes(db, data.codes);
  applyRecherche.missed = missed;
  return n;
}

module.exports = { applyRecherche, addCheck };
