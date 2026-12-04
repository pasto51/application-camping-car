'use strict';

// « Mon Truma affiche un code » (panneau CP plus : E … H, W … H), from the fault tables of the CP plus instructions
// (Combi gaz and Combi Diesel). The search finds it from a code typed as « E122H », « e 122 h » or « 122 ».
// Applied once (« 2026-12-04-codes-truma »).

const { buy, shop, funnel, ask } = require('./diag-helpers');
const { applyChanges } = require('./diagnostics-audit');

const none = (cause, geste, sec = null) => ({ cause, geste, prod: 'Aucun produit nécessaire', sec });
const YN = ['Oui', 'Non'];
const GAS_SEC = 'Odeur de gaz : fermez la bouteille, n’allumez rien, aérez et sortez.';
const RESET = 'Le défaut corrigé, validez-le sur le panneau (appuyez sur le bouton rotatif), puis relancez le chauffage.';

const GAS_CODES = '17 18 21 24 29 42 43 44 45 112 121 122 202 211 212 255 301 302 303 401 402 407 408 412 507 516 517 607 621 624 632';
const DIESEL_CODES = '111 122 131 132 150 151 152 160 161 162 164 170 255';

// The heater has no 12 V or no link with its panel (gas and diesel).
const NO_LINK = funnel(
  ['Le coupe-batterie de la cellule est-il sur « marche », et les autres appareils 12 V marchent-ils ?', none('Le chauffage n’avait plus de 12 V.', `Remettez le coupe-batterie sur « marche ». ${RESET}`), ['Non, le 12 V était coupé', 'Oui, le 12 V est là']],
  ['Le fusible du chauffage, dans la boîte à fusibles de la cellule, est-il grillé ? Remplacez-le par un fusible de même calibre. Est-ce réglé ?', buy('Le fusible du chauffage était grillé.', `S’il grille de nouveau, passez à l’atelier. ${RESET}`, 'Fusibles plats assortis')],
  shop('Le chauffage ne communique plus avec son panneau.', 'L’atelier contrôle le câble entre le panneau et le chauffage.', 'Contrôle du chauffage à l’atelier', null, 'chauf')
);

const LOW_BATTERY = (extra) => funnel(
  [`${extra}Rechargez la batterie de la cellule (branchez le 230 V, ou démarrez le moteur quelques minutes), puis relancez. Le chauffage repart-il ?`, none('La batterie de la cellule était trop faible pour le chauffage.', `Gardez la batterie chargée : le chauffage se coupe pour la protéger. ${RESET}`)],
  shop('La batterie de la cellule ne tient plus la charge.', 'L’atelier mesure la batterie et la remplace si elle est usée.', 'Contrôle de la batterie à l’atelier', null, 'energie')
);

const HIGH_VOLTAGE = shop('Le chargeur envoie une tension trop haute à la batterie.', 'Débranchez le 230 V ; l’atelier contrôle le chargeur et la batterie.', 'Contrôle du chargeur à l’atelier', null, 'energie');

const HOT_AIR = funnel(
  ['Toutes les bouches d’air chaud sont-elles ouvertes et dégagées ? Ouvrez-les, laissez refroidir, puis relancez. Est-ce réglé ?', none('Des bouches d’air chaud fermées bloquaient la chaleur.', `Gardez toujours quelques bouches ouvertes. ${RESET}`)],
  ['La reprise d’air du chauffage (sous un siège ou dans un placard) est-elle dégagée, sans affaires contre elle ? Dégagez-la. Est-ce réglé ?', none('Des affaires bouchaient la reprise d’air du chauffage.', `Laissez toujours de l’espace devant la reprise d’air. ${RESET}`)],
  shop('Une gaine d’air chaud est écrasée derrière un meuble.', 'L’atelier contrôle les gaines d’air chaud derrière les meubles.', 'Contrôle des gaines de chauffage à l’atelier', null, 'chauf')
);

const WINDOW = none('Une fenêtre au-dessus de la cheminée du chauffage est ouverte.', `C’est une sécurité : les gaz brûlés pourraient entrer. Fermez la fenêtre. ${RESET}`, 'Odeur de gaz brûlé ou fumée dans la cellule : éteignez le chauffage, aérez et sortez.');

const NO_230 = funnel(
  ['Le véhicule est-il bien branché, et la borne donne-t-elle du courant (les prises 230 V marchent-elles) ?', none('Le 230 V n’arrivait pas au chauffage.', `Branchez-vous sur une borne qui marche, ou choisissez le gaz sur le panneau. ${RESET}`), ['Non, pas de 230 V', 'Les prises ont du courant']],
  shop('La sécurité 230 V du chauffage a coupé.', 'L’atelier réarme la sécurité de surchauffe et remplace le fusible 230 V.', 'Contrôle du chauffage à l’atelier', null, 'chauf')
);

const OTHER = shop('Un composant du chauffage signale un défaut.', 'Notez le code exact et dites-le à l’atelier : il sait quelle pièce contrôler.', 'Diagnostic du chauffage à l’atelier', null, 'chauf');

const GAS = ask('Quel code voyez-vous sur le panneau ?', [
  ['E 112 H, E 121 H, E 122 H, E 507 H ou E 516 H (le gaz n’arrive pas)', funnel(
    [`Ouvrez le robinet de la bouteille et le robinet du chauffage (souvent dans un placard ou sous un siège). ${RESET} Repart-il ?`, none('Un robinet de gaz était fermé.', 'Ouvrez toujours les deux robinets avant d’allumer le chauffage.', GAS_SEC)],
    ['Passez sur l’autre bouteille, ou changez la bouteille vide, puis relancez. Le chauffage repart-il ?', buy('La bouteille de gaz était vide.', 'Gardez toujours une bouteille pleine d’avance ; un inverseur automatique passe tout seul sur la seconde.', 'Inverseur automatique de bouteilles', GAS_SEC)],
    ['Allumez un feu du réchaud. S’allume-t-il ?', shop('Le gaz n’arrive plus jusqu’au chauffage.', 'L’atelier contrôle la conduite et le robinet du chauffage.', 'Contrôle de l’installation gaz à l’atelier', GAS_SEC, 'gaz'), ['Il s’allume', 'Il ne s’allume pas non plus']],
    shop('Le détendeur ne laisse plus passer le gaz.', 'Fermez les bouteilles ; l’atelier contrôle et remplace le détendeur.', 'Contrôle du détendeur à l’atelier', GAS_SEC, 'gaz')
  )],
  ['E 202 H, E 211 H, E 212 H ou E 517 H (gaz gelé, butane, aération)', funnel(
    ['Utilisez-vous du butane, et fait-il moins de 10 °C ?', buy('Le butane ne se vaporise plus par temps froid.', 'En hiver, passez au propane : il fonctionne même par grand froid.', 'Bouteille de propane', GAS_SEC), ['Oui, du butane', 'Non, du propane']],
    [`La sortie extérieure du chauffage (cheminée sur le toit ou sur la paroi) est-elle bouchée par la neige, la glace ou des feuilles ? Dégagez-la. ${RESET} Est-ce réglé ?`, none('La sortie extérieure du chauffage était bouchée.', 'Dégagez-la après chaque chute de neige.', GAS_SEC)],
    ['Le détendeur, près des bouteilles, est-il couvert de givre ?', buy('Le détendeur a gelé.', 'Un réchauffeur de détendeur l’empêche de geler par grand froid.', 'Réchauffeur de détendeur', GAS_SEC), YN],
    shop('Le détendeur de gaz est en défaut.', 'Fermez les bouteilles ; l’atelier contrôle et remplace le détendeur.', 'Contrôle du détendeur à l’atelier', GAS_SEC, 'gaz')
  )],
  ['W 24 H, W 44 H, W 302 H ou W 303 H (batterie faible)', LOW_BATTERY('')],
  ['W 43 H ou W 301 H (tension trop haute)', HIGH_VOLTAGE],
  ['W 18 H ou W 402 H (air chaud trop chaud)', HOT_AIR],
  ['W 17 H ou W 401 H (chauffe-eau vide en mode été)', none('Le chauffe-eau est vide en mode été.', 'Éteignez le chauffage et laissez-le refroidir. Remplissez le chauffe-eau : pompe en marche, robinet d’eau chaude ouvert jusqu’à ce que l’eau coule sans à-coups. Puis relancez.')],
  ['W 45 H, W 407 H ou W 408 H (pas de 230 V, ou pas de gaz en mode mixte)', NO_230],
  ['W 42 H ou W 412 H (fenêtre ouverte)', WINDOW],
  ['E 607 H (trop d’essais)', none('Le chauffage a atteint le nombre maximal de redémarrages.', 'Attendez 15 minutes, puis validez le défaut sur le panneau et relancez. S’il revient, cherchez le code d’avant dans cette liste.')],
  ['W 255 H (pas de liaison avec le panneau)', NO_LINK],
  ['Un autre code (W 21 H, W 29 H, E 621 H, E 624 H, E 632 H…)', OTHER],
]);

const DIESEL = ask('Quel code voyez-vous sur le panneau ?', [
  ['E 122 H (le gazole n’arrive pas)', funnel(
    ['Le réservoir du véhicule est-il presque vide, ou sur la réserve ?', none('Le réservoir de gazole est trop bas pour le chauffage.', 'Le chauffage puise plus haut que le moteur : il s’arrête avant lui. Faites le plein, puis relancez plusieurs fois pour remplir la conduite, comme à la première mise en service (notice du Combi Diesel).'), ['Oui, il est presque vide', 'Non, il est bien rempli']],
    ['Le véhicule est-il garé en pente ? Mettez-le à plat, puis relancez. Le chauffage repart-il ?', none('La pente empêchait le chauffage d’aspirer le gazole.', `Garez-vous à plat pour la nuit. ${RESET}`)],
    shop('Le gazole n’arrive plus jusqu’au chauffage.', 'L’atelier contrôle la pompe doseuse et la conduite de carburant.', 'Contrôle du chauffage diesel à l’atelier', null, 'chauf')
  )],
  ['E 160 H ou E 170 H (batterie faible)', LOW_BATTERY('Coupez les gros appareils. ')],
  ['E 161 H (tension trop haute)', HIGH_VOLTAGE],
  ['E 150 H (air chaud trop chaud)', HOT_AIR],
  ['E 151 H ou E 152 H (eau trop chaude)', funnel(
    ['Le chauffe-eau est-il vide ? Éteignez, laissez refroidir, remplissez-le (pompe en marche, robinet d’eau chaude ouvert jusqu’à ce que l’eau coule), puis relancez. Est-ce réglé ?', none('Le chauffe-eau était vide.', 'Remplissez toujours le chauffe-eau avant de chauffer l’eau.')],
    shop('La sonde de température de l’eau est en défaut.', 'L’atelier contrôle la sonde du chauffe-eau.', 'Contrôle du chauffage à l’atelier', null, 'chauf')
  )],
  ['E 162 H (fenêtre ouverte)', WINDOW],
  ['E 164 H (pas de 230 V)', NO_230],
  ['E 131 H ou W 255 H (pas de liaison avec le panneau)', NO_LINK],
  ['Un autre code (E 111 H, E 132 H…)', OTHER],
]);

const NEW = [
  {
    id: 'h_trumacodes',
    cat: 'chauf',
    label: 'Mon chauffage Truma affiche un code d’erreur (E … H ou W … H)',
    kw: `code erreur défaut panneau cp plus truma combi chauffage affiche ${GAS_CODES} ${DIESEL_CODES}`,
    tree: {
      t: 'Votre chauffage Truma Combi marche-t-il au gaz ou au gazole ?',
      o: ['Au gaz', 'Au gazole (Combi D)', 'Je ne sais pas'],
      vk: 'chauf',
      vv: ['gaz', 'diesel', 'ns'],
      n: [GAS, DIESEL, {
        t: 'Sur l’étiquette du chauffage ou sa notice, le nom est-il « Combi D » (D pour diesel) ?',
        o: ['Oui, Combi D', 'Non, seulement « Combi »'],
        n: [DIESEL, GAS],
      }],
    },
  },
];

function applyCodes(db) {
  const n = applyChanges(db, { news: JSON.parse(JSON.stringify(NEW)) });
  applyCodes.missed = applyChanges.missed;
  return n;
}

module.exports = { applyCodes, NEW };
