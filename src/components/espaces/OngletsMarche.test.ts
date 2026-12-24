/** @jest-environment node */
import { ONGLETS_MARCHE, ongletActif, ongletsMontres } from "./OngletsMarche";

describe("onglets du Marché", () => {
  it("propose les 7 onglets du Marché dans l'ordre attendu", () => {
    expect(ONGLETS_MARCHE.map((o) => o.libelle)).toEqual([
      "Place de marché",
      "Demandes & WhatsApp",
      "Mes achats",
      "Mes listes d'achat",
      "Ma boutique",
      "Cours des prix",
      "Annuaire",
    ]);
  });
  it("laisse acheter sans entreprise, et ne propose de vendre qu'à une entreprise", () => {
    const liens = (c: Parameters<typeof ongletsMontres>[0]) => ongletsMontres(c).map((o) => o.href);
    expect(liens({ entreprise: false, demo: false, moduleMarche: false })).toEqual(["/marche/catalogue", "/marche/commandes", "/marche/prix"]);
    expect(liens({ entreprise: true, demo: false, moduleMarche: true })).toContain("/marche/boutique");
    expect(liens({ entreprise: true, demo: true, moduleMarche: false })).toEqual(["/marche/prix"]);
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
