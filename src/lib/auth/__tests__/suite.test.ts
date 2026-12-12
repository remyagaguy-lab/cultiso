import { avecSuite, suiteSure } from "../suite";

describe("page de retour après connexion", () => {
  it("garde un chemin du site", () => {
    expect(suiteSure("/invitation/abc123")).toBe("/invitation/abc123");
    expect(avecSuite("/login", "/invitation/abc123")).toBe("/login?suite=%2Finvitation%2Fabc123");
  });

  it("refuse toute autre adresse", () => {
    for (const piege of ["https://pirate.example", "//pirate.example", "/\\pirate.example", "javascript:alert(1)", "/x?suite=//pirate.example", "", null]) {
      expect(suiteSure(piege)).toBe("/accueil");
    }
    expect(avecSuite("/register", "/accueil")).toBe("/register");
  });
});
