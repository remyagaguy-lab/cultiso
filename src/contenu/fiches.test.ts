import { FICHES } from "./fiches";
import { FILIERES } from "./filieres";
import { budgetDepart } from "@/lib/fiches-budget";

describe("fiches par activité", () => {
  it.each(FILIERES.map((f) => f.slug))("%s a une fiche complète", (slug) => {
    const f = FICHES[slug];
    expect(f.comprendre.length).toBeGreaterThanOrEqual(3);
    expect(f.etapes.length).toBeGreaterThanOrEqual(5);
    expect(f.ennemis.length).toBeGreaterThanOrEqual(3);
    expect(f.sources.length).toBeGreaterThan(0);
    // Des montants estimés, ou la liste des devis : jamais ni l'un ni l'autre.
    expect(Boolean(f.calcul) || Boolean(f.devis?.length)).toBe(true);
    if (f.calcul) expect(budgetDepart(f.calcul.code, f.calcul.echelle).total).toBeGreaterThan(0);
  });
  it("les leçons de calcul sont justes", () => {
    const gain = (slug: string, q?: number, p?: number) => { const c = FICHES[slug].calcul!; return (q ?? c.quantite) * (p ?? c.prix) - budgetDepart(c.code, c.echelle).total; };
    expect(gain("mais")).toBeLessThan(0);
    expect(gain("mais", 1700)).toBeGreaterThan(0);
    expect(gain("soja", 575)).toBe(0);
    expect(Math.abs(gain("tomate", undefined, 80))).toBeLessThan(10_000);
    expect(gain("gari")).toBeLessThan(0);
  });
  it("aucun tiret long, aucun vouvoiement", () => { expect(JSON.stringify(FICHES)).not.toMatch(/[—–]|(?<!rendez-)\bvous\b|\bvotre\b/i); });
});
