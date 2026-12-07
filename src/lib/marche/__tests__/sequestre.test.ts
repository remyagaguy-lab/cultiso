/** @jest-environment node */
import {
  calculerComparatifBordChamp,
  calculerFraisLivraison,
  calculerRepartitionSequestre,
  genererOtpReception,
  recalculerMontantPeseeReelle,
  verifierOtpReception,
} from "../sequestre";

describe("moteur séquestre, pesée variable, logistique et OTP réception", () => {
  it("calcule les frais de livraison et recommande l'engin adapté (froid, bétail vif, tricycle, cluster vs express)", () => {
    const retrait = calculerFraisLivraison({
      pays: "TG",
      modeLogistique: "retrait_ferme",
      poidsTotalKg: 120,
    });
    expect(retrait.fraisFcfa).toBe(0);

    const cluster = calculerFraisLivraison({
      pays: "TG",
      modeLogistique: "cluster_quartier",
      poidsTotalKg: 80,
    });
    const expressFroid = calculerFraisLivraison({
      pays: "TG",
      modeLogistique: "express_24h",
      poidsTotalKg: 80,
      chaineFroidRequise: true,
    });
    expect(cluster.enginRecommande).toBe("tricycle_cargo");
    expect(expressFroid.enginRecommande).toBe("camion_froid");
    expect(expressFroid.fraisFcfa).toBeGreaterThan(cluster.fraisFcfa);

    const betail = calculerFraisLivraison({
      pays: "BJ",
      modeLogistique: "vendeur",
      poidsTotalKg: 300,
      animauxVifs: true,
    });
    expect(betail.enginRecommande).toBe("betaillere");
  });

  it("recalcule exactement le montant final après pesée réelle", () => {
    const pesee = recalculerMontantPeseeReelle({
      quantiteEstimee: 14,
      quantitePeseeReelle: 14.5,
      prixUnitaireFcfa: 2200,
      tauxHumiditePct: 12.4,
    });
    expect(pesee.montantInitialFcfa).toBe(30800);
    expect(pesee.montantFinalFcfa).toBe(31900);
    expect(pesee.ecartFcfa).toBe(1100);
    expect(pesee.tauxHumiditePct).toBe(12.4);
  });

  it("ventile proprement le séquestre entre vendeur, livreur et commission plateforme", () => {
    const rep = calculerRepartitionSequestre({
      sousTotalProduitsFcfa: 100000,
      fraisLivraisonFcfa: 4000,
      consignesFcfa: 3000,
      tauxCommissionPct: 4,
      partLivreurPctFrais: 90,
      tauxAcomptePct: 30,
    });
    expect(rep.montantBrutFcfa).toBe(107000);
    expect(rep.partLivreurFcfa).toBe(3600);
    expect(rep.commissionPlateformeFcfa).toBe(4400); // 4000 sur produits + 400 sur livraison
    expect(rep.netVendeurFcfa).toBe(99000); // 100000 + 3000 consigne - 4000 com
    expect(rep.partLivreurFcfa + rep.commissionPlateformeFcfa + rep.netVendeurFcfa).toBe(rep.montantBrutFcfa);
  });

  it("génère et vérifie un code OTP 6 chiffres sans jamais stocker le clair dans le hash", () => {
    const otp = genererOtpReception("#CLT-2026-1001-B1");
    expect(otp.codeClair).toMatch(/^\d{6}$/);
    expect(otp.codeHash).not.toContain(otp.codeClair);
    expect(
      verifierOtpReception({
        referenceLot: "#CLT-2026-1001-B1",
        codeSaisi: otp.codeClair,
        codeHashAttendu: otp.codeHash,
      }),
    ).toBe(true);
    expect(
      verifierOtpReception({
        referenceLot: "#CLT-2026-1001-B1",
        codeSaisi: "000000",
        codeHashAttendu: otp.codeHash,
      }),
    ).toBe(false);
  });

  it("compare la rentabilité départ ferme vs marché de gros", () => {
    const cmp = calculerComparatifBordChamp({
      quantiteKg: 1000,
      prixBordChampFcfaKg: 240,
      prixMarcheGrosFcfaKg: 310,
      coutTransportEstimeTotalFcfa: 35000,
      tauxPerteTransportPct: 2,
    });
    expect(cmp.recetteBordChampFcfa).toBe(240000);
    expect(cmp.recetteNetteGrosFcfa).toBe(268800);
    expect(cmp.optionRecommandee).toBe("marche_gros");
  });
});
