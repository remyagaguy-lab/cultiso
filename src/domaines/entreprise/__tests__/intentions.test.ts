import {
  INTENTIONS,
  contexteActiviteAConfigurer,
  erreursConfigurationActivite,
  modulesPourIntentions,
  planConfiguration,
  intentionEnAttente,
  type CodeIntention,
  type ConfigurationActivite,
} from "../intentions";

describe("intentions — configuration post-inscription (Phase 2)", () => {
  it("décrit les dix intentions, sans doublon, dans l'ordre validé", () => {
    expect(INTENTIONS).toHaveLength(10);
    expect(new Set(INTENTIONS.map((i) => i.code)).size).toBe(10);
    expect(INTENTIONS.map((i) => i.code)).toEqual(["I1", "I6", "I7", "I2", "I3", "I4", "I8", "I5", "I9", "I10"]);
  });

  it("allume les modules personnels : I1 → Acheter + Cuisine, I6 → Formations, I7 → Missions", () => {
    expect(modulesPourIntentions(["I1"]).sort()).toEqual(["acheter", "cuisine"]);
    expect(modulesPourIntentions(["I6"])).toEqual(["formations"]);
    expect(modulesPourIntentions(["I7"])).toEqual(["missions"]);
    expect(modulesPourIntentions(["I2"])).toEqual([]);
  });

  it("n'oublie aucun module quand les intentions se cumulent", () => {
    const modules = modulesPourIntentions(["I1", "I2", "I6", "I7"]);
    expect(modules.sort()).toEqual(["acheter", "cuisine", "formations", "missions"]);
  });

  it("donne le parcours de « Gérer mon activité » : entreprise, filières, détail, sites", () => {
    expect(planConfiguration(["I2"])).toEqual(["intentions", "entreprise", "filieres", "details", "sites", "pret"]);
  });

  it("I1 + I2 ne double pas les écrans : l'activité d'abord, Moi s'allume sans écran de plus", () => {
    expect(planConfiguration(["I1", "I2"])).toEqual(["intentions", "entreprise", "filieres", "details", "sites", "pret"]);
  });

  it("I3 seul ouvre la boutique en deux écrans ; I5 seul ouvre le projet", () => {
    expect(planConfiguration(["I3"])).toEqual(["intentions", "boutique", "pret"]);
    expect(planConfiguration(["I5"])).toEqual(["intentions", "projet", "pret"]);
  });

  it("I1 + I6 + I7 n'ouvre aucune entreprise et va droit à « Ton espace est prêt »", () => {
    expect(planConfiguration(["I1", "I6", "I7"])).toEqual(["intentions", "pret"]);
    expect(contexteActiviteAConfigurer(["I1", "I6", "I7"])).toBeNull();
  });

  it("choisit un seul contexte d'activité, le plus lourd d'abord", () => {
    expect(contexteActiviteAConfigurer(["I2", "I3"])).toBe("entreprise");
    expect(contexteActiviteAConfigurer(["I3", "I5"])).toBe("boutique");
    expect(contexteActiviteAConfigurer(["I5"])).toBe("projet");
  });

  it("marque comme encore en attente les parcours non ouverts au socle (I4, I8, I9, I10)", () => {
    expect(intentionEnAttente("I4")).toBe(true);
    expect(intentionEnAttente("I8")).toBe(true);
    expect(intentionEnAttente("I9")).toBe(true);
    expect(intentionEnAttente("I10")).toBe(true);
    expect(intentionEnAttente("I2")).toBe(false);
    expect(intentionEnAttente("I1")).toBe(false);
  });
});

describe("validation de la configuration d'activité", () => {
  const base: ConfigurationActivite = {
    intentionPrincipale: "I2",
    nom: "Ferme Akpé",
    region: "Maritime",
    ville: "Tsévié",
    forme: "familiale",
    filieres: [{ type_activite: "vegetal", libelle: "Tomate", etat: "en_cours" }],
    sites: ["Parcelle du bas"],
  };

  it("ne trouve aucune erreur sur une configuration complète", () => {
    expect(erreursConfigurationActivite(base)).toEqual([]);
  });

  it("exige le nom et la région", () => {
    const e = erreursConfigurationActivite({ ...base, nom: "  ", region: "" });
    expect(e.some((m) => /nom/i.test(m))).toBe(true);
    expect(e.some((m) => /région/i.test(m))).toBe(true);
  });

  it("exige au moins une filière pour Gérer mon activité", () => {
    expect(erreursConfigurationActivite({ ...base, filieres: [] }).some((m) => /filière/i.test(m))).toBe(true);
  });

  it("exige un site quand une filière est en cours, pas quand tout est en projet", () => {
    expect(erreursConfigurationActivite({ ...base, sites: [] }).some((m) => /site/i.test(m))).toBe(true);
    expect(erreursConfigurationActivite({ ...base, sites: [], filieres: [{ ...base.filieres[0], etat: "en_projet" }] })).toEqual([]);
  });

  it("n'impose ni filière ni site à une boutique (I3)", () => {
    expect(erreursConfigurationActivite({ ...base, intentionPrincipale: "I3", filieres: [], sites: [] })).toEqual([]);
  });

  it("refuse une filière sans nom", () => {
    const intentions: CodeIntention[] = ["I2"];
    expect(intentions).toEqual(["I2"]);
    expect(
      erreursConfigurationActivite({ ...base, filieres: [{ type_activite: "animal", libelle: " ", etat: "en_projet" }] }).some((m) =>
        /nom/i.test(m),
      ),
    ).toBe(true);
  });
});
