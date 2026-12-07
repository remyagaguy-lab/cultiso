/** @jest-environment node */
import {
  ETAT_VIDE,
  ajouterReservationStockageLocal,
  enregistrerReceptionCommandeLocal,
  estEtatLocal,
  majBoutiqueProConfigLocal,
  majCourseLivreurLocal,
  majDecisionAdminLocal,
  majProfilLivreurLocal,
  marketplaceEffective,
  publierLotStockeEnBoutiqueLocal,
} from "@/lib/local/etat";

describe("interconnexion complète Marché (Stockage -> Boutique -> Livreur -> Acheteur -> Admin)", () => {
  it("persiste le profil/courses/incidents livreur et remonte dans l'état Admin", () => {
    let etat = majProfilLivreurLocal(ETAT_VIDE, {
      enLigne: true,
      typeEngin: "camion_froid",
      zones: "Lomé, Kpalimé",
      capaciteKg: 1200,
    });
    etat = majCourseLivreurLocal(etat, "crs-2", "acceptee");
    etat = majCourseLivreurLocal(etat, "crs-2", "incident", {
      reference: "#CLT-2026-091",
      note: "Hausses température caisson +9°C",
    });

    expect(estEtatLocal(etat)).toBe(true);
    const m = marketplaceEffective(etat);
    expect(m.livreurProfil?.typeEngin).toBe("camion_froid");
    expect(m.livreurStatuts?.["crs-2"]).toBe("incident");
    expect(m.livreurIncidents).toHaveLength(1);
    expect(m.livreurIncidents?.[0].reference).toBe("#CLT-2026-091");
  });

  it("réserve un silo Cultistock avec warrantage et publie le lot directement dans Ma boutique", () => {
    let etat = ajouterReservationStockageLocal(ETAT_VIDE, {
      id: "res-1",
      entrepotId: "ent-2",
      entrepotNom: "Silo Coopératif Kloto",
      quantite: 5,
      unite: "tonnes",
      dureeJours: 30,
      codeWarrant: "WRT-2026-8812",
      totalFcfa: 525000,
      creeLe: "2026-12-03T12:00:00Z",
    });
    etat = publierLotStockeEnBoutiqueLocal(etat, "res-1", {
      id: "prod-stock-res-1",
      libelle: "Maïs warranté Kloto",
      categorie: "cereales",
      description: "Lot stocké sous contrôle",
      image: "/images/marche/mais.jpg",
      stock_kg: 5000,
      prix_fcfa_kg: 290,
      delaiLivraison: "24h",
      enVitrine: true,
      creeLe: "2026-12-03T12:05:00Z",
    });

    const m = marketplaceEffective(etat);
    expect(m.stockageReservations?.[0].publieEnVente).toBe(true);
    expect(m.produitsAjoutes[0].id).toBe("prod-stock-res-1");
  });

  it("synchronise l'homologation F3 Admin -> Ma boutique et l'arbitrage des litiges", () => {
    let etat = majBoutiqueProConfigLocal(ETAT_VIDE, {
      agrementF3Numero: "DSV-TG-2026-99",
      agrementF3Statut: "en_attente",
    });
    etat = enregistrerReceptionCommandeLocal(etat, "suivi-1", {
      litigeMotif: "poids_manquant",
      litigeDescription: "2 kg manquants",
    });
    etat = majDecisionAdminLocal(etat, {
      validationId: "val-boutique-locale",
      decisionValidation: "approuve",
      synchroniserBoutiqueF3: true,
      litigeId: "lit-rec-suivi-1",
      decisionLitige: "rembourse_acheteur",
    });

    const m = marketplaceEffective(etat);
    expect(m.boutiqueProConfig?.agrementF3Statut).toBe("homologue");
    expect(m.boutiqueProConfig?.etapesOnboarding.kyc).toBe(true);
    expect(m.adminLitiges?.["lit-rec-suivi-1"]).toBe("rembourse_acheteur");
  });
});
