/** @jest-environment node */
import "@/lib/demo/test-support";
import { membre } from "@/lib/demo";
import { cycleDeRoute, cyclesDuSelecteur } from "./SelecteurCycle";

describe("sélecteur de cycle", () => {
  it("liste les cycles en cours des activités visibles, avec l'activité", () => {
    const tous = cyclesDuSelecteur(membre("m-akouvi")!);
    expect(tous.length).toBeGreaterThan(1);
    expect(tous.every((c) => c.libelle.includes(" : "))).toBe(true);
  });

  it("un membre qui voit moins d'activités voit moins de cycles", () => {
    const tous = cyclesDuSelecteur(membre("m-akouvi")!);
    const ouvrier = cyclesDuSelecteur(membre("m-yao")!);
    expect(ouvrier.length).toBeLessThan(tous.length);
  });

  it("lit le cycle dans la route", () => {
    expect(cycleDeRoute("/gestion/cycles/cy-poulet-2/budget")).toBe("cy-poulet-2");
    expect(cycleDeRoute("/gestion/journal")).toBe("");
    expect(cycleDeRoute(null)).toBe("");
  });
});
