/** @jest-environment node */
import "@/lib/demo/test-support";
import {
  ETAT_VIDE,
  affecterLivraisonLocale,
  ajouterAuPanierLocal,
  ajouterBonCommandeLocal,
  avancerStatutCommandeLocale,
  basculerFavoriLocal,
  boutiqueEffective,
  confirmerCommandeLocale,
  definirPrixProduitLocal,
  definirRemiseProduitLocal,
  definirVisibiliteProduitLocal,
  estEtatLocal,
  marketplaceEffective,
  modifierQtePanierLocal,
  passerCommandeAcheteurLocal,
  publierProduitBoutiqueLocal,
} from "@/lib/local/etat";
import {
  BESOINS_CULTIPLAN_PASSERELLE,
  COMMANDES_SUIVI_DEMO,
  DEMANDES_MARCHE_DEMO,
  OFFRES_CATALOGUE_MARCHE,
} from "../marche-catalogue";
import {
  calculerAcompteEtSolde,
  genererPromptAffichePro,
  parserNoteRapideProduit,
} from "@/lib/marche/whatsapp-kit";
import { DEMO } from "..";
import {
  cibleRecette,
  commandesLocalesEnBoutique,
  ecartPrix,
  enrichirAnnuaire,
  enrichirProduitsBoutique,
  filtrerAnnuaire,
  groupeDe,
  kgLivres,
  peutLivrer,
  prixAffiche,
  prixReference,
  statutEffectifCommande,
  stockDuProduit,
  trouverReferenceProduit,
} from "../marche";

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

  it("enrichit la boutique, les étapes de commande et l'annuaire sans inventer de données sensibles", () => {
    const { produits, commandes } = DEMO.marche.boutique;
    const enrichis = enrichirProduitsBoutique(produits, commandes, new Set());
    const gari = enrichis.find((p) => p.produit.id === "bo-gari")!;
    expect(gari.titreCourt).toBe("Gari blanc");
    expect(gari.conditionnement).toBe("sac de 25 kg");
    expect(gari.statutDisponibilite).toBe("en_stock");
    expect(gari.ecartVsRef?.pct).toBe(64);
    expect(trouverReferenceProduit("Tomates fraîches")?.prix_fcfa_kg).toBe(150);

    const cmdNouvelle = commandes.find((c) => c.statut === "nouvelle")!;
    expect(statutEffectifCommande(cmdNouvelle, new Set(), new Set(), new Set()).peutConfirmer).toBe(true);
    expect(statutEffectifCommande(cmdNouvelle, new Set(), new Set([cmdNouvelle.id]), new Set()).peutLivrer).toBe(true);

    const annuaireEnrichi = enrichirAnnuaire(DEMO.marche.annuaire, DEMO.ressources.stocks);
    expect(annuaireEnrichi.some((x) => x.pertinenceStockBas)).toBe(true);
  });

  it("gère le tarif personnalisé, la visibilité, la confirmation et les bons locaux sans casser estEtatLocal", () => {
    let etat = definirPrixProduitLocal(ETAT_VIDE, "bo-gari", 500, "2026-12-01T12:00:00Z");
    etat = definirVisibiliteProduitLocal(etat, "bo-tomate", false);
    etat = confirmerCommandeLocale(etat, "cmd-2");
    etat = ajouterBonCommandeLocal(etat, {
      id: "cmd-local-1",
      produitId: "bo-gari",
      client: "Hôtel du Mont Kloto",
      typeClient: "pro",
      quantiteKg: 50,
      prixUnitaireFcfa: 500,
      montantFcfa: 25000,
      mode: "commande",
      creeLe: "2026-12-01T12:05:00Z",
    });

    expect(estEtatLocal(etat)).toBe(true);
    const b = boutiqueEffective(etat);
    expect(b.prixPersonnalises["bo-gari"]).toBe(500);
    expect(b.masques["bo-tomate"]).toBe(true);
    expect(b.confirmations).toContain("cmd-2");
    expect(commandesLocalesEnBoutique(b.bonsCommande)[0].montant_fcfa).toBe(25000);

    const enrichis = enrichirProduitsBoutique(DEMO.marche.boutique.produits, DEMO.marche.boutique.commandes, new Set(), b);
    expect(enrichis.find((p) => p.produit.id === "bo-gari")?.prix?.fcfaKg).toBe(500);
    expect(enrichis.find((p) => p.produit.id === "bo-tomate")?.visible).toBe(false);
  });

  it("gère le panier, les favoris, les commandes acheteur, le suivi et les publications vendeur", () => {
    expect(OFFRES_CATALOGUE_MARCHE.length).toBeGreaterThanOrEqual(8);
    expect(COMMANDES_SUIVI_DEMO.length).toBeGreaterThanOrEqual(3);

    const offre = OFFRES_CATALOGUE_MARCHE[0];
    const variante = offre.variantes[0];
    let etat = ajouterAuPanierLocal(ETAT_VIDE, {
      offreId: offre.id,
      varianteId: variante.id,
      titre: offre.titre,
      image: offre.image,
      varianteLibelle: variante.libelle,
      poidsKg: variante.poidsKg,
      prixUnitaireFcfa: variante.prixFcfa,
      vendeurNom: offre.vendeur.nom,
      quantite: 2,
    });
    etat = modifierQtePanierLocal(etat, offre.id, variante.id, 3);
    etat = basculerFavoriLocal(etat, offre.id);
    expect(marketplaceEffective(etat).panier[0].quantite).toBe(3);
    expect(marketplaceEffective(etat).favoris).toContain(offre.id);

    etat = passerCommandeAcheteurLocal(etat, {
      id: "cmd-ach-1",
      reference: "#CLT-2026-999",
      sens: "achat",
      contrepartie: offre.vendeur.nom,
      destination: "Domaine de Kloto · Kpalimé",
      modePaiement: "Mobile Money (Flooz)",
      dateLabel: "À l'instant",
      creeLe: "2026-12-02T08:00:00Z",
      statut: "passee",
      articles: [
        {
          offreId: offre.id,
          titre: offre.titre,
          image: offre.image,
          varianteLibelle: variante.libelle,
          quantite: 3,
          sousTotalFcfa: variante.prixFcfa * 3,
        },
      ],
      sousTotalFcfa: variante.prixFcfa * 3,
      fraisLivraisonFcfa: 2000,
      remiseFcfa: 0,
      totalFcfa: variante.prixFcfa * 3 + 2000,
    });
    expect(marketplaceEffective(etat).panier).toHaveLength(0);
    expect(marketplaceEffective(etat).commandesAcheteur[0].reference).toBe("#CLT-2026-999");

    etat = avancerStatutCommandeLocale(etat, "cmd-ach-1", "en_livraison");
    etat = publierProduitBoutiqueLocal(etat, {
      id: "prod-local-1",
      libelle: "Ananas Pain de Sucre bio",
      categorie: "fruits",
      description: "Récolté à maturité sur parcelle P2",
      image: "/images/site/tomates-640.webp",
      stock_kg: 150,
      prix_fcfa_kg: 450,
      remise_pct: 10,
      delaiLivraison: "Livraison 24 h",
      enVitrine: true,
      creeLe: "2026-12-02T08:05:00Z",
    });
    etat = definirRemiseProduitLocal(etat, "bo-gari", 12);
    etat = affecterLivraisonLocale(etat, {
      commandeId: "cmd-2",
      vehicule: "Tricycle cargo réfrigéré",
      livreur: "Koffi Transport",
      affecteeLe: "2026-12-02T08:10:00Z",
    });

    expect(estEtatLocal(etat)).toBe(true);
    const m = marketplaceEffective(etat);
    expect(m.statutsCommandes["cmd-ach-1"]).toBe("en_livraison");
    expect(m.produitsAjoutes).toHaveLength(1);
    expect(m.remises["bo-gari"]).toBe(12);
    expect(m.affectationsLivraison["cmd-2"].livreur).toBe("Koffi Transport");
  });

  it("couvre le multi-acteurs UEMOA, la passerelle Cultiplan, le #JeCherche et le Point B WhatsApp", () => {
    expect(new Set(OFFRES_CATALOGUE_MARCHE.map((o) => o.pays ?? "TG")).size).toBeGreaterThanOrEqual(5);
    expect(BESOINS_CULTIPLAN_PASSERELLE.every((b) => OFFRES_CATALOGUE_MARCHE.some((o) => o.id === b.offreIdRecommandee))).toBe(true);
    expect(DEMANDES_MARCHE_DEMO.some((d) => d.groupementEligible)).toBe(true);
    expect(calculerAcompteEtSolde(50000, 30)).toEqual({ acompteFcfa: 15000, soldeFcfa: 35000 });
    expect(parserNoteRapideProduit("120 poulets prêts vendredi à Agoè, 3500 FCFA").pays).toBe("TG");
    expect(
      genererPromptAffichePro({
        titreProduit: "Gari blanc",
        prixFcfa: 450,
        unite: "kg",
        quantiteDisponible: "120 kg",
        ville: "Kpalimé",
        pays: "TG",
        vendeurNom: "Domaine de Kloto",
        format: "statut_9_16",
        style: "marche_terroir",
      }),
    ).toContain("450 FCFA / kg");
  });
});
