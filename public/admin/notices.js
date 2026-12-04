// « Notices »: the manuals of the appliances, as links to the manufacturer's own file (never a copy on our server).
// The app shows « Ma notice » in the sheet of an equipment the customer has, chosen from the model noted for it, and the
// manual on the solution of an error code. Administrator and content editor only.

import { esc, toast } from '/shared/common.js';

export function registerNoticesView(VIEWS, { api, openForm, pageHeader, bind }) {
  VIEWS.notices = async (el) => {
    const { notices } = await api('GET', '/api/admin/notices');
    const brands = [...new Set(notices.map((n) => n.brand))].sort((a, b) => a.localeCompare(b, 'fr'));
    el.innerHTML = `${pageHeader('Notices', '<button class="btn primary" data-act="add">+ Nouvelle notice</button>')}
      <p class="muted">Un lien vers la notice sur le site du fabricant : l’appli le montre au client dans la fiche de son appareil (« Ma notice ») et sous la solution d’un code d’erreur. Rien n’est copié sur le serveur : la notice reste toujours à jour. ${notices.length} notices.</p>
      ${brands
        .map(
          (b) => `<details class="card" open><summary><strong>${esc(b)}</strong></summary>
          <table class="table"><thead><tr><th>Modèle</th><th>Notice</th><th>Équipements</th><th></th></tr></thead><tbody>
          ${notices
            .map((n, i) => ({ n, i }))
            .filter(({ n }) => n.brand === b)
            .map(({ n, i }) => `<tr><td>${esc(n.model)}</td><td><a href="${esc(n.url)}" target="_blank" rel="noopener">${esc(n.title)}</a>${n.lang !== 'fr' ? ` <span class="muted">(${esc(n.lang)})</span>` : ''}</td><td class="muted">${esc((n.eq || []).join(', '))}</td><td class="row-actions"><button class="btn small" data-act="edit" data-id="${i}">Modifier</button><button class="btn small danger" data-act="del" data-id="${i}">Supprimer</button></td></tr>`)
            .join('')}
          </tbody></table></details>`
        )
        .join('') || '<p class="muted">Aucune notice.</p>'}`;

    const save = async (next, message) => {
      await api('PUT', '/api/admin/notices', { notices: next });
      toast(message);
      VIEWS.notices(el);
    };
    const fields = [
      { name: 'brand', label: 'Marque', required: true },
      { name: 'model', label: 'Modèle(s)', hint: 'Par exemple « Combi D 4 / D 6 ».' },
      { name: 'title', label: 'Titre montré au client', full: true, hint: 'Par exemple « Mode d’emploi du chauffage Combi D ».' },
      { name: 'lang', label: 'Langue', type: 'select', options: [['fr', 'Français'], ['en', 'Anglais'], ['de', 'Allemand']] },
      { name: 'url', label: 'Lien de la notice (site du fabricant)', full: true, required: true, hint: 'Commence par https://' },
      { name: 'eq', label: 'Équipements concernés (identifiants, séparés par des virgules)', full: true, hint: 'Par exemple « trumad » pour le Truma Combi Diesel, « frigo » pour un réfrigérateur.' },
      { name: 'match', label: 'Mots qui reconnaissent le modèle (séparés par des virgules)', full: true, hint: 'Cherchés dans le modèle noté pour l’appareil du client, par exemple « combi d, d 6 ». Sans mot reconnu, la notice est proposée dans « Trouver la notice de mon modèle ».' },
    ];
    const list = (t) => String(t || '').split(',').map((x) => x.trim()).filter(Boolean);
    const toValues = (n) => ({ ...n, eq: (n.eq || []).join(', '), match: (n.match || []).join(', ') });
    const fromForm = (d, old = {}) => ({ ...old, ...d, eq: list(d.eq), match: list(d.match) });

    bind(el, {
      add: () =>
        openForm({
          title: 'Nouvelle notice',
          fields,
          values: { lang: 'fr' },
          onSubmit: (d) => save([...notices, fromForm(d)], 'Notice ajoutée : visible dans les applications'),
        }),
      edit: (i) =>
        openForm({
          title: `${notices[i].brand} ${notices[i].model}`,
          fields,
          values: toValues(notices[i]),
          onSubmit: (d) => save(notices.map((n, k) => (k === i ? fromForm(d, n) : n)), 'Notice enregistrée : visible dans les applications'),
        }),
      del: (i) => {
        if (!confirm(`Supprimer la notice ${notices[i].title} ?`)) return;
        save(notices.filter((_, k) => k !== i), 'Notice supprimée').catch((err) => toast(err.message, 'error'));
      },
    });
  };
}
