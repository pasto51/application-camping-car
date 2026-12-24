// Le camping-car en coupe de l'accueil : chaque zone est un lien. Dessin original, fait pour ce guide.
(function (racine, fabrique) {
  if (typeof module === 'object' && module.exports) module.exports = fabrique();
  else racine.Dessin = fabrique();
}(typeof self !== 'undefined' ? self : this, () => {
  'use strict';

  // fond : la surface à toucher ; trait : le dessin
  const D = {
    dehors: {
      fond: '<path d="M-128 200H18V392H-128Z"/>',
      trait: '<path d="M30 118-118 172v10"/><path d="M-112 178v212"/><path d="M-84 330h48M-60 330v60M-74 390h28"/><path d="M-26 322l8 38h30M-18 360l-8 30M10 360l6 30M-26 322l-4-34"/><path class="fin" d="M8 122v18M-22 133v18M-52 144v18M-82 155v18"/>',
    },
    toit: {
      fond: '<path d="M52 18H640V74H52Z"/>',
      trait: '<path d="M86 62 98 42H236L224 62Z"/><path class="fin" d="M130 62l12-20M174 62l12-20"/><path d="M296 62V50q0-6 6-6h58q6 0 6 6v12"/><path class="fin" d="M304 44l8-12h44"/><path d="M430 62V48M412 30q2 22 34 22M430 40l14-12"/><path d="M502 62V44q0-8 8-8h78q10 0 14 10l6 16"/><path class="fin" d="M520 48h54M520 54h54"/>',
    },
    lit: {
      fond: '<path d="M48 88H200V200H48Z"/>',
      trait: '<path d="M58 172h132v18H58Z"/><path d="M58 172v-14q0-8 8-8h28q8 0 8 8v14"/><path d="M102 160q44-14 88 6v6"/><rect x="118" y="102" width="56" height="28" rx="5"/><path class="fin" d="M146 102v28"/>',
    },
    soute: {
      fond: '<path d="M48 206H200V304H48Z"/>',
      trait: '<circle cx="86" cy="270" r="22"/><circle cx="144" cy="270" r="22"/><path d="M86 270l18-32h28l12 32M104 238l20 32H86M100 232h10M130 230h10"/>',
    },
    toilettes: {
      fond: '<path d="M206 88H308V304H206Z"/>',
      trait: '<path d="M222 106h30q10 0 10 10v8M250 124h24"/><path class="fin" d="M254 132v10M262 134v12M270 132v10"/><path d="M228 292v-26h48v26M222 252h56q-2 16-22 16h-14q-18 0-20-16ZM226 252v-34h14v34"/>',
    },
    frigo: {
      fond: '<path d="M314 88H392V304H314Z"/>',
      trait: '<rect x="324" y="112" width="58" height="184" rx="6"/><path d="M324 168h58M334 132v18M334 184v28"/><path class="fin" d="M356 214v40M339 224l34 20M373 224l-34 20"/>',
    },
    cuisine: {
      fond: '<path d="M398 88H502V304H398Z"/>',
      trait: '<path d="M408 208h84v88h-84Z"/><path d="M450 208v88M440 244v14M460 244v14"/><path d="M416 208v-22h32v22M410 186h44M430 186v-8"/><path d="M476 208v-24q0-9-9-9h-5v6"/><path class="fin" d="M422 170q-5-7 0-14M432 170q-5-7 0-14"/><path d="M408 112h84v32h-84ZM450 112v32"/>',
    },
    salon: {
      fond: '<path d="M508 88H606V304H508Z"/>',
      trait: '<path d="M518 296v-88q0-8 8-8h6q8 0 8 8v46h22v42Z"/><path d="M566 236h36M592 236v60"/><rect x="544" y="122" width="54" height="34" rx="4"/><path class="fin" d="M571 156v10M560 166h22M556 146l10-12"/>',
    },
    cabine: {
      fond: '<path d="M612 74q14 2 24 18l62 96q4 6 12 8l42 11q24 8 26 32v65H612Z"/>',
      trait: '<path d="M622 296v-10h44v10M628 286l-6-66q-1-10 8-10h4q7 0 9 8l9 50h16q8 0 8 8v10"/><path d="M700 238l-18-20M672 228l22-20"/><path d="M620 92h8l64 98h-72Z"/><path class="fin" d="M716 250h50M716 262h50M716 274h50"/>',
    },
    gaz: {
      fond: '<path d="M232 312H334V366H232Z"/>',
      trait: '<path d="M246 358v-24q0-8 8-8h12q8 0 8 8v24ZM254 326v-6h12v6M292 358v-24q0-8 8-8h12q8 0 8 8v24ZM300 326v-6h12v6"/>',
    },
    batterie: {
      fond: '<path d="M342 312H452V366H342Z"/>',
      trait: '<path d="M356 328h82v30h-82ZM368 328v-7h12v7M414 328v-7h12v7"/><path class="fin" d="M368 343h12M374 337v12M414 343h12"/>',
    },
    eau: {
      fond: '<path d="M460 312H606V366H460Z"/>',
      trait: '<rect x="472" y="322" width="122" height="36" rx="8"/><path class="fin" d="M480 340q9-7 18 0t18 0 18 0 18 0 18 0 16 0"/>',
    },
    roues: {
      fond: '<circle cx="146" cy="348" r="46"/><circle cx="690" cy="348" r="46"/>',
      trait: '<circle cx="146" cy="348" r="40"/><circle cx="146" cy="348" r="21"/><circle cx="690" cy="348" r="40"/><circle cx="690" cy="348" r="21"/><path class="fin" d="M146 335v26M133 348h26M690 335v26M677 348h26"/>',
    },
  };
  const ORDRE = ['dehors', 'toit', 'lit', 'soute', 'toilettes', 'frigo', 'cuisine', 'salon', 'cabine', 'gaz', 'batterie', 'eau', 'roues'];

  function camping(zones, e) {
    const parId = Object.fromEntries(zones.map((z) => [z.id, z]));
    const zone = (id) => {
      const z = parId[id]; const d = D[id];
      return `<a href="/guide/zone/${id}" class="zone" data-zone="${id}" tabindex="-1"><title>${e(z.nom)}</title><g class="z-fond">${d.fond}</g><g class="z-trait">${d.trait}</g></a>`;
    };
    return `<svg class="camping" viewBox="-132 14 920 380" role="group" aria-label="Camping-car vu en coupe"><path class="sol" d="M-132 391H788"/><path class="caisse" d="M34 312V106Q34 74 66 74H612q18 0 28 18l60 94q4 6 12 8l42 11q26 8 26 34v63q0 10-10 10H48q-14 0-14-10Z"/><path class="caisse-trait" d="M34 312V106Q34 74 66 74H612q18 0 28 18l60 94q4 6 12 8l42 11q26 8 26 34v63q0 10-10 10H48q-14 0-14-10Z"/><path class="cloisons" d="M203 84V308M311 84V308M395 84V308M505 84V308M609 84V308M44 203H203M40 308H774"/>${ORDRE.filter((i) => parId[i]).map(zone).join('')}</svg>
<ul class="zones">${zones.map((z) => `<li><a href="/guide/zone/${z.id}" data-zone="${z.id}">${e(z.court)}</a></li>`).join('')}</ul>`;
  }
  return { camping };
}));
