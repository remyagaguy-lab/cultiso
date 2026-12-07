/**
 * @jest-environment node
 */
import { agreger, alertesAppareilsMuets, alertesMeteo, alertesVegetation, comparer, evaluer, MODELES_REGLES, remplir, type Mesure, type Regle } from "../moteur";

const MAINTENANT = new Date("2026-12-06T12:00:00Z");
const ilYa = (heures: number) => new Date(MAINTENANT.getTime() - heures * 3_600_000).toISOString();

const regle = (r: Partial<Regle> = {}): Regle => ({
  id: "r1", site_id: null, nom: "Sol trop sec", grandeur: "humidite_sol_pct", agregat: "derniere", fenetre_heures: 24,
  operateur: "<", seuil: 30, gravite: "urgent", message: "Humidité {valeur} % sous {seuil} %.", conseil: "Arrose.", active: true, ...r,
});
const mesure = (site: string, valeur: number, heures: number, m: Partial<Mesure> = {}): Mesure => ({
  site_id: site, grandeur: "humidite_sol_pct", valeur, observe_le: ilYa(heures), ...m,
});

describe("moteur de règles", () => {
  it("compare et agrège", () => {
    expect(comparer(29, "<", 30)).toBe(true);
    expect(comparer(30, "<", 30)).toBe(false);
    expect(comparer(30, "<=", 30)).toBe(true);
    expect(comparer(31, ">", 30)).toBe(true);
    const ms = [mesure("p1", 10, 3), mesure("p1", 20, 1), mesure("p1", 30, 2)];
    expect(agreger(ms, "derniere")).toBe(20);
    expect(agreger(ms, "moyenne")).toBe(20);
    expect(agreger(ms, "somme")).toBe(60);
    expect(agreger(ms, "min")).toBe(10);
    expect(agreger(ms, "max")).toBe(30);
    expect(agreger([], "moyenne")).toBeNull();
  });

  it("déclenche sur la dernière mesure, par site, avec une clé stable et le message rempli", () => {
    const alertes = evaluer([regle()], [mesure("p1", 35, 5), mesure("p1", 28, 1), mesure("p2", 40, 1)], MAINTENANT);
    expect(alertes).toHaveLength(1);
    expect(alertes[0]).toMatchObject({ site_id: "p1", valeur: 28, cle: "regle:r1:p1", gravite: "urgent", origine: "regle" });
    expect(alertes[0].message).toBe("Humidité 28 % sous 30 %.");
  });

  it("ignore les mesures rejetées, hors fenêtre, d'une autre grandeur, et les règles inactives", () => {
    const mesures = [
      mesure("p1", 5, 1, { statut: "rejete" }),
      mesure("p1", 5, 30),
      mesure("p1", 5, 1, { grandeur: "temperature_c" }),
      mesure("p1", 5, -1), // dans le futur
    ];
    expect(evaluer([regle()], mesures, MAINTENANT)).toHaveLength(0);
    expect(evaluer([regle({ active: false })], [mesure("p1", 5, 1)], MAINTENANT)).toHaveLength(0);
  });

  it("une règle posée sur un site ne regarde que ce site", () => {
    const alertes = evaluer([regle({ site_id: "p2" })], [mesure("p1", 5, 1), mesure("p2", 6, 1)], MAINTENANT);
    expect(alertes.map((a) => a.site_id)).toEqual(["p2"]);
  });

  it("somme de pluie sur 24 heures", () => {
    const r = regle({ grandeur: "pluie_mm", agregat: "somme", operateur: ">=", seuil: 40, message: "{valeur} mm" });
    const pluie = (v: number, h: number) => mesure("p1", v, h, { grandeur: "pluie_mm" });
    expect(evaluer([r], [pluie(25, 2), pluie(20, 10), pluie(30, 30)], MAINTENANT)[0].message).toBe("45 mm");
  });

  it("remplit les gabarits avec des nombres français", () => {
    expect(remplir("{valeur} sur {seuil}", 0.256, 0.3)).toBe("0,26 sur 0,3");
  });

  it("les modèles de règles sont complets et rédigés", () => {
    const codes = new Set<string>();
    for (const m of MODELES_REGLES) {
      expect(codes.has(m.code)).toBe(false);
      codes.add(m.code);
      expect(m.message).toContain("{valeur}");
      expect(m.message.length).toBeLessThanOrEqual(300);
      expect(m.conseil && m.conseil.length).toBeGreaterThan(10);
      expect(m.message).not.toMatch(/[—–]/);
    }
  });
});

describe("alertes automatiques", () => {
  it("météo : forte pluie et vent fort dans les trois jours", () => {
    const jours = [
      { date: "2026-12-07", pluie_mm: 42, temperature_max_c: 30, vent_max_ms: 4 },
      { date: "2026-12-08", pluie_mm: 2, temperature_max_c: 31, vent_max_ms: 13 },
      { date: "2026-12-12", pluie_mm: 80, temperature_max_c: 31, vent_max_ms: 2 },
    ];
    const a = alertesMeteo("p1", jours);
    expect(a.map((x) => x.cle)).toEqual(["meteo:pluie:p1:2026-12-07", "meteo:vent:p1:2026-12-08", "meteo:pluie:p1:2026-12-12"]);
    expect(alertesMeteo("p1", jours.slice(0, 2)).length).toBe(2);
  });

  it("satellite : baisse nette et rapide seulement", () => {
    expect(alertesVegetation("p1", [{ date: "2026-11-20", ndvi: 0.7 }, { date: "2026-11-30", ndvi: 0.5 }])).toHaveLength(1);
    expect(alertesVegetation("p1", [{ date: "2026-10-01", ndvi: 0.7 }, { date: "2026-11-30", ndvi: 0.5 }])).toHaveLength(0);
    expect(alertesVegetation("p1", [{ date: "2026-11-20", ndvi: 0.7 }, { date: "2026-11-30", ndvi: 0.62 }])).toHaveLength(0);
    expect(alertesVegetation("p1", [{ date: "2026-11-20", ndvi: 0.3 }, { date: "2026-11-30", ndvi: 0.1 }])).toHaveLength(0);
  });

  it("appareils muets", () => {
    const a = alertesAppareilsMuets([{ appareil_id: "a1", site_id: "p1", nom: "Sonde P1", derniere_mesure_le: null }]);
    expect(a[0]).toMatchObject({ cle: "appareil:muet:a1", origine: "appareil" });
  });
});
