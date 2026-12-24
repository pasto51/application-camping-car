// Calculateurs du guide. Mêmes chiffres que les tableaux « Combien consomme chaque appareil », « Combien de gaz brûle
// chaque appareil », « Combien de litres prend chaque usage » et « Ce que pèsent les affaires qu'on emporte ».
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.Calculs = fabrique();
}(typeof self !== 'undefined' ? self : this, () => {
  'use strict';

  // [clé, nom, watts pris sur la batterie, heures par jour habituelles, coché au départ]
  const APPAREILS = [
    ['led', 'Éclairage intérieur (LED)', 6, 4, 1],
    ['pompe', 'Pompe à eau', 60, 0.25, 1],
    ['tel', 'Deux téléphones en charge', 20, 2, 1],
    ['tele', 'Télé 12 V', 36, 3, 1],
    ['telemaison', 'Télé de maison (230 V)', 100, 3, 0],
    ['demo', 'Démodulateur satellite', 10, 3, 0],
    ['ordi', 'Ordinateur portable', 60, 4, 0],
    ['routeur', 'Routeur 4G', 1.9, 24, 0],
    ['satnet', 'Internet par satellite (petite antenne)', 30, 8, 0],
    ['frigo90', 'Frigo à compresseur de 90 litres', 15, 24, 0],
    ['frigo150', 'Frigo à compresseur de 150 litres', 21.3, 24, 0],
    ['glaciere', 'Glacière à compresseur (35 litres)', 11.8, 24, 0],
    ['chauffgaz', 'Soufflerie du chauffage à gaz', 14.4, 12, 0],
    ['chauffgazole', 'Chauffage au gazole', 22, 12, 0],
    ['resistance', 'Résistance du réservoir d’eau', 30, 12, 0],
    ['ventil', 'Petit ventilateur 12 V', 6.5, 8, 0],
    ['clim', 'Climatiseur 12 V', 240, 6, 0],
    ['cafe', 'Machine à café de maison', 1333, 0.1, 0],
    ['bouilloire', 'Bouilloire 230 V', 1111, 0.1, 0],
    ['microondes', 'Micro-ondes 230 V', 1444, 0.1, 0],
    ['cheveux', 'Sèche-cheveux de voyage', 1111, 0.1, 0],
    ['ppc', 'Appareil contre l’apnée du sommeil', 25, 8, 0],
    ['velo', 'Vélo électrique (une charge complète)', 167, 3.6, 0],
    ['convert', 'Convertisseur laissé allumé', 10, 24, 0],
  ].map(([id, nom, w, h, on]) => ({ id, nom, w, h, on: !!on }));

  const BATTERIES = { agm: { nom: 'AGM ou gel', part: 0.5 }, lithium: { nom: 'Lithium', part: 0.8 } };
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const nombre = (v, min, max, defaut) => { const n = parseFloat(String(v).replace(',', '.')); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : defaut; };

  // usage : { idAppareil: heures } ; soleil : kWh par m² et par jour au lieu et au mois choisis
  function electricite({ usage = {}, type = 'agm', ah = 100, watts = 0, soleil = 0 }) {
    const lignes = APPAREILS.filter((a) => usage[a.id] > 0).map((a) => ({ id: a.id, nom: a.nom, wh: a.w * Math.min(24, usage[a.id]) }));
    const besoin = lignes.reduce((s, l) => s + l.wh, 0);
    const reserve = ah * 12 * (BATTERIES[type] || BATTERIES.agm).part;
    const apport = watts * soleil * 0.75;
    const manque = besoin - apport;
    return {
      besoin: Math.round(besoin), reserve: Math.round(reserve), apport: Math.round(apport),
      jours: besoin <= 0 ? Infinity : manque <= 0 ? Infinity : reserve / manque,
      sansSoleil: besoin <= 0 ? Infinity : reserve / besoin,
      gourmand: lignes.sort((a, b) => b.wh - a.wh)[0] || null,
      wattsUtiles: soleil > 0 ? Math.ceil(besoin / (soleil * 0.75) / 10) * 10 : null,
      // Une batterie AGM ou gel de 100 Ah ne supporte pas longtemps plus de 50 A environ ; au-delà, il faut du lithium.
      grosAppel: lignes.some((l) => ['cafe', 'bouilloire', 'microondes', 'cheveux'].includes(l.id)),
    };
  }

  const EAU = { econome: { nom: 'Très économe', l: 8, dit: 'toilette au gant, vaisselle rapide' }, courant: { nom: 'Courant', l: 12, dit: 'une petite douche de temps en temps' }, confort: { nom: 'Confort', l: 22, dit: 'une douche courte chaque jour' } };
  function eau({ propre = 100, grises = 90, personnes = 2, usage = 'courant' }) {
    const parJour = (EAU[usage] || EAU.courant).l * personnes;
    const jPropre = (propre * 0.9) / parJour; const jGrises = grises / parJour;
    return { parJour, jours: Math.min(jPropre, jGrises), limite: jGrises < jPropre ? 'grises' : 'propre', poids: Math.round(propre) };
  }

  // Grammes de gaz par jour. Chauffage : calcul pour un véhicule très bien isolé, à doubler pour un véhicule ordinaire peu isolé.
  function gaz({ kg = 13, bouteilles = 1, dehors = 10, chauffage = true, isolation = 'moyenne', frigo = true, cuisine = true, eauChaude = true }) {
    const facteur = { bonne: 1, moyenne: 1.4, faible: 2 }[isolation] || 1.4;
    const parPoste = {
      chauffage: chauffage ? Math.max(0, 20 - dehors) * 100 * facteur : 0,
      frigo: frigo ? (dehors >= 25 ? 450 : 300) : 0,
      cuisine: cuisine ? 130 : 0,
      eauChaude: eauChaude ? 62 : 0,
    };
    const total = Object.values(parPoste).reduce((s, x) => s + x, 0);
    return { parPoste, parJour: Math.round(total), jours: total > 0 ? (kg * bouteilles * 1000) / total : Infinity, butane: dehors < 5 };
  }

  const CHARGES = [
    ['adultes', 'Passagers adultes (sans le conducteur)', 75, 1, 6], ['enfants', 'Enfants', 30, 0, 6],
    ['eau', 'Eau propre à bord (litres)', 1, 80, 300], ['gaz', 'Bouteille de gaz en plus de la première', 25, 0, 2],
    ['bagages', 'Vêtements, literie et toilette, par personne', 20, 2, 7], ['cuisine', 'Vaisselle et provisions', 25, 1, 3],
    ['table', 'Table et chaises', 15, 1, 2], ['velos', 'Vélos ordinaires', 20, 0, 6], ['vae', 'Vélos électriques', 25, 0, 6], ['portevelo', 'Porte-vélos', 12, 0, 1],
    ['store', 'Store ajouté', 30, 0, 1], ['clim', 'Climatisation de toit ajoutée', 40, 0, 1], ['solaire', 'Panneaux solaires ajoutés', 10, 0, 6], ['batterie', 'Batterie AGM ajoutée', 24, 0, 4],
    ['attelage', 'Attelage', 70, 0, 1], ['roue', 'Roue de secours', 30, 0, 1], ['divers', 'Autres affaires (kg)', 1, 20, 1000],
  ].map(([id, nom, kg, n, max]) => ({ id, nom, kg, n, max }));
  // vide : masse en ordre de marche (case G de la carte grise), elle compte déjà le conducteur (75 kg)
  function poids({ ptac = 3500, vide = 3000, charges = {} }) {
    const total = CHARGES.reduce((s, c) => s + c.kg * (charges[c.id] || 0), vide);
    return { charge: Math.round(total - vide), total: Math.round(total), reste: Math.round(ptac - total) };
  }

  const jours = (j) => (j === Infinity ? 'sans limite' : j >= 10 ? `${Math.floor(j)} jours` : j >= 2 ? `${(Math.floor(j * 2) / 2).toString().replace('.', ',')} jours` : j >= 1 ? 'un jour' : `${Math.max(1, Math.floor(j * 24))} heures`);
  return { APPAREILS, BATTERIES, MOIS, EAU, CHARGES, electricite, eau, gaz, poids, jours, nombre };
}));
