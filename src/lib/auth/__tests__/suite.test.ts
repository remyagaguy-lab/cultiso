import { urlRetourGoogle } from "@/components/auth/BoutonGoogle";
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

  it("construit l'URL de retour OAuth Google sur /login", () => {
    expect(urlRetourGoogle("https://www.cultiso.com", "/accueil")).toBe("https://www.cultiso.com/login?oauth=1");
    expect(urlRetourGoogle("https://www.cultiso.com", "/invitation/abc")).toBe(
      "https://www.cultiso.com/login?oauth=1&suite=%2Finvitation%2Fabc",
    );
  });
});
