// Le confort en plus, une fois la page affichée : recherche en direct, dessin, calculs, pages gardées, hors réseau.
// Rien n'est envoyé : la recherche se fait ici, les pages gardées restent dans ce navigateur.
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const V = document.body.dataset.version;
  const donnees = (f) => fetch(`/guide/d/${f}?v=${V}`).then((r) => { if (!r.ok) throw new Error(f); return r.json(); });
  const memo = { lire(k, d) { try { return JSON.parse(localStorage.getItem(`guide-${k}`)) ?? d; } catch { return d; } }, ecrire(k, v) { try { localStorage.setItem(`guide-${k}`, JSON.stringify(v)); return true; } catch { return false; } } };

  // ---------- Recherche ----------
  let moteurs;
  const preparer = () => (moteurs = moteurs || Promise.all([donnees('index.json'), donnees('codes.json')]).then(([i, c]) => ({ textes: Recherche.creer(i), codes: Recherche.creerCodes(c) })).catch((err) => { moteurs = null; throw err; }));
  async function chercher(q, combien, enCours) {
    const m = await preparer();
    return { resultats: m.textes.chercher(q, combien, { enCours }), codes: m.codes.chercher(q) };
  }
  const zone = $('#resultats') || $('#direct'); const direct = zone && zone.id === 'direct';
  const form = $('[data-chercher]'); let tour = 0;
  async function montrer(q, enCours) {
    const n = ++tour;
    if (!q.trim()) { zone.innerHTML = direct ? '' : Rendu.resultats('', []); return; }
    const attente = setTimeout(() => { if (n === tour && !zone.innerHTML) zone.innerHTML = '<p>Je cherche…</p>'; }, 250);
    try {
      const r = await chercher(q, direct ? 5 : 20, enCours);
      if (n !== tour) return;
      zone.innerHTML = Rendu.resultats(q, r.resultats, r.codes);
      if (direct && !r.codes.codes.length && r.resultats.length >= 5) zone.insertAdjacentHTML('beforeend', `<p><a href="/guide/recherche#q=${encodeURIComponent(q)}">Voir toutes les réponses</a></p>`);
    } catch {
      if (n === tour) zone.innerHTML = '<p>La recherche ne se charge pas : vérifiez le réseau, puis réessayez.</p>';
    } finally { clearTimeout(attente); }
  }
  // La question reste après le # : elle n'est jamais envoyée au serveur.
  const dansAdresse = () => { const h = new URLSearchParams(location.hash.slice(1)).get('q'); return h ?? new URLSearchParams(location.search).get('q') ?? ''; };
  if (form) {
    const input = $('input', form); let minuterie;
    input.addEventListener('focus', () => preparer().catch(() => {}), { once: true });
    form.addEventListener('submit', (ev) => {
      ev.preventDefault();
      const q = input.value.trim(); if (!q) { input.focus(); return; }
      input.blur();
      if (zone && !direct) { history.replaceState(null, '', `/guide/recherche#q=${encodeURIComponent(q)}`); montrer(q); } else location.href = `/guide/recherche#q=${encodeURIComponent(q)}`;
    });
    if (zone) {
      input.addEventListener('input', () => {
        clearTimeout(minuterie);
        minuterie = setTimeout(() => { const q = input.value; if (!direct) history.replaceState(null, '', q.trim() ? `/guide/recherche#q=${encodeURIComponent(q)}` : '/guide/recherche'); montrer(q, true); }, 180);
      });
    }
    if (zone && !direct) {
      const lancer = () => { const q = dansAdresse(); input.value = q; if (q) montrer(q); else if (matchMedia('(hover: hover)').matches) input.focus(); };
      addEventListener('hashchange', lancer); lancer();
    }
    for (const a of $$('[data-essai]')) a.href = `/guide/recherche#q=${encodeURIComponent(a.dataset.essai)}`;
  }

  // ---------- Dessin : le nom et l'endroit s'allument ensemble ----------
  for (const el of $$('[data-zone]')) {
    const allumer = (on) => $$(`[data-zone="${el.dataset.zone}"]`).forEach((x) => x.classList.toggle('vu', on));
    el.addEventListener('pointerenter', () => allumer(true)); el.addEventListener('pointerleave', () => allumer(false));
    el.addEventListener('focus', () => allumer(true)); el.addEventListener('blur', () => allumer(false));
  }

  // ---------- Panne pas à pas : sans recharger la page ----------
  const panne = $('[data-panne]');
  if (panne) {
    const avert = $('[data-avert]', panne);
    if (!memo.lire('compris', false)) {
      avert.hidden = false; panne.classList.add('attente');
      $('[data-compris]', avert).addEventListener('click', () => { memo.ecrire('compris', true); avert.hidden = true; panne.classList.remove('attente'); $('#pas h2').focus(); });
    }
    const pas = $('#pas'); let p = null;
    donnees(`themes/${panne.dataset.theme}.json`).then((d) => { p = d.pannes[panne.dataset.panne]; }).catch(() => {});
    const afficher = () => { pas.innerHTML = Rendu.panneCorps(p, new URLSearchParams(location.search).get('c')); };
    pas.addEventListener('click', (ev) => {
      const a = ev.target.closest('a[data-pas]');
      if (!a || !p || ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.button) return;
      ev.preventDefault(); history.pushState(null, '', a.href); afficher();
      $('h2', pas).focus({ preventScroll: true }); pas.scrollIntoView({ block: 'start' });
    });
    addEventListener('popstate', () => { if (p) afficher(); else location.reload(); });
  }

  // ---------- Codes d'une marque : filtrer ----------
  const filtre = $('[data-filtre]');
  if (filtre) {
    filtre.hidden = false;
    const ouverts = $$('.groupe').map((g) => g.open);
    $('input', filtre).addEventListener('input', (ev) => {
      const k = Recherche.code(ev.target.value);
      $$('.groupe').forEach((g, i) => {
        let n = 0;
        for (const li of $$('li', g)) { const ok = !k || li.dataset.code.split(' ').some((c) => c.includes(k)); li.hidden = !ok; if (ok) n++; }
        g.hidden = !n; g.open = k ? n > 0 : ouverts[i];
      });
    });
  }

  // ---------- Calculateurs ----------
  const outil = $('[data-outil]');
  if (outil) {
    const id = outil.dataset.outil; const sortie = $('#resultat');
    const charge = id === 'electricite' ? donnees('soleil.json') : Promise.resolve({});
    const garde = memo.lire(`outil-${id}`, null);
    if (garde) for (const el of outil.elements) if (el.name) { if (el.type === 'checkbox') el.checked = !!garde[el.name]; else if (garde[el.name] !== undefined) el.value = garde[el.name]; }
    const calculer = async (enregistrer) => {
      const v = Object.fromEntries(new FormData(outil));
      sortie.innerHTML = Rendu.RESULTATS[id](v, await charge);
      if (enregistrer) memo.ecrire(`outil-${id}`, v);
      const [gros, dit] = ['strong', 'span'].map((x) => $(`.gros ${x}`, sortie).textContent);
      bandeau.innerHTML = '<strong></strong><a href="#resultat">Voir le détail</a>'; bandeau.firstChild.textContent = gros; bandeau.title = dit;
    };
    // Sur un téléphone, le résultat reste visible en bas pendant qu'on règle.
    const bandeau = $('[data-bandeau]'); bandeau.hidden = false;
    if ('IntersectionObserver' in window) new IntersectionObserver(([x]) => { bandeau.hidden = x.isIntersecting; }).observe(sortie);
    outil.addEventListener('submit', (ev) => ev.preventDefault());
    outil.addEventListener('input', () => calculer(true)); calculer(false);
  }

  // ---------- Pages gardées, partage ----------
  const garder = $('[data-garder]');
  const toutes = () => memo.lire('favoris', []);
  if (garder) {
    const [g, i, ...t] = garder.dataset.garder.split('|'); const titre = t.join('|');
    const la = () => toutes().some((x) => x[0] === g && x[1] === i);
    const maj = () => { garder.textContent = la() ? 'Page gardée. La retirer' : 'Garder cette page'; };
    garder.hidden = false; maj();
    garder.addEventListener('click', () => { const l = toutes().filter((x) => !(x[0] === g && x[1] === i)); if (!la()) l.unshift([g, i, titre]); if (!memo.ecrire('favoris', l)) alert('Votre navigateur ne permet pas de garder des pages (navigation privée ?).'); maj(); });
  }
  const liste = $('#favoris');
  if (liste && toutes().length) {
    const dessiner = () => { liste.innerHTML = toutes().length ? `<ul class="liens">${toutes().map((x) => Rendu.ligneLien(x)).join('')}</ul><p><button type="button" class="bouton clair">Tout effacer</button></p>` : '<p class="note">Aucune page gardée.</p>'; const b = $('button', liste); if (b) b.addEventListener('click', () => { memo.ecrire('favoris', []); dessiner(); }); };
    dessiner();
  }
  const partager = $('[data-partager]');
  if (partager && (navigator.share || navigator.clipboard)) {
    partager.hidden = false;
    partager.addEventListener('click', async () => {
      const url = location.origin + location.pathname;
      try { if (navigator.share) await navigator.share({ title: partager.dataset.partager, url }); else { await navigator.clipboard.writeText(url); partager.textContent = 'Lien copié'; } } catch { /* partage annulé */ }
    });
  }

  // ---------- Phrases à montrer en grand ----------
  if ($('[data-phrase]')) {
    const d = document.createElement('dialog'); d.innerHTML = '<p></p><p></p><button type="button" class="bouton clair">Fermer</button>'; document.body.append(d);
    $('button', d).addEventListener('click', () => d.close()); d.addEventListener('click', (ev) => { if (ev.target === d) d.close(); });
    for (const b of $$('[data-phrase]')) b.addEventListener('click', () => { const [p1, p2] = $$('p', d); p1.textContent = b.dataset.phrase; p1.dir = 'rtl' in b.dataset ? 'rtl' : 'ltr'; p2.textContent = b.dataset.fr; d.showModal(); });
  }

  // ---------- Hors réseau ----------
  if ('serviceWorker' in navigator && 'caches' in window) {
    navigator.serviceWorker.register('/guide/sw.js', { scope: '/guide/' }).catch(() => {});
    const bloc = $('#telecharger');
    const charger = async (avance) => {
      const l = await fetch('/guide/d/liste.json').then((r) => { if (!r.ok) throw new Error('liste'); return r.json(); });
      const cache = await caches.open(`guide-${l.version}`); const reste = [...l.fichiers]; let fait = 0;
      const un = async () => { for (let f = reste.shift(); f; f = reste.shift()) { const url = `/guide/${f}`; const r = await fetch(url, { cache: 'no-cache' }); if (!r.ok) throw new Error(f); await cache.put(url, r); avance((100 * ++fait) / l.fichiers.length); } };
      await Promise.all([un(), un(), un(), un()]);
      await cache.put('/guide/complet', new Response(l.version));
      memo.ecrire('complet', true);
    };
    (async () => {
      const complet = await (await caches.open(`guide-${V}`)).match('/guide/complet');
      // Gardé un jour, puis effacé par le téléphone ou par l'application voisine : on le remet sans rien demander.
      if (!complet && memo.lire('complet', false) && navigator.onLine) { await charger(() => {}).catch(() => {}); }
      if (!bloc) return;
      if (complet) { bloc.innerHTML = '<p><strong>Le guide est sur ce téléphone.</strong> Il se mettra à jour tout seul quand vous aurez du réseau.</p>'; return; }
      bloc.innerHTML = '<p><button type="button" class="bouton">Garder tout le guide sur ce téléphone</button></p><p class="note">Environ 2 Mo à télécharger.</p>';
      $('button', bloc).addEventListener('click', async () => {
        bloc.innerHTML = '<p>Téléchargement…</p><progress max="100" value="0"></progress>';
        const barre = $('progress', bloc);
        try {
          await charger((n) => { barre.value = n; });
          if (navigator.storage && navigator.storage.persist) navigator.storage.persist();
          bloc.innerHTML = '<p><strong>C’est fait.</strong> Tout le guide marche maintenant sans réseau sur ce téléphone.</p>';
        } catch { bloc.innerHTML = '<p>Le téléchargement s’est arrêté. Vérifiez le réseau et la place libre, puis rechargez cette page pour réessayer.</p>'; }
      });
    })();
  }
})();
