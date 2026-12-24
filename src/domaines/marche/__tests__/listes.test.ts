import type { OffreCatalogue } from "../commerce";
import { choisirOffres } from "../listes";

const offre = (id: string, x: Partial<OffreCatalogue>) => ({ id, produit_id: "tomate", unite: "kg", nature: "lot", reste: 100, minimum: 1, prix_unitaire: 500, paliers: [], ...x }) as OffreCatalogue;
const ligne = (quantite: number, unite = "kg") => ({ produit_id: "tomate", produit: "Tomate", quantite, unite });

describe("liste d'achat", () => {
  it("prend la moins chère pour la quantité voulue, paliers compris", () => {
    const r = choisirOffres([ligne(20)], [offre("a", { prix_unitaire: 480 }), offre("b", { paliers: [{ a_partir_de: 10, prix: 400 }] })]);
    expect(r.pris[0].offre.id).toBe("b");
  });
  it("dit ce qui manque au lieu de changer la quantité, la mesure ou la date", () => {
    for (const o of [offre("a", { reste: 5 }), offre("a", { minimum: 50 }), offre("a", { unite: "bol" }), offre("a", { nature: "recolte_prevue" })]) expect(choisirOffres([ligne(20)], [o])).toEqual({ pris: [], absents: ["Tomate"] });
  });
});
