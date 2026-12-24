'use strict';
// Les 22 thèmes du guide, dans l'ordre d'affichage, et les zones du camping-car dessiné sur l'accueil.

const THEMES = [
  ['energie', 'Électricité et batteries', 'Batterie, solaire, 230 V, convertisseur'],
  ['eau', 'Eau', 'Réservoir, pompe, fuites, eau potable'],
  ['wc', 'Toilettes', 'Cassette, odeurs, toilettes sèches'],
  ['gaz', 'Gaz', 'Bouteilles, détendeur, GPL, sécurité'],
  ['chauffage', 'Chauffage et eau chaude', 'Truma, Webasto, Alde, chauffe-eau'],
  ['climat', 'Froid, chaleur et humidité', 'Grand froid, canicule, buée, clim'],
  ['frigo', 'Frigo', 'Froid, gaz, 12 V, odeurs'],
  ['cuisson', 'Cuisine', 'Plaque, four, café, micro-ondes'],
  ['cellule', 'Cellule', 'Infiltrations, portes, fenêtres, meubles'],
  ['porteur', 'Moteur et véhicule', 'Voyants, démarrage, pneus, freins'],
  ['conduite', 'Conduire', 'Manœuvres, montagne, vent, neige'],
  ['exterieur', 'Store, vélos, extérieur', 'Store, marchepied, porte-vélos, auvent'],
  ['multimedia', 'Télé, internet et GPS', 'Antenne, 4G, satellite, caméra'],
  ['securite', 'Sécurité', 'Vol, incendie, monoxyde, accident'],
  ['stationnement', 'Dormir et se garer', 'Aires, campings, règles, voisinage'],
  ['voyage', 'Voyager', 'Pays, ferries, péages, grands départs'],
  ['vie', 'Vivre à bord', 'Habitudes, budget, sommeil, rangement'],
  ['famille', 'Enfants et animaux', 'Sièges, chien, chat, école'],
  ['sante', 'Santé', 'Médicaments, handicap, soins en route'],
  ['amenagement', 'Aménager et équiper', 'Fourgon, accessoires, poids'],
  ['entretien', 'Entretien', 'Hivernage, nettoyage, contrôles'],
  ['admin', 'Papiers, permis, assurance', 'Achat, vente, permis, poids, impôts'],
].map(([id, nom, court]) => ({ id, nom, court }));

// Zones du dessin en coupe : thèmes liés et questions montrées en premier.
const ZONES = [
  { id: 'toit', nom: 'Le toit', court: 'Toit', themes: ['energie', 'cellule', 'climat'], mots: 'toit lanterneau panneau solaire antenne climatisation de toit',
    ids: ['h_solaire', 'h_eau', 'lant', 'h_clim', 'h_sat', 'x_climgoutte', 'p_ventiltoit', 'p_grele', 'x_toit_souleve', 'percer-toit'] },
  { id: 'cabine', nom: 'La cabine et le moteur', court: 'Cabine', themes: ['porteur', 'conduite'], mots: 'moteur voyant tableau de bord démarrage cabine siège',
    ids: ['dash', 'start', 'p_modedegrade', 'p_adblue', 'p_batmoteur', 'x_surchauffe', 'p_climcabine', 'cabine-froide', 'p_siege', 'p_freins'] },
  { id: 'salon', nom: 'Le salon et la télé', court: 'Salon', themes: ['multimedia', 'amenagement', 'vie'], mots: 'salon télé table banquette lumière prise',
    ids: ['batterie-tele', 'h_tv', 'p_internet', 'p_table', 'p_banquette', 'p_lampe', 'p_prise', 'h_sat', 'p_chaines', 'p_storeplisse'] },
  { id: 'cuisine', nom: 'La cuisine', court: 'Cuisine', themes: ['cuisson'], mots: 'cuisine plaque évier four hotte robinet',
    ids: ['plaque', 'evier', 'p_robinet', 'p_four', 'p_flammejaune', 'x_hotte', 'p_induction', 'cuisine-cafe', 'p_odeurs', 'p_placard'] },
  { id: 'frigo', nom: 'Le frigo', court: 'Frigo', themes: ['frigo'], mots: 'frigo réfrigérateur congélateur glacière',
    ids: ['h_frigo', 'p_frigochaud', 'x_compstop', 'p_frigoporte', 'ammonia', 'p_frigomoisi', 'frigo-altitude', 'frigo-veille-depart', 'p_glaciere'] },
  { id: 'toilettes', nom: 'Les toilettes et la douche', court: 'Toilettes', themes: ['wc', 'eau'], mots: 'toilettes cassette douche lavabo odeur égout',
    ids: ['h_wc', 'p_cassette', 'p_odeurdouche', 'x_wc_gicle', 'p_chassecoule', 'p_cassetterentre', 'p_doucheevac', 'p_douchetiede', 'p_bacdouche', 'nohotwater'] },
  { id: 'lit', nom: 'Le lit et la chambre', court: 'Lit', themes: ['vie', 'climat'], mots: 'lit matelas dormir sommeil condensation couchage',
    ids: ['p_lit', 'p_humide', 'p_niveau', 'humid', 'x_bruitnuit', 'bedlift', 'p_latte', 'x_reveil', 'p_froid', 'p_chaleur'] },
  { id: 'soute', nom: 'La soute et l’arrière', court: 'Soute', themes: ['exterieur', 'amenagement'], mots: 'soute coffre porte-vélos chargement poids',
    ids: ['p_soute', 'h_portevelos', 'p_poids', 'p_rangement', 'p_scooter', 'p_serrure', 'p_verin', 'x_echelle', 'p_feuxvelo', 'p_camera'] },
  { id: 'gaz', nom: 'Le gaz et le chauffage', court: 'Gaz', themes: ['gaz', 'chauffage'], mots: 'gaz bouteille détendeur chauffage',
    ids: ['gasodor', 'nogas', 'heater', 'h_gaz', 'h_trumacodes', 'g_web', 'p_gaz', 'p_duocontrol', 'p_gazetranger', 'p_pleingpl'] },
  { id: 'batterie', nom: 'La batterie et l’électricité', court: 'Batterie', themes: ['energie'], mots: 'batterie cellule 12 V 230 V fusible chargeur lithium',
    ids: ['no12v', 'batdrain', 'nocharge', 'no230', 'p_autonomie', 'h_lith', 'h_bat', 'p_booster', 'batterie-vide-matin', 'mesurer-batterie'] },
  { id: 'eau', nom: 'Les réservoirs d’eau', court: 'Eau', themes: ['eau'], mots: 'réservoir eau propre eaux grises pompe vanne gel',
    ids: ['nowater', 'p_fuite', 'h_pompe', 'taste', 'c_tank_gel', 'greydrain', 'x_eau_trouble', 'p_jaugegrises', 'p_vannegrises', 'p_remplissage'] },
  { id: 'roues', nom: 'Les roues et le dessous', court: 'Roues', themes: ['porteur', 'conduite'], mots: 'pneu roue suspension frein dessous châssis vérins',
    ids: ['p_crevaison', 'tyres', 'x_pneuage', 'p_balan', 'h_air', 'p_vibre', 'x_patine', 'p_verinshydro', 'p_ralentisseur', 'p_rouille'] },
  { id: 'dehors', nom: 'Dehors : store et marchepied', court: 'Dehors', themes: ['exterieur'], mots: 'store marchepied auvent terrasse',
    ids: ['h_store', 'step', 'p_ventstore', 'x_marche_man', 'p_porte', 'p_auvent', 'p_ombre', 'p_eclairage_ext', 'p_moustiques', 'x_douche_ext'] },
];

// Accueil : les pannes les plus signalées sur les forums, dans toutes les langues.
const FREQUENTES = ['dash', 'crevaison-sans-roue', 'start', 'p_modedegrade', 'batdrain', 'nowater', 'h_frigo', 'heater', 'no12v', 'h_wc', 'nogas', 'h_eau'];

// Urgences : toujours à un doigt de l'accueil.
const URGENCES = [
  { id: 'gasodor', nom: 'Ça sent le gaz' },
  { id: 'x_co_alarme', nom: 'Le détecteur de monoxyde sonne' },
  { id: 'intoxication-co', nom: 'Mal de tête, nausées à bord' },
  { id: 'securite-feu-a-bord', nom: 'Le feu prend à bord' },
  { id: 'burn', nom: 'Odeur de brûlé, fil qui chauffe' },
  { id: 'autoroute-panne-gestes', nom: 'En panne sur l’autoroute' },
  { id: 'crevaison-sans-roue', nom: 'Crevé, sans roue de secours' },
  { id: 'accident-etranger', nom: 'Accident à l’étranger' },
  { id: 'chaleur-malaise', nom: 'Malaise à cause de la chaleur' },
  { id: 'chien-coup-chaleur', nom: 'Mon chien a trop chaud' },
  { id: 'brulure', nom: 'Une brûlure' },
  { id: 'securite-feu-de-foret', nom: 'Un feu de forêt approche' },
  { id: 'securite-crue-inondation', nom: 'Crue ou inondation' },
  { id: 'verglas', nom: 'Ça glisse, verglas' },
];

// Diagnostics de l'appli : catégorie → thème, avec les exceptions utiles.
const CAT = { eau: 'eau', wc: 'wc', elec: 'energie', gaz: 'gaz', chauf: 'chauffage', frigo: 'frigo', hum: 'cellule', ext: 'exterieur' };
const PAR_ID = {};
const ranger = (theme, liste) => liste.trim().split(/\s+/).forEach((id) => { PAR_ID[id] = theme; });
ranger('multimedia', 'p_internet p_tele p_starlink p_routeur p_carplay p_autoradio x_wifi_camping x_dab antman e_man_nobip e_man_perte e_man_pointage e_man_skew h_sat h_tv h_gps p_gps p_pointeur p_mat p_chaines p_camera p_radar');
ranger('cuisson', 'p_induction x_microondes plaque p_four p_flammejaune p_dehors x_hotte p_odeurs p_appareils');
ranger('securite', 'gasalarm p_detecteur p_fumee x_co_alarme x_reveil burn p_vol p_alarme x_coffrefort x_traceur x_extincteur');
ranger('climat', 'h_clim p_chaleur p_froid x_climgoutte x_climchauffe x_rafraich humid p_buee p_humide chaud p_ventiltoit');
ranger('famille', 'p_chien');
ranger('sante', 'x_allergie');
ranger('entretien', 'winter p_stockage p_lavage p_souris p_insectes p_rouille p_carrosserie');
ranger('vie', 'x_bruitnuit p_lit p_rangement p_niveau p_tapis');
ranger('amenagement', 'p_poids p_galerie p_scooter');
ranger('cellule', 'lant bedlift p_storeplisse p_porte p_baie p_placard p_verin p_soute p_table p_latte p_coulissante p_toitmoteur p_portesar p_banquette p_rideaux p_dome p_serrure p_meuble p_bruits x_baie_collee x_lit_haut p_toitrelevable');
ranger('conduite', 'p_balan p_manoeuvre p_ralentisseur p_sifflement x_descente x_patine x_neige');
ranger('voyage', 'x_ferry p_gazetranger');
ranger('porteur', 'tyres start dash f_pneus_gonfle p_tpms h_air p_siege p_ventcabine p_centralisation p_vitre p_embrayage p_boiteauto p_freinmain p_bruitavant p_verinshydro p_essuieglace p_adblue p_modedegrade p_crevaison p_vibre p_freins p_attelage p_feux p_flaque p_climcabine p_batmoteur x_batmot230 x_rouille_caisse x_retro_vibre x_regulateur x_startstop x_freinelec x_aidescond x_espbatterie x_marchearriere x_clecontact x_panneseche x_erreurcarburant x_gazolefige x_surchauffe x_gelcabine x_pneuage x_direction x_echappement x_cabine_eau');
const themeDiag = (d) => PAR_ID[d.id] || CAT[d.cat] || 'cellule';

module.exports = { THEMES, ZONES, FREQUENTES, URGENCES, themeDiag, PAR_ID };
