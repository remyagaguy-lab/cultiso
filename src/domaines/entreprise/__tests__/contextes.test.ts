import {
  ID_CONTEXTE_MOI,
  construireContextes,
  resoudreContexteActif,
  sectionDuContexte,
  selecteurVisible,
  type Appartenance,
} from "../contextes";

const ferme: Appartenance = { entrepriseId: "e-ferme", nom: "Ferme Akpé", famille: "entreprise", role: "proprietaire" };
const chef: Appartenance = { entrepriseId: "e-poste", nom: "Coopérative Z", famille: "entreprise", role: "chef_equipe" };
const ouvrier: Appartenance = { entrepriseId: "e-ouvrier", nom: "Ferme T", famille: "entreprise", role: "ouvrier" };
const banque: Appartenance = { entrepriseId: "e-banque", nom: "Banque X", famille: "partenaire", role: "observateur" };
const interne: Appartenance = { entrepriseId: "e-cultiso", nom: "Cultiso", famille: "cultiso", role: "conseiller" };

describe("contextes — casquette Moi et appartenances (Phase 2)", () => {
  it("« Moi » n'est visible qu'à partir de son premier usage (un module allumé)", () => {
    expect(construireContextes([], [ferme]).map((c) => c.id)).toEqual(["e-ferme"]);
    expect(construireContextes(["acheter"], [ferme]).map((c) => c.id)).toEqual([ID_CONTEXTE_MOI, "e-ferme"]);
  });

  it("le sélecteur n'apparaît qu'à partir de deux contextes", () => {
    expect(selecteurVisible(construireContextes([], [ferme]))).toBe(false);
    expect(selecteurVisible(construireContextes(["acheter"], [ferme]))).toBe(true);
    expect(selecteurVisible(construireContextes([], [ferme, ouvrier]))).toBe(true);
    expect(selecteurVisible([])).toBe(false);
  });

  it("range les contextes : Moi, mes entreprises, mes postes, partenaires, Cultiso", () => {
    const liste = construireContextes(["acheter"], [ouvrier, banque, ferme, interne, chef]);
    expect(liste.map((c) => c.id)).toEqual([ID_CONTEXTE_MOI, "e-ferme", "e-ouvrier", "e-poste", "e-banque", "e-cultiso"]);
    expect(liste.map(sectionDuContexte)).toEqual(["moi", "mes_entreprises", "mes_postes", "mes_postes", "partenaires", "cultiso"]);
  });

  it("une personne invitée comme ouvrière ou observatrice n'a qu'un poste, pas « son entreprise »", () => {
    expect(sectionDuContexte(construireContextes([], [ouvrier])[0])).toBe("mes_postes");
    expect(sectionDuContexte(construireContextes([], [banque])[0])).toBe("partenaires");
    const obs = construireContextes([], [{ ...ferme, role: "observateur" }])[0];
    expect(sectionDuContexte(obs)).toBe("mes_postes");
  });

  it("ne perd pas les informations utiles au sélecteur", () => {
    const c = construireContextes(["cuisine", "acheter"], [{ ...ferme, ville: "Tsévié" }])[0];
    expect(c.genre).toBe("moi");
    expect(c.nom).toBe("Moi");
    expect(c.modules.sort()).toEqual(["acheter", "cuisine"]);
    const e = construireContextes([], [{ ...ferme, ville: "Tsévié" }])[0];
    expect(e.ville).toBe("Tsévié");
    expect(e.role).toBe("proprietaire");
  });

  it("rouvre le dernier contexte utilisé s'il existe encore", () => {
    const liste = construireContextes(["acheter"], [ferme]);
    expect(resoudreContexteActif(liste, "e-ferme")?.id).toBe("e-ferme");
    expect(resoudreContexteActif(liste, ID_CONTEXTE_MOI)?.id).toBe(ID_CONTEXTE_MOI);
  });

  it("sans contexte sauvegardé valide, ouvre d'abord le contexte d'activité, pas « Moi »", () => {
    const liste = construireContextes(["acheter"], [ferme]);
    expect(resoudreContexteActif(liste, null)?.id).toBe("e-ferme");
    expect(resoudreContexteActif(liste, "disparu")?.id).toBe("e-ferme");
    expect(resoudreContexteActif(construireContextes(["acheter"], []), null)?.id).toBe(ID_CONTEXTE_MOI);
    expect(resoudreContexteActif([], null)).toBeNull();
  });
});
