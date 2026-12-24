// Pages du guide : le même code fabrique la page sur le serveur (connecté) et dans le téléphone (hors ligne, voir sw.js).
// Tout texte passe par e() ; aucune donnée d'un visiteur n'entre ici, sauf sa question (échappée aussi).
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique(require('./calculs'), require('./recherche'), require('./dessin'));
  else racine.Rendu = fabrique(racine.Calculs, racine.Recherche, racine.Dessin);
}(typeof self !== 'undefined' ? self : this, (Calculs, Recherche, Dessin) => {
  'use strict';

  const NOM = 'Le Grand Guide du camping-car';
  const brut = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  // Le même, avec les espaces insécables du français : jamais de « : » ni de « °C » seul en début de ligne.
  const e = (s) => brut(String(s ?? '').replace(/ ([:;?!»%€])/g, '\u00a0$1').replace(/« /g, '«\u00a0').replace(/(\d) (?=(?:°C|V|W|A|Ah|Wh|kWh|kg|g|km|km\/h|m|cm|mm|l|L|h|min|t|bars?|litres?|tonnes?|jours?|ans|mois|\d{3})(?![a-zà-ÿ0-9]))/gi, '$1\u00a0'));
  const lien = (url) => (/^https?:\/\//.test(url) ? brut(url) : '#');
  const nombre = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
  const majuscule = (s) => s.charAt(0).toUpperCase() + s.slice(1);

  const TYPES = {
    panne: { nom: 'Panne', signe: 'triangle', titre: 'J’ai une panne', texte: 'Quelque chose ne marche plus' },
    manque: { nom: 'Il me manque', signe: 'carre', titre: 'Il me manque quelque chose', texte: 'Pas assez de courant, d’eau, de place, de confort' },
    projet: { nom: 'Projet', signe: 'fleche', titre: 'Je prépare un voyage ou un projet', texte: 'Grand froid, désert, long voyage, achat, travaux' },
    'savoir-faire': { nom: 'Comment faire', signe: 'rond', titre: 'Comment faire ?', texte: 'Les gestes, pas à pas' },
    vie: { nom: 'Vie à bord', signe: 'carre', titre: 'Vivre à bord', texte: 'Les habitudes de ceux qui roulent depuis longtemps' },
    admin: { nom: 'Règles et papiers', signe: 'interdit', titre: 'Règles et papiers', texte: 'Permis, assurance, stationnement, amendes' },
    tableau: { nom: 'Tableau', signe: 'carre' }, pays: { nom: 'Pays', signe: 'fleche' }, code: { nom: 'Code d’erreur', signe: 'triangle' },
  };
  const SIGNES = {
    triangle: '<svg class="signe" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.6 22.4 21H1.6Z" class="s-j"/><path d="M12 9v5.4" class="s-t"/><circle cx="12" cy="17.4" r="1.25" class="s-n"/></svg>',
    carre: '<svg class="signe" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="3.5" class="s-b"/><path d="M12 7v10M7 12h10" class="s-w"/></svg>',
    fleche: '<svg class="signe" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 5h14l6.4 7L16 19H2Z" class="s-v"/><path d="M6 12h9M12 8.6 15.4 12 12 15.4" class="s-w"/></svg>',
    rond: '<svg class="signe" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.4" class="s-b"/><path d="M8 12.4 11 15.4 16.4 9" class="s-w"/></svg>',
    interdit: '<svg class="signe" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" class="s-r"/><path d="M9 9h6M9 12h6M9 15h4" class="s-t"/></svg>',
  };
  const signe = (type) => SIGNES[(TYPES[type] || TYPES['savoir-faire']).signe];

  const CHEMINS = { f: 'f', p: 'p', y: 'pays', t: 't' };
  const adresse = (genre, id) => `/guide/${CHEMINS[genre] || 'f'}/${encodeURIComponent(id)}`;
  const QUI = { 'soi-même': ['soi', 'À faire soi-même'], magasin: ['mag', 'Au magasin d’accessoires'], atelier: ['ate', 'À l’atelier'] };

  // « Phrase. • point • point » devient un paragraphe et une liste.
  function texte(s) {
    const [debut, ...points] = String(s || '').split(/\s*•\s+/);
    return `${debut.trim() ? `<p>${e(debut.trim())}</p>` : ''}${points.length ? `<ul>${points.map((p) => `<li>${e(p.trim())}</li>`).join('')}</ul>` : ''}`;
  }
  const ligneLien = ([genre, id, titre], type) => `<li><a class="ligne" href="${adresse(genre, id)}">${type || genre !== 'f' ? signe(type || { p: 'panne', y: 'pays', t: 'tableau' }[genre]) : ''}<span>${e(titre)}</span></a></li>`;
  const filAriane = (...l) => `<nav class="fil" aria-label="Où suis-je"><a href="/guide/">Accueil</a>${l.filter(Boolean).map(([t, h]) => ` <span aria-hidden="true">›</span> ${h ? `<a href="${h}">${e(t)}</a>` : `<span>${e(t)}</span>`}`).join('')}</nav>`;
  const section = (titre, corps, classe = '') => (corps ? `<section class="bloc ${classe}"><h2>${titre}</h2>${corps}</section>` : '');
  const sources = (l) => (l && l.length ? `<details class="sources"><summary>${l.length > 1 ? `Les ${l.length} sources` : 'La source'} de cette page</summary><ul>${l.map((s) => `<li><a href="${lien(s.url)}" rel="noopener nofollow" target="_blank">${e(s.titre)}</a>${s.langue ? ` <small>(${e({ en: 'en anglais', de: 'en allemand', es: 'en espagnol', nl: 'en néerlandais', it: 'en italien', ar: 'en arabe', pt: 'en portugais', no: 'en norvégien', sv: 'en suédois', da: 'en danois', fi: 'en finnois' }[s.langue] || s.langue)})</small>` : ''}</li>`).join('')}</ul></details>` : '');
  const videos = (l, titre = 'En vidéo') => (l && l.length ? section(titre, `<ul class="videos">${l.map((v) => `<li><a href="${lien(v.url)}" rel="noopener nofollow" target="_blank"><strong>${e(v.titre)}</strong><small>${e(v.chaine)}${v.duree ? `, ${e(v.duree)}` : ''}${v.langue && v.langue !== 'fr' ? `, ${e({ en: 'en anglais', de: 'en allemand', es: 'en espagnol', nl: 'en néerlandais', it: 'en italien', ar: 'en arabe', pt: 'en portugais' }[v.langue] || v.langue)}` : ''}</small></a></li>`).join('')}</ul><p class="note">Trouvées sur YouTube d’après leur titre. Nous ne les avons pas vérifiées : en cas de doute, suivez la page.</p>`) : '');
  const actions = (genre, id, titre) => `<div class="actions"><button type="button" class="bouton clair" data-garder="${e(genre)}|${e(id)}|${e(titre)}" hidden>Garder cette page</button><button type="button" class="bouton clair" data-partager="${e(titre)}" hidden>Partager</button><a class="bouton clair" href="mailto:contact@horsol.fr?subject=${encodeURIComponent(`Guide : erreur sur « ${titre} »`)}">Signaler une erreur</a></div>`;
  const AIDE = '<p class="note">Ce guide est une aide. Il ne remplace pas l’avis d’un professionnel : en cas de doute, arrêtez et demandez à un atelier.</p>';

  // ---------- Recherche ----------
  const champ = (q = '', grand = false) => `<form class="chercher${grand ? ' grand' : ''}" action="/guide/recherche" method="get" role="search" data-chercher>
    <label for="q">${grand ? 'Dites-le avec vos mots' : 'Chercher dans le guide'}</label>
    <div class="champ"><input id="q" name="q" type="search" value="${brut(q)}" autocomplete="off" autocapitalize="none" spellcheck="false" enterkeyhint="search" maxlength="160" placeholder="${grand ? 'Ma batterie est vide le matin' : 'Votre question ou un code d’erreur'}"><button type="submit"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg><span>Chercher</span></button></div></form>`;
  function carteResultat(r) {
    const t = TYPES[r.type] || TYPES['savoir-faire'];
    const extrait = r.genre === 'p' ? 'Dépannage pas à pas : répondez aux questions.' : r.genre === 'y' ? 'Dormir, vitesses, péages, gaz, règles, pièges.' : r.genre === 't' ? 'Tableau de chiffres.' : r.reponse;
    return `<li><a class="resultat" href="${adresse(r.genre, r.id)}">${signe(r.genre === 'p' ? 'panne' : r.type)}<span><small>${e(r.genre === 'p' ? 'Dépannage pas à pas' : t.nom)}</small><strong>${e(r.titre)}</strong><span class="extrait">${e(extrait.length > 190 ? `${extrait.slice(0, 187).replace(/\s\S*$/, '')}…` : extrait)}</span></span></a></li>`;
  }
  // res : résultats de Recherche.creer().chercher ; codes : résultat de creerCodes().chercher
  function resultats(q, res, codes) {
    if (!q.trim()) return '<p class="note">Écrivez votre problème comme vous le diriez à un ami, ou tapez le code affiché par l’appareil.</p>';
    const c = codes || { codes: [], marques: [], total: 0 };
    const mieux = Math.max(0, ...res.map((r) => r.note));
    const bons = res.filter((r, i) => r.note > Math.max(0.33, mieux * 0.5) || (i < 3 && r.note > 0.22));
    let h = '';
    if (c.codes.length) {
      const l = c.codes.slice(0, 6);
      h += `<h2>${l.length > 1 ? 'Ce code peut venir de plusieurs appareils' : 'Ce code'}</h2><ul class="liste">${l.map((x) => `<li><a class="resultat code" href="/guide/code/${e(x.marque)}/${e(x.id)}?c=${encodeURIComponent(x.code)}"><b class="plaque">${e(x.code)}</b><span><small>${e(x.nom)}${x.appareil ? `, ${e(x.appareil)}` : ''}</small><strong>${e(x.sens)}</strong></span></a></li>`).join('')}</ul>`;
      if (c.total > l.length && c.marques[0]) h += `<p><a href="/guide/codes/${e(c.marques[0].id)}">Tous les codes ${e(c.marques[0].nom)}</a></p>`;
    }
    for (const m of c.marques.slice(0, 2)) {
      h += `<p class="marque-liens"><strong>${e(m.nom)}</strong>${m.codes ? ` <a class="puce" href="/guide/codes/${e(m.id)}">Codes d’erreur</a>` : ''}${m.notices ? ` <a class="puce" href="/guide/notices/${e(m.id)}">Notices</a>` : ''}</p>`;
    }
    if (bons.length) h += `${c.codes.length ? '<h2>À lire aussi</h2>' : ''}<ul class="liste">${bons.map(carteResultat).join('')}</ul>`;
    if (!h) h = `<div class="vide"><p><strong>Rien trouvé pour « ${e(q)} ».</strong></p><p>Essayez avec d’autres mots, plus simples : l’appareil, puis ce qu’il fait. Par exemple « frigo ne refroidit plus ».</p></div>`;
    return `${h}<p class="manque">Vous n’avez pas trouvé ? <a href="mailto:contact@horsol.fr?subject=${encodeURIComponent('Guide : question sans réponse')}&amp;body=${encodeURIComponent(q)}">Envoyez-nous votre question</a>, nous l’ajouterons au guide.</p>`;
  }

  // ---------- Fiche ----------
  function fiche(f, theme) {
    const etapes = f.etapes.length ? `<ol class="etapes">${f.etapes.map((x) => `<li>${e(x)}</li>`).join('')}</ol>` : '';
    const verifier = f.verifier.length ? `<div class="verifs">${f.verifier.map((v) => `<div class="verif"><h3>${e(v.quoi)}</h3><p>${e(v.comment)}</p>${v.si ? `<p class="si">${e(v.si)}</p>` : ''}</div>`).join('')}</div>` : '';
    const solutions = f.solutions.length ? `<div class="solutions">${f.solutions.map((s) => `<article class="solution"><h3>${e(s.nom)}</h3>${s.pour ? `<p>${e(s.pour)}</p>` : ''}<dl>${s.plus ? `<div class="plus"><dt>Pour</dt><dd>${e(s.plus)}</dd></div>` : ''}${s.moins ? `<div class="moins"><dt>Contre</dt><dd>${e(s.moins)}</dd></div>` : ''}${s.budget ? `<div><dt>Budget</dt><dd>${e(s.budget)}</dd></div>` : ''}</dl><p class="qui">${String(s.qui || '').split('|').map((q) => QUI[q]).filter(Boolean).map(([c, t]) => `<span class="q-${c}">${t}</span>`).join('')}</p></article>`).join('')}</div>` : '';
    return {
      titre: f.titre, description: f.reponse,
      html: `${filAriane([theme.nom, `/guide/theme/${theme.id}`])}<article class="fiche">
<p class="type">${signe(f.type)} ${e((TYPES[f.type] || {}).nom || '')}</p><h1>${e(f.titre)}</h1><p class="reponse">${e(f.reponse)}</p>
${f.attention ? `<div class="attention"><p><strong>Attention.</strong> ${e(f.attention)}</p></div>` : ''}
${theme.id === 'sante' ? '<div class="attention medecin"><p><strong>Cette page ne remplace pas un médecin.</strong> En cas d’urgence, appelez le <a href="tel:112">112</a> (partout en Europe) ou le <a href="tel:15">15</a> en France.</p></div>' : ''}
${section(f.type === 'panne' || f.type === 'manque' ? 'À vérifier d’abord' : 'À regarder', verifier)}
${section('Étape par étape', etapes)}
${section(f.solutions.length > 1 ? 'Les solutions' : 'La solution', solutions)}
${section('Les chiffres', f.chiffres.length ? `<ul class="chiffres">${f.chiffres.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : '')}
${f.astuce ? `<div class="astuce"><p><strong>L’astuce.</strong> ${e(f.astuce)}</p></div>` : ''}
${videos(f.videos)}
${section('Voir aussi', f.voir.length ? `<ul class="liens">${f.voir.map((v) => ligneLien(v)).join('')}</ul>` : '')}
${actions('f', f.id, f.titre)}
<footer class="pied-fiche"><p class="confiance c-${e(f.confiance)}">Fiabilité ${e({ 'élevée': 'élevée : plusieurs sources solides', moyenne: 'moyenne : sources peu nombreuses, à confirmer', faible: 'faible : à vérifier avant d’agir' }[f.confiance] || f.confiance)}.</p>${sources(f.sources)}${AIDE}</footer></article>`,
    };
  }

  // ---------- Panne pas à pas ----------
  // chemin : réponses déjà données, « 0.2.1 »
  function suivre(arbre, chemin) {
    let n = arbre; const pas = [];
    for (const c of String(chemin || '').split('.').filter((x) => /^\d{1,2}$/.test(x)).map(Number)) {
      if (!n.r || !n.n[c]) break;
      pas.push({ q: n.q, r: n.r[c], i: c });
      n = n.n[c];
    }
    return { n, pas };
  }
  function panneCorps(p, chemin) {
    const { n, pas } = suivre(p.arbre, chemin);
    const base = `/guide/p/${encodeURIComponent(p.id)}`;
    const vers = (l) => (l.length ? `${base}?c=${l.map((x) => (typeof x === 'number' ? x : x.i)).join('.')}` : base);
    const deja = pas.length ? `<details class="deja"><summary>${pas.length > 1 ? `Vos ${pas.length} réponses` : 'Votre réponse'}</summary><ol>${pas.map((x, i) => `<li><span>${e(x.q)}</span> <strong>${e(x.r)}</strong> <a href="${vers(pas.slice(0, i))}" data-pas>Changer</a></li>`).join('')}</ol></details>` : '';
    const retour = pas.length ? `<p class="retour"><a class="bouton clair" href="${vers(pas.slice(0, -1))}" data-pas>Revenir à la question d’avant</a> <a class="bouton clair" href="${base}" data-pas>Recommencer</a></p>` : '';
    if (n.r) {
      return `<div class="question" data-etape><p class="num">Question ${pas.length + 1}</p><h2 tabindex="-1">${e(n.q)}</h2><ul class="reponses">${n.r.map((r, i) => `<li><a href="${vers([...pas, i])}" data-pas>${e(r)}</a></li>`).join('')}</ul></div>${retour}${deja}`;
    }
    return `<div class="solution-panne${n.u ? ' urgent' : ''}" data-etape><p class="num">${pas.length ? 'Ce que nous pensons' : 'La réponse'}</p><h2 tabindex="-1">${e(n.c)}</h2>${n.s ? `<div class="attention"><p><strong>Sécurité.</strong> ${e(n.s)}</p></div>` : ''}${n.g ? `<h3>À faire</h3><p class="geste">${e(n.g)}</p>` : ''}${n.p ? `<h3>Au magasin d’accessoires</h3><p>${e(n.p)}</p>` : ''}${n.a ? '<p class="qui"><span class="q-ate">À confier à un atelier</span></p>' : ''}${AIDE}</div>${retour}${deja}`;
  }
  function panne(p, theme, chemin) {
    return {
      titre: p.titre, description: `Dépannage pas à pas : ${p.titre}. Répondez aux questions, une par une, jusqu’à la cause.`,
      html: `${filAriane([theme.nom, `/guide/theme/${theme.id}`])}<article class="fiche panne" data-panne="${e(p.id)}" data-theme="${e(theme.id)}"><p class="type">${signe('panne')} Dépannage pas à pas</p><h1>${e(p.titre)}</h1>
<div class="avert" data-avert hidden><p><strong>Avant de commencer.</strong> Ces dépannages sont une aide et ne remplacent pas l’avis d’un professionnel. Ne démontez jamais un appareil à gaz ni une installation 230 V.</p><p><button type="button" class="bouton" data-compris>J’ai compris</button></p></div>
<div id="pas" aria-live="polite">${panneCorps(p, chemin)}</div>
${videos(p.videos)}
${section('Voir aussi', p.voir.length ? `<ul class="liens">${p.voir.map((v) => ligneLien(v)).join('')}</ul>` : '')}
${actions('p', p.id, p.titre)}<footer class="pied-fiche">${sources(p.sources)}</footer></article>`,
    };
  }

  // ---------- Tableau ----------
  // Un nombre s'écrit avec une virgule, et avec une espace à partir de dix mille.
  const cellule = (v) => { const t = String(v ?? '').trim(); return e(/^-?\d+(\.\d+)?$/.test(t) ? t.replace(/^(-?\d{2,3})(\d{3})(?=\.|$)/, '$1\u202f$2').replace('.', ',') : t); };
  function tableau(t, theme) {
    // Une colonne « Source » pleine d'adresses et les notes internes ne servent pas à la lecture.
    const cols = t.colonnes.map((c, i) => [c, i]).filter(([c, i]) => !/^(source|origine)/i.test(c) && !t.lignes.every((l) => /^https?:/.test(String(l[i] ?? ''))));
    return {
      titre: t.titre, description: `${t.titre} : ${cols.map(([c]) => c).join(', ')}.`,
      html: `${filAriane(theme && [theme.nom, `/guide/theme/${theme.id}`], ['Tableaux', '/guide/tableaux'])}<article class="fiche large"><p class="type">${signe('tableau')} Tableau</p><h1>${e(t.titre)}</h1>
<div class="defile${cols.length > 3 ? ' en-cartes' : ''}" tabindex="0" role="region" aria-label="${e(t.titre)}"><table><thead><tr>${cols.map(([c]) => `<th scope="col">${e(c)}</th>`).join('')}</tr></thead><tbody>${t.lignes.map((l) => `<tr>${cols.map(([c, i], n) => (n ? `<td data-col="${e(c)}"${String(l[i] ?? '').trim() ? '' : ' class="rien"'}>${cellule(l[i])}</td>` : `<th scope="row">${cellule(l[i])}</th>`)).join('')}</tr>`).join('')}</tbody></table></div>
${t.notes ? `<p class="notes">${e(Array.isArray(t.notes) ? t.notes.join(' ') : t.notes)}</p>` : ''}${actions('t', t.id, t.titre)}<footer class="pied-fiche">${sources(t.sources)}</footer></article>`,
    };
  }

  // ---------- Pays ----------
  const PAYS_BLOCS = [
    ['nuit', 'Dormir sur la route'], ['camper_stationner', 'Stationner ou camper ?'], ['peages', 'Péages et vignettes'], ['villes_zones', 'Entrer dans les villes'], ['hiver', 'L’hiver'], ['gaz', 'Le gaz'], ['electricite', 'L’électricité'], ['eau_vidange', 'Eau et vidange'], ['animaux', 'Avec un animal'], ['papiers', 'Les papiers'], ['sante_urgences', 'Santé et urgences'], ['argent', 'L’argent'], ['meilleure_periode', 'Quand y aller'],
  ];
  function unPays(p) {
    const V = [['ville', 'En ville'], ['route', 'Sur route'], ['voie_rapide', 'Voie rapide'], ['autoroute', 'Autoroute']];
    const liste = (l) => (l && l.length ? `<ul>${l.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : '');
    const m = p.vitesse.moins_3t5 || {}; const g = p.vitesse.plus_3t5 || {};
    return {
      titre: `${p.pays} en camping-car`, description: `${p.pays} en camping-car : dormir, vitesses, péages, zones interdites, gaz, eau, papiers, pièges à connaître.`,
      html: `${filAriane(['Pays', '/guide/pays'])}<article class="fiche"><p class="type">${signe('pays')} Pays</p><h1>${e(p.pays)}</h1>
<nav class="sommaire" aria-label="Dans cette page">${[['nuit', 'Dormir'], ['vitesse', 'Vitesses'], ['peages', 'Péages'], ['obligatoire', 'Obligatoire'], ['gaz', 'Gaz'], ['pieges', 'Pièges']].map(([i, t]) => `<a class="puce" href="#${i}">${t}</a>`).join('')}</nav>
${PAYS_BLOCS.slice(0, 2).map(([k, t]) => (p[k] ? `<section class="bloc" id="${k}"><h2>${t}</h2>${texte(p[k])}</section>` : '')).join('')}
<section class="bloc" id="vitesse"><h2>Les vitesses (km/h)</h2><div class="defile" tabindex="0" role="region" aria-label="Vitesses"><table><thead><tr><th scope="col"></th><th scope="col">Jusqu’à 3,5 tonnes</th><th scope="col">Plus de 3,5 tonnes</th></tr></thead><tbody>${V.map(([k, t]) => `<tr><th scope="row">${t}</th><td>${e(m[k] || '')}</td><td>${e(g[k] || '')}</td></tr>`).join('')}</tbody></table></div></section>
<section class="bloc" id="obligatoire"><h2>Ce qui est obligatoire</h2>${liste(p.obligatoire)}</section>
${PAYS_BLOCS.slice(2).map(([k, t]) => (p[k] ? `<section class="bloc" id="${k}"><h2>${t}</h2>${texte(p[k])}</section>` : '')).join('')}
${p.dangers.length ? `<section class="bloc" id="dangers"><h2>Les dangers</h2>${liste(p.dangers)}</section>` : ''}
<section class="bloc" id="pieges"><h2>Pièges et arnaques</h2>${liste(p.arnaques_pieges)}</section>
${section('Bon à savoir', liste(p.bon_a_savoir))}
${actions('y', p.id, p.pays)}<footer class="pied-fiche"><p>Vérifié en ${e(new Date(`${String(p.verifie_le).slice(0, 10)}T12:00:00Z`).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' }))}. Les règles changent : revoyez les sites officiels avant de partir.</p>${sources(p.sources)}</footer></article>`,
    };
  }

  // ---------- Codes d'erreur ----------
  function unCode(m, c, demande) {
    const x = c.codes.find((y) => Recherche.code(y.c) === Recherche.code(demande)) || c.codes[0];
    const autres = c.codes.filter((y) => y !== x);
    const roul = c.rouler ? `<p class="rouler ${/^non/.test(c.rouler) ? 'non' : /^oui/.test(c.rouler) ? 'oui' : 'prudence'}"><strong>Peut-on rouler ?</strong> ${e(majuscule(c.rouler))}.</p>` : '';
    return {
      titre: `${x.c} : code ${m.nom}`, description: `${m.nom} ${x.c} : ${c.sens}`,
      html: `${filAriane(['Codes d’erreur', '/guide/codes'], [m.nom, `/guide/codes/${m.id}`])}<article class="fiche code"><p class="type">${signe('code')} ${e(m.nom)}${c.appareil ? `, ${e(c.appareil)}` : ''}</p><h1><span class="plaque">${e(x.c)}</span></h1><p class="reponse">${e(c.sens)}</p>${roul}
${c.attention ? `<div class="attention"><p><strong>Attention.</strong> ${e(c.attention)}</p></div>` : ''}
${section('À faire, dans l’ordre', c.etapes.length ? `<ol class="etapes">${c.etapes.map((s) => `<li>${e(s)}</li>`).join('')}</ol>` : '')}
${section('Si cela ne suffit pas', c.atelier ? `<p>${e(c.atelier)}</p>` : '')}
${section('Au magasin d’accessoires', c.produit ? `<p>${e(c.produit)}</p>` : '')}
${section('Autres façons de le voir', [...x.a, ...(c.couleur ? [`voyant ${c.couleur}`] : [])].length ? `<p>${[...x.a].map(e).join(', ')}${c.couleur ? `${x.a.length ? '. ' : ''}Affichage : ${e(c.couleur)}` : ''}.</p>` : '')}
${c.modeles ? `<p class="note">Modèles : ${e(c.modeles)}.</p>` : ''}
${autres.length ? `<details class="deja"><summary>${autres.length > 1 ? `${autres.length} autres codes veulent` : 'Un autre code veut'} dire la même chose</summary><p>${autres.map((y) => e(y.c)).join(', ')}.</p></details>` : ''}
${m.notices.length ? `<p><a class="bouton clair" href="/guide/notices/${e(m.id)}">Notices ${e(m.nom)}</a></p>` : ''}
<footer class="pied-fiche">${sources(c.sources.map((u) => ({ url: u, titre: 'Notice ou page où ce code est décrit' })))}${AIDE}</footer></article>`,
    };
  }
  function codesMarque(m) {
    const parAppareil = new Map();
    for (const c of m.codes) { const k = c.appareil || 'Autres'; if (!parAppareil.has(k)) parAppareil.set(k, []); parAppareil.get(k).push(c); }
    return {
      titre: `Codes d’erreur ${m.nom}`, description: `Tous les codes d’erreur ${m.nom} expliqués simplement : ce qu’ils veulent dire et que faire.`,
      html: `${filAriane(['Codes d’erreur', '/guide/codes'])}<h1>Codes d’erreur ${e(m.nom)}</h1>
<div class="filtre" data-filtre hidden><label for="filtre">Le code affiché</label><input id="filtre" type="search" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>
${[...parAppareil].map(([a, l], i) => `<details class="groupe" ${parAppareil.size === 1 || i === 0 ? 'open' : ''}><summary><strong>${e(a)}</strong> <small>${l.length} code${l.length > 1 ? 's' : ''}</small></summary><ul class="codes">${l.map((c) => `<li data-code="${brut(c.codes.map((x) => [x.c, ...x.a].map(Recherche.code).join(' ')).join(' '))}"><a href="/guide/code/${e(m.id)}/${e(c.id)}"><b class="plaque">${e(c.codes[0].c)}${c.codes.length > 1 ? ' …' : ''}</b><span>${e(c.sens)}</span></a></li>`).join('')}</ul></details>`).join('')}
${m.notices.length ? `<p><a class="bouton clair" href="/guide/notices/${e(m.id)}">Notices ${e(m.nom)}</a></p>` : ''}`,
    };
  }
  const listeMarques = (l, quoi) => `<ul class="marques">${l.map((m) => `<li><a href="/guide/${quoi}/${e(m.id)}">${e(m.nom)} <small>${quoi === 'codes' ? m.codes.length : m.n}</small></a></li>`).join('')}</ul>`;
  function notices(m) {
    const L = { fr: 'français', en: 'anglais', de: 'allemand', nl: 'néerlandais', it: 'italien', es: 'espagnol' };
    const ligne = (n) => `<li><a class="ligne" href="${lien(n.url)}" rel="noopener" target="_blank"><span><strong>${e(n.modele)}</strong><small>${e(n.titre)}${n.langue !== 'fr' ? ` (en ${e(L[n.langue] || n.langue)})` : ''}</small></span></a></li>`;
    const pour = m.notices.filter((n) => !n.pro); const pro = m.notices.filter((n) => n.pro);
    return {
      titre: `Notices ${m.nom}`, description: `Les notices ${m.nom}, sur le site du fabricant.`,
      html: `${filAriane(['Notices', '/guide/notices'])}<h1>Notices ${e(m.nom)}</h1><p>Ces liens ouvrent le document du fabricant. Il faut du réseau.</p><ul class="liens">${pour.map(ligne).join('')}</ul>${pro.length ? section('Notices de pose, pour l’atelier', `<ul class="liens">${pro.map(ligne).join('')}</ul>`) : ''}${m.codes.length ? `<p><a class="bouton clair" href="/guide/codes/${e(m.id)}">Codes d’erreur ${e(m.nom)}</a></p>` : ''}`,
    };
  }

  // ---------- Outils ----------
  const OUTILS = [
    ['electricite', 'Combien de jours tient ma batterie ?', 'Vos appareils, votre batterie, vos panneaux, le lieu et le mois'],
    ['eau', 'Combien de jours tient mon eau ?', 'Vos réservoirs et votre équipage'],
    ['gaz', 'Combien de jours tient mon gaz ?', 'La bouteille, le froid dehors, le chauffage'],
    ['poids', 'Suis-je trop lourd ?', 'Ce que vous emportez face au poids autorisé'],
  ];
  const num = (id, label, val, attrs = '', unite = '') => `<p class="num-champ"><label for="${id}">${e(label)}</label><span class="uni"><input id="${id}" name="${id}" type="number" inputmode="decimal" value="${val}" ${attrs}>${unite ? `<span class="unite">${e(unite)}</span>` : ''}</span></p>`;
  const choix = (id, label, l, val) => `<p class="num-champ"><label for="${id}">${e(label)}</label><select id="${id}" name="${id}">${l.map(([v, t]) => `<option value="${brut(v)}"${v === val ? ' selected' : ''}>${e(t)}</option>`).join('')}</select></p>`;
  const coche = (id, label, on) => `<p class="coche"><input type="checkbox" id="${id}" name="${id}"${on ? ' checked' : ''}><label for="${id}">${e(label)}</label></p>`;
  const FORMULAIRES = {
    electricite: (s) => `<fieldset><legend>Votre batterie de cellule</legend>${choix('type', 'Type', [['agm', 'AGM ou gel'], ['lithium', 'Lithium']], 'agm')}${num('ah', 'Capacité totale', 100, 'min="20" max="2000" step="5"', 'Ah')}</fieldset>
<fieldset><legend>Vos panneaux solaires</legend>${num('watts', 'Puissance (0 si vous n’en avez pas)', 100, 'min="0" max="3000" step="10"', 'W')}${choix('ville', 'Vous serez vers', Object.keys(s.villes).map((v) => [v, v]), 'Rochefort')}${choix('mois', 'Au mois de', Calculs.MOIS.map((m, i) => [String(i), m]), '6')}</fieldset>
<fieldset><legend>Ce que vous utilisez chaque jour</legend><div class="appareils">${Calculs.APPAREILS.map((a) => `<div class="appareil"><input type="checkbox" id="a-${a.id}" name="a-${a.id}"${a.on ? ' checked' : ''}><label for="a-${a.id}">${e(a.nom)}</label><span><input type="number" inputmode="decimal" id="h-${a.id}" name="h-${a.id}" value="${a.h}" min="0" max="24" step="0.05" aria-label="Heures par jour : ${e(a.nom)}"> h</span></div>`).join('')}</div></fieldset>`,
    eau: () => `<fieldset><legend>Vos réservoirs</legend>${num('propre', 'Eau propre', 100, 'min="5" max="600"', 'litres')}${num('grises', 'Eaux grises', 90, 'min="5" max="600"', 'litres')}</fieldset><fieldset><legend>Votre équipage</legend>${num('personnes', 'Personnes à bord', 2, 'min="1" max="8" step="1"')}${choix('usage', 'Votre usage', Object.entries(Calculs.EAU).map(([k, v]) => [k, `${v.nom} : ${v.dit} (${v.l} litres par personne)`]), 'courant')}</fieldset>`,
    gaz: () => `<fieldset><legend>Vos bouteilles</legend>${choix('kg', 'Bouteille', [['13', '13 kg'], ['11', '11 kg'], ['10', '10 kg'], ['6', '6 kg'], ['5', '5 kg'], ['2.75', '2,75 kg']], '13')}${num('bouteilles', 'Combien', 1, 'min="1" max="4" step="1"')}</fieldset><fieldset><legend>Le temps et le véhicule</legend>${num('dehors', 'Température moyenne dehors', 5, 'min="-35" max="40"', '°C')}${choix('isolation', 'Isolation du véhicule', [['bonne', 'Très bonne (prévu pour l’hiver)'], ['moyenne', 'Moyenne'], ['faible', 'Faible (fourgon, cabine non isolée)']], 'moyenne')}</fieldset><fieldset><legend>Ce qui marche au gaz</legend>${coche('chauffage', 'Le chauffage, 20 °C dedans', true)}${coche('frigo', 'Le frigo', true)}${coche('cuisine', 'La cuisine', true)}${coche('eauChaude', 'L’eau chaude', true)}</fieldset>`,
    poids: () => `<fieldset><legend>Votre carte grise</legend>${num('ptac', 'Poids maximum autorisé (case F.2)', 3500, 'min="1500" max="12000" step="5"', 'kg')}${num('vide', 'Poids en ordre de marche (case G)', 3000, 'min="1000" max="12000" step="5"', 'kg')}<p class="note">La case G compte déjà le conducteur (75 kg), le carburant, un peu d’eau et le gaz.</p></fieldset><fieldset><legend>Ce que vous emportez</legend>${Calculs.CHARGES.map((c) => num(`n-${c.id}`, c.nom, c.n, `min="0" max="${c.max}" step="1"`)).join('')}</fieldset>`,
  };
  const chiffre = (g, t) => `<p class="gros"><strong>${e(majuscule(g))}</strong><span>${e(t)}</span></p>`;
  const suite = (l) => `<ul class="liens">${l.map(([g, i, t]) => ligneLien([g, i, t])).join('')}</ul>`;
  const RESULTATS = {
    electricite(v, s) {
      const usage = {}; for (const a of Calculs.APPAREILS) if (v[`a-${a.id}`]) usage[a.id] = Calculs.nombre(v[`h-${a.id}`], 0, 24, a.h);
      const ville = s.villes[v.ville] || s.villes.Rochefort; const mois = Calculs.nombre(v.mois, 0, 11, 6);
      const r = Calculs.electricite({ usage, type: v.type, ah: Calculs.nombre(v.ah, 1, 5000, 100), watts: Calculs.nombre(v.watts, 0, 5000, 0), soleil: ville.s[mois] });
      const conseils = [];
      if (r.jours !== Infinity && r.jours < 2) conseils.push(['f', 'economiser-courant', 'Économiser le courant'], ['f', 'solaire-combien-watts', 'Combien de watts de panneaux me faut-il ?'], ['f', 'passer-au-lithium', 'Passer au lithium']);
      if (r.grosAppel) conseils.push(['f', 'convertisseur-choisir', 'Quel convertisseur choisir ?']);
      conseils.push(['f', 'mesurer-batterie', 'Mesurer sa batterie'], ['t', 'consommation-appareils', 'Combien consomme chaque appareil']);
      return `${chiffre(Calculs.jours(r.jours), r.jours === Infinity ? 'Vos panneaux couvrent votre consommation.' : 'sans rouler ni se brancher')}
<ul class="chiffres"><li>Vous consommez <strong>${nombre(r.besoin)} Wh</strong> par jour${r.gourmand ? `. Le plus gourmand : ${e(r.gourmand.nom.charAt(0).toLowerCase() + r.gourmand.nom.slice(1))} (${nombre(Math.round(r.gourmand.wh))} Wh)` : ''}.</li><li>Votre batterie donne <strong>${nombre(r.reserve)} Wh</strong> utilisables.</li><li>Vos panneaux rendent environ <strong>${nombre(r.apport)} Wh</strong> par jour en ${Calculs.MOIS[mois]} vers ${e(v.ville || 'Rochefort')}.</li>${r.wattsUtiles && r.jours !== Infinity ? `<li>Pour vivre du soleil seul, il faudrait environ <strong>${nombre(r.wattsUtiles)} W</strong> de panneaux${r.wattsUtiles > 900 ? ' : il n’y a pas la place sur un toit' : ''}.</li>` : ''}</ul>
${r.grosAppel && v.type !== 'lithium' ? '<div class="attention"><p><strong>Attention.</strong> Café, bouilloire ou micro-ondes tirent plus de 90 ampères d’un coup. Une seule batterie AGM ou gel s’effondre : gardez-les pour la borne, ou passez au lithium, avec un booster de charge et un gros convertisseur posés par l’atelier.</p></div>' : ''}
<p class="note">Moyenne d’un mois ordinaire, panneaux à plat et sans ombre. Un jour gris donne deux à cinq fois moins. Une vieille batterie tient bien moins longtemps.</p>${suite(conseils)}`;
    },
    eau(v) {
      const r = Calculs.eau({ propre: Calculs.nombre(v.propre, 1, 1000, 100), grises: Calculs.nombre(v.grises, 1, 1000, 90), personnes: Calculs.nombre(v.personnes, 1, 12, 2), usage: v.usage });
      return `${chiffre(Calculs.jours(r.jours), r.limite === 'grises' ? 'Ce sont les eaux grises qui débordent en premier.' : 'C’est l’eau propre qui manque en premier.')}<ul class="chiffres"><li>Vous utilisez environ <strong>${nombre(Math.round(r.parJour))} litres</strong> par jour.</li><li>Votre plein d’eau pèse <strong>${nombre(r.poids)} kg</strong>.</li></ul>${suite([['p', 'p_eau', 'Je manque d’eau au bout de deux ou trois jours'], ['t', 'eau-litres-par-usage', 'Combien de litres prend chaque usage']])}`;
    },
    gaz(v) {
      const r = Calculs.gaz({ kg: Calculs.nombre(v.kg, 1, 50, 13), bouteilles: Calculs.nombre(v.bouteilles, 1, 6, 1), dehors: Calculs.nombre(v.dehors, -40, 45, 10), isolation: v.isolation, chauffage: !!v.chauffage, frigo: !!v.frigo, cuisine: !!v.cuisine, eauChaude: !!v.eauChaude });
      const N = { chauffage: 'chauffage', frigo: 'frigo', cuisine: 'cuisine', eauChaude: 'eau chaude' };
      return `${chiffre(Calculs.jours(r.jours), `environ ${nombre(r.parJour)} g de gaz par jour`)}<ul class="chiffres">${Object.entries(r.parPoste).filter(([, g]) => g > 0).sort((a, b) => b[1] - a[1]).map(([k, g]) => `<li>${majuscule(N[k])} : <strong>${nombre(Math.round(g))} g</strong> par jour.</li>`).join('')}</ul>${r.butane ? '<div class="attention"><p><strong>Prenez du propane.</strong> Le butane ne sort plus de la bouteille quand il fait froid, même si elle est pleine.</p></div>' : ''}<p class="note">Le chauffage change beaucoup avec le vent, les portes ouvertes et l’isolation de la cabine : gardez toujours une bouteille d’avance.</p>${suite([['f', 'gaz-combien-hiver', 'Combien de gaz faut-il en hiver ?'], ['t', 'conso-gaz-appareils', 'Combien de gaz brûle chaque appareil']])}`;
    },
    poids(v) {
      const charges = {}; for (const c of Calculs.CHARGES) charges[c.id] = Calculs.nombre(v[`n-${c.id}`], 0, c.max, 0);
      const ptac = Calculs.nombre(v.ptac, 500, 20000, 3500);
      const r = Calculs.poids({ ptac, vide: Calculs.nombre(v.vide, 500, 20000, 3000), charges });
      return `${chiffre(r.reste >= 0 ? `Il reste ${nombre(r.reste)} kg` : `${nombre(-r.reste)} kg de trop`, r.reste >= 0 ? (r.reste < 100 ? 'La marge est courte : pesez avant de partir.' : 'sous le poids autorisé') : 'au-dessus du poids autorisé')}<ul class="chiffres"><li>Vous emportez <strong>${nombre(r.charge)} kg</strong>.</li><li>Total estimé : <strong>${nombre(r.total)} kg</strong> pour ${nombre(ptac)} kg autorisés.</li></ul><p class="note">Une estimation. Seule la balance compte, essieu par essieu.</p>${suite([['f', 'peser-essieux', 'Comment peser mon camping-car essieu par essieu ?'], ['f', 'surcharge-amende', 'Que risque-t-on en surcharge ?'], ['t', 'poids-gagner', 'Comment gagner du poids']])}`;
    },
  };
  // Résultat avec les valeurs de départ : la page est utile avant même de toucher aux réglages.
  function departOutil(id, s) {
    const v = {};
    if (id === 'electricite') { for (const a of Calculs.APPAREILS) { if (a.on) v[`a-${a.id}`] = 'on'; v[`h-${a.id}`] = a.h; } Object.assign(v, { type: 'agm', ah: 100, watts: 100, ville: 'Rochefort', mois: 6 }); }
    if (id === 'eau') Object.assign(v, { propre: 100, grises: 90, personnes: 2, usage: 'courant' });
    if (id === 'gaz') Object.assign(v, { kg: 13, bouteilles: 1, dehors: 5, isolation: 'moyenne', chauffage: 1, frigo: 1, cuisine: 1, eauChaude: 1 });
    if (id === 'poids') { v.ptac = 3500; v.vide = 3000; for (const c of Calculs.CHARGES) v[`n-${c.id}`] = c.n; }
    return RESULTATS[id](v, s);
  }
  function outil(id, s) {
    const o = OUTILS.find((x) => x[0] === id);
    return { titre: o[1], description: o[2], html: `${filAriane(['Outils', '/guide/outils'])}<h1>${e(o[1])}</h1><div class="avec-resultat"><form class="outil" data-outil="${id}">${FORMULAIRES[id](s)}</form><section class="resultat-outil" id="resultat">${departOutil(id, s)}</section></div><p class="bandeau" data-bandeau aria-live="polite" hidden></p><noscript><p>Pour changer les réglages, le calcul a besoin de JavaScript : activez-le dans votre navigateur.</p></noscript>` };
  }

  // ---------- Pages de liste ----------
  const listeFiches = (l) => `<ul class="liens">${l.map(([g, i, t, ty]) => ligneLien([g, i, t], ty)).join('')}</ul>`;
  function unTheme(t, d) {
    const parType = {}; for (const f of Object.values(d.fiches)) (parType[f.type] = parType[f.type] || []).push(['f', f.id, f.titre, f.type]);
    const tri = (l) => l.sort((a, b) => a[2].localeCompare(b[2], 'fr'));
    const bloc = (titre, l) => (l && l.length ? `<section class="bloc"><h2>${titre} <small>${l.length}</small></h2>${listeFiches(tri(l))}</section>` : '');
    return {
      titre: t.nom, description: `${t.nom} en camping-car : pannes, solutions, comment faire. ${t.court}.`,
      html: `${filAriane()}<h1>${e(t.nom)}</h1><p class="chapeau">${e(t.court)}</p>${champ()}
${bloc('Dépannage pas à pas', Object.values(d.pannes).map((p) => ['p', p.id, p.titre, 'panne']))}
${bloc('Pannes et soucis', parType.panne)}${bloc('Il me manque quelque chose', parType.manque)}${bloc('Projets', parType.projet)}${bloc('Comment faire ?', parType['savoir-faire'])}${bloc('Vie à bord', parType.vie)}${bloc('Règles et papiers', parType.admin)}
${bloc('Tableaux de chiffres', Object.values(d.tableaux).map((x) => ['t', x.id, x.titre, 'tableau']))}
${d.videos.length ? `<p><a class="bouton clair" href="/guide/videos/${e(t.id)}">Vidéos sur ce thème (${d.videos.length})</a></p>` : ''}`,
    };
  }

  // Coquille commune à toutes les pages
  function coquille({ titre, description, html, accueil, classe }, v) {
    return `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${e(titre ? `${titre} – ${NOM}` : NOM)}</title>
<meta name="description" content="${e(String(description || '').slice(0, 300))}"><meta name="robots" content="${v.indexer ? 'index, follow' : 'noindex, nofollow'}"><meta name="theme-color" content="#154889">
<link rel="preload" href="/guide/polices/atkinson-hyperlegible-latin-400-normal.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="/guide/polices/overpass-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/guide/style.css?v=${v.version}"><link rel="manifest" href="/guide/manifest.webmanifest"><link rel="icon" href="/guide/icone.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/guide/icone-180.png">
<script src="/guide/calculs.js?v=${v.version}" defer></script><script src="/guide/recherche.js?v=${v.version}" defer></script><script src="/guide/dessin.js?v=${v.version}" defer></script><script src="/guide/rendu.js?v=${v.version}" defer></script><script src="/guide/app.js?v=${v.version}" defer></script></head>
<body class="${classe || ''}" data-version="${v.version}"><a class="evite" href="#contenu">Aller au contenu</a>
<header class="haut"><div class="cadre"><a class="nom" href="/guide/"${accueil ? ' aria-current="page"' : ''}>Le Grand Guide <span>du camping-car</span></a><nav aria-label="Principal"><a href="/guide/recherche">Chercher</a><a href="/guide/outils">Outils</a><a href="/guide/favoris">Mes pages</a><a class="urgence" href="/guide/urgences">Urgence</a></nav></div></header>
<main id="contenu" tabindex="-1">${html}</main>
<footer class="bas"><div class="cadre"><p><strong>${NOM}</strong> est gratuit, sans compte et sans publicité.</p><p><a href="/guide/hors-ligne">Garder le guide sans réseau</a> <a href="/guide/a-propos">D’où viennent ces réponses, mentions légales</a></p></div></footer></body></html>`;
  }

  // ---------- Aiguillage ----------
  // D : accès aux données (sommaire, theme, marque, pays, codes, soleil, themeDe, chercher), identique sur le serveur et hors ligne
  async function page(chemin, params, D) {
    const [a, b, c] = decodeURIComponent(chemin.replace(/^\/guide\/?/, '')).split('/').filter(Boolean);
    const S = await D.sommaire();
    const T = (id) => S.listeThemes.find((t) => t.id === id);
    const rien = { statut: 404, titre: 'Page introuvable', description: '', html: `<h1>Cette page n’existe pas</h1><p>Elle a peut-être changé d’adresse. Cherchez avec vos mots :</p>${champ('', true)}` };
    if (!a) return accueil(S);

    if (a === 'recherche') {
      const q = String(params.get('q') || '').slice(0, 160);
      const r = q ? await D.chercher(q) : null;
      return { titre: 'Chercher', description: 'Dites votre problème avec vos mots.', html: `<h1 class="cache">Chercher</h1>${champ(q)}<div id="resultats" aria-live="polite">${resultats(q, r ? r.resultats : [], r ? r.codes : null)}</div>` };
    }
    if (a === 'f' || a === 'p' || a === 't') {
      const th = await D.themeDe(a, b); if (!th) return rien;
      const d = await D.theme(th);
      if (a === 'f') return fiche(d.fiches[b], T(th));
      if (a === 'p') return panne(d.pannes[b], T(th), params.get('c'));
      return tableau(d.tableaux[b], T(th));
    }
    if (a === 'theme' && T(b)) return unTheme(T(b), await D.theme(b));
    if (a === 'zone') {
      const z = S.zones.find((x) => x.id === b); if (!z) return rien;
      return { titre: z.nom, description: `${z.nom} : les problèmes les plus fréquents en camping-car.`, html: `${filAriane()}<h1>${e(z.nom)}</h1><p class="chapeau">Ce qui arrive le plus souvent à cet endroit.</p>${listeFiches(z.ids.filter((i) => S.titres[i]).map((i) => [S.titres[i][0], i, S.titres[i][1], S.titres[i][0] === 'p' ? 'panne' : 'savoir-faire']))}${section('Tout voir', `<ul class="themes">${z.themes.map((i) => carteTheme(T(i), S)).join('')}</ul>`)}${champ()}` };
    }
    if (a === 'type' && TYPES[b] && TYPES[b].titre) {
      const l = await D.parType(b);
      const y = TYPES[b];
      const blocs = S.listeThemes.map((t) => { const x = l.filter((i) => i[3] === t.id); return x.length ? `<details class="groupe"><summary><strong>${e(t.nom)}</strong> <small>${x.length}</small></summary>${listeFiches(x.map(([g, i, ti]) => [g, i, ti, g === 'p' ? 'panne' : b]))}</details>` : ''; }).join('');
      return { titre: y.titre, description: y.texte, html: `${filAriane()}<h1>${e(y.titre)}</h1><p class="chapeau">${e(y.texte)}. Choisissez un domaine, ou dites-le avec vos mots.</p>${champ()}${blocs}` };
    }
    if (a === 'urgences') {
      return { titre: 'Urgence', description: 'Les numéros et les gestes en cas d’urgence en camping-car.', html: `<h1>Urgence</h1><div class="numeros"><a href="tel:112"><b>112</b><span>Partout en Europe, tous les secours</span></a><a href="tel:15"><b>15</b><span>Samu, en France</span></a><a href="tel:18"><b>18</b><span>Pompiers, en France</span></a><a href="tel:17"><b>17</b><span>Police, en France</span></a><a href="sms:114"><b>114</b><span>Par SMS, si vous ne pouvez pas parler</span></a></div><p><a class="bouton" href="/guide/f/appeler-secours">Comment dire où je suis</a></p>${section('Que se passe-t-il ?', listeFiches(S.urgences.filter((u) => S.titres[u.id]).map((u) => [S.titres[u.id][0], u.id, u.nom, 'panne'])))}` };
    }
    if (a === 'pays') {
      const P = await D.pays();
      if (!b) return { titre: 'Les pays', description: 'Les règles et les pièges de 44 pays et régions pour les camping-cars.', html: `${filAriane()}<h1>Les pays</h1><p class="chapeau">Dormir, vitesses, péages, zones interdites, gaz, papiers et pièges.</p><ul class="marques">${[...P].sort((x, y) => x.pays.localeCompare(y.pays, 'fr')).map((p) => `<li><a href="/guide/pays/${e(p.id)}">${e(p.pays)}</a></li>`).join('')}</ul>` };
      const p = P.find((x) => x.id === b); return p ? unPays(p) : rien;
    }
    if (a === 'codes' || a === 'notices' || a === 'code') {
      const L = await D.codes();
      if (!b) {
        const l = L.filter((m) => (a === 'notices' ? m.n : m.codes.length));
        return a === 'notices'
          ? { titre: 'Les notices', description: 'Les notices des appareils et des véhicules, sur le site des fabricants.', html: `${filAriane()}<h1>Les notices</h1><p class="chapeau">${nombre(S.notices)} documents, sur le site des fabricants. Choisissez la marque.</p>${listeMarques(l, 'notices')}` }
          : { titre: 'Les codes d’erreur', description: `${S.codes} codes d’erreur expliqués.`, html: `${filAriane()}<h1>Les codes d’erreur</h1><p class="chapeau">Tapez le code affiché, ou choisissez la marque.</p>${champ()}${listeMarques(l, 'codes')}` };
      }
      if (!L.some((m) => m.id === b)) return rien;
      const m = await D.marque(b);
      if (a === 'notices') return m.notices.length ? notices(m) : rien;
      if (a === 'codes') return m.codes.length ? codesMarque(m) : rien;
      const x = m.codes.find((y) => y.id === c); return x ? unCode(m, x, params.get('c') || '') : rien;
    }
    if (a === 'tableaux') {
      const l = await D.parType('tableau');
      return { titre: 'Les tableaux', description: 'Tous les tableaux de chiffres du guide.', html: `${filAriane()}<h1>Les tableaux</h1><p class="chapeau">Les chiffres à portée de main : ce que consomme chaque appareil, ce que pèse chaque chose, ce que dure une bouteille.</p>${S.listeThemes.map((t) => { const x = l.filter((i) => i[3] === t.id); return x.length ? section(e(t.nom), listeFiches(x.map(([g, i, ti]) => [g, i, ti, 'tableau']))) : ''; }).join('')}` };
    }
    if (a === 'videos') {
      if (!b) return { titre: 'Les vidéos', description: 'Des vidéos par thème.', html: `${filAriane()}<h1>Les vidéos</h1><p class="chapeau">${S.videos} vidéos trouvées sur YouTube, rangées par thème. Nous les avons choisies d’après leur titre, sans les vérifier.</p><ul class="marques">${S.listeThemes.map((t) => `<li><a href="/guide/videos/${t.id}">${e(t.nom)}</a></li>`).join('')}</ul>` };
      if (!T(b)) return rien;
      const d = await D.theme(b); const sujets = new Map(); for (const v of d.videos) sujets.set(v.sujet, [...(sujets.get(v.sujet) || []), v]);
      return { titre: `Vidéos : ${T(b).nom}`, description: '', html: `${filAriane(['Vidéos', '/guide/videos'])}<h1>Vidéos : ${e(T(b).nom)}</h1><p class="note">Trouvées sur YouTube d’après leur titre, sans les vérifier.</p>${[...sujets].map(([s, l]) => `<details class="groupe"><summary><strong>${e(s)}</strong> <small>${l.length}</small></summary><ul class="videos">${l.map((v) => `<li><a href="${lien(v.url)}" rel="noopener nofollow" target="_blank"><strong>${e(v.titre)}</strong><small>${e(v.chaine)}${v.duree ? `, ${e(v.duree)}` : ''}</small></a></li>`).join('')}</ul></details>`).join('')}` };
    }
    if (a === 'outils') {
      if (!b) return { titre: 'Outils', description: 'Calculateurs, codes, notices, pays, tableaux, phrases utiles.', html: `${filAriane()}<h1>Outils</h1>${section('Calculer', `<ul class="liens">${OUTILS.map(([i, t, d]) => `<li><a class="ligne" href="/guide/outils/${i}"><span><strong>${e(t)}</strong><small>${e(d)}</small></span></a></li>`).join('')}</ul>`)}${section('Retrouver', rayons(S))}` };
      if (!FORMULAIRES[b]) return rien;
      return outil(b, await D.soleil());
    }
    if (a === 'phrases') {
      const d = await D.theme('voyage'); const t = d.tableaux['voyage-lexique'];
      return { titre: 'Phrases utiles à l’étranger', description: 'Montrez la phrase sur votre écran : eau, gaz, garage, médecin, en huit langues.', html: `${filAriane(['Outils', '/guide/outils'])}<h1>Phrases utiles</h1><p class="chapeau">Choisissez la langue, touchez une phrase : elle s’affiche en grand pour la montrer.</p><div class="langues" role="group" aria-label="Langue" data-langues>${t.colonnes.slice(1, 9).map((l, i) => `<a class="puce" href="?l=${i + 1}"${(Number(params.get('l')) || 1) === i + 1 ? ' aria-current="true"' : ''}>${e(l)}</a>`).join('')}</div><ul class="phrases">${t.lignes.map((l) => { const k = Math.min(8, Math.max(1, Number(params.get('l')) || 1)); return `<li><button type="button" data-phrase="${e(l[k])}" data-fr="${e(l[0])}"${k === 8 ? ' data-rtl' : ''}><span>${e(l[0])}</span><strong${k === 8 ? ' lang="ar" dir="rtl"' : ''}>${e(l[k])}</strong>${k === 8 && l[9] ? `<small>${e(l[9])}</small>` : ''}</button></li>`; }).join('')}</ul><p class="note">${e(t.notes)}</p>` };
    }
    if (a === 'favoris') return { titre: 'Mes pages', description: '', html: `${filAriane()}<h1>Mes pages</h1><p class="chapeau">Les pages que vous avez gardées. Elles restent sur ce téléphone, nous ne les voyons pas.</p><div id="favoris"><p class="note">Ouvrez une page et touchez « Garder cette page » : elle apparaîtra ici.</p></div>` };
    if (a === 'hors-ligne') return { titre: 'Garder le guide sans réseau', description: '', html: `${filAriane()}<h1>Garder le guide sans réseau</h1><p class="chapeau">Téléchargez tout le guide avant de partir : la recherche, les pannes, les codes et les pays marcheront sans internet.</p><p>Seules les vidéos et les notices des fabricants demandent du réseau.</p><div id="telecharger"><p class="note">Votre navigateur ne permet pas de garder le guide sans réseau.</p></div>${section('L’avoir sur l’écran d’accueil', '<ul><li><strong>iPhone :</strong> touchez le bouton de partage, puis « Sur l’écran d’accueil ».</li><li><strong>Android :</strong> touchez le menu du navigateur, puis « Installer » ou « Ajouter à l’écran d’accueil ».</li></ul>')}` };
    if (a === 'a-propos') return aPropos(S);
    return rien;
  }

  const carteTheme = (t, S) => `<li><a href="/guide/theme/${t.id}"><strong>${e(t.nom)}</strong><span>${e(t.court)}</span><small>${S.themes[t.id]} réponses</small></a></li>`;
  const rayons = (S) => `<ul class="rayons">
<li><a href="/guide/codes"><strong>Codes d’erreur</strong><span>${nombre(S.codes)} codes, ${S.marques} marques</span></a></li><li><a href="/guide/pays"><strong>Pays</strong><span>Les règles de ${S.pays} pays et régions</span></a></li>
<li><a href="/guide/notices"><strong>Notices</strong><span>${nombre(S.notices)} documents des fabricants</span></a></li><li><a href="/guide/tableaux"><strong>Tableaux</strong><span>${S.tableaux} tableaux de chiffres</span></a></li>
<li><a href="/guide/phrases"><strong>Phrases utiles</strong><span>À montrer sur l’écran, en huit langues</span></a></li><li><a href="/guide/videos"><strong>Vidéos</strong><span>${S.videos} vidéos rangées par thème</span></a></li></ul>`;

  function accueil(S) {
    const panneau = (t, type) => `<li><a class="direction d-${type}" href="/guide/type/${type}"><span><strong>${t.titre}</strong><small>${t.texte}</small></span></a></li>`;
    return {
      accueil: true, classe: 'accueil', titre: '', description: `Toutes les réponses aux problèmes de camping-car : ${S.fiches} réponses, ${S.pannes} dépannages pas à pas, ${S.codes} codes d’erreur. Gratuit, sans compte.`,
      html: `<section class="panneau"><h1>Un souci en <span class="uni">camping-car&nbsp;?</span> La réponse est ici.</h1>${champ('', true)}<div id="direct" aria-live="polite"></div>
<p class="essais">Essayez : ${['pas assez de batterie pour la télé', 'je pars au pôle Nord', 'E517H'].map((x) => `<a class="puce" href="/guide/recherche?q=${encodeURIComponent(x)}" data-essai="${e(x)}">${e(x)}</a>`).join(' ')}</p></section>
<section class="coupe"><h2>Touchez l’endroit qui pose problème</h2>${Dessin.camping(S.zones, e)}</section>
<ul class="directions">${panneau(TYPES.panne, 'panne')}${panneau(TYPES.manque, 'manque')}${panneau(TYPES.projet, 'projet')}</ul>
${section('Les pannes les plus signalées', listeFiches(S.frequentes.map((i) => [S.titres[i][0], i, S.titres[i][1], 'panne'])))}
${section('Calculer', `<ul class="rayons calculs">${OUTILS.map(([i, t]) => `<li><a href="/guide/outils/${i}"><strong>${e(t)}</strong></a></li>`).join('')}</ul>`)}
${section('Retrouver', rayons(S))}
${section('Tout le guide, par thème', `<ul class="themes">${S.listeThemes.map((t) => carteTheme(t, S)).join('')}</ul>`)}`,
    };
  }

  function aPropos(S) {
    return {
      titre: 'À propos de ce guide', description: 'D’où viennent les réponses, qui publie le guide, vos données.',
      html: `${filAriane()}<article class="fiche"><h1>À propos de ce guide</h1>
<p class="reponse">${nombre(S.fiches)} réponses, ${S.pannes} dépannages pas à pas et ${nombre(S.codes)} codes d’erreur, gratuits et sans compte.</p>
${section('D’où viennent les réponses', '<p>Nous avons relevé les problèmes racontés par des camping-caristes sur les forums et les réseaux, en français, anglais, allemand, espagnol, italien, néerlandais, arabe et langues du Nord. Puis nous avons cherché les réponses dans les notices des fabricants, les textes officiels et les sites spécialisés. Chaque page donne ses sources et dit si elle est sûre ou à confirmer.</p><p>La recherche et la rédaction ont été faites avec l’aide d’une intelligence artificielle. Une erreur reste possible : dites-le-nous, nous corrigeons.</p>')}
${section('Ce que ce guide n’est pas', '<p>Il ne remplace ni un professionnel, ni un médecin, ni la notice de votre appareil. Ne démontez jamais un appareil à gaz ni une installation 230 V. Les prix et les lois changent : vérifiez avant de payer ou de partir.</p>')}
${section('Vos données', '<p>Aucun compte, aucune publicité, aucun outil de mesure, aucun cookie. Votre recherche se fait dans votre téléphone et vos pages gardées y restent. Comme pour tout site, l’hébergeur tient un journal technique des visites (adresse, page, heure) pour la sécurité.</p>')}
${section('Mentions légales', '<p>Éditeur : EI HORS SOL (entreprise individuelle), SIRET 840 846 661 00030, 10 rue du Docteur Paul Peltier, 17300 Rochefort. Contact : <a href="mailto:contact@horsol.fr">contact@horsol.fr</a>.</p><p>Directeur de la publication : Florian MAGET. Hébergement : alwaysdata, Paris (France).</p><p>Les marques citées appartiennent à leurs propriétaires. Ce guide n’est lié à aucune d’elles.</p><p>Polices de caractères Overpass et Atkinson Hyperlegible, sous licence libre SIL OFL. Données de soleil et de température : NASA POWER.</p>')}</article>`,
    };
  }

  return { page, coquille, resultats, panneCorps, RESULTATS, TYPES, NOM, e, adresse, ligneLien };
}));
