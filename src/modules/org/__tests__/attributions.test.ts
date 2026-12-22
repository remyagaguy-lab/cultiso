import { attributionsDepuisBase, type LigneMembreEquipe, type LignePoste } from "../equipe";

describe("attributionsDepuisBase — Observateur (Phase 2)", () => {
  const membres: LigneMembreEquipe[] = [
    { user_id: "u-proprio", role: "proprietaire", statut_travail: null, delegations: [] },
    { user_id: "u-financeur", role: "observateur", statut_travail: "externe", delegations: [] },
  ];
  const postes: LignePoste[] = [
    { id: "p-obs", poste: "observateur", titulaire_id: "u-financeur", activite_ids: [], delegations: [] },
  ];

  it("rend le poste Observateur avec son libellé, sans le transformer en poste de terrain", () => {
    const attributions = attributionsDepuisBase(membres, postes, [], (id) => (id === "u-financeur" ? "Banque X" : "Moi"));
    const obs = attributions.find((a) => a.membreId === "u-financeur");
    expect(obs?.poste).toBe("observateur");
    expect(obs?.activites).toEqual([]);
    expect(obs?.nom).toBe("Banque X");
  });

  it("ne crée pas de doublon quand le membre propriétaire et son poste dirigeant coexistent", () => {
    const attributions = attributionsDepuisBase(membres, postes, [], (id) => id);
    expect(attributions.filter((a) => a.membreId === "u-proprio")).toHaveLength(1);
    expect(attributions.filter((a) => a.membreId === "u-financeur")).toHaveLength(1);
  });
});
