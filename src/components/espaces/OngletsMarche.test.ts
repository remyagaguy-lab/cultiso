/** @jest-environment node */
import { ONGLETS_MARCHE, ongletActif } from "./OngletsMarche";

describe("onglets du Marché", () => {
  it("propose Prix, Ma boutique et Annuaire, dans cet ordre", () => {
    expect(ONGLETS_MARCHE.map((o) => o.libelle)).toEqual(["Prix", "Ma boutique", "Annuaire"]);
  });
  it("trouve l'onglet actif d'une route, y compris les sous-pages et l'ancienne route", () => {
    expect(ongletActif("/marche/prix")).toBe("/marche/prix");
    expect(ongletActif("/marche/prix/proposer")).toBe("/marche/prix");
    expect(ongletActif("/marches")).toBe("/marche/prix");
    expect(ongletActif("/marche/boutique")).toBe("/marche/boutique");
    expect(ongletActif("/marche/annuaire")).toBe("/marche/annuaire");
    expect(ongletActif("/gestion")).toBeUndefined();
    expect(ongletActif(null)).toBeUndefined();
  });
});
