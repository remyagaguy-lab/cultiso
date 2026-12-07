// Calculateurs contextuels purs pour les fiches de tâches (zéro mini-app isolée).
// Sources : DOC-01037 (NPK), DOC-00074 (Tilapia BHS), DOC-00579 (Poussinière), DOC-00763 & DOC-00904 (Transformation).

export type TypeOutilTache =
  | "engrais"
  | "tilapia"
  | "poussiniere"
  | "bilan_matiere"
  | "irrigation"
  | "haccp_ph";

/** Détecte quel outil contextuel proposer à l'intérieur d'une fiche de tâche (ou null si aucun). */
export function detecterOutilTache(titre: string, categorie: string): TypeOutilTache | null {
  const txt = `${titre} ${categorie}`.toLowerCase();
  if (txt.includes("npk") || txt.includes("urée") || txt.includes("uree") || txt.includes("engrais") || txt.includes("fertilis")) {
    return "engrais";
  }
  if (txt.includes("tilapia") || (txt.includes("nourrissage") && (txt.includes("eau") || txt.includes("bhs") || txt.includes("poisson")))) {
    return "tilapia";
  }
  if (txt.includes("poussini") || (txt.includes("chauffage") && txt.includes("poussin"))) {
    return "poussiniere";
  }
  if (txt.includes("pasteuris") || txt.includes("contrôle ph") || txt.includes("controle ph") || txt.includes("autoclave") || txt.includes("haccp")) {
    return "haccp_ph";
  }
  if (txt.includes("irrigation") || txt.includes("arrosage") || txt.includes("goutte-à-goutte") || txt.includes("goutte a goutte")) {
    return "irrigation";
  }
  if (txt.includes("gari") || txt.includes("râpage") || txt.includes("pressage") || txt.includes("transformation") || txt.includes("rendement matière")) {
    return "bilan_matiere";
  }
  return null;
}

export interface ResultatEngrais {
  quantiteTotaleKg: number;
  nbSacs: number;
  poidsSacKg: number;
}

/** Convertit une dose recommandée (kg/ha) et une surface (ha) en nombre entier de sacs à acheter. */
export function calculerSacsEngrais(
  surfaceHa: number,
  doseKgHa: number,
  poidsSacKg = 50,
): ResultatEngrais {
  const s = Math.max(0, surfaceHa);
  const d = Math.max(0, doseKgHa);
  const p = Math.max(1, poidsSacKg);
  const quantiteTotaleKg = Math.round(s * d * 10) / 10;
  const nbSacs = Math.ceil(quantiteTotaleKg / p);
  return { quantiteTotaleKg, nbSacs, poidsSacKg: p };
}

export interface ResultatRationTilapia {
  rationJourG: number;
  facteurTempPct: number;
  alerteCritique: string | null;
  nbRepasConseilles: number;
}

/** Calcule la ration journalière Tilapia BHS selon biomasse, poids moyen, T° eau et O₂ dissous (DOC-00074). */
export function calculerRationTilapia(
  biomasseKg: number,
  poidsMoyenG: number,
  tempEauC: number,
  oxygeneMgL = 5,
): ResultatRationTilapia {
  if (tempEauC > 33) {
    return {
      rationJourG: 0,
      facteurTempPct: 0,
      alerteCritique: "Eau > 33 °C : ne pas nourrir aujourd'hui (risque de mortalité). Renouveler l'eau.",
      nbRepasConseilles: 0,
    };
  }
  if (oxygeneMgL < 4) {
    return {
      rationJourG: 0,
      facteurTempPct: 0,
      alerteCritique: "O₂ dissous < 4 mg/L : stopper l'aliment et activer l'aération / renouvellement d'eau.",
      nbRepasConseilles: 0,
    };
  }

  let pctBiomasse = 3;
  let nbRepas = 3;
  if (poidsMoyenG <= 5) {
    pctBiomasse = 14;
    nbRepas = 6;
  } else if (poidsMoyenG <= 20) {
    pctBiomasse = 8;
    nbRepas = 4;
  } else if (poidsMoyenG <= 150) {
    pctBiomasse = 4.5;
    nbRepas = 3;
  } else if (poidsMoyenG <= 250) {
    pctBiomasse = 3;
    nbRepas = 3;
  } else {
    pctBiomasse = 1.5;
    nbRepas = 2;
  }

  let facteurTemp = 100;
  if (tempEauC <= 19) facteurTemp = 50;
  else if (tempEauC <= 24) facteurTemp = 80;
  else if (tempEauC >= 31) facteurTemp = 70;

  const rationJourG = Math.round(Math.max(0, biomasseKg) * 1000 * (pctBiomasse / 100) * (facteurTemp / 100));
  return {
    rationJourG,
    facteurTempPct: facteurTemp,
    alerteCritique: null,
    nbRepasConseilles: nbRepas,
  };
}

export type ComportementPoussins = "repartis" | "sous_eleveuse" | "contre_bord" | "en_coin";

export interface DiagnosticPoussiniere {
  statut: "ok" | "alerte";
  titre: string;
  actionImmediate: string;
}

/** Diagnostic rapide de l'ambiance poussinière par observation des poussins (DOC-00579). */
export function diagnostiquerPoussiniere(comportement: ComportementPoussins): DiagnosticPoussiniere {
  switch (comportement) {
    case "sous_eleveuse":
      return {
        statut: "alerte",
        titre: "Chauffage insuffisant (poussins entassés sous la lampe)",
        actionImmediate: "Abaisser l'éleveuse ou ajouter une source de chaleur ; vérifier l'épaisseur de litière (≥ 5 cm).",
      };
    case "contre_bord":
      return {
        statut: "alerte",
        titre: "Chauffage excessif (poussins collés à la bande de protection)",
        actionImmediate: "Relever l'éleveuse et aérer doucement sans créer de courant d'air.",
      };
    case "en_coin":
      return {
        statut: "alerte",
        titre: "Courant d'air ou bruit stressant",
        actionImmediate: "Inspecter les ouvertures du côté opposé, fermer les bâches et rétablir l'eau sucrée / anti-stress.",
      };
    case "repartis":
      return {
        statut: "ok",
        titre: "Ambiance idéale (poussins répartis uniformément)",
        actionImmediate: "Aucune correction requise : maintenir la température actuelle.",
      };
  }
}

export interface ResultatBilanMatiere {
  rendementPct: number;
  pertesKg: number;
  pertesPct: number;
}

/** Calcule le rendement matière première → produit fini et les pertes d'une fournée (DOC-00763, DOC-00904). */
export function calculerBilanMatiere(
  poidsBrutKg: number,
  poidsFiniKg: number,
  poidsSousProduitsKg = 0,
): ResultatBilanMatiere {
  const brut = Math.max(0, poidsBrutKg);
  if (brut === 0) return { rendementPct: 0, pertesKg: 0, pertesPct: 0 };
  const fini = Math.max(0, poidsFiniKg);
  const sousProd = Math.max(0, poidsSousProduitsKg);
  const pertesKg = Math.max(0, Math.round((brut - fini - sousProd) * 10) / 10);
  return {
    rendementPct: Math.round((fini / brut) * 1000) / 10,
    pertesKg,
    pertesPct: Math.round((pertesKg / brut) * 1000) / 10,
  };
}

export interface ResultatIrrigationGoutte {
  besoinNetMmJ: number;
  besoinBrutMmJ: number;
  volumeM3HaJ: number;
  dureeMinutes: number;
  alerte: string | null;
}

/** Calcule le besoin hydrique et la durée d'arrosage goutte-à-goutte (DOC-00993, DOC-00376). */
export function calculerDureeGoutteAGoutte(
  etoMmJ: number,
  kc: number,
  efficiencePct = 80,
  besoinParPlantL = 2.5,
  debitGoutteurLh = 2,
): ResultatIrrigationGoutte {
  const net = Math.max(0, etoMmJ) * Math.max(0, kc);
  const eff = Math.max(0.1, Math.min(1, efficiencePct / 100));
  const brut = net / eff;
  const dureeHeures = debitGoutteurLh > 0 ? Math.max(0, besoinParPlantL) / debitGoutteurLh : 0;
  const dureeMinutes = Math.round(dureeHeures * 60);
  const alerte =
    dureeHeures > 20
      ? "Durée > 20 h/j : plafonner à 20 h/j (4 h requises pour l'entretien du réseau et des filtres)."
      : null;

  return {
    besoinNetMmJ: Math.round(net * 100) / 100,
    besoinBrutMmJ: Math.round(brut * 100) / 100,
    volumeM3HaJ: Math.round(brut * 10 * 10) / 10,
    dureeMinutes,
    alerte,
  };
}

export interface ResultatControleHaccp {
  conforme: boolean;
  message: string;
}

/** Vérifie le couple pH / traitement thermique anti-botulisme pour conserves et jus (DOC-01079, DOC-00586). */
export function verifierSecuriteAlimentaireLot(
  ph: number,
  tempTraitementC: number,
  dureeMin: number,
): ResultatControleHaccp {
  if (ph >= 4.6 && tempTraitementC < 115) {
    return {
      conforme: false,
      message:
        "Risque botulisme (pH ≥ 4,6 sans stérilisation autoclave ≥ 115 °C) : acidifier sous pH 4,5 ou stériliser en autoclave.",
    };
  }
  if (ph < 4.6 && (tempTraitementC < 80 || dureeMin < 1)) {
    return {
      conforme: false,
      message: "Pasteurisation insuffisante : atteindre au moins 80 °C à cœur pour stabiliser le lot.",
    };
  }
  return {
    conforme: true,
    message:
      ph < 4.6
        ? "Lot acide conforme (pH < 4,6 + pasteurisation ≥ 80 °C)."
        : "Lot peu acide stérilisé conforme (autoclave ≥ 115 °C).",
  };
}
