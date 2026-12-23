import { FICHES } from "./fiches";
import { FILIERES } from "./filieres";

describe("fiches par activité", () => {
  it.each(FILIERES.map((f) => f.slug))("%s a une fiche complète", (slug) => {
    const f = FICHES[slug];
    expect(f.comprendre.length).toBeGreaterThanOrEqual(3);
    expect(f.etapes.length).toBeGreaterThanOrEqual(5);
    expect(f.ennemis.length).toBeGreaterThanOrEqual(3);
    expect(f.sources.length).toBeGreaterThan(0);
    expect(f.postes.length).toBeGreaterThanOrEqual(5);
    expect(new Set(f.postes).size).toBe(f.postes.length);
  });
  it("aucun tiret long, aucun vouvoiement", () => { expect(JSON.stringify(FICHES)).not.toMatch(/[—–]|(?<!rendez-)\bvous\b|\bvotre\b/i); });
});
