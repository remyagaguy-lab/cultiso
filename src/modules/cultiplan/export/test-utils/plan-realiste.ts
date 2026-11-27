// Plan d'essai réaliste pour juger la mise en page de l'export : deux ateliers (oignon et tomate), une quinzaine de lignes, crédit de campagne,
// prêt, subvention, plusieurs débouchés dont un contrat, main d'oeuvre avec pointe, risques, sûretés et calendrier rédigés.
// Les chiffres sont d'essai (aucune source de référentiel) : ils servent à voir des tableaux pleins, pas à informer.
import { calculerCredit, calculerMainOeuvre } from "@/moteurs";
import type { RegleFinanceurRef } from "@/referentiel";
import { bilanDuPlan } from "../../bilan-plan";
import { calculerAvecFinancement } from "../../calcul-plan";
import { analyserDebouches, type CircuitRef } from "../../debouches";
import { schemaFinancementDetaille } from "../../financement-demande";
import { versMoteur, type LignePlan } from "../../lignes";
import { ProfilPorteurVide } from "../../test-utils/profil-vide";
import { composerDocument, tresorerieDepuisScenario } from "../service";
import type { DonneesDossier } from "../types";

const base = { atelierId: null, unite: "u", base: "an" as const, cyclesParAn: 1, origine: "reference" as const, modeleId: null, ajustements: [], sourcePrix: null, controles: {} };
let ordre = 0;
const charge = (id: string, libelle: string, type: string, quantite: number, prixUnitaire: number, nature: "fixe" | "variable", extra: Partial<LignePlan> = {}): LignePlan =>
  ({ ...base, ordre: ordre++, id, sens: "charge", libelle, type, quantite, prixUnitaire, frequence: 1, nature, classe: "exploitation", dureeVieAns: null, mois: null, ...extra }) as LignePlan;
const invest = (id: string, libelle: string, quantite: number, prixUnitaire: number, dureeVieAns: number): LignePlan =>
  charge(id, libelle, "infrastructures", quantite, prixUnitaire, "fixe", { classe: "investissement", dureeVieAns, mois: [1] });
const revenu = (id: string, libelle: string, realiste: number, prixUnitaire: number, mois: number[], pertes: number): LignePlan =>
  ({ ...base, ordre: ordre++, id, sens: "revenu", libelle, type: "principal", unite: "kg", quantites: { pessimiste: realiste * 0.7, realiste, optimiste: realiste * 1.2 }, prixUnitaire, pertes, mois, sourcePrix: { source: "relevé de marché d'essai", date: "2026-11-01" } }) as LignePlan;

export const lignesRealistes: LignePlan[] = [
  invest("i1", "Motopompe et tuyaux d'irrigation", 1, 850_000, 6),
  invest("i2", "Hangar de stockage", 1, 1_200_000, 15),
  invest("i3", "Petit matériel (houes, arrosoirs, bâches)", 1, 300_000, 4),
  charge("c1", "Semences d'oignon", "intrants", 1, 450_000, "variable", { mois: [1, 2] }),
  charge("c2", "Engrais NPK et urée", "intrants", 1, 620_000, "variable", { mois: [2, 3, 5] }),
  charge("c3", "Produits phytosanitaires", "intrants", 1, 280_000, "variable", { mois: [3, 4, 5] }),
  charge("c4", "Plants de tomate", "intrants", 1, 220_000, "variable", { mois: [7] }),
  charge("c5", "Main d'oeuvre saisonnière (repiquage, récolte)", "main_oeuvre", 1, 900_000, "variable", { mois: [2, 3, 6, 7] }),
  charge("c6", "Gardiennage", "main_oeuvre", 12, 30_000, "fixe"),
  charge("c7", "Location de la terre", "infrastructures", 1, 240_000, "fixe", { base: "an" }),
  charge("c8", "Carburant de la motopompe", "energie", 1, 360_000, "variable", { mois: [2, 3, 4, 5] }),
  charge("c9", "Transport vers le marché", "transport", 1, 310_000, "variable", { mois: [6, 7, 8] }),
  revenu("r1", "Oignon", 14_000, 380, [6, 7, 8], 0.12),
  revenu("r2", "Tomate", 9_000, 300, [10, 11], 0.15),
];

const credit = { montant: 2_000_000, tauxAnnuel: 0.1, dureeMois: 24, differeMois: 3 };
export const hypothesesRealistes = {
  horizonAnnees: 3, horizonMois: null, horizonCycles: null, montee: [], tauxActualisation: 0.12, hausseCharges: 0.03, haussePrix: 0.02,
  prelevementsAnnuels: 900_000, revenusExterieursAnnuels: 200_000, salairesAnnuels: 0, impotsAnnuels: 60_000,
  ecartsScenarios: { pessimiste: { prix: -0.15, charges: 0.08 }, optimiste: { prix: 0.1, charges: -0.05 } }, baissePrixBas: null,
};

export const financeurEssai: RegleFinanceurRef = {
  id: "a", organisme: "ANPGF", produit: "projets_demarrage", libelle: "Projets en démarrage", pays: "TG", apportMinimum: 0.2, dureeMaxMois: 48, dureeInclutDiffere: true,
  differeMaxMois: 12, tauxIndicatif: null, taxes: [], piecesExigees: ["Plan d'affaires au format ANPGF", "Pièce d'identité", "Attestation foncière"], formatDossier: null, notes: null, statut: "brouillon_ia", source: "Canevas ANPGF d'essai",
};
const circuits: CircuitRef[] = [
  { code: "bord_champ", libelle: "Vente au bord du champ", contractuel: false },
  { code: "marche_local", libelle: "Marché local", contractuel: false },
  { code: "grossiste", libelle: "Grossiste", contractuel: false },
  { code: "contrat", libelle: "Contrat avec un acheteur", contractuel: true },
];

export function donneesRealistes(surcharge: Partial<DonneesDossier> = {}): DonneesDossier {
  const moteur = lignesRealistes.map(versMoteur);
  const entree = {
    charges: moteur.flatMap((m) => ("charge" in m ? [m.charge] : [])),
    revenus: moteur.flatMap((m) => ("revenu" in m ? [m.revenu] : [])),
    horizonAnnees: 3,
    hausseCharges: hypothesesRealistes.hausseCharges,
    haussePrix: hypothesesRealistes.haussePrix,
    menage: { prelevementsAnnuels: hypothesesRealistes.prelevementsAnnuels, revenusExterieursAnnuels: hypothesesRealistes.revenusExterieursAnnuels },
    impotsAnnuels: hypothesesRealistes.impotsAnnuels,
    ecartsScenarios: hypothesesRealistes.ecartsScenarios,
    regleFinanceur: { nom: "ANPGF", apportMinimum: 0.2, dureeMaxMois: 48, dureeInclutDiffere: true, differeMaxMois: 12 },
    seuilsControles: { concentrationMax: 0.6 },
    travailFamilial: { montantAnnuel: 720_000 },
  };
  const detaille = schemaFinancementDetaille.parse({
    apportEspeces: 1_900_000,
    apportsNature: [{ libelle: "Terrain mis à disposition", valeur: 400_000, piece: "attestation villageoise", origineValeur: "déclaration du porteur" }],
    prets: [{ id: "p1", libelle: "Prêt d'investissement", moisTirage: 0, credit }],
    creditsCampagne: [{ id: "cc", libelle: "Crédit de campagne oignon", tauxAnnuel: 0.12, campagnes: [{ montantDemande: 600_000, moisTirage: 1, moisRemboursement: 7 }] }],
    subventions: [{ id: "s1", libelle: "Subvention d'équipement", type: "investissement", montant: 500_000, moisEncaissement: 0, dureeRepriseAns: 6 }],
    taxeInterets: { taux: 0.05, nom: "Taxe d'essai", source: "hypothèse d'essai" },
  });
  const calcul = calculerAvecFinancement(entree as never, detaille);
  const resultats = calcul.resultats;
  const mainOeuvre = calculerMainOeuvre({
    membres: [
      { id: "f", libelle: "Famille (2 actifs)", type: "famille", heuresParMois: 180 },
      { id: "s", libelle: "Saisonniers", type: "saisonnier", heuresParMois: [0, 120, 240, 0, 0, 240, 240, 0, 0, 0, 0, 0] },
    ],
    besoinsHeuresParMois: [60, 180, 420, 200, 160, 460, 440, 120, 100, 200, 160, 60],
    surfaceHa: 1.5,
    normeSurface: { valeur: 2, source: "hypothèse d'essai" },
    prixHeure: { valeur: 400, source: "hypothèse d'essai" },
    heuresParJour: { valeur: 8, source: "hypothèse d'essai" },
  });
  return {
    genereLe: "2026-11-27T10:00:00.000Z",
    titrePlan: "Oignon et tomate sur 1,5 ha",
    exploitation: { nom: "Ferme Akpé", lieu: "Kpalimé", ateliers: [{ libelle: "Oignon", speculationCode: "oignon", taille: 1, unite: "ha" }, { libelle: "Tomate", speculationCode: "tomate", taille: 0.5, unite: "ha" }] },
    promoteur: { nom: "Koffi Akpé", adresse: "Kpalimé", contacts: "à renseigner", effectif: "2 membres de la famille, 6 saisonniers" },
    profil: ProfilPorteurVide({ terrePiece: "attestation_villageoise", terreStatut: "heritage_familial", familleActifs: 2 }),
    hypotheses: hypothesesRealistes as never,
    generation: { ateliersSansModele: [], prixMarche: [{ produit: "Oignon", prix: 380, source: "relevé de marché d'essai", date: "2026-11-01" }], origineProfil: [] },
    lignes: lignesRealistes,
    resultats,
    scenario: resultats.scenarios.realiste,
    credit: calculerCredit(credit),
    financeur: financeurEssai,
    financement: calcul.financement!,
    bilan: bilanDuPlan(lignesRealistes, resultats.scenarios.realiste, calcul.financement!),
    debouches: analyserDebouches(
      {
        produit: "Oignon", unite: "kg", volumeAn: { pessimiste: 9_800, realiste: 12_320, optimiste: 14_784 }, moisVente: [6, 7, 8],
        circuits: [
          { circuit: "contrat", part: 0.4, client: "Coopérative des maraîchers", prix: 360, contrat: { volumeFixe: 5_000, prixFixe: 360, servicesDeduits: [{ libelle: "Transport", montantParUnite: 20 }], acheteur: "Coopérative des maraîchers", source: "projet de contrat d'essai" } },
          { circuit: "marche_local", part: 0.4, client: "Marché de Kpalimé", prix: [{ mois: [6, 7], prix: 340 }, { mois: [8], prix: 420 }] },
          { circuit: "grossiste", part: 0.15, client: "Grossiste de Lomé", prix: 330 },
        ],
      } as never,
      circuits,
    ),
    mainOeuvre,
    tresorerie: tresorerieDepuisScenario(resultats.scenarios.realiste),
    redaction: {
      contexteEtJustification: "La demande locale en oignon dépasse l'offre en saison sèche.",
      objectif: "Produire et vendre 12 tonnes d'oignon et 7 tonnes de tomate par an dès la deuxième année.",
      descriptionProjet: "Deux parcelles irriguées par motopompe, stockage en hangar ventilé, vente en trois circuits.",
      suretes: "Nantissement de la motopompe et du hangar.",
      risques: [
        { risque: "Baisse du prix à la récolte", probabilite: "moyenne", impact: "fort", mesure: "Stockage au hangar et contrat avec la coopérative" },
        { risque: "Panne de la motopompe", probabilite: "faible", impact: "fort", mesure: "Entretien préventif et pièces de rechange" },
        { risque: "Maladie des plants", probabilite: "moyenne", impact: "moyen", mesure: "Traitement préventif et rotation" },
      ],
      calendrier: [
        { etape: "Achat du matériel", debutMois: 0, finMois: 1 },
        { etape: "Pépinière et repiquage de l'oignon", debutMois: 1, finMois: 3 },
        { etape: "Récolte et vente de l'oignon", debutMois: 6, finMois: 8 },
        { etape: "Tomate", debutMois: 7, finMois: 11 },
      ],
      planB: "Si les prix baissent, je stocke au hangar deux mois avant de vendre.",
    },
    ...surcharge,
  };
}

export const documentsRealistes = () => ({ dossier: composerDocument("dossier", donneesRealistes()), porteur: composerDocument("porteur", donneesRealistes()) });
