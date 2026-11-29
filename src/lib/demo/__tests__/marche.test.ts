/** @jest-environment node */
import { DEMO } from "..";
import { cibleRecette, ecartPrix, filtrerAnnuaire, groupeDe, kgLivres, peutLivrer, prixAffiche, prixReference, stockDuProduit } from "../marche";

describe("prix terrain contre référence", () => {
  it("calcule l'écart et signale ce qui doit être relu", () => {
    expect(ecartPrix(450, 275)).toEqual({ pct: 64, sens: "au_dessus", aRelire: true });
    expect(ecartPrix(60, 50)).toEqual({ pct: 20, sens: "au_dessus", aRelire: false });
    expect(ecartPrix(40, 50)?.sens).toBe("au_dessous");
    expect(ecartPrix(50, 50)?.sens).toBe("egal");
  });
  it("refuse une référence absente ou un prix invalide", () => {
    expect(ecartPrix(100, 0)).toBeNull();
    expect(ecartPrix(Number.NaN, 50)).toBeNull();
  });
  it("retrouve la référence de la démo", () => {
    expect(prixReference("Gari")).toBe(275);
    expect(prixReference("Inconnu")).toBeUndefined();
  });
});

describe("boutique", () => {
  const { produits, commandes } = DEMO.marche.boutique;
  it("relie le gari au stock réel de l'activité (120 kg), et n'invente rien pour les autres", () => {
    const gari = produits.find((p) => p.id === "bo-gari")!;
    expect(stockDuProduit(gari)?.quantite).toBe(120);
    expect(stockDuProduit(produits.find((p) => p.id === "bo-poulet")!)).toBeUndefined();
  });
  it("distingue prix fixé et prix indicatif", () => {
    expect(prixAffiche(produits.find((p) => p.id === "bo-gari")!)).toEqual({ fcfaKg: 450, indicatif: false });
    expect(prixAffiche(produits.find((p) => p.id === "bo-tomate")!)?.indicatif).toBe(true);
  });
  it("ne permet de livrer que les commandes à livrer, une fois", () => {
    const aLivrer = commandes.find((c) => c.statut === "a_livrer")!;
    const nouvelle = commandes.find((c) => c.statut === "nouvelle")!;
    expect(peutLivrer(aLivrer, new Set())).toBe(true);
    expect(peutLivrer(aLivrer, new Set([aLivrer.id]))).toBe(false);
    expect(peutLivrer(nouvelle, new Set())).toBe(false);
    expect(kgLivres("bo-gari", new Set([aLivrer.id]))).toBe(aLivrer.quantite_kg);
  });
  it("la recette d'une commande va au cycle en cours de l'activité du produit", () => {
    expect(cibleRecette(commandes[0], (a) => (a === "act-gari" ? "cy-gari-1" : undefined))).toBe("cy-gari-1");
  });
});

describe("annuaire", () => {
  it("regroupe par type, sans communauté ni numéro de téléphone", () => {
    const a = DEMO.marche.annuaire;
    expect(filtrerAnnuaire(a, "tous")).toHaveLength(a.length);
    const total = filtrerAnnuaire(a, "fournisseurs").length + filtrerAnnuaire(a, "acheteurs").length + filtrerAnnuaire(a, "prestataires").length;
    expect(total).toBe(a.length);
    expect(groupeDe(a.find((c) => c.type === "couvoir")!)).toBe("fournisseurs");
    expect(groupeDe(a.find((c) => c.type === "veterinaire")!)).toBe("prestataires");
    expect(JSON.stringify(a)).not.toMatch(/\d{2}[ .]?\d{2}[ .]?\d{2}[ .]?\d{2}/);
  });
});
