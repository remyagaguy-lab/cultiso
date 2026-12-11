/** @jest-environment node */
import "@/lib/demo/test-support";
import {
  bilanMarge,
  CALCULS,
  DEMO,
  aujourdhuiPour,
  budgetPrevu,
  consommePct,
  cycle,
  feuCycle,
  formatFcfa,
  jourRelatif,
  margesPrevuesCyclesEnCours,
  membre,
  phaseCourante,
  planContreReel,
  retardJours,
  stocksSousSeuil,
  tacheParId,
  tresorerieTotale,
} from "..";

describe("entreprise de démonstration", () => {
  it("la trésorerie vaut 1 850 000 FCFA", () => {
    expect(tresorerieTotale()).toBe(1_850_000);
    expect(tresorerieTotale()).toBe(DEMO.entreprise.tresorerie_disponible);
  });

  it("les budgets prévus des trois premiers cycles sont ceux du moteur", () => {
    expect(budgetPrevu(cycle("cy-tomate-1")!)).toBe(671_000);
    expect(budgetPrevu(cycle("cy-poulet-2")!)).toBe(1_437_500);
    expect(budgetPrevu(cycle("cy-gari-1")!)).toBe(61_300);
    expect(budgetPrevu(cycle("cy-labour-1")!)).toBe(144_900);
  });

  it("la somme des marges prévues des cycles en cours vaut 1 487 675 FCFA", () => {
    expect(Math.round(margesPrevuesCyclesEnCours())).toBe(1_487_675);
  });

  it("le budget consommé correspond aux pourcentages de la spécification", () => {
    expect(consommePct(cycle("cy-tomate-1")!)).toBeCloseTo(35.9, 1);
    expect(consommePct(cycle("cy-poulet-2")!)).toBeCloseTo(60.9, 1);
    expect(consommePct(cycle("cy-gari-1")!)).toBeCloseTo(69.3, 1);
  });

  it("le plan contre réel de la tomate relève l'écart du NPK (+3 000)", () => {
    const npk = planContreReel(cycle("cy-tomate-1")!).find((l) => l.cle.includes("npk") || l.libelle.toLowerCase().includes("npk"));
    expect(npk?.ecart).toBe(3_000);
  });

  it("le désherbage a 2 jours de retard et le traitement n'en a pas", () => {
    expect(retardJours(tacheParId("tom-07")!.tache)).toBe(2);
    expect(retardJours(tacheParId("tom-08")!.tache)).toBe(0);
    expect(retardJours(tacheParId("pou-06")!.tache)).toBe(0);
  });

  it("le feu d'un cycle passe à orange en cas de retard", () => {
    expect(feuCycle(cycle("cy-tomate-1")!).feu).toBe("orange");
  });

  it("la phase du cycle de tomate est « Conduire »", () => {
    expect(phaseCourante(cycle("cy-tomate-1")!)).toBe("Conduire");
  });

  it("Aujourd'hui change de densité selon le niveau d'accompagnement", () => {
    const yao = aujourdhuiPour(membre("m-yao")!);
    expect(yao[0].affichage).toBe("complet");
    expect(yao[0].tache?.id).toBe("pou-06");
    expect(yao[1].affichage).toBe("annonce");

    const koffi = aujourdhuiPour(membre("m-koffi")!);
    expect(koffi.find((e) => e.tache?.id === "tom-07")?.affichage).toBe("alerte_retard");
    expect(koffi.filter((e) => e.activite.id === "act-labour").every((e) => e.affichage === "alerte_seule")).toBe(true);
  });

  it("les stocks sous le seuil comprennent l'aliment de finition, le NPK et le carburant", () => {
    const libelles = stocksSousSeuil().map((s) => s.id);
    expect(libelles).toEqual(expect.arrayContaining(["st-alim-fin", "st-npk", "st-carburant"]));
  });

  it("les chiffres du moteur sont lus tels quels", () => {
    expect(CALCULS.credits["cr-motoculteur"].mensualite).toBe(79_307);
    expect(CALCULS.profil_feux.feuGlobal).toBe("orange");
    expect(CALCULS.plans["pl-poulet-800"].resultats.controles.some((c) => c.niveau === "bloquant")).toBe(true);
  });

  it("le bilan de la bande 1 donne 431 000 FCFA réels, soit -29 % de la marge prévue", () => {
    const b = bilanMarge(cycle("cy-poulet-1")!)!;
    expect(b.reel).toBe(431_000);
    expect(b.ecart).toBe(-176_375);
    expect(b.ecartPct).toBe(-29);
  });

  it("les formats sont lisibles", () => {
    expect(formatFcfa(1_850_000)).toMatch(/^1.850.000.FCFA$/);
    expect(jourRelatif(0)).toBe("aujourd'hui");
    expect(jourRelatif(5)).toBe("dans 5 jours");
    expect(jourRelatif(-2)).toBe("il y a 2 jours");
  });
});
