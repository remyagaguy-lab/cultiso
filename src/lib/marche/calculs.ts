/**
 * Calculs purs (compatibles navigateur & serveur, sans dépendance Node) pour
 * frais de livraison, pesée variable, répartition séquestre et comparateur départ ferme.
 */
import type { PaysUemoa } from "@/lib/demo/marche-catalogue";
import { PAYS_UEMOA_CONFIG } from "@/lib/marche/whatsapp-kit";
import type {
  ModeLogistiqueSql,
  RepartitionSequestre,
  ResultatPeseeReelle,
  TypeEnginLivreur,
} from "./types";

const BONUS_FROID_FCFA = 1500;
const BONUS_BETAIL_VIF_FCFA = 2500;

export function calculerFraisLivraison(params: {
  pays: PaysUemoa;
  modeLogistique: ModeLogistiqueSql;
  poidsTotalKg: number;
  chaineFroidRequise?: boolean;
  animauxVifs?: boolean;
  distanceKm?: number;
}): { fraisFcfa: number; enginRecommande: TypeEnginLivreur; delaiEstime: string } {
  const poids = Math.max(0, Number.isFinite(params.poidsTotalKg) ? params.poidsTotalKg : 0);
  const enginRecommande: TypeEnginLivreur = params.chaineFroidRequise
    ? "camion_froid"
    : params.animauxVifs
      ? "betaillere"
      : poids > 800
        ? "camion_plateau"
        : poids > 250
          ? "pickup"
          : poids > 35
            ? "tricycle_cargo"
            : "moto_zem";

  if (params.modeLogistique === "retrait_ferme") {
    return { fraisFcfa: 0, enginRecommande, delaiEstime: "Retrait direct (0 FCFA)" };
  }

  const basePays = PAYS_UEMOA_CONFIG[params.pays].fraisBaseFcfa;
  const coefMode =
    params.modeLogistique === "cluster_quartier"
      ? 0.65
      : params.modeLogistique === "vendeur"
        ? 0.85
        : 1.25;

  const supplementPoids = poids > 25 ? Math.round(((poids - 25) / 25) * 450) : 0;
  const distanceKm = Math.max(0, params.distanceKm ?? 8);
  const supplementDistance = distanceKm > 12 ? Math.round((distanceKm - 12) * 120) : 0;
  const supplementSpecial =
    (params.chaineFroidRequise ? BONUS_FROID_FCFA : 0) +
    (params.animauxVifs ? BONUS_BETAIL_VIF_FCFA : 0);

  const brut = (basePays + supplementPoids + supplementDistance) * coefMode + supplementSpecial;
  const fraisFcfa = Math.max(500, Math.round(brut / 50) * 50);

  const delaiEstime =
    params.modeLogistique === "cluster_quartier"
      ? "Prochaine tournée mardi / vendredi"
      : params.modeLogistique === "vendeur"
        ? "Planifié avec le vendeur (24–48 h)"
        : "Livraison Express sous 24 h";

  return { fraisFcfa, enginRecommande, delaiEstime };
}

export function recalculerMontantPeseeReelle(params: {
  quantiteEstimee: number;
  quantitePeseeReelle: number;
  prixUnitaireFcfa: number;
  tauxHumiditePct?: number;
}): ResultatPeseeReelle {
  const est = Math.max(0, Number.isFinite(params.quantiteEstimee) ? params.quantiteEstimee : 0);
  const reelle = Math.max(
    0,
    Number.isFinite(params.quantitePeseeReelle) ? params.quantitePeseeReelle : 0,
  );
  const pu = Math.max(
    0,
    Math.round(Number.isFinite(params.prixUnitaireFcfa) ? params.prixUnitaireFcfa : 0),
  );

  const montantInitialFcfa = Math.round(est * pu);
  const montantFinalFcfa = Math.round(reelle * pu);

  return {
    quantiteEstimee: est,
    quantitePeseeReelle: reelle,
    prixUnitaireFcfa: pu,
    montantInitialFcfa,
    montantFinalFcfa,
    ecartFcfa: montantFinalFcfa - montantInitialFcfa,
    tauxHumiditePct: params.tauxHumiditePct,
  };
}

export function calculerRepartitionSequestre(params: {
  sousTotalProduitsFcfa: number;
  fraisLivraisonFcfa: number;
  consignesFcfa?: number;
  tauxCommissionPct?: number;
  partLivreurPctFrais?: number;
  tauxAcomptePct?: number;
}): RepartitionSequestre {
  const produits = Math.max(0, Math.round(params.sousTotalProduitsFcfa));
  const livraison = Math.max(0, Math.round(params.fraisLivraisonFcfa));
  const consignes = Math.max(0, Math.round(params.consignesFcfa ?? 0));
  const tauxCom = Math.min(15, Math.max(0, params.tauxCommissionPct ?? 4));
  const partLivreurPct = Math.min(100, Math.max(50, params.partLivreurPctFrais ?? 90));
  const tauxAcompte = Math.min(100, Math.max(0, params.tauxAcomptePct ?? 30));

  const montantBrutFcfa = produits + livraison + consignes;
  const partLivreurFcfa = Math.round((livraison * partLivreurPct) / 100);
  const commissionSurProduits = Math.round((produits * tauxCom) / 100);
  const margePlateformeLivraison = livraison - partLivreurFcfa;
  const commissionPlateformeFcfa = commissionSurProduits + margePlateformeLivraison;
  const netVendeurFcfa = Math.max(0, produits + consignes - commissionSurProduits);
  const acompteFcfa = Math.round((montantBrutFcfa * tauxAcompte) / 100);

  return {
    montantBrutFcfa,
    partLivreurFcfa,
    commissionPlateformeFcfa,
    tauxCommissionPct: tauxCom,
    netVendeurFcfa,
    acompteFcfa,
    soldeAReceptionFcfa: Math.max(0, montantBrutFcfa - acompteFcfa),
  };
}

export function calculerComparatifBordChamp(params: {
  quantiteKg: number;
  prixBordChampFcfaKg: number;
  prixMarcheGrosFcfaKg: number;
  coutTransportEstimeTotalFcfa: number;
  tauxPerteTransportPct?: number;
}): {
  recetteBordChampFcfa: number;
  recetteNetteGrosFcfa: number;
  gainNetGrosFcfa: number;
  optionRecommandee: "depart_ferme" | "marche_gros";
} {
  const qte = Math.max(0, params.quantiteKg);
  const tauxPerte = Math.min(30, Math.max(0, params.tauxPerteTransportPct ?? 2));
  const qteVendable = qte * (1 - tauxPerte / 100);

  const recetteBordChampFcfa = Math.round(qte * Math.max(0, params.prixBordChampFcfaKg));
  const recetteBruteGros = qteVendable * Math.max(0, params.prixMarcheGrosFcfaKg);
  const recetteNetteGrosFcfa = Math.round(
    Math.max(0, recetteBruteGros - Math.max(0, params.coutTransportEstimeTotalFcfa)),
  );
  const gainNetGrosFcfa = recetteNetteGrosFcfa - recetteBordChampFcfa;

  return {
    recetteBordChampFcfa,
    recetteNetteGrosFcfa,
    gainNetGrosFcfa,
    optionRecommandee: gainNetGrosFcfa > 0 ? "marche_gros" : "depart_ferme",
  };
}
