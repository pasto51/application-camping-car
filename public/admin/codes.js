// « Codes d'erreur »: the error codes of the appliances (Truma, Dometic, Thetford, Alde, Webasto…) and their solution,
// opened directly when a customer types the code in the app's search. Administrator and content editor only.
// The whole list is saved at once; the server rebuilds each code field by field (server/codes.js).

import { esc, toast } from '/shared/common.js';

const KINDS = [
  ['chauffage', 'Chauffage'],
  ['eauchaude', 'Eau chaude'],
  ['frigo', 'Réfrigérateur'],
  ['clim', 'Climatisation'],
  ['wc', 'Toilettes'],
  ['energie', 'Énergie (batterie, chargeur, solaire)'],
  ['autre', 'Autre'],
];

export function registerCodesView(VIEWS, { api, openForm, pageHeader, bind }) {
  VIEWS.codes = async (el, filter = '') => {
    const [{ codes }, motifs] = await Promise.all([api('GET', '/api/admin/codes'), api('GET', '/api/admin/catalog/motifs').then((r) => r.value || [])]);
    const norm = (t) => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
    const shown = codes.map((c, i) => ({ c, i })).filter(({ c }) => !filter || norm([c.brand, c.appliance, c.models, c.code, ...(c.aliases || []), c.meaning].join(' ')).includes(norm(filter)));
    const groups = new Map();
    for (const x of shown) {
      const key = `${x.c.brand} · ${x.c.appliance}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(x);
    }
    el.innerHTML = `${pageHeader('Codes d’erreur', '<button class="btn primary" data-act="add">+ Nouveau code</button>')}
      <p class="muted">Quand un client tape un code dans « J’ai un souci » (par exemple « E122H » ou « F01 »), l’appli ouvre directement sa solution : ce que veut dire le code, ce qu’il peut vérifier dans l’ordre, ce que fait l’atelier et le produit qui peut l’aider. ${codes.length} codes.</p>
      <input type="search" class="search" id="codesearch" placeholder="Chercher une marque, un appareil ou un code" value="${esc(filter)}" style="max-width:420px;margin:8px 0 16px">
      ${[...groups.entries()]
        .map(
          ([g, list]) => `<details class="card" ${filter ? 'open' : ''}><summary><strong>${esc(g)}</strong> <span class="muted">(${list.length})</span></summary>
          <table class="table"><thead><tr><th>Code</th><th>Ce qu’il veut dire</th><th></th></tr></thead><tbody>
          ${list.map(({ c, i }) => `<tr><td><strong>${esc(c.code)}</strong></td><td>${esc(c.meaning)}</td><td class="row-actions"><button class="btn small" data-act="edit" data-id="${i}">Modifier</button><button class="btn small danger" data-act="del" data-id="${i}">Supprimer</button></td></tr>`).join('')}
          </tbody></table></details>`
        )
        .join('') || '<p class="muted">Aucun code ne correspond.</p>'}`;

    const search = el.querySelector('#codesearch');
    search.addEventListener('change', () => VIEWS.codes(el, search.value.trim()));
    const save = async (next, message) => {
      await api('PUT', '/api/admin/codes', { codes: next });
      toast(message);
      VIEWS.codes(el, filter);
    };
    const fields = [
      { name: 'brand', label: 'Marque', required: true },
      { name: 'appliance', label: 'Appareil', hint: 'Par exemple « Réfrigérateur à absorption (série N4000) ».' },
      { name: 'models', label: 'Modèles concernés', full: true },
      { name: 'kind', label: 'Type d’appareil', type: 'select', options: KINDS },
      { name: 'code', label: 'Code, tel qu’il s’affiche', required: true },
      { name: 'aliases', label: 'Autres façons de l’écrire (séparées par des virgules)', full: true, hint: 'Par exemple « E122H, E 122 ». Les espaces et les zéros devant le chiffre sont déjà pris en compte.' },
      { name: 'meaning', label: 'Ce que veut dire ce code', type: 'textarea', rows: 2, required: true },
      { name: 'steps', label: 'Ce que le client peut vérifier, dans l’ordre (une étape par ligne)', type: 'textarea', rows: 5, hint: 'Rien à démonter, jamais de remède maison.' },
      { name: 'workshop', label: 'Si rien n’a suffi : ce que fait l’atelier', type: 'textarea', rows: 2 },
      { name: 'product', label: 'Produit qui peut aider (vendu en magasin)', hint: 'Nom générique, sans référence. « Aucun produit nécessaire » si rien n’a de sens.' },
      { name: 'safety', label: 'Sécurité (gaz, fumée, 230 V…)', type: 'textarea', rows: 2 },
      { name: 'rdv', label: 'Motif du rendez-vous atelier', type: 'select', options: motifs.map((m) => [m.id, m.t || m.id]) },
      { name: 'eq', label: 'Équipements concernés (identifiants, séparés par des virgules)', full: true, hint: 'Le code passe en premier chez les clients qui ont cet équipement, par exemple « trumac » ou « frigo ».' },
      { name: 'source', label: 'Source (lien vers la notice)', full: true },
    ];
    const toValues = (c) => ({ ...c, aliases: (c.aliases || []).join(', '), steps: (c.steps || []).join('\n'), eq: (c.eq || []).join(', ') });
    const fromForm = (d, old = {}) => ({
      ...old,
      ...d,
      aliases: d.aliases.split(',').map((x) => x.trim()).filter(Boolean),
      steps: d.steps.split('\n').map((x) => x.trim()).filter(Boolean),
      eq: d.eq.split(',').map((x) => x.trim()).filter(Boolean),
    });

    bind(el, {
      add: () =>
        openForm({
          title: 'Nouveau code d’erreur',
          fields,
          values: { kind: 'chauffage', product: 'Aucun produit nécessaire', rdv: 'souci' },
          onSubmit: (d) => save([...codes, fromForm(d)], 'Code ajouté : visible dans les applications'),
        }),
      edit: (i) =>
        openForm({
          title: `Code ${codes[i].code} · ${codes[i].brand}`,
          fields,
          values: toValues(codes[i]),
          onSubmit: (d) => save(codes.map((c, k) => (k === i ? fromForm(d, c) : c)), 'Code enregistré : visible dans les applications'),
        }),
      del: (i) => {
        if (!confirm(`Supprimer le code ${codes[i].code} (${codes[i].brand}) ?`)) return;
        save(codes.filter((_, k) => k !== i), 'Code supprimé').catch((err) => toast(err.message, 'error'));
      },
    });
  };
}
