// Recherche du guide : comprend une phrase écrite comme on parle, même mal orthographiée.
// Le même fichier sert dans le navigateur (la question ne quitte pas le téléphone) et dans les tests.
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.Recherche = fabrique();
}(typeof self !== 'undefined' ? self : this, () => {
  'use strict';

  const VIDES = new Set(('mon ma mes le la les l un une des de du et ou a au aux en dans sur pour avec ce cette ces cet se sa son ses d n s c y qu que qui quoi quel quelle quels quelles est sont suis es etes etait '
    + 'je j il elle on nous vous ils elles m t te me ne pas ai as avons avez ont avoir etre faut faire fait fais font tout tous toute toutes peut peux puis pouvoir comment quand si tres bien par meme '
    + 'camping car campingcar camper cc votre vos notre nos leur leurs mais donc car alors ca cela c est ici la-bas svp merci bonjour voudrais veux veut vouloir aimerais dois doit sais savoir va vais aller '
    + 'plus arrive arrivent d qu lui eux moi toi soi deja encore aussi vraiment juste chez entre vers dont ainsi afin').split(/\s+/));

  // Mots différents, même idée.
  const PAREILS = {};
  const pareil = (vers, liste) => liste.split(' ').forEach((m) => { PAREILS[m] = vers; });
  pareil('tele', 'tv television televiseur teloche televisions');
  pareil('frigo', 'refrigerateur refrigirateur frigidaire refrigerateurs frigos');
  pareil('wc', 'toilette toilettes chiotte chiottes cabinets');
  pareil('gazole', 'gasoil gazoil diesel mazout gasoile');
  pareil('telephone', 'smartphone gsm iphone telephones');
  pareil('clim', 'climatisation climatiseur climatiseurs climatisations clims');
  pareil('solaire', 'photovoltaique solaires');
  pareil('amende', 'contravention pv prune verbalise verbaliser amendes contraventions proces');
  pareil('courant', 'jus electricite elec');
  pareil('batterie', 'accu accus batteries baterie batery');
  pareil('odeur', 'pue puer pues puent puanteur schlingue sent sentir sens odeurs senteur');
  pareil('enfant', 'gosse gosses gamin gamins enfants mome momes');
  pareil('dormir', 'dors dort dodo roupiller dormi');
  pareil('police', 'flic flics gendarme gendarmes gendarmerie policier');
  pareil('chien', 'toutou clebs chiens chienne');
  pareil('internet', 'web');
  pareil('panne', 'hs kaput nase foutu mort');
  pareil('marche', 'fonctionne fonctionner marcher fonctionnent marchent');
  pareil('prix', 'cout coute couter tarif tarifs combien');
  pareil('pneu', 'pneus pneumatique pneumatiques');
  pareil('crevaison', 'creve crever crevee');
  pareil('occasion', 'occaz');
  pareil('boulon', 'ecrou ecrous boulons');
  pareil('vol', 'vole voler voleur voleurs cambriole cambriolage volee');
  pareil('assurance', 'assureur assurer assure');
  pareil('medicament', 'medicaments medoc medocs');
  pareil('minuscul', 'mini');

  const FINS = [
    ['issements', 5], ['issement', 5], ['ements', 5], ['ement', 5], ['ations', 5], ['ation', 5], ['ateurs', 5], ['ateur', 5], ['antes', 5], ['ante', 5], ['ants', 5], ['ant', 5],
    ['aient', 4], ['ages', 5], ['age', 5], ['iques', 5], ['ique', 5], ['euses', 5], ['euse', 5], ['ees', 3], ['ent', 4], ['ait', 4], ['ee', 3], ['er', 3], ['ez', 3], ['es', 3], ['e', 3],
  ];
  function racine(mot) {
    let m = PAREILS[mot] || mot;
    if (/^\d/.test(m)) return m;
    if (m.length > 3 && /[sx]$/.test(m)) m = m.slice(0, -1);
    if (PAREILS[m]) m = PAREILS[m];
    for (const [fin, mini] of FINS) if (m.length - fin.length >= mini && m.endsWith(fin)) return m.slice(0, -fin.length);
    return m;
  }
  const plat = (s) => String(s || '').toLowerCase().replace(/œ/g, 'oe').replace(/æ/g, 'ae').normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const mots = (s) => (plat(s).replace(/wi[\s-]?fi/g, 'wifi').replace(/camping[\s-]?cars?/g, ' ').match(/[a-z0-9]+/g) || []).filter((m) => m.length > 1 && !VIDES.has(m));
  const racines = (s) => mots(s).map(racine);
  const code = (s) => plat(s).toUpperCase().replace(/[^A-Z0-9]/g, '');

  // Distance entre deux mots (lettre en trop, oubliée, changée ou inversée), arrêtée au-delà de « max ».
  function distance(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    let avant2 = []; let avant = Array.from({ length: b.length + 1 }, (_, i) => i);
    for (let i = 1; i <= a.length; i++) {
      const ligne = [i]; let mini = i;
      for (let j = 1; j <= b.length; j++) {
        const cout = a[i - 1] === b[j - 1] ? 0 : 1;
        let v = Math.min(avant[j] + 1, ligne[j - 1] + 1, avant[j - 1] + cout);
        if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, avant2[j - 2] + 1);
        ligne[j] = v; if (v < mini) mini = v;
      }
      if (mini > max) return max + 1;
      avant2 = avant; avant = ligne;
    }
    return avant[b.length];
  }

  // Tournures d'une panne : on fait alors passer les parcours pas à pas devant.
  const PANNE = / (?:marche|fonctionne|demarre|chauffe|charge|refroidit|ferme|ouvre|coule|allume|sort|rentre|monte|descend|tient|tourne) (?:plus|pas|mal)|(?: ne | n ).*(?:plus|pas) | panne | hs | casse| bloque| coince| fuit| goutte| saute | bipe| clignote| sent | pue | voyant | plus d | plus de | pas d | code /;

  const AUTRES_NOMS = {
    'royaume-uni': 'angleterre ecosse grande bretagne anglais londres galles uk', 'pays-bas': 'hollande neerlande amsterdam', 'republique-tcheque': 'tchequie prague', 'bosnie-herzegovine': 'bosnie',
    'macedoine-du-nord': 'macedoine', 'mauritanie-sahara-occidental': 'mauritanie sahara', sardaigne: 'sardegne', autriche: 'vienne tyrol', italie: 'rome toscane venise', espagne: 'andalousie madrid barcelone', portugal: 'algarve lisbonne',
    maroc: 'marrakech agadir', grece: 'peloponnese crete athenes', irlande: 'dublin', islande: 'reykjavik', turquie: 'istanbul', croatie: 'dalmatie dubrovnik', allemagne: 'berlin baviere',
  };

  // index : [genre, id, titre, thème, mots séparés par |, réponse, type]
  function creer(index) {
    const df = new Map(); const postes = new Map(); const pays = [];
    const docs = [];
    for (const [genre, id, titre, theme, phrases, reponse, type] of index) {
      if (genre === 'y') {
        const noms = new Set([...mots(titre), ...(AUTRES_NOMS[id] || '').split(' ')].filter((m) => m.length > 3 && !['nord', 'occidental', 'uni', 'republique'].includes(m)).map(racine));
        pays.push({ genre, id, titre, theme, type, noms });
        continue;
      }
      const listes = [titre, ...String(phrases || '').split('|')].map((p) => [...new Set(racines(p))]).filter((l) => l.length);
      const fort = new Set(listes.flat()); const faible = new Set(racines(reponse).filter((m) => !fort.has(m)));
      const d = { genre, id, titre, theme, type, reponse, listes, fort, faible, n: docs.length };
      docs.push(d);
      for (const m of [...fort, ...faible]) {
        df.set(m, (df.get(m) || 0) + 1);
        if (!postes.has(m)) postes.set(m, []);
        postes.get(m).push(d);
      }
    }
    const N = docs.length;
    const poids = new Map([...df].map(([m, n]) => [m, Math.log(1 + N / n)]));
    const parLongueur = new Map();
    for (const m of df.keys()) { const l = m.length; if (!parLongueur.has(l)) parLongueur.set(l, []); parLongueur.get(l).push(m); }
    const POIDS_INCONNU = Math.log(1 + N);
    for (const d of docs) d.sommes = d.listes.map((l) => l.reduce((s, m) => s + poids.get(m), 0));

    // Un mot inconnu est rapproché du mot le plus proche ; le dernier mot peut être en cours de frappe.
    function rapprocher(m, dernier) {
      if (df.has(m)) return m;
      if (/^\d+$/.test(m) || m.length < 4) return dernier && m.length >= 3 ? debut(m) : null;
      const max = m.length >= 7 ? 2 : 1;
      let mieux = null; let dMieux = max + 1;
      for (let l = m.length - max; l <= m.length + max; l++) {
        for (const c of parLongueur.get(l) || []) {
          const x = distance(m, c, max) + (c[0] === m[0] ? 0 : 0.5);
          if (x < dMieux || (x === dMieux && mieux && df.get(c) > df.get(mieux))) { dMieux = x; mieux = c; }
        }
      }
      const d = dernier ? debut(m) : null;
      return dMieux <= 1 ? mieux : d || (dMieux <= max ? mieux : null);
    }
    function debut(m) {
      let mieux = null;
      for (const c of df.keys()) if (c.startsWith(m) && (!mieux || df.get(c) > df.get(mieux))) mieux = c;
      return mieux;
    }

    function chercher(question, combien = 20, options = {}) {
      const bruts = racines(question);
      const q = []; let total = 0; const corriges = [];
      bruts.forEach((b, i) => {
        const m = rapprocher(b, options.enCours && i === bruts.length - 1);
        if (m && m !== b) corriges.push([b, m]);
        if (m && q.some((x) => x.m === m)) return;
        const p = m ? poids.get(m) : POIDS_INCONNU * 0.6;
        total += p;
        if (m) q.push({ m, p });
      });
      if (!q.length) return paysCites(bruts).slice(0, combien);
      const enPanne = PANNE.test(` ${plat(question).replace(/[^a-z0-9]+/g, ' ')} `);
      const vus = new Set();
      const res = [];
      for (const { m } of q) {
        for (const d of postes.get(m)) {
          if (vus.has(d.n)) continue;
          vus.add(d.n);
          let couv = 0;
          for (const x of q) couv += d.fort.has(x.m) ? x.p : d.faible.has(x.m) ? x.p * 0.5 : 0;
          couv /= total;
          let phrase = 0; let titre = 0;
          d.listes.forEach((l, i) => {
            let commun = 0;
            for (const x of q) if (l.includes(x.m)) commun += x.p;
            const s = commun / (0.62 * total + 0.38 * d.sommes[i]);
            if (i === 0) titre = commun / total;
            if (s > phrase) phrase = s;
          });
          let note = 0.45 * couv + 0.5 * phrase + 0.05 * titre;
          if (d.genre === 't') note *= 0.9;
          if (d.type === 'panne') note += d.genre === 'p' ? (enPanne ? 0.12 : 0.05) : (enPanne ? 0.05 : 0);
          res.push({ genre: d.genre, id: d.id, titre: d.titre, theme: d.theme, type: d.type, reponse: d.reponse, note });
        }
      }
      res.sort((a, b) => b.note - a.note);
      const cites = paysCites([...bruts, ...q.map((x) => x.m)]);
      // Un pays seulement quand son nom est écrit : en tête si on ne demande que lui, sinon juste après la meilleure réponse.
      if (cites.length) res.splice(bruts.every((b) => pays.some((p) => p.noms.has(b))) || !res.length || res[0].note < 0.55 ? 0 : 1, 0, ...cites);
      const fin = res.slice(0, combien);
      fin.corriges = corriges;
      return fin;
    }
    const paysCites = (l) => pays.filter((p) => l.some((m) => p.noms.has(m))).map(({ genre, id, titre, theme, type }) => ({ genre, id, titre, theme, type, reponse: '', note: 0.7 }));
    return { chercher, taille: N, mots: df.size };
  }

  // ---------- Codes d'erreur ----------
  // liste : [{ id, nom, n, codes: [[id, "code|autre||code|autre", appareil, sens]] }]
  const PARLE_DE_CODE = /\b(code|erreur|defaut|error|err|clignot\w*|affich\w*|message|voyant|bip\w*)\b/;
  const MARQUES_COURTES = { 'tous vehicules': '', 'toutes marques': '', 'chauffages chinois': 'chauffage chinois', 'anker solix': 'anker', 'sterling power': 'sterling', 'indel b': 'indel', 'buttner elektronik': 'buttner', 'e p hydraulics': 'hydraulics', 'fdv alarm detect': 'fdv', 'ten haaft': 'haaft', 'karmann mobil': 'karmann' };
  function creerCodes(liste) {
    const table = new Map(); const chiffres = new Map(); const marques = [];
    for (const m of liste) {
      const nom = plat(m.nom).replace(/[^a-z0-9]+/g, ' ').trim();
      marques.push({ id: m.id, nom: m.nom, codes: m.codes.length, notices: m.n, cle: MARQUES_COURTES[nom] || nom });
      for (const [id, codes, appareil, sens] of m.codes) {
        for (const groupe of codes.split('||')) {
          const [officiel, ...autres] = groupe.split('|');
          [officiel, ...autres].forEach((c, i) => {
            const k = code(c);
            if (!k) return;
            if (!table.has(k)) table.set(k, []);
            const t = table.get(k); const x = { marque: m.id, nom: m.nom, id, code: officiel, appareil, sens, exact: i === 0 };
            if (!t.some((y) => y.id === id && y.marque === m.id)) t.push(x);
            // « erreur 38 victron » doit trouver « ERR 38 » : le nombre seul, rangé par marque.
            const seul = /^(?:ERR|ERROR|E|F|W|P|A|AL|H)?0*(\d{1,4})[A-Z]?$/.exec(k);
            if (seul) { const c2 = `${m.id}/${seul[1]}`; if (!chiffres.has(c2)) chiffres.set(c2, []); const l = chiffres.get(c2); if (!l.some((y) => y.id === id)) l.push(x); }
          });
        }
      }
    }
    function chercher(question, combien = 12) {
      const p = plat(question);
      const jetons = p.match(/[a-z0-9]+/g) || [];
      const texte = ` ${jetons.join(' ')} `;
      const citees = marques.filter((m) => m.cle && (texte.includes(` ${m.cle} `) || (m.cle.length > 5 && !m.cle.includes(' ') && jetons.some((j) => j.length > 4 && j[0] === m.cle[0] && distance(j, m.cle, 1) <= 1))));
      const parleCode = PARLE_DE_CODE.test(p);
      const trouves = new Map();
      for (let n = Math.min(6, jetons.length); n >= 1; n--) {
        for (let i = 0; i + n <= jetons.length; i++) {
          const k = jetons.slice(i, i + n).join('').toUpperCase();
          const t = table.get(k);
          if (!t) continue;
          const chiffre = /\d/.test(k); const entier = n === jetons.length;
          // « 12 » ou « 2 » tout seul dans une phrase n'est un code que si on parle d'un code ou d'une marque.
          if (!entier && !(chiffre && /[A-Z]/.test(k) && k.length > 2) && !(chiffre && (parleCode || citees.length)) && !(n >= 2 && k.length > 7)) continue;
          if (!chiffre && (k.length < 3 || (!entier && !parleCode && !citees.length))) continue;
          if (/^(12V|24V|230V|220V|4G|5G|\d+(AH|W|KG|L|KM|H|M|CM|T|EUROS?|ANS|MOIS))$/.test(k) && !citees.length) continue;
          for (const x of t) {
            const cite = citees.some((c) => c.id === x.marque);
            const note = n * 2 + k.length + (x.exact ? 2 : 0) + (cite ? 20 : 0) + (chiffre ? 2 : 0);
            const cle = `${x.marque}/${x.id}`;
            if (!trouves.has(cle) || trouves.get(cle).note < note) trouves.set(cle, { ...x, note, cite, ecrit: k });
          }
        }
      }
      for (const m of citees) {
        for (const j of jetons) {
          if (!/^\d{1,4}$/.test(j) || (` ${m.cle} `).includes(` ${j} `)) continue;
          for (const x of chiffres.get(`${m.id}/${+j}`) || []) { const cle = `${x.marque}/${x.id}`; if (!trouves.has(cle)) trouves.set(cle, { ...x, note: 20, cite: true }); }
        }
      }
      let res = [...trouves.values()].sort((a, b) => b.note - a.note);
      if (res.some((x) => x.cite)) res = res.filter((x) => x.cite);
      // Une marque est citée mais le code n'est pas à elle : on ne garde que les codes qu'on ne peut pas confondre.
      else if (citees.length) res = res.filter((x) => /\d/.test(x.ecrit) && /[A-Z]/.test(x.ecrit) && x.ecrit.length > 2);
      return { codes: res.slice(0, combien), total: res.length, marques: citees.map(({ id, nom, codes, notices }) => ({ id, nom, codes, notices })) };
    }
    return { chercher, marques };
  }

  return { creer, creerCodes, racines, racine, plat, code, distance, mots };
}));
