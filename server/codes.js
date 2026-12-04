'use strict';

// Error codes of the appliances (Truma, Dometic, Thetford, Alde, Webasto…): typed in the app's search, a code opens its
// solution directly (what it means, what to check in order, what the workshop does, a store product). Kept in the
// catalogue under « codes », editable in the back-office (« Codes d'erreur »); rebuilt field by field on save.

const KINDS = ['frigo', 'chauffage', 'eauchaude', 'clim', 'wc', 'energie', 'autre'];
const RDV = ['atelier', 'etanch', 'revision', 'gaz', 'hiv', 'frigo', 'chauf', 'eauch', 'energie', 'chassis', 'sat', 'souci'];
const KIND_RDV = { frigo: 'frigo', chauffage: 'chauf', eauchaude: 'eauch', clim: 'atelier', wc: 'atelier', energie: 'energie', autre: 'souci' };

const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const ident = (v) => (typeof v === 'string' && /^[a-z0-9_-]{1,40}$/i.test(v) ? v : null);
const slug = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

function cleanCode(c, i = 0) {
  if (!c || typeof c !== 'object') throw new Error(`Code n° ${i + 1} invalide`);
  const code = str(c.code, 40);
  const meaning = str(c.meaning, 400);
  const brand = str(c.brand, 40);
  if (!code || !meaning || !brand) throw new Error(`Code n° ${i + 1} : marque, code et signification obligatoires`);
  const kind = KINDS.includes(c.kind) ? c.kind : 'autre';
  const out = {
    id: ident(c.id) || slug(`${brand}-${c.appliance || ''}-${code}`) || `code-${i + 1}`,
    brand,
    appliance: str(c.appliance, 120),
    models: str(c.models, 200),
    kind,
    code,
    aliases: (Array.isArray(c.aliases) ? c.aliases : []).map((a) => str(a, 40)).filter(Boolean).slice(0, 12),
    meaning,
    steps: (Array.isArray(c.steps) ? c.steps : []).map((s) => str(s, 400)).filter(Boolean).slice(0, 8),
    workshop: str(c.workshop, 400),
    product: str(c.product, 160) || 'Aucun produit nécessaire',
    safety: str(c.safety, 300),
    rdv: RDV.includes(c.rdv) ? c.rdv : KIND_RDV[kind],
    source: /^https:\/\/[^\s"<>]{1,400}$/.test(String(c.source || '')) ? c.source : '',
  };
  const eq = (Array.isArray(c.eq) ? c.eq : []).map(ident).filter(Boolean).slice(0, 10);
  if (eq.length) out.eq = eq;
  if (Array.isArray(c.variant) && c.variant.length === 2 && ident(c.variant[0]) && Array.isArray(c.variant[1])) {
    const vals = c.variant[1].map(ident).filter(Boolean);
    if (vals.length) out.variant = [c.variant[0], vals];
  }
  return out;
}

function cleanCodes(list) {
  if (!Array.isArray(list)) throw new Error('Format invalide');
  if (list.length > 2000) throw new Error('Trop de codes');
  const seen = new Set();
  return list.map((c, i) => {
    const out = cleanCode(c, i);
    for (let k = 2; seen.has(out.id); k++) out.id = `${out.id.slice(0, 52).replace(/-\d+$/, '')}-${k}`;
    seen.add(out.id);
    return out;
  });
}

// Adds the codes the catalogue does not have yet (by id): the owner's edits and deletions of the others are kept.
function mergeCodes(db, entries) {
  const row = db.prepare("SELECT value FROM catalog WHERE key = 'codes'").get();
  const list = row ? JSON.parse(row.value) : [];
  const have = new Set(list.map((c) => c.id));
  let n = 0;
  for (const c of cleanCodes(entries)) {
    if (have.has(c.id)) continue;
    list.push(c);
    n++;
  }
  if (n) db.prepare("INSERT INTO catalog (key, value) VALUES ('codes', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')").run(JSON.stringify(list));
  return n;
}

module.exports = { cleanCode, cleanCodes, mergeCodes, KINDS, RDV };
