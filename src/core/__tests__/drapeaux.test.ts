import { destinationFermee, drapeauDuChemin } from "../drapeaux";

describe("rubriques du Marché", () => {
  it("laisse les prix toujours ouverts", () => {
    for (const c of ["/marche/prix", "/marche/prix/proposer", "/cours-des-prix", "/gestion"]) expect(drapeauDuChemin(c)).toBeNull();
  });

  it("ferme tout le reste du Marché derrière un drapeau", () => {
    for (const c of ["/marche", "/marche/catalogue?offre=1", "/marche/demandes-b2b", "/marche/boutique", "/marche/boutique/ferme", "/marche/annuaire", "/marche/commandes", "/place-du-marche", "/livreur", "/admin/marche", "/api/marche/offres", "/api/marche/paiements/webhook"])
      expect(drapeauDuChemin(c)).not.toBeNull();
  });

  it("renvoie vers les prix publics ou ceux de l'application", () => {
    expect(destinationFermee("/place-du-marche")).toBe("/cours-des-prix");
    expect(destinationFermee("/marche/boutique/ferme")).toBe("/cours-des-prix");
    expect(destinationFermee("/marche/boutique")).toBe("/marche/prix");
    expect(destinationFermee("/marche/catalogue")).toBe("/marche/prix");
  });
});
