import { COQUILLES, coquilleDe, espaceDansCoquille, espacesDeCoquille } from "./coquilles";

const base = { passagesOuverts: true, genrePartenaire: null, aUneEntreprise: false, derniere: null } as const;

describe("cadres", () => {
  it("cinq onglets, Cultisia au milieu", () => {
    for (const espaces of Object.values(COQUILLES)) {
      expect(espaces).toHaveLength(5);
      expect(espaces[2].cle).toBe("cultisia");
    }
  });
  it("une personne sans entreprise arrive dans « Moi »", () => {
    expect(coquilleDe("/accueil", base)).toBe("moi");
    expect(coquilleDe("/marche/catalogue", base)).toBe("moi");
  });
  it("le consommateur qui a aussi une ferme garde le cadre d'où il vient", () => {
    const c = { ...base, aUneEntreprise: true };
    expect(coquilleDe("/accueil", c)).toBe("entreprise");
    expect(coquilleDe("/marche/catalogue", { ...c, derniere: "moi" })).toBe("moi");
    expect(coquilleDe("/gestion", { ...c, derniere: "moi" })).toBe("entreprise");
  });
  it("tant que rien n'est ouvert, tout le monde garde l'application d'aujourd'hui", () => {
    for (const p of ["/accueil", "/moi", "/marche/prix", "/cultisia"]) expect(coquilleDe(p, { ...base, passagesOuverts: false, derniere: "moi" })).toBe("entreprise");
  });
  it("une banque reste dans son cadre, et peut revenir à « Moi »", () => {
    const b = { ...base, genrePartenaire: "financeur" as const, aUneEntreprise: true };
    expect(coquilleDe("/accueil", b)).toBe("financeur");
    expect(coquilleDe("/cultisia", b)).toBe("financeur");
    expect(coquilleDe("/marche/catalogue", { ...b, derniere: "moi" })).toBe("moi");
  });
  it("ne montre pas une rubrique fermée", () => {
    const e = espacesDeCoquille("moi", (a) => !a.startsWith("/moi/cuisine") && a !== "/marche/catalogue");
    expect(e.map((x) => x.cle)).toEqual(["accueil", "marche", "cultisia", "moi"]);
    expect(e[1].href).toBe("/marche/commandes");
  });
  it("trouve l'onglet le plus précis", () => {
    expect(espaceDansCoquille(COQUILLES.moi, "/moi/cuisine")?.cle).toBe("cuisine");
    expect(espaceDansCoquille(COQUILLES.moi, "/moi")?.cle).toBe("accueil");
    expect(espaceDansCoquille(COQUILLES.financeur, "/partenaire/dossiers")?.cle).toBe("dossiers");
  });
});
