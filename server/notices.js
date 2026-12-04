'use strict';

// Manuals of the appliances (« Notices »): a link to the manufacturer's own PDF, never a copy on our server (copyright,
// always the last version, nothing heavy in the backups). Matched to the customer's equipment by its identifier and
// the model noted for it (« Combi D 6 » → the Combi D manual), and to the error codes of the same appliance.
// Kept in the catalogue under « notices », editable in the back-office; rebuilt field by field on save.

const str = (v, max) => (typeof v === 'string' ? v.replace(/\s+/g, ' ').trim().slice(0, max) : '');
const ident = (v) => (typeof v === 'string' && /^[a-z0-9_-]{1,40}$/i.test(v) ? v : null);
const slug = (t) => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60);

function cleanNotice(n, i = 0) {
  if (!n || typeof n !== 'object') throw new Error(`Notice n° ${i + 1} invalide`);
  const brand = str(n.brand, 40);
  const url = String(n.url || '').trim();
  if (!brand || !/^https:\/\/[^\s"<>]{1,500}$/.test(url)) throw new Error(`Notice n° ${i + 1} : marque et lien (https://…) obligatoires`);
  const model = str(n.model, 120);
  const out = {
    id: ident(n.id) || slug(`${brand}-${model}-${n.title || ''}`) || `notice-${i + 1}`,
    brand,
    model,
    title: str(n.title, 160) || `Notice ${brand} ${model}`.trim(),
    lang: ['fr', 'en', 'de'].includes(n.lang) ? n.lang : 'fr',
    url,
    eq: (Array.isArray(n.eq) ? n.eq : []).map(ident).filter(Boolean).slice(0, 10),
    match: (Array.isArray(n.match) ? n.match : []).map((m) => str(m, 40).toLowerCase()).filter(Boolean).slice(0, 20),
  };
  return out;
}

function cleanNotices(list) {
  if (!Array.isArray(list)) throw new Error('Format invalide');
  if (list.length > 1000) throw new Error('Trop de notices');
  const seen = new Set();
  return list.map((n, i) => {
    const out = cleanNotice(n, i);
    for (let k = 2; seen.has(out.id); k++) out.id = `${out.id.slice(0, 52).replace(/-\d+$/, '')}-${k}`;
    seen.add(out.id);
    return out;
  });
}

// Adds the manuals the catalogue does not have yet (by link): the owner's edits and deletions of the others are kept.
function mergeNotices(db, entries) {
  const row = db.prepare("SELECT value FROM catalog WHERE key = 'notices'").get();
  const list = row ? JSON.parse(row.value) : [];
  const have = new Set(list.map((n) => n.url));
  let n = 0;
  for (const x of cleanNotices(entries)) {
    if (have.has(x.url)) continue;
    list.push(x);
    have.add(x.url);
    n++;
  }
  if (n) db.prepare("INSERT INTO catalog (key, value) VALUES ('notices', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')").run(JSON.stringify(cleanNotices(list)));
  return n;
}

module.exports = { cleanNotice, cleanNotices, mergeNotices };
