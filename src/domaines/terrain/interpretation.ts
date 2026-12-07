/**
 * Lecture en langage simple des mesures du terrain : sol, climat, vigueur, météo, rendement.
 * Fonctions pures : mêmes entrées, mêmes phrases. Le chiffre et sa source restent toujours accessibles à côté de la phrase.
 * Seuils : FAO (bulletin 16, guide de fertilité des sols), Mehlich-3 pour P et K, valeurs usuelles des sols tropicaux.
 */
import type { ClimatMesure, JourMeteo, PointVegetation, Previsions, RendementModele, SerieVegetation, SolMesure } from "./types";

export type Niveau = "faible" | "moyen" | "bon";
export type Ton = "bon" | "attention" | "alerte" | "neutre";

export interface Constat {
  /** Clé stable (tests, interface). */
  cle: string;
  titre: string;
  /** Phrase simple, sans jargon. */
  phrase: string;
  /** Valeur mesurée et unité, pour qui veut le détail. */
  valeur?: string;
  ton: Ton;
}

export interface LectureSol {
  texture: { classe: string; libelle: string; sable: number; argile: number; limon: number } | null;
  constats: Constat[];
  conseils: string[];
}

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const MOIS_COURTS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];

export const nomMois = (m: number): string => MOIS[(m - 1 + 12) % 12];
export const nomMoisCourt = (m: number): string => MOIS_COURTS[(m - 1 + 12) % 12];

const fr = (v: number, decimales = 0): string =>
  v.toLocaleString("fr-FR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });

function v020(sol: SolMesure, code: string): number | null {
  const p = sol.proprietes[code]?.["0_20"];
  return p && Number.isFinite(p.moyenne) ? p.moyenne : null;
}

/** Classe de texture (triangle USDA), mêmes règles que le service de perception. */
export function classeTexture(sablePct: number, argilePct: number): string {
  const sable = Math.max(0, Math.min(100, sablePct));
  const argile = Math.max(0, Math.min(100 - sable, argilePct));
  const limon = 100 - sable - argile;
  if (limon + 1.5 * argile < 15) return "Sand";
  if (limon + 2 * argile < 30) return "LoamySand";
  if (argile >= 40) return limon >= 40 ? "SiltClay" : sable <= 45 ? "Clay" : "SandyClay";
  if (argile >= 35 && sable > 45) return "SandyClay";
  if (argile >= 27) return sable <= 20 ? "SiltClayLoam" : sable <= 45 ? "ClayLoam" : "SandyClayLoam";
  if (argile >= 20 && limon < 28 && sable > 45) return "SandyClayLoam";
  if (limon >= 80 && argile < 12) return "Silt";
  if (limon >= 50) return "SiltLoam";
  if (argile >= 7 && limon >= 28 && sable <= 52) return "Loam";
  return "SandyLoam";
}

export const LIBELLE_TEXTURE: Record<string, string> = {
  Sand: "sableux",
  LoamySand: "sableux, un peu de terre fine",
  SandyLoam: "sablo-limoneux",
  Loam: "équilibré (limoneux)",
  SiltLoam: "limoneux fin",
  Silt: "très limoneux",
  SandyClayLoam: "argilo-sableux léger",
  ClayLoam: "argilo-limoneux",
  SiltClayLoam: "limono-argileux",
  SandyClay: "argilo-sableux",
  SiltClay: "argileux fin",
  Clay: "argileux",
};

const COMPORTEMENT_TEXTURE: Record<string, string> = {
  Sand: "L'eau et l'engrais filent vite : arrose et fertilise souvent, en petites doses.",
  LoamySand: "L'eau et l'engrais filent vite : arrose et fertilise souvent, en petites doses.",
  SandyLoam: "Facile à travailler, il sèche vite : paille le sol et fractionne l'engrais.",
  Loam: "Le sol idéal pour la plupart des cultures : il garde l'eau sans la noyer.",
  SiltLoam: "Il garde bien l'eau mais forme une croûte après les pluies : évite de le tasser.",
  Silt: "Il garde bien l'eau mais forme une croûte après les pluies : évite de le tasser.",
  SandyClayLoam: "Bonne réserve d'eau ; il durcit en saison sèche : travaille-le humide, pas mouillé.",
  ClayLoam: "Bonne réserve d'eau et d'éléments ; lourd à travailler, il peut garder l'eau stagnante.",
  SiltClayLoam: "Bonne réserve d'eau ; il se tasse et s'engorge facilement : soigne le drainage.",
  SandyClay: "Il garde l'eau mais se travaille mal sec : prévois le labour au bon moment.",
  SiltClay: "Lourd, il s'engorge vite : billons ou drainage pour les cultures sensibles.",
  Clay: "Lourd, il s'engorge vite : billons ou drainage pour les cultures sensibles ; bon pour le riz.",
};

export function lireSol(sol: SolMesure | null): LectureSol {
  if (!sol || Object.keys(sol.proprietes).length === 0) return { texture: null, constats: [], conseils: [] };
  const constats: Constat[] = [];
  const conseils: string[] = [];

  const sable = v020(sol, "sable_pct");
  const argile = v020(sol, "argile_pct");
  let texture: LectureSol["texture"] = null;
  if (sable !== null && argile !== null) {
    const classe = classeTexture(sable, argile);
    texture = { classe, libelle: LIBELLE_TEXTURE[classe], sable: Math.round(sable), argile: Math.round(argile), limon: Math.max(0, Math.round(100 - sable - argile)) };
    constats.push({
      cle: "texture",
      titre: "Type de sol",
      phrase: `Sol ${LIBELLE_TEXTURE[classe]}. ${COMPORTEMENT_TEXTURE[classe]}`,
      valeur: `${texture.sable} % sable, ${texture.argile} % argile, ${texture.limon} % limon`,
      ton: "neutre",
    });
  }

  const ph = v020(sol, "ph_eau");
  if (ph !== null) {
    let phrase: string;
    let ton: Ton;
    if (ph < 5) {
      phrase = "Sol très acide : la plupart des cultures souffrent. Un chaulage (chaux agricole ou dolomie) est à prévoir.";
      ton = "alerte";
      conseils.push("Fais faire une analyse avant de chauler : la dose dépend de ton sol (souvent 1 à 2 t/ha de dolomie).");
    } else if (ph < 5.5) {
      phrase = "Sol acide : le maïs, le soja et la tomate produisent moins. Un apport de dolomie ou de cendre de bois aide.";
      ton = "attention";
      conseils.push("Apporte de la matière organique et un peu de dolomie pour remonter l'acidité.");
    } else if (ph <= 6.8) {
      phrase = "Acidité convenable pour presque toutes les cultures.";
      ton = "bon";
    } else if (ph <= 7.5) {
      phrase = "Sol neutre : bon pour la plupart des cultures.";
      ton = "bon";
    } else {
      phrase = "Sol calcaire : le fer et le zinc sont moins disponibles, surveille le jaunissement des feuilles.";
      ton = "attention";
    }
    constats.push({ cle: "ph", titre: "Acidité", phrase, valeur: `pH ${fr(ph, 1)}`, ton });
  }

  const carbone = v020(sol, "carbone_organique_gkg");
  if (carbone !== null) {
    const mo = carbone * 1.724; // matière organique = carbone x 1,724
    const niveau: Niveau = carbone < 6 ? "faible" : carbone < 12 ? "moyen" : "bon";
    constats.push({
      cle: "matiere_organique",
      titre: "Matière organique",
      phrase:
        niveau === "faible"
          ? "Peu de matière organique : le sol retient mal l'eau et l'engrais. Compost, fumier et résidus de culture sont prioritaires."
          : niveau === "moyen"
            ? "Matière organique moyenne : continue d'apporter compost ou fumier pour la garder."
            : "Bonne réserve de matière organique.",
      valeur: `${fr(mo / 10, 1)} % (carbone ${fr(carbone, 1)} g/kg)`,
      ton: niveau === "faible" ? "attention" : niveau === "moyen" ? "neutre" : "bon",
    });
    if (niveau === "faible") conseils.push("Apporte 10 à 20 t/ha de fumier ou de compost bien décomposé avant la saison.");
  }

  const nutriments: Array<{ code: string; cle: string; titre: string; unite: string; seuils: [number, number]; faible: string; decimales: number }> = [
    { code: "azote_total_gkg", cle: "azote", titre: "Azote", unite: "g/kg", seuils: [0.8, 1.5], faible: "Peu d'azote : la croissance des feuilles sera limitée sans urée, fumier ou légumineuse.", decimales: 2 },
    { code: "phosphore_mgkg", cle: "phosphore", titre: "Phosphore", unite: "mg/kg", seuils: [10, 25], faible: "Peu de phosphore : racines et floraison en pâtissent. Un engrais de fond riche en phosphore est utile.", decimales: 0 },
    { code: "potassium_mgkg", cle: "potassium", titre: "Potassium", unite: "mg/kg", seuils: [80, 160], faible: "Peu de potassium : fruits et tubercules seront plus petits. Prévois un engrais riche en potasse.", decimales: 0 },
  ];
  for (const n of nutriments) {
    const v = v020(sol, n.code);
    if (v === null) continue;
    const niveau: Niveau = v < n.seuils[0] ? "faible" : v < n.seuils[1] ? "moyen" : "bon";
    constats.push({
      cle: n.cle,
      titre: n.titre,
      phrase: niveau === "faible" ? n.faible : niveau === "moyen" ? `${n.titre} en quantité moyenne.` : `${n.titre} en bonne quantité.`,
      valeur: `${fr(v, n.decimales)} ${n.unite}`,
      ton: niveau === "faible" ? "attention" : niveau === "moyen" ? "neutre" : "bon",
    });
  }

  const cec = v020(sol, "cec_cmolkg");
  if (cec !== null) {
    constats.push({
      cle: "reserve",
      titre: "Capacité à garder l'engrais",
      phrase:
        cec < 5
          ? "Le sol garde mal l'engrais : fractionne les apports en deux ou trois fois."
          : cec < 15
            ? "Le sol garde l'engrais correctement."
            : "Le sol garde bien l'engrais.",
      valeur: `${fr(cec, 1)} cmol/kg`,
      ton: cec < 5 ? "attention" : "neutre",
    });
  }
  return { texture, constats, conseils };
}

export interface Saison {
  debut: number;
  fin: number;
  pluieMm: number;
  /** Mois de creux à l'intérieur de la saison (petite saison sèche), s'il y en a un. */
  creux?: number;
}

/** Creux : un mois intérieur nettement moins arrosé (moins des trois quarts) que les pics qui l'entourent. */
function creuxDeSaison(mois: number[], pluie: Array<number | null>): number | undefined {
  for (let k = 1; k < mois.length - 1; k++) {
    const v = pluie[mois[k]] ?? 0;
    const avant = Math.max(...mois.slice(0, k).map((m) => pluie[m] ?? 0));
    const apres = Math.max(...mois.slice(k + 1).map((m) => pluie[m] ?? 0));
    if (v < 0.75 * Math.min(avant, apres)) return mois[k] + 1;
  }
  return undefined;
}

export interface LectureClimat {
  pluieAnnuelleMm: number;
  saisons: Saison[];
  moisSecs: number[];
  temperatureMoyenneC: number | null;
  moisLePlusChaud: number | null;
  ecartPluie12Mois: { pluieMm: number; normaleMm: number; ecartPct: number; mois: number } | null;
  constats: Constat[];
}

/** Saisons des pluies : mois consécutifs (année circulaire) d'au moins 100 mm. */
export function saisonsDesPluies(pluieParMois: Array<number | null>, seuilMm = 100): Saison[] {
  const humide = pluieParMois.map((v) => (v ?? 0) >= seuilMm);
  if (humide.every(Boolean)) return [{ debut: 1, fin: 12, pluieMm: Math.round(pluieParMois.reduce<number>((s, v) => s + (v ?? 0), 0)) }];
  const depart = humide.findIndex((h) => !h);
  const saisons: Saison[] = [];
  const fermer = (c: { debut: number; mois: number[] }): Saison => {
    const saison: Saison = { debut: c.debut, fin: c.mois[c.mois.length - 1] + 1, pluieMm: Math.round(c.mois.reduce((t, m) => t + (pluieParMois[m] ?? 0), 0)) };
    const creux = creuxDeSaison(c.mois, pluieParMois);
    if (creux) saison.creux = creux;
    return saison;
  };
  let courante: { debut: number; mois: number[] } | null = null;
  for (let k = 1; k <= 12; k++) {
    const i = (depart + k) % 12;
    if (humide[i]) {
      if (!courante) courante = { debut: i + 1, mois: [] };
      courante.mois.push(i);
    } else if (courante) {
      saisons.push(fermer(courante));
      courante = null;
    }
  }
  if (courante) {
    saisons.push(fermer(courante));
  }
  return saisons;
}

export function lireClimat(climat: ClimatMesure | null): LectureClimat | null {
  if (!climat) return null;
  const n = climat.normales;
  const saisons = saisonsDesPluies(n.pluie_mm_par_mois);
  const moisSecs = n.pluie_mm_par_mois.map((v, i) => ((v ?? 0) < 30 ? i + 1 : 0)).filter((m) => m > 0);
  const temperatures = n.temperature_moyenne_c.filter((t): t is number => t !== null);
  const temperatureMoyenneC = temperatures.length ? Math.round((temperatures.reduce((a, b) => a + b, 0) / temperatures.length) * 10) / 10 : null;
  const tmax = n.temperature_max_c.map((t) => t ?? -99);
  const moisLePlusChaud = tmax.some((t) => t > -99) ? tmax.indexOf(Math.max(...tmax)) + 1 : null;

  const constats: Constat[] = [];
  const descriptionSaisons =
    saisons.length === 0
      ? "Aucun mois ne dépasse 100 mm de pluie : sans irrigation, seules les cultures très résistantes réussissent."
      : saisons.length === 1
        ? `Une saison des pluies, de ${nomMois(saisons[0].debut)} à ${nomMois(saisons[0].fin)} (environ ${fr(saisons[0].pluieMm)} mm)${
            saisons[0].creux ? `, avec un creux en ${nomMois(saisons[0].creux)} : deux cycles courts sont possibles, un avant et un après` : ""
          }.`
        : `${saisons.length} saisons des pluies : ${saisons.map((s) => `de ${nomMois(s.debut)} à ${nomMois(s.fin)}`).join(", puis ")}.`;
  constats.push({
    cle: "saisons",
    titre: "Saisons des pluies",
    phrase: descriptionSaisons,
    valeur: `${fr(n.pluie_annuelle_mm)} mm par an en moyenne`,
    ton: n.pluie_annuelle_mm < 600 ? "attention" : "neutre",
  });
  if (moisSecs.length > 0) {
    constats.push({
      cle: "mois_secs",
      titre: "Mois secs",
      phrase: `${moisSecs.length} mois presque sans pluie (${moisSecs.map(nomMoisCourt).join(", ")}) : cultures de contre-saison seulement avec arrosage.`,
      ton: "neutre",
    });
  }
  if (moisLePlusChaud && tmax[moisLePlusChaud - 1] >= 38) {
    constats.push({
      cle: "chaleur",
      titre: "Chaleur",
      // NASA POWER (climatologie) : température maximale du mois, c'est-à-dire ses jours les plus chauds, pas l'après-midi ordinaire.
      phrase: `En ${nomMois(moisLePlusChaud)}, les jours les plus chauds atteignent environ ${fr(tmax[moisLePlusChaud - 1])} °C : ombrage et arrosage du soir pour les cultures fragiles et les animaux.`,
      valeur: `pic moyen du mois le plus chaud`,
      ton: "attention",
    });
  }

  let ecartPluie12Mois: LectureClimat["ecartPluie12Mois"] = null;
  const recents = climat.pluie_12_mois.mois.filter((m) => m.pluie_mm !== null);
  if (recents.length >= 6) {
    const pluieMm = recents.reduce((s, m) => s + (m.pluie_mm ?? 0), 0);
    const normaleMm = recents.reduce((s, m) => s + (n.pluie_mm_par_mois[Number(m.mois.slice(5, 7)) - 1] ?? 0), 0);
    if (normaleMm > 0) {
      const ecartPct = Math.round(((pluieMm - normaleMm) / normaleMm) * 100);
      ecartPluie12Mois = { pluieMm: Math.round(pluieMm), normaleMm: Math.round(normaleMm), ecartPct, mois: recents.length };
      constats.push({
        cle: "pluie_recente",
        titre: `Pluie des ${recents.length} derniers mois`,
        phrase:
          ecartPct <= -20
            ? `Année plus sèche que d'habitude (${ecartPct} %) : les réserves d'eau du sol et des puits sont plus basses.`
            : ecartPct >= 20
              ? `Année plus humide que d'habitude (+${ecartPct} %) : surveille les maladies des feuilles et l'engorgement.`
              : "Pluie proche de la normale.",
        valeur: `${fr(pluieMm)} mm contre ${fr(normaleMm)} mm en moyenne`,
        ton: Math.abs(ecartPct) >= 20 ? "attention" : "bon",
      });
    }
  }
  return { pluieAnnuelleMm: n.pluie_annuelle_mm, saisons, moisSecs, temperatureMoyenneC, moisLePlusChaud, ecartPluie12Mois, constats };
}

export interface LectureVegetation {
  dernier: PointVegetation | null;
  niveau: "sol_nu" | "faible" | "moyen" | "dense" | null;
  tendance: "hausse" | "stable" | "baisse" | null;
  /** Variation de vigueur sur les 30 derniers jours couverts. */
  variation30j: number | null;
  constats: Constat[];
}

export function niveauVigueur(ndvi: number): NonNullable<LectureVegetation["niveau"]> {
  if (ndvi < 0.2) return "sol_nu";
  if (ndvi < 0.4) return "faible";
  if (ndvi < 0.6) return "moyen";
  return "dense";
}

const PHRASE_NIVEAU: Record<NonNullable<LectureVegetation["niveau"]>, string> = {
  sol_nu: "Sol presque nu : parcelle préparée, récoltée ou culture qui vient de lever.",
  faible: "Végétation clairsemée : jeune culture, ou culture qui manque d'eau ou d'engrais.",
  moyen: "Végétation qui pousse bien.",
  dense: "Couvert dense : culture en pleine croissance (ou mauvaises herbes, à vérifier sur place).",
};

export function lireVegetation(serie: SerieVegetation | null, aujourdHui: Date = new Date()): LectureVegetation {
  const points = (serie?.points ?? []).slice().sort((a, b) => a.date.localeCompare(b.date));
  if (points.length === 0) return { dernier: null, niveau: null, tendance: null, variation30j: null, constats: [] };
  const dernier = points[points.length - 1];
  const niveau = niveauVigueur(dernier.ndvi.moyenne);
  const limite = new Date(new Date(dernier.date).getTime() - 30 * 86_400_000).toISOString().slice(0, 10);
  const avant = points.filter((p) => p.date <= limite).pop() ?? (points.length > 1 ? points[0] : null);
  const variation30j = avant && avant !== dernier ? Math.round((dernier.ndvi.moyenne - avant.ndvi.moyenne) * 100) / 100 : null;
  const tendance = variation30j === null ? null : variation30j >= 0.08 ? "hausse" : variation30j <= -0.08 ? "baisse" : "stable";
  const age = Math.round((aujourdHui.getTime() - new Date(dernier.date).getTime()) / 86_400_000);

  const constats: Constat[] = [
    {
      cle: "vigueur",
      titre: "Vigueur vue du ciel",
      phrase: `${PHRASE_NIVEAU[niveau]}${tendance === "hausse" ? " Elle progresse." : tendance === "baisse" ? " Elle recule : va voir la parcelle (soif, maladie, récolte ?)." : ""}`,
      valeur: `indice ${fr(dernier.ndvi.moyenne, 2)} le ${new Date(dernier.date).toLocaleDateString("fr-FR")} (image prise il y a ${age} jour${age > 1 ? "s" : ""})`,
      ton: tendance === "baisse" ? "attention" : niveau === "faible" ? "neutre" : "bon",
    },
  ];
  const ecart = dernier.ndvi.p90 !== undefined && dernier.ndvi.p10 !== undefined ? dernier.ndvi.p90 - dernier.ndvi.p10 : null;
  if (ecart !== null && ecart > 0.25 && dernier.ndvi.pixels !== undefined && dernier.ndvi.pixels >= 20) {
    constats.push({
      cle: "heterogene",
      titre: "Parcelle inégale",
      phrase: "Certaines zones poussent nettement moins que d'autres : regarde la carte de vigueur pour savoir où aller voir.",
      valeur: `écart de ${fr(ecart, 2)} entre zones faibles et fortes`,
      ton: "attention",
    });
  }
  return { dernier, niveau, tendance, variation30j, constats };
}

export interface LectureMeteo {
  pluie7jMm: number;
  joursDePluie: number;
  jourLePlusPluvieux: JourMeteo | null;
  conseils: Constat[];
}

export function lireMeteo(previsions: Previsions | null): LectureMeteo | null {
  if (!previsions || previsions.jours.length === 0) return null;
  const jours = previsions.jours;
  const pluie7jMm = Math.round(jours.reduce((s, j) => s + (j.pluie_mm ?? 0), 0) * 10) / 10;
  const joursDePluie = jours.filter((j) => (j.pluie_mm ?? 0) >= 2).length;
  const jourLePlusPluvieux = jours.reduce<JourMeteo | null>((m, j) => (!m || (j.pluie_mm ?? 0) > (m.pluie_mm ?? 0) ? j : m), null);
  const conseils: Constat[] = [];
  const nomJour = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });

  if (jourLePlusPluvieux && (jourLePlusPluvieux.pluie_mm ?? 0) >= 30) {
    conseils.push({
      cle: "forte_pluie",
      titre: "Forte pluie annoncée",
      phrase: `Environ ${fr(jourLePlusPluvieux.pluie_mm ?? 0)} mm ${nomJour(jourLePlusPluvieux.date)} : ne traite pas et n'épands pas d'engrais la veille, dégage les rigoles.`,
      ton: "alerte",
    });
  }
  const prochainsDeux = jours.slice(0, 2).reduce((s, j) => s + (j.pluie_mm ?? 0), 0);
  if (prochainsDeux >= 5) {
    conseils.push({ cle: "pas_arrosage", titre: "Pluie dans les 48 heures", phrase: "Inutile d'arroser : la pluie arrive. Évite aussi les traitements qui seraient lavés.", ton: "bon" });
  } else if (pluie7jMm < 5) {
    const eto = jours.reduce((s, j) => s + (j.eto_mm ?? 0), 0);
    conseils.push({
      cle: "semaine_seche",
      titre: "Semaine sèche",
      phrase: `Pas de vraie pluie avant une semaine${eto > 0 ? ` alors que les plantes perdent environ ${fr(eto)} mm d'eau` : ""} : arrose tôt le matin ou le soir, paille le sol.`,
      ton: "attention",
    });
  }
  const chaud = jours.find((j) => (j.temperature_max_c ?? 0) >= 36);
  if (chaud) {
    conseils.push({
      cle: "chaleur",
      titre: "Forte chaleur",
      phrase: `Jusqu'à ${fr(chaud.temperature_max_c ?? 0)} °C ${nomJour(chaud.date)} : eau fraîche et aération pour les volailles, arrosage du soir.`,
      ton: "attention",
    });
  }
  const vent = jours.find((j) => (j.vent_max_ms ?? 0) >= 10);
  if (vent) {
    conseils.push({ cle: "vent", titre: "Vent fort", phrase: `Rafales ${nomJour(vent.date)} : ne pulvérise pas ce jour-là, vérifie les tuteurs et les bâches.`, ton: "attention" });
  }
  return { pluie7jMm, joursDePluie, jourLePlusPluvieux, conseils };
}

export interface ReferenceRendement {
  /** Rendement réaliste du référentiel Cultiso pour 1 unité (ha), conduite courante sans manque d'eau. */
  realisteKgHa: number;
  pessimisteKgHa?: number;
  optimisteKgHa?: number;
  libelle: string;
  source: string;
}

export interface LectureRendement {
  /** Rendement attendu (kg/ha) : 1 année sur 10 en dessous de p10, la moitié au-dessus de p50, 1 sur 10 au-dessus de p90. */
  attendu: { p10: number; p50: number; p90: number } | null;
  indiceEau: { p10: number; p50: number; p90: number };
  irrigationMm: { p10: number; p50: number; p90: number };
  anneesSeches: number;
  nAnnees: number;
  constats: Constat[];
}

/** Rendement attendu = rendement de référence local x indice eau de l'année (0 à 1) calculé par AquaCrop. */
export function lireRendement(r: RendementModele, reference: ReferenceRendement | null): LectureRendement {
  const attendu = reference
    ? {
        p10: Math.round(reference.realisteKgHa * r.indice_eau.p10),
        p50: Math.round(reference.realisteKgHa * r.indice_eau.p50),
        p90: Math.round(reference.realisteKgHa * r.indice_eau.p90),
      }
    : null;
  const constats: Constat[] = [];
  const semis = nomMois(r.mois_semis);
  if (r.irrigue) {
    constats.push({
      cle: "irrigation",
      titre: "Eau à apporter",
      phrase: `Pour un semis en ${semis}, prévois environ ${fr(r.irrigation_mm.p50)} mm d'arrosage sur la saison (jusqu'à ${fr(r.irrigation_mm.p90)} mm les années sèches).`,
      valeur: `1 mm = 10 m³ par hectare, soit ${fr(r.irrigation_mm.p50 * 10)} m³/ha`,
      ton: "neutre",
    });
  } else if (r.indice_eau.p50 >= 0.9) {
    constats.push({
      cle: "eau",
      titre: "La pluie suffit",
      phrase: `Semé en ${semis}, la pluie couvre les besoins la plupart des années${r.annees_seches > 0 ? ` (${r.annees_seches} année${r.annees_seches > 1 ? "s" : ""} sèche${r.annees_seches > 1 ? "s" : ""} sur ${r.n_annees})` : ""}.`,
      valeur: `eau disponible : ${Math.round(r.indice_eau.p50 * 100)} % du besoin (année médiane)`,
      ton: "bon",
    });
  } else {
    constats.push({
      cle: "eau",
      titre: "La pluie ne suffit pas",
      phrase: `Semé en ${semis}, la culture manque d'eau ${r.annees_seches} année${r.annees_seches > 1 ? "s" : ""} sur ${r.n_annees}. Il faudrait environ ${fr(r.irrigation_mm.p50)} mm d'arrosage pour ne rien perdre.`,
      valeur: `eau disponible : ${Math.round(r.indice_eau.p50 * 100)} % du besoin (année médiane)`,
      ton: r.indice_eau.p50 < 0.6 ? "alerte" : "attention",
    });
  }
  if (attendu && reference) {
    constats.push({
      cle: "attendu",
      titre: "Rendement attendu",
      phrase: `Autour de ${fr(attendu.p50)} kg/ha une année ordinaire ; 1 année sur 10, moins de ${fr(attendu.p10)} kg/ha.`,
      valeur: `référence locale ${fr(reference.realisteKgHa)} kg/ha (${reference.source}) x eau disponible`,
      ton: "neutre",
    });
  }
  return { attendu, indiceEau: r.indice_eau, irrigationMm: r.irrigation_mm, anneesSeches: r.annees_seches, nAnnees: r.n_annees, constats };
}

/** Résumé court (2000 caractères au plus) d'une fiche, gardé en base et lu par Cultisia. */
export function resumer(sol: LectureSol, climat: LectureClimat | null, vegetation: LectureVegetation): string {
  const morceaux = [
    ...sol.constats.filter((c) => ["texture", "ph", "matiere_organique"].includes(c.cle)).map((c) => `${c.titre} : ${c.phrase}${c.valeur ? ` (${c.valeur})` : ""}`),
    ...(climat?.constats ?? []).filter((c) => ["saisons", "pluie_recente"].includes(c.cle)).map((c) => `${c.titre} : ${c.phrase}${c.valeur ? ` (${c.valeur})` : ""}`),
    ...vegetation.constats.map((c) => `${c.titre} : ${c.phrase}${c.valeur ? ` (${c.valeur})` : ""}`),
  ];
  const texte = morceaux.join("\n");
  return texte.length > 2000 ? `${texte.slice(0, 1997)}...` : texte;
}
