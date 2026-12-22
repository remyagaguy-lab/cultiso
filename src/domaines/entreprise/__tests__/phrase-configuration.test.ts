import { lirePhraseConfiguration } from "../phrase-configuration";

describe("configuration racontée — lecture d'une phrase (Phase 2)", () => {
  it("reconnaît une culture, sa région et sa ville", () => {
    const r = lirePhraseConfiguration("Je cultive de la tomate à Tsévié, dans la région Maritime.");
    expect(r.intentions).toContain("I2");
    expect(r.filieres).toEqual([{ type_activite: "vegetal", libelle: "Tomate", etat: "en_cours" }]);
    expect(r.region).toBe("Maritime");
    expect(r.ville).toBe("Tsévié");
  });

  it("reconnaît plusieurs filières de plusieurs types dans la même phrase", () => {
    const r = lirePhraseConfiguration("Je fais du maïs, j'élève des poules pondeuses et je produis du gari.");
    expect(r.filieres.map((f) => `${f.type_activite}:${f.libelle}`)).toEqual([
      "vegetal:Maïs",
      "animal:Poules pondeuses",
      "transformation:Gari",
    ]);
    expect(r.intentions).toContain("I2");
  });

  it("comprend les accents et l'apostrophe (« maïs », « j'élève », « œufs »)", () => {
    expect(lirePhraseConfiguration("Je cultive du maïs et j'élève des poules pour leurs œufs.").filieres.map((f) => f.libelle)).toEqual([
      "Maïs",
      "Poules pondeuses",
    ]);
  });

  it("met les filières en projet quand la phrase le dit", () => {
    const r = lirePhraseConfiguration("J'aimerais créer une ferme de tilapia l'année prochaine : c'est mon projet.");
    expect(r.filieres).toEqual([{ type_activite: "halieutique", libelle: "Tilapia", etat: "en_projet" }]);
    expect(r.intentions).toEqual(expect.arrayContaining(["I2", "I5"]));
  });

  it("reconnaît les intentions personnelles et l'achat", () => {
    const r = lirePhraseConfiguration("Je veux acheter pour ma famille, me former et trouver un travail saisonnier.");
    expect(r.intentions).toEqual(expect.arrayContaining(["I1", "I6", "I7"]));
    expect(r.filieres).toEqual([]);
  });

  it("ne devine rien quand la phrase est vide ou incomprise", () => {
    for (const phrase of ["", "   ", "blablabla", "bonjour"]) {
      const r = lirePhraseConfiguration(phrase);
      expect(r.intentions).toEqual([]);
      expect(r.filieres).toEqual([]);
      expect(r.region).toBeUndefined();
      expect(r.ville).toBeUndefined();
    }
  });

  it("ne confond pas « maison » avec « maïs »", () => {
    expect(lirePhraseConfiguration("Je travaille à la maison.").filieres).toEqual([]);
  });

  it("dit ce qu'elle a reconnu (échos) pour que la personne vérifie", () => {
    const r = lirePhraseConfiguration("Je cultive du piment à Lomé.");
    expect(r.echos).toEqual(expect.arrayContaining(["ville Lomé", "1 intention", "1 filière"]));
  });
});
