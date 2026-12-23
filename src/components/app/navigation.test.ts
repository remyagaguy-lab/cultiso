/** @jest-environment node */
import { ESPACES, REDIRECTIONS, espaceDeRoute, espacesVisibles, titreDeRoute } from "./navigation";

describe("navigation à cinq espaces", () => {
  it("définit exactement cinq espaces fixes, dans l'ordre validé", () => {
    expect(ESPACES.map((e) => e.cle)).toEqual(["accueil", "gestion", "cultisia", "projets", "marche"]);
  });

  it("rattache les routes par espace et les anciennes routes à leur espace", () => {
    expect(espaceDeRoute("/accueil/aujourdhui")?.cle).toBe("accueil");
    expect(espaceDeRoute("/dashboard")?.cle).toBe("accueil");
    expect(espaceDeRoute("/cultiplan/plans/abc")?.cle).toBe("projets");
    expect(espaceDeRoute("/projets/pl-tomate")?.cle).toBe("projets");
    expect(espaceDeRoute("/projets/explorer")?.cle).toBe("projets");
    expect(espaceDeRoute("/gestion/taches/tom-07")?.cle).toBe("gestion");
    expect(espaceDeRoute("/cultima")?.cle).toBe("gestion");
    expect(espaceDeRoute("/marche/prix")?.cle).toBe("marche");
    expect(espaceDeRoute("/marche/demandes")?.cle).toBe("marche");
    expect(espaceDeRoute("/marche/boutique")?.cle).toBe("marche");
    expect(espaceDeRoute("/marche/prix/proposer")?.cle).toBe("marche");
    expect(espaceDeRoute("/explorer")?.cle).toBe("projets");
    expect(espaceDeRoute("/explorer/comparer")?.cle).toBe("projets");
    expect(espaceDeRoute("/cultisia")?.cle).toBe("cultisia");
    expect(espaceDeRoute("/cultisia/experts/nouvelle")?.cle).toBe("cultisia");
    expect(espaceDeRoute("/experts/nouvelle")?.cle).toBe("cultisia");
    expect(espaceDeRoute("/compte")).toBeUndefined();
    expect(espaceDeRoute("/projetsfaux")).toBeUndefined();
  });

  it("ne garde que les espaces autorisés au rôle", () => {
    expect(espacesVisibles(["accueil"]).map((e) => e.cle)).toEqual(["accueil"]);
    expect(espacesVisibles(["gestion"]).map((e) => e.cle)).toEqual(["accueil", "gestion"]);
    expect(espacesVisibles(["experts"]).map((e) => e.cle)).toEqual(["accueil", "cultisia"]);
    expect(espacesVisibles(["cultisia"]).map((e) => e.cle)).toEqual(["accueil", "cultisia"]);
    expect(espacesVisibles(["accueil", "gestion", "marche"]).map((e) => e.cle)).toEqual(["accueil", "gestion", "marche"]);
  });

  it("donne un titre lisible à chaque écran", () => {
    expect(titreDeRoute("/accueil/aujourdhui")).toBe("Aujourd'hui");
    expect(titreDeRoute("/gestion/ressources")).toBe("Ressources");
    expect(titreDeRoute("/marche/prix/proposer")).toBe("Proposer un prix");
    expect(titreDeRoute("/marche/prix")).toBe("Cours des prix");
    expect(titreDeRoute("/marche/demandes")).toBe("Demandes & WhatsApp");
    expect(titreDeRoute("/marche/boutique")).toBe("Ma boutique");
    expect(titreDeRoute("/marche/annuaire")).toBe("Annuaire");
    expect(titreDeRoute("/projets/explorer")).toBe("Explorateur de filières");
    expect(titreDeRoute("/projets/explorer/semences")).toBe("Semences et engrais");
    expect(titreDeRoute("/cultisia/experts")).toBe("Experts");
    expect(titreDeRoute("/inconnu")).toBe("Espace Cultiso");
  });

  it("redirige les anciennes routes vers les routes par espace", () => {
    const table = Object.fromEntries(REDIRECTIONS.map((r) => [r.source, r.destination]));
    expect(table["/dashboard"]).toBe("/accueil");
    expect(table["/cultima"]).toBe("/gestion");
    expect(table["/marches"]).toBe("/marche/prix");
    expect(table["/cultiseil"]).toBe("/cultisia/experts");
    expect(table["/experts"]).toBe("/cultisia/experts");
    expect(table["/explorer"]).toBe("/projets/explorer");
    expect(table["/explorer/semences"]).toBe("/projets/explorer/semences");
    expect(table["/cultiplan"]).toBe("/projets/nouveau");
    expect(table["/cultiplan/mes-plans"]).toBe("/projets");
  });
});
