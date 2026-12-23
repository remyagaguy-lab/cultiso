// État local de la démo : tout ce que l'utilisateur saisit sur son appareil (aucune écriture en base).
// Code pur et testé. Chaque saisie ajoute aussi un élément à la file de synchronisation (envoi simulé dans la démo).
import type { Activite, Attribution, Cycle, EquipeEtat, EtatTache, NiveauAccompagnement, Operation, Site, Tache } from "@/lib/demo/types";
import type { MesureSaisie } from "@/lib/demo/metriques";
import type {
  DonneesJsonbParEntite,
  EffetAutomatisation,
  ExecutionAutomatisation,
  OptionsEntreprise,
  ValeurChampJsonb,
} from "@/lib/entreprise/options";
import { OPTIONS_ENTREPRISE_DEFAUT, fusionnerOptionsEntreprise } from "@/lib/entreprise/options";
import { enfiler, estElementFile, nouvelId, type ElementFile, type TypeElement } from "./file-synchro";
import { estObjet } from "./stockage";

export const CLE_ETAT = "etat";

export interface SaisieJournal {
  id: string;
  cycleId: string;
  type: "depense" | "recette" | "observation";
  ligneCle?: string;
  libelle: string;
  montant?: number;
  membreId: string;
  creeLe: string;
  donnees?: Record<string, ValeurChampJsonb>;
}

export interface PrixLocal {
  id: string;
  produit: string;
  prixFcfaKg: number;
  referenceFcfaKg: number;
  creeLe: string;
  /** Un prix proposé n'est jamais publié tant qu'il n'est pas validé. */
  statut: "en_attente_validation";
}

export interface LancementLocal {
  id: string;
  planId: string;
  creeLe: string;
  activite: Activite;
  cycle: Cycle;
}

export interface LivraisonLocale {
  commandeId: string;
  livreeLe: string;
  recetteNotee: boolean;
}

export interface BonCommandeLocal {
  id: string;
  produitId: string;
  client: string;
  typeClient: "pro" | "particulier";
  quantiteKg: number;
  prixUnitaireFcfa: number;
  montantFcfa: number;
  mode: "commande" | "devis";
  note?: string;
  creeLe: string;
}

export interface BoutiqueEtatLocal {
  prixPersonnalises: Record<string, number>;
  masques: Record<string, boolean>;
  confirmations: string[];
  bonsCommande: BonCommandeLocal[];
}

export type StatutCommandeLocale =
  | "passee"
  | "confirmee"
  | "en_preparation"
  | "en_livraison"
  | "livree";

export interface LignePanierLocal {
  offreId: string;
  varianteId: string;
  titre: string;
  image: string;
  varianteLibelle: string;
  poidsKg: number;
  prixUnitaireFcfa: number;
  vendeurNom: string;
  quantite: number;
}

export interface ArticleCommandeAcheteurLocale {
  offreId: string;
  titre: string;
  image: string;
  varianteLibelle: string;
  quantite: number;
  sousTotalFcfa: number;
}

export type CategorieProduitLocal =
  | "legumes"
  | "cereales"
  | "transformation"
  | "elevage"
  | "fruits"
  | "intrants"
  | "machines_froid"
  | "economie_circulaire";

export type PaysUemoaLocal = "TG" | "BJ" | "CI" | "SN" | "GN";

export interface CommandeAcheteurLocale {
  id: string;
  reference: string;
  sens: "achat" | "vente";
  contrepartie: string;
  destination: string;
  modePaiement: string;
  dateLabel: string;
  creeLe: string;
  statut: StatutCommandeLocale;
  articles: ArticleCommandeAcheteurLocale[];
  sousTotalFcfa: number;
  fraisLivraisonFcfa: number;
  remiseFcfa: number;
  totalFcfa: number;
  vehicule?: string;
  livreur?: string;
  pays?: PaysUemoaLocal;
  modeLivraison?: "retrait_ferme" | "tournee_cluster" | "express_24h";
  acompteFcfa?: number;
  soldeLivraisonFcfa?: number;
  poidsAConfirmer?: boolean;
  canalFinalisation?: "mobile_money_lien" | "acompte_30" | "whatsapp_direct";
}

export interface ProduitBoutiqueLocal {
  id: string;
  libelle: string;
  categorie: CategorieProduitLocal;
  description: string;
  image: string;
  stock_kg: number;
  prix_fcfa_kg: number;
  remise_pct?: number;
  delaiLivraison: string;
  enVitrine: boolean;
  creeLe: string;
  pays?: PaysUemoaLocal;
  ville?: string;
  roleActeur?: string;
  prixHorecaFcfaKg?: number;
  prixGrosFcfaKg?: number;
  poidsVariable?: boolean;
  preventeJours?: number;
  substanceActive?: string;
  darJours?: number;
  chaineFroid?: boolean;
  consigneLibelle?: string;
  consigneFcfa?: number;
  etiquetteAntiGaspi?: boolean;
}

export interface DemandeMarcheLocale {
  id: string;
  titre: string;
  categorie: CategorieProduitLocal;
  volumeCibleKg: number;
  budgetPlafondFcfaKg?: number;
  acheteurNom: string;
  typeAcheteur: string;
  ville: string;
  pays: PaysUemoaLocal;
  delaiSouhaite: string;
  groupementEligible: boolean;
  engagementsKg: number;
  creeLe: string;
}

export interface ConfigCommunauteWhatsappLocale {
  lienChaineWhatsapp?: string;
  telephoneVendeurWhatsapp?: string;
  partenaireBiferaActif: boolean;
}

export interface AffectationLivraisonLocale {
  commandeId: string;
  vehicule: string;
  livreur: string;
  affecteeLe: string;
}

export interface DevisB2bLocal {
  id: string;
  produitLibelle: string;
  typeDemande: "devis_ponctuel" | "contrat_recurrent" | "prevision_12_semaines";
  quantiteParEcheance: number;
  unite: string;
  frequence: "ponctuel" | "hebdomadaire" | "bihebdomadaire" | "mensuel";
  prixCibleFcfa: number;
  contreOffreFcfa?: number;
  fournisseurNom: string;
  pays: "TG" | "BJ" | "CI" | "SN" | "GN";
  statut: "envoyee" | "contre_offre" | "acceptee" | "active" | "refusee";
  creeLe: string;
}

export interface ReceptionCommandeLocale {
  commandeId: string;
  otpValide: boolean;
  codeOtpSaisi?: string;
  poidsConstateKg?: number;
  temperatureC?: number;
  consignesCaissesRendues?: number;
  noteProduit?: number;
  noteLivreur?: number;
  avisCommentaire?: string;
  litigeMotif?: string;
  litigeDescription?: string;
  injecteGestion?: boolean;
  cycleGestionId?: string;
  confirmeeLe?: string;
}

export interface BoutiqueProConfigLocale {
  statutOuverture: "ouvert" | "ferme" | "en_pause";
  familleActeur: string;
  depots: string[];
  horairesRetrait: string;
  agrementF3Numero?: string;
  agrementF3Statut: "non_requis" | "en_attente" | "homologue";
  etapesOnboarding: Record<string, boolean>;
  caissesConsigneesDehors: number;
  retraitsDemandes: Array<{ id: string; montantFcfa: number; operateur: string; date: string }>;
}

export interface LivreurProfilLocal {
  enLigne: boolean;
  typeEngin: "moto_zem" | "tricycle_cargo" | "pickup" | "camion_plateau" | "betaillere" | "camion_froid";
  zones: string;
  capaciteKg: number;
  retraitsDemandes: Array<{ id: string; montantFcfa: number; date: string }>;
}

export interface ReservationStockageLocale {
  id: string;
  entrepotId: string;
  entrepotNom: string;
  quantite: number;
  unite: string;
  dureeJours: number;
  codeWarrant: string;
  totalFcfa: number;
  publieEnVente?: boolean;
  creeLe: string;
}

export interface MarketplaceEtatLocal {
  panier: LignePanierLocal[];
  favoris: string[];
  commandesAcheteur: CommandeAcheteurLocale[];
  statutsCommandes: Record<string, StatutCommandeLocale>;
  produitsAjoutes: ProduitBoutiqueLocal[];
  remises: Record<string, number>;
  enVitrine: Record<string, boolean>;
  affectationsLivraison: Record<string, AffectationLivraisonLocale>;
  adresseLivraison?: string;
  demandesAjoutees?: DemandeMarcheLocale[];
  engagementsGroupement?: Record<string, number>;
  configWhatsapp?: ConfigCommunauteWhatsappLocale;
  devisB2bAjoutes?: DevisB2bLocal[];
  receptionsConfirmees?: Record<string, ReceptionCommandeLocale>;
  boutiqueProConfig?: BoutiqueProConfigLocale;
  livreurStatuts?: Record<string, "disponible" | "acceptee" | "enlevement_confirme" | "en_transit" | "livree" | "incident">;
  livreurProfil?: LivreurProfilLocal;
  livreurIncidents?: Array<{ id: string; reference: string; note: string; date: string }>;
  stockageReservations?: ReservationStockageLocale[];
  adminValidations?: Record<string, "en_attente" | "approuve" | "rejete">;
  adminLitiges?: Record<string, "ouvert" | "libere_vendeur" | "rembourse_acheteur">;
  adminPrixStatuts?: Record<string, "en_attente_validation" | "approuve" | "rejete">;
  capacitesReservations?: Array<{
    id: string;
    type: "machine_agricole" | "drone_traitement" | "chambre_froide" | "atelier_transformation";
    titre: string;
    parcelleGps?: string;
    dateDebut: string;
    dateFin: string;
    quantite: number;
    unite: string;
    montantFcfa: number;
    statut: "demandee" | "confirmee";
    creeLe: string;
  }>;
}

export interface EtatLocal {
  niveaux: Record<string, NiveauAccompagnement>;
  /** État explicite d'une tâche, seulement quand il diffère de la démo. */
  taches: Record<string, EtatTache>;
  /** Date ou responsable changés sur cet appareil. */
  tachesModifiees?: Record<string, { debut_jour?: number; assigne_a?: string }>;
  notes: Record<string, string>;
  journal: SaisieJournal[];
  prix: PrixLocal[];
  lancements: LancementLocal[];
  livraisons: LivraisonLocale[];
  /** Réglages et commandes locales de l'espace Marché (Ma boutique). */
  boutique?: BoutiqueEtatLocal;
  /** Panier, favoris, commandes acheteur, publications et affectations de la Place de marché. */
  marketplace?: MarketplaceEtatLocal;
  /** Postes et titulaires modifiés sur cet appareil ; `null` : l'équipe de la démo d'origine. Aucune synchronisation : l'invitation réelle n'a pas encore d'interface. */
  equipe: EquipeEtat | null;
  /** Pesées, aliment donné et récoltes pesées saisis sur cet appareil (PRO-04, PRO-07, PRO-08). */
  mesures: MesureSaisie[];
  /** Réglages modulaires (Option B : Modules actifs, Champs JSONB, Automatismes). */
  options?: OptionsEntreprise;
  /** Valeurs des suivis sur mesure enregistrées par entité (`tache.id`, `operation.id`, `cycle.id`). */
  donneesJsonb?: DonneesJsonbParEntite;
  /** Sites, activités, cycles et tâches créés localement sur cette entreprise. */
  sitesAjoutes?: Site[];
  activitesAjoutees?: Activite[];
  cyclesAjoutes?: Cycle[];
  tachesAjoutees?: Record<string, Tache[]>;
  file: ElementFile[];
  derniereSynchro: string | null;
}

export const ETAT_VIDE: EtatLocal = {
  niveaux: {},
  taches: {},
  notes: {},
  journal: [],
  prix: [],
  lancements: [],
  livraisons: [],
  equipe: null,
  mesures: [],
  file: [],
  derniereSynchro: null,
};

const NIVEAUX: readonly string[] = ["guide", "assiste", "autonome"];

function recordDe(v: unknown, ok: (x: unknown) => boolean): boolean {
  return estObjet(v) && Object.values(v).every(ok);
}
function tableauDe(v: unknown, ok: (x: unknown) => boolean): boolean {
  return Array.isArray(v) && v.every(ok);
}

const STATUTS = ["actif", "en_attente", "en_pause", "brouillon"];
function estAttribution(x: unknown): x is Attribution {
  return estObjet(x) && typeof x.id === "string" && typeof x.poste === "string" && typeof x.nom === "string" && typeof x.statut === "string" && STATUTS.includes(x.statut) && Array.isArray(x.delegations);
}
function estEquipe(v: unknown): v is EquipeEtat {
  return estObjet(v) && typeof v.placesEnPlus === "number" && tableauDe(v.attributions, estAttribution);
}

export function estEtatLocal(v: unknown): v is EtatLocal {
  if (!estObjet(v)) return false;
  return (
    recordDe(v.niveaux, (x) => typeof x === "string" && NIVEAUX.includes(x)) &&
    recordDe(v.taches, (x) => x === "terminee" || x === "a_faire" || x === "en_cours") &&
    recordDe(v.notes, (x) => typeof x === "string") &&
    tableauDe(v.journal, (x) => estObjet(x) && typeof x.id === "string" && typeof x.cycleId === "string" && typeof x.libelle === "string") &&
    tableauDe(v.prix, (x) => estObjet(x) && typeof x.id === "string" && typeof x.prixFcfaKg === "number") &&
    tableauDe(v.lancements, (x) => estObjet(x) && typeof x.id === "string" && estObjet(x.cycle) && estObjet(x.activite)) &&
    tableauDe(v.livraisons, (x) => estObjet(x) && typeof x.commandeId === "string") &&
    (v.boutique === undefined || estObjet(v.boutique)) &&
    (v.marketplace === undefined || estObjet(v.marketplace)) &&
    (v.mesures === undefined || tableauDe(v.mesures, (x) => estObjet(x) && typeof x.id === "string" && typeof x.valeur === "number")) &&
    (v.equipe === undefined || v.equipe === null || estEquipe(v.equipe)) &&
    (v.options === undefined || estObjet(v.options)) &&
    (v.donneesJsonb === undefined || estObjet(v.donneesJsonb)) &&
    (v.sitesAjoutes === undefined || tableauDe(v.sitesAjoutes, (x) => estObjet(x) && typeof x.id === "string")) &&
    (v.activitesAjoutees === undefined || tableauDe(v.activitesAjoutees, (x) => estObjet(x) && typeof x.id === "string")) &&
    (v.cyclesAjoutes === undefined || tableauDe(v.cyclesAjoutes, (x) => estObjet(x) && typeof x.id === "string")) &&
    (v.tachesModifiees === undefined || estObjet(v.tachesModifiees)) &&
    (v.tachesAjoutees === undefined || estObjet(v.tachesAjoutees)) &&
    tableauDe(v.file, estElementFile) &&
    (v.derniereSynchro === null || typeof v.derniereSynchro === "string")
  );
}

/* ---------- Application sur la démo ---------- */

export interface Base {
  activites: Activite[];
  cycles: Cycle[];
  sites?: Site[];
}

function operationDe(s: SaisieJournal): Operation {
  return {
    id: s.id,
    jour: 0,
    type: s.type,
    ligne_cle: s.ligneCle,
    libelle: s.libelle,
    montant: s.montant,
    membre_id: s.membreId,
    ...(s.donnees ? { donnees: s.donnees } : {}),
  };
}

/** Les données vues par l'écran : l'entreprise active, plus le niveau, les tâches faites, les saisies, ajouts et lancements de l'appareil. */
export function appliquerEtat(base: Base, etat: EtatLocal): Base {
  const nbTachesAjoutees = etat.tachesAjoutees ? Object.keys(etat.tachesAjoutees).length : 0;
  const rien =
    Object.keys(etat.niveaux).length === 0 &&
    Object.keys(etat.taches).length === 0 &&
    etat.journal.length === 0 &&
    etat.lancements.length === 0 &&
    (etat.activitesAjoutees?.length ?? 0) === 0 &&
    (etat.cyclesAjoutes?.length ?? 0) === 0 &&
    (etat.sitesAjoutes?.length ?? 0) === 0 &&
    Object.keys(etat.tachesModifiees ?? {}).length === 0 &&
    nbTachesAjoutees === 0;
  if (rien) return base;

  const activites = [
    ...base.activites,
    ...etat.lancements.map((l) => l.activite),
    ...(etat.activitesAjoutees ?? []),
  ].map((a) => (etat.niveaux[a.id] ? { ...a, niveau_accompagnement: etat.niveaux[a.id] } : a));

  const cycles = [
    ...base.cycles,
    ...etat.lancements.map((l) => l.cycle),
    ...(etat.cyclesAjoutes ?? []),
  ].map((c) => {
    const suppl = etat.tachesAjoutees?.[c.id] ?? [];
    const baseTaches = c.taches ? [...c.taches, ...suppl] : suppl.length > 0 ? [...suppl] : undefined;
    const taches = baseTaches?.map((t) => {
      const change = etat.tachesModifiees?.[t.id];
      return etat.taches[t.id] || change ? { ...t, ...change, etat: etat.taches[t.id] ?? t.etat } : t;
    });
    const ajouts = etat.journal.filter((s) => s.cycleId === c.id).map(operationDe);
    if (!taches && ajouts.length === 0) return c;
    return { ...c, taches, operations: [...ajouts, ...(c.operations ?? [])] };
  });

  const sites = base.sites || etat.sitesAjoutes?.length ? [...(base.sites ?? []), ...(etat.sitesAjoutes ?? [])] : undefined;

  return sites ? { activites, cycles, sites } : { activites, cycles };
}

/* ---------- Modifications (retournent un nouvel état, jamais de mutation) ---------- */

function avecFile(etat: EtatLocal, type: TypeElement, id: string, libelle: string, donnees: Record<string, unknown>, creeLe: string): EtatLocal {
  return { ...etat, file: enfiler(etat.file, { id, type, creeLe, libelle, donnees }) };
}

export function definirNiveau(etat: EtatLocal, activite: Activite, niveau: NiveauAccompagnement, creeLe: string): EtatLocal {
  const niveaux = { ...etat.niveaux };
  if (niveau === activite.niveau_accompagnement && !etat.lancements.some((l) => l.activite.id === activite.id)) delete niveaux[activite.id];
  else niveaux[activite.id] = niveau;
  return avecFile({ ...etat, niveaux }, "niveau", `niveau-${activite.id}`, `Niveau d'accompagnement : ${activite.nom}`, { activite_id: activite.id, niveau }, creeLe);
}

/** `etatDemo` : l'état de la tâche dans la démo. Revenir à cet état retire la différence. */
export function definirTacheFaite(
  etat: EtatLocal,
  tacheId: string,
  titre: string,
  faite: boolean,
  etatDemo: "terminee" | "en_cours" | "a_faire",
  creeLe: string,
): EtatLocal {
  const taches = { ...etat.taches };
  const cible = faite ? "terminee" : "a_faire";
  if ((etatDemo === "terminee") === faite) delete taches[tacheId];
  else taches[tacheId] = cible;
  return avecFile({ ...etat, taches }, "tache", `tache-${tacheId}`, `${faite ? "Faite" : "À refaire"} : ${titre}`, { tache_id: tacheId, faite }, creeLe);
}

/** Change l'état, la date ou le responsable d'une tâche sur l'appareil. */
export function modifierTacheLocale(etat: EtatLocal, tache: Tache, c: { etat?: EtatTache; debut_jour?: number; assigne_a?: string }, creeLe: string): EtatLocal {
  const { etat: nouvelEtat, ...reste } = c;
  const suivant: EtatLocal = {
    ...etat,
    ...(nouvelEtat ? { taches: { ...etat.taches, [tache.id]: nouvelEtat } } : {}),
    ...(Object.keys(reste).length > 0 ? { tachesModifiees: { ...etat.tachesModifiees, [tache.id]: { ...etat.tachesModifiees?.[tache.id], ...reste } } } : {}),
  };
  return avecFile(suivant, "tache", `tache-${tache.id}`, `Tâche modifiée : ${tache.titre}`, { tache_id: tache.id, ...c }, creeLe);
}

export function definirNote(etat: EtatLocal, tacheId: string, note: string): EtatLocal {
  const notes = { ...etat.notes };
  if (note.trim() === "") delete notes[tacheId];
  else notes[tacheId] = note;
  return { ...etat, notes };
}

export function ajouterSaisie(etat: EtatLocal, saisie: SaisieJournal): EtatLocal {
  const journal = [saisie, ...etat.journal.filter((s) => s.id !== saisie.id)];
  return avecFile({ ...etat, journal }, "journal", saisie.id, saisie.libelle, { ...saisie }, saisie.creeLe);
}

export function ajouterPrix(etat: EtatLocal, prix: PrixLocal): EtatLocal {
  const liste = [prix, ...etat.prix.filter((p) => p.id !== prix.id)];
  return avecFile({ ...etat, prix: liste }, "prix", prix.id, `Prix proposé : ${prix.produit}`, { ...prix }, prix.creeLe);
}

export function ajouterLancement(etat: EtatLocal, lancement: LancementLocal): EtatLocal {
  const liste = [lancement, ...etat.lancements.filter((l) => l.id !== lancement.id)];
  return avecFile({ ...etat, lancements: liste }, "lancement", lancement.id, `Lancement : ${lancement.cycle.nom}`, { plan_id: lancement.planId, cycle_id: lancement.cycle.id }, lancement.creeLe);
}

export function marquerLivree(etat: EtatLocal, livraison: LivraisonLocale): EtatLocal {
  const liste = [livraison, ...etat.livraisons.filter((l) => l.commandeId !== livraison.commandeId)];
  return { ...etat, livraisons: liste };
}

export function boutiqueEffective(etat: EtatLocal): BoutiqueEtatLocal {
  return {
    prixPersonnalises: etat.boutique?.prixPersonnalises ?? {},
    masques: etat.boutique?.masques ?? {},
    confirmations: etat.boutique?.confirmations ?? [],
    bonsCommande: etat.boutique?.bonsCommande ?? [],
  };
}

export function definirPrixProduitLocal(
  etat: EtatLocal,
  produitId: string,
  prixFcfaKg: number | null,
  creeLe: string,
): EtatLocal {
  const b = boutiqueEffective(etat);
  const prixPersonnalises = { ...b.prixPersonnalises };
  if (prixFcfaKg === null || !Number.isFinite(prixFcfaKg) || prixFcfaKg <= 0) {
    delete prixPersonnalises[produitId];
  } else {
    prixPersonnalises[produitId] = Math.round(prixFcfaKg);
  }
  const suivant = { ...etat, boutique: { ...b, prixPersonnalises } };
  if (prixFcfaKg !== null && Number.isFinite(prixFcfaKg) && prixFcfaKg > 0) {
    return avecFile(suivant, "prix", `boutique-prix-${produitId}`, `Tarif boutique ajusté (${Math.round(prixFcfaKg)} FCFA/kg)`, { produitId, prixFcfaKg: Math.round(prixFcfaKg) }, creeLe);
  }
  return suivant;
}

export function definirVisibiliteProduitLocal(etat: EtatLocal, produitId: string, visible: boolean): EtatLocal {
  const b = boutiqueEffective(etat);
  const masques = { ...b.masques };
  if (visible) delete masques[produitId];
  else masques[produitId] = true;
  return { ...etat, boutique: { ...b, masques } };
}

export function confirmerCommandeLocale(etat: EtatLocal, commandeId: string): EtatLocal {
  const b = boutiqueEffective(etat);
  if (b.confirmations.includes(commandeId)) return etat;
  return { ...etat, boutique: { ...b, confirmations: [...b.confirmations, commandeId] } };
}

export function ajouterBonCommandeLocal(etat: EtatLocal, bon: BonCommandeLocal): EtatLocal {
  const b = boutiqueEffective(etat);
  const bonsCommande = [bon, ...b.bonsCommande.filter((x) => x.id !== bon.id)];
  return { ...etat, boutique: { ...b, bonsCommande } };
}

export function marketplaceEffective(etat: EtatLocal): MarketplaceEtatLocal {
  return {
    panier: etat.marketplace?.panier ?? [],
    favoris: etat.marketplace?.favoris ?? [],
    commandesAcheteur: etat.marketplace?.commandesAcheteur ?? [],
    statutsCommandes: etat.marketplace?.statutsCommandes ?? {},
    produitsAjoutes: etat.marketplace?.produitsAjoutes ?? [],
    remises: etat.marketplace?.remises ?? {},
    enVitrine: etat.marketplace?.enVitrine ?? {},
    affectationsLivraison: etat.marketplace?.affectationsLivraison ?? {},
    adresseLivraison: etat.marketplace?.adresseLivraison,
    demandesAjoutees: etat.marketplace?.demandesAjoutees ?? [],
    engagementsGroupement: etat.marketplace?.engagementsGroupement ?? {},
    configWhatsapp: etat.marketplace?.configWhatsapp ?? {
      lienChaineWhatsapp: "https://whatsapp.com/channel/0029VaB5rz57oQhm5fFmdi3h",
      partenaireBiferaActif: true,
    },
    devisB2bAjoutes: etat.marketplace?.devisB2bAjoutes ?? [],
    receptionsConfirmees: etat.marketplace?.receptionsConfirmees ?? {},
    boutiqueProConfig: etat.marketplace?.boutiqueProConfig ?? {
      statutOuverture: "ouvert",
      familleActeur: "B1_B2_producteur_mixte",
      depots: ["Kpalimé · Ferme principale", "Lomé · Relais Agoè"],
      horairesRetrait: "Mardi & Vendredi · 08h–17h",
      agrementF3Statut: "non_requis",
      etapesOnboarding: {
        profil: true,
        identite: true,
        depots: true,
        horaires: true,
        kyc: false,
        logistique: true,
        paiement: false,
      },
      caissesConsigneesDehors: 12,
      retraitsDemandes: [],
    },
    livreurStatuts: etat.marketplace?.livreurStatuts ?? {},
    livreurProfil: etat.marketplace?.livreurProfil ?? {
      enLigne: true,
      typeEngin: "tricycle_cargo",
      zones: "Lomé, Agoè, Kpalimé",
      capaciteKg: 350,
      retraitsDemandes: [],
    },
    livreurIncidents: etat.marketplace?.livreurIncidents ?? [],
    stockageReservations: etat.marketplace?.stockageReservations ?? [],
    adminValidations: etat.marketplace?.adminValidations ?? {},
    adminLitiges: etat.marketplace?.adminLitiges ?? {},
    adminPrixStatuts: etat.marketplace?.adminPrixStatuts ?? {},
    capacitesReservations: etat.marketplace?.capacitesReservations ?? [],
  };
}

export function ajouterDemandeMarcheLocal(
  etat: EtatLocal,
  demande: DemandeMarcheLocale,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const demandesAjoutees = [
    demande,
    ...(m.demandesAjoutees ?? []).filter((d) => d.id !== demande.id),
  ];
  return { ...etat, marketplace: { ...m, demandesAjoutees } };
}

export function contribuerGroupementDemandeLocal(
  etat: EtatLocal,
  demandeId: string,
  quantiteKg: number,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const precedent = m.engagementsGroupement?.[demandeId] ?? 0;
  const ajout = Math.max(0, Math.round(Number.isFinite(quantiteKg) ? quantiteKg : 0));
  const engagementsGroupement = {
    ...(m.engagementsGroupement ?? {}),
    [demandeId]: precedent + ajout,
  };
  return { ...etat, marketplace: { ...m, engagementsGroupement } };
}

export function majConfigCommunauteWhatsappLocal(
  etat: EtatLocal,
  config: Partial<ConfigCommunauteWhatsappLocale>,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const courante = m.configWhatsapp ?? {
    lienChaineWhatsapp: "https://whatsapp.com/channel/0029VaB5rz57oQhm5fFmdi3h",
    partenaireBiferaActif: true,
  };
  return {
    ...etat,
    marketplace: {
      ...m,
      configWhatsapp: { ...courante, ...config },
    },
  };
}

export function ajouterAuPanierLocal(etat: EtatLocal, ligne: LignePanierLocal): EtatLocal {
  const m = marketplaceEffective(etat);
  const existante = m.panier.find(
    (x) => x.offreId === ligne.offreId && x.varianteId === ligne.varianteId,
  );
  const panier = existante
    ? m.panier.map((x) =>
        x.offreId === ligne.offreId && x.varianteId === ligne.varianteId
          ? { ...x, quantite: Math.max(1, x.quantite + ligne.quantite) }
          : x,
      )
    : [...m.panier, { ...ligne, quantite: Math.max(1, ligne.quantite) }];
  return { ...etat, marketplace: { ...m, panier } };
}

export function modifierQtePanierLocal(
  etat: EtatLocal,
  offreId: string,
  varianteId: string,
  quantite: number,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const panier =
    quantite <= 0
      ? m.panier.filter((x) => !(x.offreId === offreId && x.varianteId === varianteId))
      : m.panier.map((x) =>
          x.offreId === offreId && x.varianteId === varianteId ? { ...x, quantite } : x,
        );
  return { ...etat, marketplace: { ...m, panier } };
}

export function viderPanierLocal(etat: EtatLocal): EtatLocal {
  const m = marketplaceEffective(etat);
  return { ...etat, marketplace: { ...m, panier: [] } };
}

export function basculerFavoriLocal(etat: EtatLocal, offreId: string): EtatLocal {
  const m = marketplaceEffective(etat);
  const present = m.favoris.includes(offreId);
  const favoris = present
    ? m.favoris.filter((id) => id !== offreId)
    : [offreId, ...m.favoris];
  return { ...etat, marketplace: { ...m, favoris } };
}

export function passerCommandeAcheteurLocal(
  etat: EtatLocal,
  commande: CommandeAcheteurLocale,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const commandesAcheteur = [commande, ...m.commandesAcheteur.filter((c) => c.id !== commande.id)];
  return {
    ...etat,
    marketplace: {
      ...m,
      panier: [],
      commandesAcheteur,
      adresseLivraison: commande.destination,
    },
  };
}

export function avancerStatutCommandeLocale(
  etat: EtatLocal,
  commandeId: string,
  statut: StatutCommandeLocale,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const statutsCommandes = { ...m.statutsCommandes, [commandeId]: statut };
  const commandesAcheteur = m.commandesAcheteur.map((c) =>
    c.id === commandeId ? { ...c, statut } : c,
  );
  return {
    ...etat,
    marketplace: { ...m, statutsCommandes, commandesAcheteur },
  };
}

export function ajouterDevisB2bLocal(etat: EtatLocal, devis: DevisB2bLocal): EtatLocal {
  const m = marketplaceEffective(etat);
  const devisB2bAjoutes = [devis, ...(m.devisB2bAjoutes ?? []).filter((d) => d.id !== devis.id)];
  return { ...etat, marketplace: { ...m, devisB2bAjoutes } };
}

export function majStatutDevisB2bLocal(
  etat: EtatLocal,
  devisId: string,
  statut: DevisB2bLocal["statut"],
  contreOffreFcfa?: number,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const devisB2bAjoutes = (m.devisB2bAjoutes ?? []).map((d) =>
    d.id === devisId
      ? { ...d, statut, ...(contreOffreFcfa !== undefined ? { contreOffreFcfa } : {}) }
      : d,
  );
  return { ...etat, marketplace: { ...m, devisB2bAjoutes } };
}

export function enregistrerReceptionCommandeLocal(
  etat: EtatLocal,
  commandeId: string,
  patch: Partial<ReceptionCommandeLocale>,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const courante = m.receptionsConfirmees?.[commandeId] ?? {
    commandeId,
    otpValide: false,
  };
  const suivant = { ...courante, ...patch, commandeId };
  return {
    ...etat,
    marketplace: {
      ...m,
      receptionsConfirmees: {
        ...(m.receptionsConfirmees ?? {}),
        [commandeId]: suivant,
      },
    },
  };
}

export function majBoutiqueProConfigLocal(
  etat: EtatLocal,
  patch: Partial<BoutiqueProConfigLocale>,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const courante = m.boutiqueProConfig!;
  return {
    ...etat,
    marketplace: {
      ...m,
      boutiqueProConfig: { ...courante, ...patch },
    },
  };
}

export function majCourseLivreurLocal(
  etat: EtatLocal,
  courseId: string,
  statut: "disponible" | "acceptee" | "enlevement_confirme" | "en_transit" | "livree" | "incident",
  incidentOpt?: { reference: string; note: string },
): EtatLocal {
  const m = marketplaceEffective(etat);
  const livreurStatuts = { ...(m.livreurStatuts ?? {}), [courseId]: statut };
  const livreurIncidents =
    incidentOpt && statut === "incident"
      ? [
          {
            id: `inc-${Date.now().toString(36)}`,
            reference: incidentOpt.reference,
            note: incidentOpt.note,
            date: new Date().toLocaleDateString("fr-FR"),
          },
          ...(m.livreurIncidents ?? []),
        ]
      : m.livreurIncidents ?? [];
  return { ...etat, marketplace: { ...m, livreurStatuts, livreurIncidents } };
}

export function majProfilLivreurLocal(
  etat: EtatLocal,
  patch: Partial<LivreurProfilLocal>,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const courant = m.livreurProfil!;
  return {
    ...etat,
    marketplace: { ...m, livreurProfil: { ...courant, ...patch } },
  };
}

export function ajouterReservationStockageLocal(
  etat: EtatLocal,
  res: ReservationStockageLocale,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const stockageReservations = [res, ...(m.stockageReservations ?? [])];
  return { ...etat, marketplace: { ...m, stockageReservations } };
}

export function publierLotStockeEnBoutiqueLocal(
  etat: EtatLocal,
  reservationId: string,
  produit: ProduitBoutiqueLocal,
): EtatLocal {
  const avecProduit = publierProduitBoutiqueLocal(etat, produit);
  const m = marketplaceEffective(avecProduit);
  const stockageReservations = (m.stockageReservations ?? []).map((r) =>
    r.id === reservationId ? { ...r, publieEnVente: true } : r,
  );
  return { ...avecProduit, marketplace: { ...m, stockageReservations } };
}

export function majDecisionAdminLocal(
  etat: EtatLocal,
  params: {
    validationId?: string;
    decisionValidation?: "en_attente" | "approuve" | "rejete";
    synchroniserBoutiqueF3?: boolean;
    litigeId?: string;
    decisionLitige?: "ouvert" | "libere_vendeur" | "rembourse_acheteur";
    prixId?: string;
    decisionPrix?: "en_attente_validation" | "approuve" | "rejete";
  },
): EtatLocal {
  const m = marketplaceEffective(etat);
  const adminValidations = params.validationId && params.decisionValidation
    ? { ...(m.adminValidations ?? {}), [params.validationId]: params.decisionValidation }
    : m.adminValidations ?? {};
  const adminLitiges = params.litigeId && params.decisionLitige
    ? { ...(m.adminLitiges ?? {}), [params.litigeId]: params.decisionLitige }
    : m.adminLitiges ?? {};
  const adminPrixStatuts = params.prixId && params.decisionPrix
    ? { ...(m.adminPrixStatuts ?? {}), [params.prixId]: params.decisionPrix }
    : m.adminPrixStatuts ?? {};

  let boutiqueProConfig = m.boutiqueProConfig!;
  if (params.synchroniserBoutiqueF3 && params.decisionValidation === "approuve") {
    boutiqueProConfig = {
      ...boutiqueProConfig,
      agrementF3Statut: "homologue",
      etapesOnboarding: { ...boutiqueProConfig.etapesOnboarding, kyc: true },
    };
  }

  return {
    ...etat,
    marketplace: { ...m, adminValidations, adminLitiges, adminPrixStatuts, boutiqueProConfig },
  };
}

export function ajouterReservationCapaciteLocal(
  etat: EtatLocal,
  res: NonNullable<MarketplaceEtatLocal["capacitesReservations"]>[number],
): EtatLocal {
  const m = marketplaceEffective(etat);
  const capacitesReservations = [res, ...(m.capacitesReservations ?? [])];
  return { ...etat, marketplace: { ...m, capacitesReservations } };
}

export function injecterReceptionDansGestionLocal(
  etat: EtatLocal,
  params: {
    commandeId: string;
    cycleId: string;
    libelle: string;
    montantFcfa: number;
    sens: "achat" | "vente";
    membreId: string;
    creeLe: string;
  },
): EtatLocal {
  const deja = etat.marketplace?.receptionsConfirmees?.[params.commandeId]?.injecteGestion;
  if (deja) return etat;

  const avecOp = ajouterSaisie(etat, {
    id: nouvelId("marche-gest"),
    cycleId: params.cycleId,
    type: params.sens === "achat" ? "depense" : "recette",
    libelle: params.libelle,
    montant: Math.max(0, Math.round(params.montantFcfa)),
    membreId: params.membreId,
    creeLe: params.creeLe,
    donnees: { source: "marche_reception", commande_id: params.commandeId },
  });

  return enregistrerReceptionCommandeLocal(avecOp, params.commandeId, {
    injecteGestion: true,
    cycleGestionId: params.cycleId,
  });
}

export function publierProduitBoutiqueLocal(
  etat: EtatLocal,
  produit: ProduitBoutiqueLocal,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const produitsAjoutes = [
    produit,
    ...m.produitsAjoutes.filter((p) => p.id !== produit.id),
  ];
  return {
    ...etat,
    marketplace: {
      ...m,
      produitsAjoutes,
      enVitrine: { ...m.enVitrine, [produit.id]: produit.enVitrine },
    },
  };
}

export function definirRemiseProduitLocal(
  etat: EtatLocal,
  produitId: string,
  remisePct: number | null,
): EtatLocal {
  const m = marketplaceEffective(etat);
  const remises = { ...m.remises };
  if (remisePct === null || !Number.isFinite(remisePct) || remisePct <= 0) {
    delete remises[produitId];
  } else {
    remises[produitId] = Math.min(80, Math.round(remisePct));
  }
  return { ...etat, marketplace: { ...m, remises } };
}

export function definirEnVitrineProduitLocal(
  etat: EtatLocal,
  produitId: string,
  enVitrine: boolean,
): EtatLocal {
  const m = marketplaceEffective(etat);
  return {
    ...etat,
    marketplace: {
      ...m,
      enVitrine: { ...m.enVitrine, [produitId]: enVitrine },
    },
  };
}

export function affecterLivraisonLocale(
  etat: EtatLocal,
  affectation: AffectationLivraisonLocale,
): EtatLocal {
  const m = marketplaceEffective(etat);
  return {
    ...etat,
    marketplace: {
      ...m,
      affectationsLivraison: {
        ...m.affectationsLivraison,
        [affectation.commandeId]: affectation,
      },
    },
  };
}

export function ajouterMesure(etat: EtatLocal, m: MesureSaisie): EtatLocal {
  return avecFile({ ...etat, mesures: [m, ...etat.mesures.filter((x) => x.id !== m.id)] }, "mesure", m.id, `Mesure : ${m.type} ${m.valeur}`, { ...m }, m.creeLe);
}

export function definirEquipe(etat: EtatLocal, equipe: EquipeEtat | null): EtatLocal {
  return { ...etat, equipe };
}

/** Retire de la file les éléments envoyés ; ceux ajoutés pendant l'envoi restent. */
export function retirerEnvoyes(etat: EtatLocal, envoyes: readonly ElementFile[], quand: string): EtatLocal {
  const ids = new Set(envoyes.map((e) => e.id));
  // Un élément renvoyé sous le même id pendant l'envoi (plus récent) reste en file.
  const file = etat.file.filter((e) => !ids.has(e.id) || !envoyes.some((x) => x.id === e.id && x.creeLe === e.creeLe && JSON.stringify(x.donnees) === JSON.stringify(e.donnees)));
  return { ...etat, file, derniereSynchro: envoyes.length > 0 ? quand : etat.derniereSynchro };
}

/* ---------- Option B : Modules actifs, Automatismes, Champs JSONB & Ajouts d'exploitation ---------- */

export function optionsEffectivesDe(etat: EtatLocal, fallback?: OptionsEntreprise): OptionsEntreprise {
  return etat.options ? fusionnerOptionsEntreprise(etat.options) : (fallback ?? OPTIONS_ENTREPRISE_DEFAUT);
}

export function definirOptionsEntreprise(etat: EtatLocal, options: OptionsEntreprise, creeLe: string): EtatLocal {
  return avecFile({ ...etat, options }, "niveau", "options-entreprise", "Réglages modulaires de l'entreprise", { modules: options.modules }, creeLe);
}

export function definirValeurChampJsonb(
  etat: EtatLocal,
  entiteId: string,
  champId: string,
  valeur: ValeurChampJsonb | null,
): EtatLocal {
  const precedent = etat.donneesJsonb ?? {};
  const entite = { ...(precedent[entiteId] ?? {}) };
  if (valeur === null || valeur === "") delete entite[champId];
  else entite[champId] = valeur;
  const suivant = { ...precedent };
  if (Object.keys(entite).length === 0) delete suivant[entiteId];
  else suivant[entiteId] = entite;
  return { ...etat, donneesJsonb: suivant };
}

export function enregistrerExecutionAutomatisation(
  etat: EtatLocal,
  execution: ExecutionAutomatisation,
  optionsCourantes?: OptionsEntreprise,
): EtatLocal {
  const opts = optionsEffectivesDe(etat, optionsCourantes);
  const automatismes = opts.automatismes.map((r) =>
    r.id === execution.regleId ? { ...r, executionsCount: r.executionsCount + 1 } : r,
  );
  const historiqueAuto = [execution, ...opts.historiqueAuto].slice(0, 30);
  return { ...etat, options: { ...opts, automatismes, historiqueAuto } };
}

export function ajouterCycleLocal(etat: EtatLocal, cycle: Cycle, creeLe: string): EtatLocal {
  const cyclesAjoutes = [cycle, ...(etat.cyclesAjoutes ?? []).filter((c) => c.id !== cycle.id)];
  return avecFile({ ...etat, cyclesAjoutes }, "lancement", `cycle-${cycle.id}`, `Nouveau cycle : ${cycle.nom}`, { cycle_id: cycle.id }, creeLe);
}

export function ajouterActiviteLocale(
  etat: EtatLocal,
  activite: Activite,
  cycle: Cycle | undefined,
  siteOpt: Site | undefined,
  creeLe: string,
): EtatLocal {
  const activitesAjoutees = [activite, ...(etat.activitesAjoutees ?? []).filter((a) => a.id !== activite.id)];
  const cyclesAjoutes = cycle
    ? [cycle, ...(etat.cyclesAjoutes ?? []).filter((c) => c.id !== cycle.id)]
    : etat.cyclesAjoutes;
  const sitesAjoutes = siteOpt
    ? [siteOpt, ...(etat.sitesAjoutes ?? []).filter((s) => s.id !== siteOpt.id)]
    : etat.sitesAjoutes;
  return avecFile(
    { ...etat, activitesAjoutees, cyclesAjoutes, sitesAjoutes },
    "lancement",
    `act-${activite.id}`,
    `Nouvelle activité : ${activite.nom}`,
    { activite_id: activite.id },
    creeLe,
  );
}

export function ajouterTacheCycleLocal(
  etat: EtatLocal,
  cycleId: string,
  tache: Tache,
  creeLe: string,
): EtatLocal {
  const precedent = etat.tachesAjoutees ?? {};
  const liste = [...(precedent[cycleId] ?? []).filter((t) => t.id !== tache.id), tache];
  return avecFile(
    { ...etat, tachesAjoutees: { ...precedent, [cycleId]: liste } },
    "tache",
    `tache-${tache.id}`,
    `Tâche ajoutée : ${tache.titre}`,
    { cycle_id: cycleId, tache_id: tache.id },
    creeLe,
  );
}

/**
 * Bascule l'état d'une tâche et exécute en une transaction les automatismes associés (`creer_tache`, `note_cycle`, journal d'exécution).
 */
export function appliquerTacheFaiteAvecAutomatismes(
  etat: EtatLocal,
  params: {
    tache: Tache;
    cycle?: Cycle | null;
    faite: boolean;
    etatDemo: "terminee" | "en_cours" | "a_faire";
    membreId: string;
    maintenant: string;
    effets: EffetAutomatisation[];
    optionsCourantes?: OptionsEntreprise;
  },
): EtatLocal {
  let suivant = definirTacheFaite(
    etat,
    params.tache.id,
    params.tache.titre,
    params.faite,
    params.etatDemo,
    params.maintenant,
  );
  for (const eff of params.effets) {
    suivant = enregistrerExecutionAutomatisation(
      suivant,
      {
        id: nouvelId("auto-exec"),
        regleId: eff.regle.id,
        regleNom: eff.regle.nom,
        resume: eff.resume,
        cibleId: params.tache.id,
        creeLe: params.maintenant,
      },
      params.optionsCourantes,
    );
    if (eff.action === "creer_tache" && params.cycle) {
      suivant = ajouterTacheCycleLocal(
        suivant,
        params.cycle.id,
        {
          id: nouvelId("t-auto"),
          ordre: (params.cycle.taches?.length ?? 0) + 1,
          titre: eff.parametre?.trim() || `Suivi : ${params.tache.titre}`,
          categorie: params.tache.categorie,
          debut_jour: Math.max(0, params.tache.debut_jour + 1),
          duree_jours: 1,
          etat: "a_faire",
          assigne_a: params.tache.assigne_a,
        },
        params.maintenant,
      );
    } else if (eff.action === "note_cycle" && params.cycle) {
      suivant = ajouterSaisie(suivant, {
        id: nouvelId("saisie-auto"),
        cycleId: params.cycle.id,
        type: "observation",
        libelle: eff.parametre?.trim() || `Automatisme : « ${params.tache.titre} » terminée.`,
        membreId: params.membreId,
        creeLe: params.maintenant,
      });
    }
  }
  return suivant;
}
