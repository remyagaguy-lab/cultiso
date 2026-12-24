/** @jest-environment node */
import { adresseBoutique, enUnites, gestesAcheteur, messageRefus, totalCommande, type OffreCatalogue } from "../commerce";
import { changerQuantite, clePanier, lirePanier, panierVide, parVendeur, poserArticle, prixPour, remisesPossibles } from "../panier";

const offre = (x: Partial<OffreCatalogue>): OffreCatalogue => ({
  id: "o1", entreprise_id: "v1", nature: "lot", produit_id: "p", produit: "Tomate", categorie: "produit_vegetal", titre: "Tomates", description: null, unite: "sac_50kg", unite_libelle: "sac de 50 kg",
  unite_base: "kg", facteur_base: 50, prix_unitaire: 500, paliers: [{ a_partir_de: 10, prix: 450 }, { a_partir_de: 50, prix: 400 }], reste: 60, minimum: 2, disponible_le: null, recoltee: true,
  froid: false, vivant: false, retrait: true, livraison: false, statut: "publiee", vendeur: "Ferme V", boutique: "ferme-v", ville: null, verifiee: true, note: null, avis: 0, ...x,
});

describe("panier", () => {
  it("applique le prix du plus haut palier atteint", () => {
    const o = offre({});
    expect([1, 10, 49, 50].map((q) => prixPour(o.prix_unitaire, o.paliers, q))).toEqual([500, 450, 450, 400]);
  });
  it("reste entre le minimum et ce qui est en vente", () => {
    expect(poserArticle(panierVide("a"), offre({}), 1, "b").articles[0].quantite).toBe(2);
    expect(poserArticle(panierVide("a"), offre({}), 999, "b").articles[0].quantite).toBe(60);
  });
  it("change d'identifiant à chaque changement, pas au renvoi", () => {
    const p = poserArticle(panierVide("a"), offre({}), 5, "b");
    expect(p.id).toBe("b");
    expect(lirePanier(JSON.stringify(p), "z").id).toBe("b");
    expect(changerQuantite(p, "o1", 0, "c")).toEqual({ id: "c", articles: [] });
  });
  it("regroupe par vendeur, avec le poids en kg", () => {
    let p = poserArticle(panierVide("a"), offre({}), 10, "b");
    p = poserArticle(p, offre({ id: "o2", entreprise_id: "v2", vendeur: "Autre", unite_base: "unite", paliers: [], froid: true }), 3, "c");
    expect(parVendeur(p.articles).map((g) => [g.vendeurId, g.total, g.poidsKg, g.froid])).toEqual([["v1", 4500, 500, false], ["v2", 1500, null, true]]);
  });
  it("ne propose que les modes de remise communs à tous", () => {
    let p = poserArticle(panierVide("a"), offre({}), 5, "b");
    expect(remisesPossibles(p.articles)).toEqual({ retrait: true, livraison: false });
    p = poserArticle(p, offre({ id: "o2", retrait: false, livraison: true }), 5, "c");
    expect(remisesPossibles(p.articles)).toEqual({ retrait: false, livraison: false });
    expect(remisesPossibles([])).toEqual({ retrait: false, livraison: false });
  });
  it("survit à un panier abîmé et sépare deux comptes sur le même téléphone", () => {
    for (const t of [null, "{", "null", '{"id":1}', '{"id":"x","articles":[{"offreId":2}]}']) expect(lirePanier(t, "n")).toEqual(panierVide("n"));
    expect(clePanier("u1")).not.toBe(clePanier("u2"));
  });
});

describe("commandes", () => {
  it("montre le refus de la base sans son code, et cache les messages techniques", () => {
    expect(messageRefus({ code: "23514", message: "JAUGE: il ne reste que 3 kg." })).toBe("Il ne reste que 3 kg.");
    expect(messageRefus({ code: "42501", message: "permission denied for table commandes" })).toMatch(/réessaie/);
    expect(messageRefus({ code: "23514", message: 'new row violates check constraint "jauge"' })).toMatch(/réessaie/);
    expect(messageRefus(new TypeError("fetch failed"))).toMatch(/connexion/);
  });
  it("compte ce qui a été reçu, sinon ce qui est prévu", () => {
    const l = { id: "l", offre_id: "o", titre: "T", unite: "kg", quantite_commandee: 100, quantite: 80, quantite_recue: null, prix_unitaire: 450 };
    expect(totalCommande({ lignes: [l] })).toBe(36000);
    expect(totalCommande({ lignes: [{ ...l, quantite_recue: 78 }] })).toBe(35100);
  });
  it("ouvre les bons gestes à l'acheteur", () => {
    expect(gestesAcheteur({ statut: "confirmee", remise: "retrait", annulation_libre: false })).toEqual({ annuler: false, receptionner: false });
    expect(gestesAcheteur({ statut: "confirmee", remise: "retrait", annulation_libre: true }).annuler).toBe(true);
    expect(gestesAcheteur({ statut: "prete", remise: "retrait", annulation_libre: false }).receptionner).toBe(true);
    expect(gestesAcheteur({ statut: "prete", remise: "livraison", annulation_libre: false }).receptionner).toBe(false);
  });
  it("tire une adresse de boutique propre", () => {
    expect(adresseBoutique("  Ferme Élavagnon & fils ")).toBe("ferme-elavagnon-fils");
    expect(adresseBoutique("É")).toBe("boutique-e");
    expect(adresseBoutique("***")).toBe("boutique-cultiso");
  });
});

describe("unités", () => {
  it("se lisent comme sur un marché", () => {
    const lire = (q: number, u: string) => enUnites(q, u).replace(/\s/g, " ");
    expect(lire(400, "kg")).toBe("400 kg");
    expect(lire(1, "sac_50kg")).toBe("1 sac de 50 kg");
    expect(lire(12, "sac_50kg")).toBe("12 sacs de 50 kg");
    expect(lire(2.5, "plateau_30")).toBe("2,5 plateaux de 30 œufs");
    expect(lire(3, "inconnue")).toBe("3 inconnue");
  });
});
