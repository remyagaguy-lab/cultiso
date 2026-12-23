/** @jest-environment node */
import { aerer, culturesPresentes, filtrerVarietes, lireApports, lireSolCanton, type Canton, type Variete } from "../semences";

const variete = (v: Partial<Variete>): Variete => ({
  id: 1, culture: "Maïs", variete: "Ikenne", type_variete: null, zones: [], pluie_mm_an: null, semence_par_ha: null, unite_semence: null, ecartement: null,
  periode_semis: null, duree_cycle: null, rendement_potentiel_t_ha: null, engrais: null, a_verifier: null, source: "IFDC", statut: "a_valider", ...v,
});

const canton = (c: Partial<Canton>): Canton => ({
  code: "TGO.001.001.001", region: "Centrale", prefecture: "Blitta", nom: "Agbandi", zone_production: "Centre", zone_secondaire: null, part_zone_pct: 100, population_2022: null,
  superficie_ha: 100, part_cultivee_pct: null, ph: 6, carbone_g_kg: 5, azote_g_kg: 0.9, phosphore_ppm: 8, potassium_ppm: 66, argile_pct: 16, sable_pct: 53,
  reserve_utile_mm_30cm: 33, carbone_incertain: false, ...c,
});

describe("semences et engrais", () => {
  it("sépare chaque apport en dose et moment", () => {
    expect(lireApports("(kg/ha) 200 kg/ha NPK 15-15-15 => à la levée | 100 kg/ha Urée => à 45 jours")).toEqual([
      { dose: "200 kg/ha NPK 15-15-15", moment: "à la levée" },
      { dose: "100 kg/ha Urée", moment: "à 45 jours" },
    ]);
    expect(lireApports("65 kg/ha TSP Temps des application: à la levée Taux d’application: 100 kg/ha Urée => à 45 jours")).toHaveLength(2);
    expect(lireApports(null)).toEqual([]);
  });

  it("sépare les indications collées sans toucher aux chiffres", () => {
    expect(aerer("80 cm entre ligne 40 cm entre poquet à 2 plants/poquet 20 cm entre poquet à 1 plant/poquet")).toBe(
      "80 cm entre ligne, 40 cm entre poquet à 2 plants/poquet ; 20 cm entre poquet à 1 plant/poquet",
    );
    expect(aerer("15 mars-15 avril (littoral) 15 mai-15 juin (savane sèche)")).toBe("15 mars-15 avril (littoral) ; 15 mai-15 juin (savane sèche)");
    expect(aerer(null)).toBeNull();
  });

  it("filtre par culture et par zone sans écarter les fiches dont la zone est inconnue", () => {
    const liste = [variete({ id: 1, zones: ["littoral"] }), variete({ id: 2, variete: "Obatanpa" }), variete({ id: 3, culture: "Riz", zones: ["savane sèche"] })];
    expect(filtrerVarietes(liste, "Maïs", "savane sèche").map((v) => v.id)).toEqual([2]);
    expect(filtrerVarietes(liste, null, null)).toHaveLength(3);
    expect(culturesPresentes(liste)).toEqual(["Maïs", "Riz"]);
  });

  it("lit le sol du canton et n'invente rien quand une valeur manque", () => {
    const cles = lireSolCanton(canton({})).constats.map((c) => c.cle);
    expect(cles).toEqual(["texture", "ph", "matiere_organique", "azote", "phosphore", "potassium"]);
    expect(lireSolCanton(canton({ sable_pct: null, ph: null })).constats.map((c) => c.cle)).toEqual(["matiere_organique", "azote", "phosphore", "potassium"]);
  });
});
