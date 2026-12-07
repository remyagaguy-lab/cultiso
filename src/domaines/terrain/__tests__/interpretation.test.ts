/**
 * @jest-environment node
 */
import { classeTexture, lireClimat, lireMeteo, lireRendement, lireSol, lireVegetation, niveauVigueur, resumer, saisonsDesPluies } from "../interpretation";
import type { ClimatMesure, Previsions, RendementModele, SerieVegetation, SolMesure } from "../types";

const stat = (moyenne: number) => ({ moyenne });

// Valeurs relevées par le service de perception près de Kpalimé (iSDAsoil, NASA POWER, CHIRPS), le 06/12/2026.
const SOL_KPALIME: SolMesure = {
  proprietes: {
    ph_eau: { unite: "", "0_20": stat(5.87) },
    carbone_organique_gkg: { unite: "g/kg", "0_20": stat(9.25) },
    azote_total_gkg: { unite: "g/kg", "0_20": stat(1.21) },
    phosphore_mgkg: { unite: "mg/kg", "0_20": stat(6.6) },
    potassium_mgkg: { unite: "mg/kg", "0_20": stat(65.4) },
    argile_pct: { unite: "%", "0_20": stat(17.7) },
    sable_pct: { unite: "%", "0_20": stat(64.2) },
    cec_cmolkg: { unite: "cmol/kg", "0_20": stat(8.1) },
  },
  source: { nom: "iSDAsoil", licence: "CC-BY 4.0" },
  erreurs: [],
};

const NORMALES = [14.0, 27.7, 71.9, 99.9, 134.2, 171.6, 189.7, 138.6, 201.9, 145.1, 31.8, 13.6];
const CLIMAT: ClimatMesure = {
  normales: {
    pluie_mm_par_mois: NORMALES,
    pluie_annuelle_mm: 1240,
    temperature_moyenne_c: [26, 27.5, 27.4, 27.1, 26.4, 25.1, 24.5, 24.4, 24.8, 25.2, 25.9, 26],
    temperature_max_c: [37.8, 39.9, 38.6, 36.4, 35.7, 34, 32.3, 32.7, 33.2, 32.9, 36.5, 36.5],
    temperature_min_c: [13, 15, 19, 22, 21, 20, 19, 18, 20, 21, 19, 14],
    source: { nom: "NASA POWER" },
  },
  pluie_12_mois: {
    mois: [
      ["2025-11", 110], ["2025-12", 66.9], ["2026-01", 28.9], ["2026-02", 100], ["2026-03", 183.6], ["2026-04", 164.9],
      ["2026-05", 154.7], ["2026-06", 190.4], ["2026-07", 194.5], ["2026-08", 195.4], ["2026-09", 195.5], ["2026-10", 143.6],
    ].map(([mois, pluie_mm]) => ({ mois: mois as string, pluie_mm: pluie_mm as number })),
    source: { nom: "CHIRPS" },
  },
};

describe("lecture du sol", () => {
  it("texture : mêmes classes que le service Python", () => {
    expect(classeTexture(64, 18)).toBe("SandyLoam");
    expect(classeTexture(40, 20)).toBe("Loam");
    expect(classeTexture(25, 55)).toBe("Clay");
    expect(classeTexture(92, 3)).toBe("Sand");
    expect(classeTexture(10, 33)).toBe("SiltClayLoam");
  });

  it("sol de Kpalimé : sablo-limoneux, acidité convenable, phosphore et potassium faibles", () => {
    const l = lireSol(SOL_KPALIME);
    expect(l.texture).toMatchObject({ classe: "SandyLoam", sable: 64, argile: 18, limon: 18 });
    const par = Object.fromEntries(l.constats.map((c) => [c.cle, c]));
    expect(par.ph.ton).toBe("bon");
    expect(par.ph.valeur).toBe("pH 5,9");
    expect(par.matiere_organique.ton).toBe("neutre");
    expect(par.phosphore.ton).toBe("attention");
    expect(par.potassium.ton).toBe("attention");
    expect(par.azote.ton).toBe("neutre");
    for (const c of l.constats) {
      expect(c.phrase).not.toMatch(/[—–]/);
      expect(c.phrase).not.toMatch(/NDVI|Mehlich|CEC|pH\b.*mg/);
    }
  });

  it("sol très acide et pauvre : alerte et conseils", () => {
    const l = lireSol({ ...SOL_KPALIME, proprietes: { ph_eau: { unite: "", "0_20": stat(4.6) }, carbone_organique_gkg: { unite: "g/kg", "0_20": stat(4) } } });
    expect(l.constats.find((c) => c.cle === "ph")?.ton).toBe("alerte");
    expect(l.conseils.length).toBe(2);
  });

  it("sol absent : lecture vide", () => {
    expect(lireSol(null)).toEqual({ texture: null, constats: [], conseils: [] });
  });
});

describe("lecture du climat", () => {
  it("Kpalimé : une longue saison de mai à octobre avec un creux en août, mois secs, chaleur de février", () => {
    expect(saisonsDesPluies(NORMALES)).toEqual([{ debut: 5, fin: 10, pluieMm: 981, creux: 8 }]);
    const l = lireClimat(CLIMAT)!;
    expect(l.constats[0].phrase).toContain("creux en août");
    expect(l.moisSecs).toEqual([1, 2, 12]);
    expect(l.moisLePlusChaud).toBe(2);
    expect(l.constats.find((c) => c.cle === "chaleur")).toBeDefined();
    expect(l.ecartPluie12Mois).toMatchObject({ mois: 12 });
    expect(l.ecartPluie12Mois!.ecartPct).toBeGreaterThan(20);
  });

  it("saisons à cheval sur l'année et climat sans saison", () => {
    const sud = [150, 160, 120, 40, 10, 0, 0, 0, 10, 30, 110, 140];
    expect(saisonsDesPluies(sud)).toEqual([{ debut: 11, fin: 3, pluieMm: 680 }]);
    expect(saisonsDesPluies(new Array(12).fill(20))).toEqual([]);
    expect(saisonsDesPluies(new Array(12).fill(120))).toEqual([{ debut: 1, fin: 12, pluieMm: 1440 }]);
  });
});

describe("lecture de la vigueur", () => {
  const point = (date: string, ndvi: number, p10 = ndvi - 0.05, p90 = ndvi + 0.05) => ({
    date, scene: `S2_${date}`, part_claire: 1, ndvi: { moyenne: ndvi, p10, p90, pixels: 100 },
  });
  const serie = (points: ReturnType<typeof point>[]): SerieVegetation => ({ points, scenes_examinees: points.length, scenes_ecartees: 0, source: { nom: "Sentinel-2" } });

  it("niveaux", () => {
    expect(niveauVigueur(0.1)).toBe("sol_nu");
    expect(niveauVigueur(0.3)).toBe("faible");
    expect(niveauVigueur(0.55)).toBe("moyen");
    expect(niveauVigueur(0.75)).toBe("dense");
  });

  it("baisse sur 30 jours : invite à aller voir", () => {
    const l = lireVegetation(serie([point("2026-10-20", 0.7), point("2026-11-05", 0.65), point("2026-12-03", 0.48)]), new Date("2026-12-06"));
    expect(l.tendance).toBe("baisse");
    expect(l.variation30j).toBe(-0.22);
    expect(l.constats[0].ton).toBe("attention");
    expect(l.constats[0].valeur).toContain("il y a 3 jours");
  });

  it("parcelle inégale repérée", () => {
    const l = lireVegetation(serie([point("2026-12-03", 0.55, 0.3, 0.7)]), new Date("2026-12-06"));
    expect(l.constats.map((c) => c.cle)).toContain("heterogene");
    expect(l.tendance).toBeNull();
  });

  it("aucune image : lecture vide", () => {
    expect(lireVegetation(null).dernier).toBeNull();
  });
});

describe("lecture de la météo", () => {
  const jour = (date: string, pluie: number, tmax = 31, vent = 3, eto = 4) => ({
    date, pluie_mm: pluie, probabilite_pluie_pct: null, temperature_max_c: tmax, temperature_min_c: 22, eto_mm: eto, vent_max_ms: vent, humidite_relative_pct: 70,
  });
  const prev = (jours: ReturnType<typeof jour>[]): Previsions => ({ jours, source: { nom: "MET Norway" } });

  it("semaine sèche et chaude", () => {
    const l = lireMeteo(prev(["06", "07", "08", "09", "10", "11", "12"].map((d) => jour(`2026-12-${d}`, 0.2, d === "09" ? 37 : 31))))!;
    expect(l.pluie7jMm).toBe(1.4);
    expect(l.conseils.map((c) => c.cle)).toEqual(["semaine_seche", "chaleur"]);
    expect(l.conseils[0].phrase).toContain("28 mm");
  });

  it("forte pluie demain : pas d'arrosage ni de traitement", () => {
    const l = lireMeteo(prev([jour("2026-12-06", 1), jour("2026-12-07", 35, 30, 11)]))!;
    expect(l.conseils.map((c) => c.cle)).toEqual(["forte_pluie", "pas_arrosage", "vent"]);
  });
});

describe("lecture du rendement", () => {
  const modele = (p50: number, irrigue = false): RendementModele => ({
    culture: "mais", culture_modele: "Maize", mois_semis: 9, irrigue, classe_sol: "SandyLoam",
    indice_eau: { p10: 0.7, p50, p90: 0.99 }, irrigation_mm: { p10: 158, p50: 225, p90: 258 }, annees_seches: 2,
    annees: [], n_annees: 14, sable_pct: 64, argile_pct: 18, cellule: "6.9_0.7", periode: ["2011-01-01", "2025-12-31"],
    source: { nom: "AquaCrop-OSPy" }, meteo_source: { nom: "NASA POWER" },
  });

  it("rendement attendu = référence locale x eau disponible", () => {
    const l = lireRendement(modele(0.911), { realisteKgHa: 2000, libelle: "Maïs grain", source: "référentiel Cultiso" });
    expect(l.attendu).toEqual({ p10: 1400, p50: 1822, p90: 1980 });
    expect(l.constats.map((c) => c.cle)).toEqual(["eau", "attendu"]);
    expect(l.constats[0].phrase).toContain("septembre");
  });

  it("sans référence : seulement l'eau ; irrigué : besoin en mm et m³", () => {
    expect(lireRendement(modele(0.5), null).attendu).toBeNull();
    expect(lireRendement(modele(0.5), null).constats[0].ton).toBe("alerte");
    const irr = lireRendement(modele(1, true), null);
    expect(irr.constats[0].valeur).toContain("2 250 m³/ha".replace(" ", "\u202f"));
  });
});

describe("résumé", () => {
  it("reste court et sans tiret long", () => {
    const r = resumer(lireSol(SOL_KPALIME), lireClimat(CLIMAT), lireVegetation(null));
    expect(r.length).toBeLessThanOrEqual(2000);
    expect(r).toContain("Type de sol");
    expect(r).not.toMatch(/[—–]/);
  });
});
