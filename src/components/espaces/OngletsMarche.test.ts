/** @jest-environment node */
import { ONGLETS_MARCHE, ongletActif } from "./OngletsMarche";

describe("onglets du Marché", () => {
  it("propose les 6 onglets du Marché dans l'ordre attendu", () => {
    expect(ONGLETS_MARCHE.map((o) => o.libelle)).toEqual([
      "Place de marché",
      "Demandes & WhatsApp",
      "Suivi & livraisons",
      "Ma boutique",
      "Cours des prix",
      "Annuaire",
    ]);
  });
  it("trouve l'onglet actif d'une route, y compris les sous-pages et l'ancienne route", () => {
    expect(ongletActif("/marche/catalogue")).toBe("/marche/catalogue");
    expect(ongletActif("/marche/demandes")).toBe("/marche/demandes");
    expect(ongletActif("/marche/commandes")).toBe("/marche/commandes");
    expect(ongletActif("/marche/prix")).toBe("/marche/prix");
    expect(ongletActif("/marche/prix/proposer")).toBe("/marche/prix");
    expect(ongletActif("/marches")).toBe("/marche/prix");
    expect(ongletActif("/marche/boutique")).toBe("/marche/boutique");
    expect(ongletActif("/marche/annuaire")).toBe("/marche/annuaire");
    expect(ongletActif("/gestion")).toBeUndefined();
    expect(ongletActif(null)).toBeUndefined();
  });
});
