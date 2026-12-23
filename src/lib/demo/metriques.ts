// Métriques de l'Accueil (METRIQUES-ET-INDICATEURS.md §3 : celles marquées D, calculables sur la démo) avec leurs feux (§6).
// Règles : tout chiffre est calculé sur les données (rien d'écrit en dur), a une origine en une phrase, et un feu
// n'existe que si une cible existe ; quand la cible n'est qu'une proposition, la mesure porte l'étiquette « Estimation ».
import {
  CALCULS,
  entrepriseActive,
  activite,
  creancesDuCycle,
  cyclesEnCours,
  depenseReelle,
  formatFcfa,
  formatNombre,
  jourRelatif,
  margePrevue,
  budgetPrevu,
  retardJours,
  revenuPrevu,
  tresorerieTotale,
  type Activite,
  type Cycle,
  type Feu,
  type OrigineChiffre,
  type Tache,
} from "./index";

/* ---------- Types ---------- */

/** Les quatre réponses du « ? » d'une métrique (§10), toujours dans cet ordre. */
export interface AideMetrique {
  quoi: string;
  dou: string;
  pourquoi: string;
  faire: string;
}

export interface Mesure {
  id: string;
  libelle: string;
  valeur: string;
  /** Une ligne de précision : « 12 morts sur 500 ». */
  detail?: string;
  /** Le repère (objectif, limite, cycle précédent). Sans repère, pas de chiffre sur l'Accueil. */
  repere?: string;
  feu?: Feu;
  /** Vrai quand le seuil du feu est une proposition non validée par un expert. */
  estimation: boolean;
  origine: OrigineChiffre;
  /** Phrase de la cause, utilisée quand le feu n'est pas vert. */
  phrase?: string;
  /** La valeur n'est pas encore saisie : on le dit, on n'invente rien. */
  aSaisir?: boolean;
  /** Ce que le bouton « Saisir » enregistre pour cette mesure. */
  saisie?: { type: TypeMesure; cycleId: string; invite: string; unite: string };
  href?: string;
  aide: AideMetrique;
}

/* ---------- Saisies simples de l'appareil (pesée, aliment donné, récolte pesée) ---------- */

export type TypeMesure = "poids_moyen_kg" | "aliment_kg" | "recolte_kg";

export interface MesureSaisie {
  id: string;
  cycleId: string;
  type: TypeMesure;
  valeur: number;
  /** Jour de la saisie, relatif à J0. */
  jour: number;
  membreId: string;
  creeLe: string;
}

let saisies: MesureSaisie[] = [];

/** Remplace les saisies lues par les mesures (appelée au rendu par DemoProvider) ; sans appel, aucune saisie. */
export function definirMesuresSaisies(l: MesureSaisie[] | null): void {
  saisies = l ?? [];
}

const duCycle = (cycleId: string, type: TypeMesure): MesureSaisie[] => saisies.filter((x) => x.cycleId === cycleId && x.type === type);

/** La dernière saisie d'un type (le poids moyen d'une pesée remplace le précédent). */
export function derniereSaisie(cycleId: string, type: TypeMesure): MesureSaisie | undefined {
  return duCycle(cycleId, type).sort((a, b) => b.creeLe.localeCompare(a.creeLe))[0];
}

/** Le cumul d'un type (aliment donné, récolte pesée : chaque saisie s'ajoute). */
export function cumulSaisies(cycleId: string, type: TypeMesure): number {
  return duCycle(cycleId, type).reduce((s, x) => s + x.valeur, 0);
}

/** Indice de consommation : jusqu'au prévu plus 5 % vert, jusqu'à plus 15 % orange, au-delà rouge ; moins de 70 % du prévu est invraisemblable (rouge). */
export function feuIndiceConsommation(reel: number, prevu: number): Feu {
  if (prevu <= 0) return "vert";
  const r = reel / prevu;
  if (r < 0.7 || r > 1.15) return "rouge";
  return r <= 1.05 ? "vert" : "orange";
}

const NBSP = " ";
const ORDRE_FEU: Record<Feu, number> = { vert: 0, orange: 1, rouge: 2 };

export function pireFeu(feux: (Feu | undefined)[]): Feu | undefined {
  let pire: Feu | undefined;
  for (const f of feux) if (f && (!pire || ORDRE_FEU[f] > ORDRE_FEU[pire])) pire = f;
  return pire;
}

/** « 2,4 % » : un chiffre après la virgule seulement s'il en faut. */
export function formatPct(n: number, decimales = 1): string {
  const r = Number(n.toFixed(decimales));
  return `${String(r).replace(".", ",")}${NBSP}%`;
}

const pluriel = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? "s" : ""}`;

/* ---------- Seuils (METRIQUES §6) : fonctions pures, testées ---------- */

/** Retard de tâche : 1 à 2 jours orange, 3 jours et plus rouge, une tâche critique rouge dès 1 jour. */
export function feuRetard(criticite: string | undefined, jours: number): Feu | undefined {
  if (jours <= 0) return undefined;
  if (criticite === "critique" || jours >= 3) return "rouge";
  return "orange";
}

/** Travail fait contre temps passé : moins de 10 points de retard vert, 10 à 25 orange, plus de 25 rouge. */
export function feuAvancement(faitPct: number, tempsPct: number): Feu {
  const retard = tempsPct - faitPct;
  if (retard <= 10) return "vert";
  if (retard <= 25) return "orange";
  return "rouge";
}

/** Mortalité cumulée : jusqu'à 70 % de la limite du plan vert, jusqu'à la limite orange, au-delà rouge. */
export function feuMortalite(pct: number, limitePct: number): Feu {
  if (limitePct <= 0) return pct > 0 ? "rouge" : "vert";
  const r = pct / limitePct;
  if (r <= 0.7) return "vert";
  if (r <= 1) return "orange";
  return "rouge";
}

/** Jours d'aliment devant toi : 7 et plus vert, 3 à 6 orange, moins de 3 rouge. */
export function feuJoursAliment(jours: number): Feu {
  if (jours >= 7) return "vert";
  if (jours >= 3) return "orange";
  return "rouge";
}

/** Coût de revient contre prix : jusqu'à 80 % du prix vert, jusqu'à 100 % orange, au-delà tu vends à perte. */
export function feuCoutRevient(ratio: number): Feu {
  if (ratio <= 0.8) return "vert";
  if (ratio <= 1) return "orange";
  return "rouge";
}

/** Marge de sécurité sur le prix : 20 % et plus vert, 10 à 20 orange, moins de 10 rouge. */
export function feuMargeSecurite(pct: number): Feu {
  if (pct >= 20) return "vert";
  if (pct >= 10) return "orange";
  return "rouge";
}

/** Taux d'encaissement : 90 % et plus vert, 60 à 90 orange, moins de 60 rouge. */
export function feuEncaissement(pct: number): Feu {
  if (pct >= 90) return "vert";
  if (pct >= 60) return "orange";
  return "rouge";
}

/** Argent pour finir les cycles : 1,2 fois et plus vert, 1,0 à 1,2 orange, moins de 1 rouge. */
export function feuArgentPourFinir(ratio: number): Feu {
  if (ratio >= 1.2) return "vert";
  if (ratio >= 1) return "orange";
  return "rouge";
}

/** Rendement de transformation contre le prévu : 95 % et plus vert, 90 à 95 orange, moins de 90 rouge. */
export function feuRendement(reel: number, prevu: number): Feu {
  const r = prevu > 0 ? reel / prevu : 1;
  if (r >= 0.95) return "vert";
  if (r >= 0.9) return "orange";
  return "rouge";
}

/** Prix de vente contre la référence : au moins référence moins 5 % vert, jusqu'à moins 15 % orange, en dessous rouge. */
export function feuPrixVente(ecartPct: number): Feu {
  if (ecartPct >= -5) return "vert";
  if (ecartPct >= -15) return "orange";
  return "rouge";
}

/** Prix payé contre la référence : jusqu'à plus 10 % vert, jusqu'à plus 25 % orange, au-delà rouge. */
export function feuPrixAchat(ecartPct: number): Feu {
  if (ecartPct <= 10) return "vert";
  if (ecartPct <= 25) return "orange";
  return "rouge";
}

/** Saisie des 7 derniers jours : 5 jours et plus vert, 3 à 4 orange, 2 et moins rouge. */
export function feuSaisie(jours: number): Feu {
  if (jours >= 5) return "vert";
  if (jours >= 3) return "orange";
  return "rouge";
}

/** Écart au prévu du cycle précédent : mieux que moins 5 % vert, jusqu'à moins 20 % orange, en dessous rouge. */
export function feuEcartPrecedent(ecartPct: number): Feu {
  if (ecartPct >= -5) return "vert";
  if (ecartPct >= -20) return "orange";
  return "rouge";
}

/** Endettement : jusqu'à 30 % vert, jusqu'à 40 % orange, au-delà rouge (convention de prudence, à remplacer par la règle du financeur). */
export function feuEndettement(pct: number): Feu {
  if (pct <= 30) return "vert";
  if (pct <= 40) return "orange";
  return "rouge";
}

/** Dépense contre temps : jusqu'à temps plus 20 points vert, au-delà orange, budget dépassé rouge. */
export function feuDepense(depensePct: number, tempsPct: number): Feu {
  if (depensePct > 100) return "rouge";
  if (depensePct > tempsPct + 20) return "orange";
  return "vert";
}

/* ---------- Production et technique ---------- */

export interface AvancementTemps {
  faites: number;
  total: number;
  faitPct: number;
  tempsPct: number;
  jourDuCycle: number;
  duree: number;
  feu: Feu;
}

/** PRO-01 : le temps passé et le travail fait, côte à côte. Une tâche critique en retard rend le feu rouge. */
export function avancementTemps(c: Cycle, jour = 0): AvancementTemps {
  const taches = c.taches ?? [];
  const faites = taches.filter((t) => t.etat === "terminee").length;
  const total = taches.length;
  const duree = Math.max(1, c.fin_prevue_jour - c.debut_jour);
  const tempsPct = Math.min(100, Math.max(0, ((jour - c.debut_jour) / duree) * 100));
  const faitPct = total > 0 ? (faites / total) * 100 : 0;
  const critique = taches.some((t) => t.criticite === "critique" && retardJours(t, jour) > 0);
  return { faites, total, faitPct, tempsPct, jourDuCycle: Math.max(0, jour - c.debut_jour), duree, feu: critique ? "rouge" : feuAvancement(faitPct, tempsPct) };
}

export interface Echeance {
  libelle: "Récolte" | "Vente" | "Livraison" | "Mission";
  jours: number;
  jour: number;
  detail?: string;
}

/** PRO-02 : le prochain grand rendez-vous du cycle (récolte, vente, livraison, mission). */
export function prochaineEcheance(c: Cycle, jour = 0): Echeance | undefined {
  const a = activite(c.activite_id);
  if (a?.type_activite === "services") {
    const m = (c.missions ?? []).filter((x) => x.statut === "planifiee" && x.jour >= jour).sort((x, y) => x.jour - y.jour)[0];
    return m ? { libelle: "Mission", jours: m.jour - jour, jour: m.jour, detail: `${m.client.replace(/\s*\((fictif|fictive)\)/, "")}, ${m.surface_ha} ha` } : undefined;
  }
  const restantes = (c.taches ?? []).filter((t) => t.etat !== "terminee" && !/réserver/i.test(t.titre));
  const recolte = restantes.filter((t) => t.categorie === "recolte").sort((x, y) => x.debut_jour - y.debut_jour)[0];
  const vente = restantes.filter((t) => t.categorie === "commercialisation").sort((x, y) => x.debut_jour - y.debut_jour)[0];
  const t = recolte ?? vente;
  if (!t) return undefined;
  const libelle: Echeance["libelle"] = recolte ? "Récolte" : a?.type_activite === "transformation" ? "Livraison" : "Vente";
  return { libelle, jours: Math.max(0, t.debut_jour - jour), jour: t.debut_jour };
}

/** OPE-02 : la tâche en retard la plus grave. */
export function pireRetard(c: Cycle, jour = 0): { tache: Tache; jours: number; feu: Feu } | undefined {
  let pire: { tache: Tache; jours: number; feu: Feu } | undefined;
  for (const t of c.taches ?? []) {
    const j = retardJours(t, jour);
    const feu = feuRetard(t.criticite, j);
    if (!feu) continue;
    if (!pire || ORDRE_FEU[feu] > ORDRE_FEU[pire.feu] || (feu === pire.feu && j > pire.jours)) pire = { tache: t, jours: j, feu };
  }
  return pire;
}

export interface Mortalite {
  morts: number;
  effectif: number;
  pct: number;
  limitePct: number;
  feu: Feu;
}

/** PRO-05 : morts depuis l'arrivée des poussins contre la limite du plan (les pertes de la ligne de revenu). */
export function mortaliteDuCycle(c: Cycle): Mortalite | undefined {
  const lot = entrepriseActive().ressources.animaux.find((l) => l.cycle_id === c.id);
  if (!lot) return undefined;
  const pct = (lot.morts_cumulees / lot.effectif_mis_en_place) * 100;
  const limitePct = (c.lignes_revenus?.[0]?.pertes ?? 0) * 100;
  return { morts: lot.morts_cumulees, effectif: lot.effectif_mis_en_place, pct, limitePct, feu: feuMortalite(pct, limitePct) };
}

/** Rendement de transformation prévu : kilos de produit fini pour 100 kg de matière (PRO-09). */
export function rendementTransformation(c: Cycle): { pct: number; produitKg: number; matiereKg: number } | undefined {
  const produit = c.lignes_revenus?.[0]?.quantite ?? 0;
  const matiere = c.lignes_charges?.find((l) => l.unite === "kg" && l.type_charge === "intrants")?.quantite ?? 0;
  return matiere > 0 ? { pct: (produit / matiere) * 100, produitKg: produit, matiereKg: matiere } : undefined;
}

/** Rendement moyen des fournées passées (historique de la démo). */
export function rendementFourneesPassees(matiereKg: number): number | undefined {
  const f = entrepriseActive().historique?.fournees_gari ?? [];
  if (f.length === 0 || matiereKg <= 0) return undefined;
  return (f.reduce((s, x) => s + x.kg_produits, 0) / f.length / matiereKg) * 100;
}

export interface Hectares {
  faits: number;
  total: number;
  pct: number;
}

/** PRO-11 : hectares faits sur hectares à faire. */
export function hectaresFaits(c: Cycle): Hectares {
  const m = c.missions ?? [];
  const total = m.reduce((s, x) => s + x.surface_ha, 0) || (c.taille?.valeur ?? 0);
  const faits = m.filter((x) => x.statut === "terminee").reduce((s, x) => s + x.surface_ha, 0);
  return { faits, total, pct: total > 0 ? (faits / total) * 100 : 0 };
}

/* ---------- Marché et vente ---------- */

export interface CoutRevient {
  /** FCFA le kg (ou l'hectare pour un service). */
  cout: number;
  unite: string;
  prixSaisi: number;
  prixReference?: number;
  ratioSaisi: number;
  ratioReference?: number;
  feu: Feu;
  feuReference?: Feu;
}

function referenceDu(c: Cycle): number | undefined {
  const l = c.lignes_revenus?.[0];
  if (!l) return undefined;
  if (l.valeur_reference !== undefined) return l.valeur_reference;
  return entrepriseActive().marche.prix_references.find((p) => p.produit.toLowerCase() === l.libelle.toLowerCase())?.prix_fcfa_kg;
}

/** MAR-02 : ce que te coûte 1 kg (1 ha pour un service), face au prix saisi et à la référence. */
export function coutRevient(c: Cycle): CoutRevient | undefined {
  const l = c.lignes_revenus?.[0];
  if (!l) return undefined;
  const net = l.quantite * (1 - (l.pertes ?? 0));
  if (net <= 0) return undefined;
  const cout = budgetPrevu(c) / net;
  const ref = l.unite === "ha" ? undefined : referenceDu(c);
  const ratioSaisi = cout / l.prix_unitaire;
  const ratioReference = ref ? cout / ref : undefined;
  return {
    cout,
    unite: l.unite === "ha" ? "ha" : "kg",
    prixSaisi: l.prix_unitaire,
    prixReference: ref,
    ratioSaisi,
    ratioReference,
    feu: feuCoutRevient(ratioSaisi),
    feuReference: ratioReference === undefined ? undefined : feuCoutRevient(ratioReference),
  };
}

/** FIN-04 : la baisse de prix que tu peux supporter avant de ne plus rien gagner (marge prévue ÷ revenus prévus). */
export function margeSecurite(c: Cycle): { pct: number; marge: number; revenus: number; feu: Feu } | undefined {
  const revenus = revenuPrevu(c);
  if (revenus <= 0) return undefined;
  const marge = margePrevue(c);
  const pct = (marge / revenus) * 100;
  return { pct, marge, revenus, feu: feuMargeSecurite(pct) };
}

export interface Encaissement {
  du: number;
  encaisse: number;
  pct: number;
  feu: Feu;
}

/** MAR-06 : ce que les clients ont payé de ce qu'ils doivent (dû = hectares faits × prix de la prestation). */
export function encaissementDuCycle(c: Cycle): Encaissement | undefined {
  const prix = c.lignes_revenus?.find((l) => l.unite === "ha")?.prix_unitaire;
  if (!prix) return undefined;
  const terminees = (c.missions ?? []).filter((m) => m.statut === "terminee");
  if (terminees.length === 0) return undefined;
  const du = terminees.reduce((s, m) => s + m.surface_ha * prix, 0);
  const encaisse = terminees.reduce((s, m) => s + m.encaisse_fcfa, 0);
  const pct = du > 0 ? (encaisse / du) * 100 : 100;
  return { du, encaisse, pct, feu: feuEncaissement(pct) };
}

/** MAR-03 : prix payé de la matière première contre la référence (le montant dépensé sur la ligne divisé par la quantité prévue). */
export function prixPayeMatiere(c: Cycle): { libelle: string; paye: number; reference: number; ecartPct: number; feu: Feu } | undefined {
  const l = c.lignes_charges?.find((x) => x.unite === "kg" && x.type_charge === "intrants");
  if (!l) return undefined;
  const depense = (c.operations ?? []).filter((o) => o.type === "depense" && o.ligne_cle === l.cle).reduce((s, o) => s + (o.montant ?? 0), 0);
  if (depense <= 0 || l.quantite <= 0) return undefined;
  const reference = entrepriseActive().marche.prix_references.find((p) => p.produit.toLowerCase().startsWith(l.libelle.toLowerCase()))?.prix_fcfa_kg ?? l.prix_unitaire;
  const paye = depense / l.quantite;
  const ecartPct = (paye / reference - 1) * 100;
  return { libelle: l.libelle, paye, reference, ecartPct, feu: feuPrixAchat(ecartPct) };
}

/** MAR-04 : commandes de la boutique qui attendent d'être livrées. `livrees` : identifiants déjà livrés sur cet appareil. */
export function commandesALivrer(livrees: string[] = []): { nombre: number; kg: number; montant: number } {
  const c = entrepriseActive().marche.boutique.commandes.filter((x) => (x.statut === "nouvelle" || x.statut === "a_livrer") && !livrees.includes(x.id));
  return { nombre: c.length, kg: c.reduce((s, x) => s + x.quantite_kg, 0), montant: c.reduce((s, x) => s + x.montant_fcfa, 0) };
}

/* ---------- Ressources ---------- */

/** Consommation moyenne d'aliment par sujet et par jour (référentiel de départ, brouillon : pas de courbe par âge). */
export const CONSOMMATION_ALIMENT_G_PAR_SUJET_JOUR = 81.67;

function kgParUnite(unite: string): number {
  const m = /(\d+(?:[.,]\d+)?)\s*kg/i.exec(unite);
  return m ? Number(m[1].replace(",", ".")) : 1;
}

/** RES-02 : combien de jours tient le stock d'aliment, au rythme de consommation des sujets en vie. */
export function joursAliment(c: Cycle): { jours: number; kg: number } | undefined {
  const lot = entrepriseActive().ressources.animaux.find((l) => l.cycle_id === c.id);
  if (!lot || lot.effectif_actuel <= 0) return undefined;
  const kg = entrepriseActive().ressources.stocks.filter((s) => s.activite_id === c.activite_id && /^aliment/i.test(s.libelle)).reduce((t, s) => t + s.quantite * kgParUnite(s.unite), 0);
  const parJour = (lot.effectif_actuel * CONSOMMATION_ALIMENT_G_PAR_SUJET_JOUR) / 1000;
  return { jours: kg / parJour, kg };
}

/** RES-01 : stocks d'une activité sous le seuil, à zéro ou à commander. */
export function stocksABasDe(activiteId: string) {
  return entrepriseActive().ressources.stocks.filter(
    (s) => s.activite_id === activiteId && ((s.seuil_alerte !== undefined && s.quantite <= s.seuil_alerte) || (s.a_commander ?? 0) > 0),
  );
}

/** RES-05 : carburant pour la prochaine mission (besoin = litres prévus ÷ hectares prévus × hectares de la mission). */
export function carburantProchaineMission(c: Cycle, jour = 0): { stock: number; besoin: number; pct: number; feu: Feu } | undefined {
  const mission = (c.missions ?? []).filter((m) => m.statut === "planifiee" && m.jour >= jour).sort((a, b) => a.jour - b.jour)[0];
  const ligne = c.lignes_charges?.find((l) => l.cle === "carburant");
  const stock = entrepriseActive().ressources.stocks.find((s) => s.activite_id === c.activite_id && /carburant/i.test(s.libelle));
  const ha = hectaresFaits(c).total;
  if (!mission || !ligne || !stock || ha <= 0) return undefined;
  const besoin = (ligne.quantite / ha) * mission.surface_ha;
  const pct = (stock.quantite / besoin) * 100;
  return { stock: stock.quantite, besoin, pct, feu: pct >= 100 ? "vert" : pct >= 70 ? "orange" : "rouge" };
}

/** RES-03 : ce qu'il manque avant la prochaine étape, avec son montant et son échéance. */
export interface BesoinAchat {
  stockId: string;
  libelle: string;
  quantite: number;
  unite: string;
  montant: number;
  /** Jours avant la tâche qui en a besoin ; absent quand aucune tâche n'est liée. */
  dansJours?: number;
  activiteId: string;
  aZero: boolean;
}

export function besoinsAchat(jour = 0): BesoinAchat[] {
  const out: BesoinAchat[] = [];
  for (const s of entrepriseActive().ressources.stocks) {
    const qte = s.a_commander ?? 0;
    if (qte <= 0 || !s.activite_id) continue;
    const c = cyclesEnCours().find((x) => x.activite_id === s.activite_id);
    const prix = c?.lignes_charges?.find((l) => l.cle === s.ligne_cle)?.prix_unitaire ?? 0;
    const tache = s.tache_liee ? c?.taches?.find((t) => t.id === s.tache_liee) : undefined;
    out.push({ stockId: s.id, libelle: s.libelle, quantite: qte, unite: s.unite, montant: qte * prix, dansJours: tache ? tache.debut_jour - jour : undefined, activiteId: s.activite_id, aZero: s.quantite <= 0 });
  }
  return out;
}

/* ---------- Finances, en soutien ---------- */

export interface ArgentPourFinir {
  disponible: number;
  reste: number;
  echeanceCredit: number;
  aDepenser: number;
  ratio: number;
  feu: Feu;
}

/** FIN-02 : l'argent disponible face à ce qui reste à dépenser sur les cycles en cours et à la prochaine échéance de crédit, sans compter les ventes. */
export function argentPourFinir(): ArgentPourFinir {
  const disponible = tresorerieTotale();
  const reste = cyclesEnCours().reduce((s, c) => s + Math.max(0, budgetPrevu(c) - depenseReelle(c)), 0);
  const echeanceCredit = entrepriseActive().finances.credits_en_cours.reduce((s, cr) => s + (CALCULS.credits[cr.id]?.mensualite ?? 0), 0);
  const aDepenser = reste + echeanceCredit;
  const ratio = aDepenser > 0 ? disponible / aDepenser : Infinity;
  return { disponible, reste, echeanceCredit, aDepenser, ratio, feu: feuArgentPourFinir(ratio) };
}

/** FIN-07 : prochaine échéance de crédit et poids du crédit sur le revenu. */
export function creditEnCours(jour = 0): { libelle: string; mensualite: number; dansJours: number; endettementPct: number; feu: Feu } | undefined {
  const cr = entrepriseActive().finances.credits_en_cours[0];
  const calcule = cr ? CALCULS.credits[cr.id] : undefined;
  if (!cr || !calcule) return undefined;
  const endettementPct = calcule.tauxEndettement * 100;
  return { libelle: cr.libelle, mensualite: calcule.mensualite, dansJours: cr.prochaine_echeance_jour - jour, endettementPct, feu: feuEndettement(endettementPct) };
}

export interface Comparaison {
  libelle: string;
  reel: number;
  prevu: number;
  ecartPct: number;
  feu: Feu;
}

/** FIN-08 : le cycle précédent face au prévu de celui-ci. Bande : survivants × poids × prix moins coûts ; campagne : récolte × prix moins coûts. */
export function comparaisonPrecedente(activiteId: string): Comparaison | undefined {
  const courant = cyclesEnCours().find((x) => x.activite_id === activiteId);
  if (!courant) return undefined;
  const prevu = Math.round(margePrevue(courant));
  if (prevu <= 0) return undefined;
  const clos = entrepriseActive().cycles.find((x) => x.activite_id === activiteId && x.statut === "cloture");
  const b = clos?.bilan;
  let reel: number | undefined;
  let libelle = "";
  if (clos && b && b.effectif_depart !== undefined && b.morts !== undefined && b.poids_moyen_vif_kg && b.prix_vente_reel_fcfa_kg) {
    const couts = ((b as { couts_reels?: { montant: number }[] }).couts_reels ?? []).reduce((s, l) => s + l.montant, 0);
    reel = Math.round((b.effectif_depart - b.morts) * b.poids_moyen_vif_kg * b.prix_vente_reel_fcfa_kg - couts);
    libelle = clos.nom;
  } else {
    const h = entrepriseActive().historique?.cycles_clos.find((x) => x.activite_id === activiteId);
    if (h) {
      reel = Math.round(h.bilan.rendement_kg * h.bilan.prix_vente_reel_fcfa_kg - h.bilan.couts_reels_fcfa);
      libelle = h.nom;
    }
  }
  if (reel === undefined) return undefined;
  const ecartPct = Math.round(((reel - prevu) / prevu) * 100);
  return { libelle, reel, prevu, ecartPct, feu: feuEcartPrecedent(ecartPct) };
}

/** FIN-09 : dépenses qui ne se rattachent à aucune ligne du budget. */
export function depensesSansLigne(): number {
  return cyclesEnCours().flatMap((c) => c.operations ?? []).filter((o) => o.type === "depense" && !o.ligne_cle).length;
}

/* ---------- Équipe et saisie ---------- */

/** OPE-03 : jours distincts où quelque chose a été noté (dépense, recette, observation, pointage) sur les 7 derniers jours, ramenés à 7 pour un cycle plus jeune. */
export function joursDeSaisie(c: Cycle, jour = 0): { jours: number; fenetre: number; surSept: number; feu: Feu } {
  const fenetre = Math.max(1, Math.min(7, jour - c.debut_jour + 1));
  const jours = new Set<number>();
  for (const o of c.operations ?? []) if (o.jour > jour - fenetre && o.jour <= jour) jours.add(o.jour);
  for (const p of entrepriseActive().temps.pointages) if (p.activite_id === c.activite_id && p.jour > jour - fenetre && p.jour <= jour) jours.add(p.jour);
  const surSept = Math.round((jours.size / fenetre) * 7);
  return { jours: jours.size, fenetre, surSept, feu: feuSaisie(surSept) };
}

/** EQU-01 : heures pointées sur 7 jours par personne. */
export function heuresParMembre(): Record<string, number> {
  const h: Record<string, number> = {};
  for (const p of entrepriseActive().temps.pointages) h[p.membre_id] = (h[p.membre_id] ?? 0) + p.heures;
  return h;
}

/** EQU-03 : tâches en retard par responsable. */
export function retardsParMembre(jour = 0): Record<string, number> {
  const r: Record<string, number> = {};
  for (const c of cyclesEnCours()) for (const t of c.taches ?? []) if (retardJours(t, jour) > 0) r[t.assigne_a] = (r[t.assigne_a] ?? 0) + 1;
  return r;
}

/* ---------- Construction des mesures (texte, origine, aide) ---------- */

const jourFr = (n: number): string => (n === 0 ? "aujourd'hui" : `dans ${pluriel(n, "jour")}`);

export function mesureAvancement(c: Cycle, jour = 0): Mesure {
  const a = avancementTemps(c, jour);
  return {
    id: "PRO-01",
    libelle: "Où tu en es",
    valeur: `${a.faites} ${a.faites > 1 ? "tâches" : "tâche"} sur ${a.total}`,
    detail: `Jour ${a.jourDuCycle} sur ${a.duree}`,
    repere: `${Math.round(a.tempsPct)}${NBSP}% du temps est passé, ${Math.round(a.faitPct)}${NBSP}% du travail est fait.`,
    feu: a.feu,
    estimation: true,
    origine: "calcule",
    phrase: a.feu === "vert" ? undefined : `Le travail avance moins vite que le calendrier : ${Math.round(a.faitPct)}${NBSP}% fait pour ${Math.round(a.tempsPct)}${NBSP}% du temps.`,
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "Le temps passé depuis le début du cycle et le nombre de tâches faites, côte à côte.",
      dou: "Le calendrier du cycle et les tâches que tu as marquées comme faites. Le seuil du feu est une estimation, pas encore validée.",
      pourquoi: "Si le travail prend du retard sur le temps, la récolte ou la vente risque d'en souffrir.",
      faire: "Ouvre le cycle et fais la tâche en retard, ou décale-la si elle ne presse pas.",
    },
  };
}

export function mesureRetard(c: Cycle, jour = 0): Mesure {
  const p = pireRetard(c, jour);
  const nb = (c.taches ?? []).filter((t) => retardJours(t, jour) > 0).length;
  return {
    id: "OPE-02",
    libelle: "En retard",
    valeur: nb === 0 ? "Aucun retard" : pluriel(nb, "tâche") + " en retard",
    detail: p ? `${p.tache.titre} : ${pluriel(p.jours, "jour")}` : undefined,
    repere: "Objectif : aucune tâche en retard.",
    feu: p?.feu ?? "vert",
    estimation: true,
    origine: "calcule",
    phrase: p ? `${p.tache.titre} : ${pluriel(p.jours, "jour")} de retard.` : undefined,
    href: p ? `/gestion/taches/${p.tache.id}` : `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "Les tâches dont la date de fin est passée et que personne n'a marquées comme faites.",
      dou: "Le calendrier du cycle et ce que tu as marqué comme fait. Les seuils (1 à 2 jours orange, 3 jours rouge) sont une estimation.",
      pourquoi: "Un retard sur une tâche importante coûte du rendement : l'an dernier, un désherbage tardif a pesé sur la tomate.",
      faire: "Ouvre la tâche, fais-la ou demande qui peut la faire aujourd'hui.",
    },
  };
}

export function mesureEcheance(c: Cycle, jour = 0): Mesure | undefined {
  const e = prochaineEcheance(c, jour);
  if (!e) return undefined;
  return {
    id: "PRO-02",
    libelle: e.libelle === "Récolte" ? "Jours avant la récolte" : e.libelle === "Mission" ? "Prochaine mission" : e.libelle === "Livraison" ? "Prochaine livraison" : "Jours avant la vente",
    valeur: `${e.libelle} ${jourFr(e.jours)}`,
    detail: e.detail,
    estimation: false,
    origine: "reference",
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "Le prochain grand rendez-vous de ton cycle : la récolte, la vente, la livraison ou la mission.",
      dou: "Le calendrier du cycle, fixé quand tu as lancé l'activité.",
      pourquoi: "L'argent arrive de là. Mieux vaut préparer les acheteurs et le transport à l'avance.",
      faire: "Ouvre le cycle pour voir ce qu'il reste à préparer.",
    },
  };
}

export function mesureMortalite(c: Cycle): Mesure | undefined {
  const m = mortaliteDuCycle(c);
  if (!m) return undefined;
  return {
    id: "PRO-05",
    libelle: "Poulets morts",
    valeur: `${m.morts} sur ${formatNombre(m.effectif)}`,
    detail: formatPct(m.pct),
    repere: `Ta limite pour cette bande : ${formatPct(m.limitePct, 0)}.`,
    feu: m.feu,
    estimation: true,
    origine: "saisie",
    phrase: m.feu === "rouge" ? `Tu as dépassé ta limite de ${formatPct(m.limitePct, 0)} de poulets morts.` : `Les poulets morts approchent ta limite de ${formatPct(m.limitePct, 0)}.`,
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: `Les poulets morts depuis l'arrivée des poussins, comptés sur ${formatNombre(m.effectif)}.`,
      dou: `Tu l'as saisi dans ton contrôle quotidien (${m.morts} morts). La limite de ${formatPct(m.limitePct, 0)} vient du plan de la bande, estimation à valider.`,
      pourquoi: "Chaque poulet mort est du revenu perdu : la bande 1 a fini à 6 %.",
      faire: "Si ça monte vite, ouvre la fiche santé ou demande à un expert.",
    },
  };
}

export function mesurePoids(c: Cycle, jour = 0): Mesure | undefined {
  if (!mortaliteDuCycle(c)) return undefined;
  const t = (c.taches ?? []).find((x) => x.etat !== "terminee" && /peser/i.test(x.titre));
  const p = derniereSaisie(c.id, "poids_moyen_kg");
  const saisie = { type: "poids_moyen_kg" as const, cycleId: c.id, invite: "Poids moyen de l'échantillon pesé, en kg", unite: "kg" };
  return {
    id: "PRO-07",
    libelle: p ? "Poids moyen" : "Poids contre la courbe",
    valeur: p ? `${String(p.valeur).replace(".", ",")}${NBSP}kg` : t ? `Pesée ${jourFr(Math.max(0, t.debut_jour - jour))}` : "Pesée à saisir",
    detail: p ? `Pesée ${jourRelatif(p.jour)}` : undefined,
    repere: "La courbe cible du poulet de chair reste à valider par un expert : pas de feu pour l'instant.",
    estimation: true,
    origine: p ? "saisie" : "estimation",
    aSaisir: !p,
    saisie,
    href: t ? `/gestion/taches/${t.id}` : `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "Le poids moyen d'un échantillon de poulets, comparé au poids attendu à cet âge.",
      dou: p ? "Le poids que tu as saisi après la pesée de l'échantillon." : "Pas encore saisi : la pesée de l'échantillon n'a pas eu lieu. Rien n'est inventé.",
      pourquoi: "Des poulets trop légers rapportent moins, même s'ils sont tous vivants.",
      faire: "Pèse un échantillon le jour prévu et note le poids moyen.",
    },
  };
}

export function mesureIndiceConsommation(c: Cycle): Mesure | undefined {
  const lot = entrepriseActive().ressources.animaux.find((l) => l.cycle_id === c.id);
  if (!lot) return undefined;
  const alimentPrevu = (c.lignes_charges ?? []).filter((l) => /^aliment/.test(l.cle)).reduce((s, l) => s + l.quantite * kgParUnite(l.unite), 0);
  const l = c.lignes_revenus?.[0];
  const kgPoulet = l ? l.quantite * (1 - (l.pertes ?? 0)) : 0;
  const prevu = kgPoulet > 0 ? alimentPrevu / kgPoulet : undefined;
  const donne = cumulSaisies(c.id, "aliment_kg");
  const poids = derniereSaisie(c.id, "poids_moyen_kg");
  const kgVif = poids ? poids.valeur * lot.effectif_actuel : 0;
  const reel = donne > 0 && kgVif > 0 ? donne / kgVif : undefined;
  const feu = reel !== undefined && prevu !== undefined ? feuIndiceConsommation(reel, prevu) : undefined;
  const fr = (n: number) => n.toFixed(1).replace(".", ",");
  return {
    id: "PRO-08",
    libelle: "Aliment pour 1 kg de poulet",
    valeur: reel !== undefined ? `${fr(reel)}${NBSP}kg` : donne > 0 ? "Pesée à saisir" : "À saisir",
    detail: prevu !== undefined ? `Prévu : ${fr(prevu)} kg${donne > 0 ? ` · ${formatNombre(donne)} kg d'aliment donnés` : ""}` : undefined,
    repere: "Vert jusqu'au prévu plus 5 %.",
    feu,
    estimation: true,
    origine: reel !== undefined ? "saisie" : "estimation",
    aSaisir: reel === undefined,
    saisie: { type: "aliment_kg", cycleId: c.id, invite: "Kilos d'aliment donnés (sacs entamés), à ajouter au total", unite: "kg" },
    phrase: feu && feu !== "vert" ? `Tes poulets mangent plus que prévu : ${fr(reel ?? 0)} kg d'aliment pour 1 kg de poulet, contre ${fr(prevu ?? 0)} prévus.` : undefined,
    aide: {
      quoi: "Les kilos d'aliment donnés pour faire 1 kg de poulet.",
      dou: reel !== undefined ? "Les kilos d'aliment que tu as notés divisés par le poids vif des poulets en vie (poids moyen saisi fois effectif)." : "Le prévu vient du plan de la bande. Le réel demande les kilos d'aliment donnés et une pesée : pas encore saisis.",
      pourquoi: "L'aliment pèse 57 % des charges de la bande.",
      faire: "Note les sacs entamés et pèse un échantillon.",
    },
  };
}

export function mesureRecolteReelle(c: Cycle): Mesure | undefined {
  const l = c.lignes_revenus?.[0];
  if (!l || l.unite !== "kg" || !c.taches?.some((t) => t.categorie === "recolte")) return undefined;
  const recolte = cumulSaisies(c.id, "recolte_kg");
  return {
    id: "PRO-04",
    libelle: "Récolte pesée",
    valeur: recolte > 0 ? `${formatNombre(recolte)} kg sur ${formatNombre(l.quantite)}` : "À saisir",
    detail: recolte > 0 ? `${Math.round((recolte / l.quantite) * 100)}${NBSP}% de ce que tu attendais` : "Pas encore de récolte pesée.",
    estimation: true,
    origine: recolte > 0 ? "saisie" : "estimation",
    aSaisir: recolte <= 0,
    saisie: { type: "recolte_kg", cycleId: c.id, invite: "Kilos récoltés et pesés, à ajouter au total", unite: "kg" },
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "Les kilos déjà récoltés et pesés, face à ce que tu attendais.",
      dou: "Les pesées que tu as saisies. Rien n'est inventé tant que tu n'as rien noté.",
      pourquoi: "La récolte réelle dit si ton plan était juste et ce que tu peux vendre.",
      faire: "Après chaque récolte, pèse et ajoute les kilos.",
    },
  };
}

export function mesureJoursAliment(c: Cycle): Mesure | undefined {
  const j = joursAliment(c);
  if (!j) return undefined;
  const jours = Math.floor(j.jours);
  const feu = feuJoursAliment(j.jours);
  return {
    id: "RES-02",
    libelle: "Jours d'aliment devant toi",
    valeur: `${jours} jour${jours > 1 ? "s" : ""}`,
    detail: `${formatNombre(j.kg)} kg en stock`,
    repere: "Vert à partir de 7 jours.",
    feu,
    estimation: true,
    origine: "estimation",
    phrase: feu === "rouge" ? `Il te reste de l'aliment pour ${pluriel(jours, "jour")} seulement.` : `Il te reste de l'aliment pour ${jours} jours seulement.`,
    href: "/gestion/ressources",
    aide: {
      quoi: "Combien de jours tiennent tes sacs d'aliment, au rythme des poulets en vie.",
      dou: `Le stock que tu as saisi divisé par ce que mangent tes poulets (${String(CONSOMMATION_ALIMENT_G_PAR_SUJET_JOUR).replace(".", ",")} g par poulet et par jour, estimation du référentiel).`,
      pourquoi: "Sans aliment, les poulets perdent du poids en quelques jours.",
      faire: "Commande l'aliment avant la fin des jours restants, en tenant compte du délai du fournisseur.",
    },
  };
}

export function mesureRendement(c: Cycle): Mesure | undefined {
  const r = rendementTransformation(c);
  if (!r) return undefined;
  const hist = rendementFourneesPassees(r.matiereKg);
  const feu = hist === undefined ? undefined : feuRendement(hist, r.pct);
  return {
    id: "PRO-09",
    libelle: "Rendement du produit fini",
    valeur: formatPct(r.pct, 0),
    detail: `${formatNombre(r.produitKg)} kg de gari pour ${formatNombre(r.matiereKg)} kg de manioc`,
    repere: hist === undefined ? undefined : `Tes 4 dernières fournées : ${formatPct(hist)}.`,
    feu,
    estimation: true,
    origine: "calcule",
    phrase: feu === "vert" ? undefined : "Tes dernières fournées rendent moins que prévu.",
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "Les kilos de produit fini que tu récupères pour 100 kg de matière.",
      dou: "Le prévu vient du plan de la fournée ; le repère, de tes quatre dernières fournées saisies.",
      pourquoi: "Chaque point de rendement perdu, c'est du manioc payé pour rien.",
      faire: "Si ça baisse, vérifie le pressage et le séchage, puis note les kilos produits à la fin de la fournée.",
    },
  };
}

export function mesureCoutRevient(c: Cycle): Mesure | undefined {
  const r = coutRevient(c);
  if (!r) return undefined;
  const parHa = r.unite === "ha";
  const aPerte = r.ratioReference !== undefined && r.ratioReference > 1;
  const feu = pireFeu([r.feu]);
  return {
    id: "MAR-02",
    libelle: parHa ? "Ce que te coûte 1 hectare" : "Ce que te coûte 1 kg",
    valeur: `${formatNombre(r.cout)}${NBSP}FCFA ${parHa ? "l'hectare" : "le kg"}`,
    detail: `${Math.round(r.ratioSaisi * 100)}${NBSP}% du prix saisi (${formatFcfa(r.prixSaisi)})`,
    repere: aPerte && r.prixReference ? `À la référence (${formatFcfa(r.prixReference)}), tu vends à perte : ${Math.round((r.ratioReference ?? 0) * 100)}${NBSP}%.` : undefined,
    feu,
    estimation: true,
    origine: "calcule",
    phrase: feu === "vert" ? undefined : aPerte && r.prixReference ? `Ton coût de revient dépasse la référence de ${formatFcfa(r.prixReference)} : à ce prix, tu vends à perte.` : "Ton coût de revient est proche de ton prix de vente.",
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: `Ce que te coûte ${parHa ? "1 hectare" : "1 kg"} produit : les charges du cycle divisées par la quantité nette.`,
      dou: "Les charges prévues du cycle (tant que les dépenses ne sont pas toutes saisies) et la quantité prévue, pertes retirées. Les prix de référence sont à valider.",
      pourquoi: "Si le coût dépasse le prix, chaque vente fait perdre de l'argent.",
      faire: "Compare avec le prix de ton marché, cherche où baisser les charges ou propose ton prix.",
    },
  };
}

export function mesureMargeSecurite(c: Cycle): Mesure | undefined {
  const m = margeSecurite(c);
  if (!m) return undefined;
  return {
    id: "FIN-04",
    libelle: "Baisse de prix que tu peux supporter",
    valeur: formatPct(m.pct),
    detail: `Tu devrais gagner ${formatFcfa(m.marge)}`,
    repere: "Vert à partir de 20 %.",
    feu: m.feu,
    estimation: true,
    origine: "calcule",
    phrase: m.feu === "vert" ? undefined : `Si ton prix baisse de ${Math.round(m.pct)}${NBSP}%, tu ne gagnes plus rien.`,
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "De combien ton prix peut baisser avant que tu ne gagnes plus rien.",
      dou: "La marge prévue divisée par les revenus prévus. Les seuils (20 % et 10 %) s'alignent sur ceux du moteur, à valider.",
      pourquoi: "Un prix qui baisse un peu peut effacer toute ta marge si elle est mince.",
      faire: "Vérifie ton prix de vente et regarde où réduire les charges.",
    },
  };
}

export function mesureHectares(c: Cycle, jour = 0): Mesure {
  const h = hectaresFaits(c);
  const temps = avancementTemps(c, jour).tempsPct;
  const feu = feuAvancement(h.pct, temps);
  return {
    id: "PRO-11",
    libelle: "Hectares faits",
    valeur: `${h.faits} ha sur ${h.total}`,
    repere: `${Math.round(temps)}${NBSP}% du temps est passé, ${Math.round(h.pct)}${NBSP}% des hectares sont faits.`,
    feu,
    estimation: true,
    origine: "saisie",
    phrase: feu === "vert" ? undefined : "Les hectares avancent moins vite que le calendrier.",
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "Les hectares de tes missions terminées, sur ceux que tu dois faire.",
      dou: "Les missions que tu as marquées comme terminées.",
      pourquoi: "C'est ce qui te rapporte : chaque hectare fait est un hectare à facturer.",
      faire: "Planifie la prochaine mission et garde du carburant pour la faire.",
    },
  };
}

export function mesureEncaissement(c: Cycle): Mesure | undefined {
  const e = encaissementDuCycle(c);
  if (!e) return undefined;
  const creances = creancesDuCycle(c);
  return {
    id: "MAR-06",
    libelle: "Ce que tes clients ont payé",
    valeur: formatPct(e.pct, 0),
    detail: `${formatFcfa(e.encaisse)} encaissés sur ${formatFcfa(e.du)} dus`,
    repere: "Vert à partir de 90 %.",
    feu: e.feu,
    estimation: true,
    origine: "saisie",
    phrase: e.feu === "vert" ? undefined : creances[0] ? `${creances[0].client} te doit ${formatFcfa(creances[0].reste)} depuis ${pluriel(creances[0].depuisJours, "jour")}.` : "Des clients n'ont pas encore tout payé.",
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "La part de ce que tes clients te doivent qui est déjà rentrée.",
      dou: "Le dû est le nombre d'hectares faits multiplié par le prix de la prestation ; l'encaissé vient de tes saisies.",
      pourquoi: "Un travail fait et pas payé est de l'argent que tu avances.",
      faire: "Relance le client et note l'encaissement dès qu'il paie.",
    },
  };
}

export function mesureProchaineMission(c: Cycle, jour = 0): Mesure | undefined {
  return mesureEcheance(c, jour);
}

export function mesureCarburant(c: Cycle, jour = 0): Mesure | undefined {
  const k = carburantProchaineMission(c, jour);
  if (!k) return undefined;
  return {
    id: "RES-05",
    libelle: "Carburant pour la prochaine mission",
    valeur: `${formatNombre(k.stock)} litres`,
    detail: `La mission en demande ${formatNombre(k.besoin)}`,
    repere: "Il faut au moins le besoin de la mission.",
    feu: k.feu,
    estimation: true,
    origine: "estimation",
    phrase: k.feu === "vert" ? undefined : `Il te manque du carburant pour ta prochaine mission : ${formatNombre(k.stock)} litres en stock, ${formatNombre(k.besoin)} nécessaires.`,
    href: "/gestion/ressources",
    aide: {
      quoi: "Le carburant en stock face à ce que demande la prochaine mission.",
      dou: "Le stock saisi, et le besoin : les litres prévus pour la saison divisés par les hectares prévus, multipliés par les hectares de la mission. Estimation.",
      pourquoi: "Sans carburant, la mission ne se fait pas et le client attend.",
      faire: "Achète du carburant avant la mission.",
    },
  };
}

export function mesureGainParHectare(c: Cycle): Mesure | undefined {
  const l = c.lignes_revenus?.find((x) => x.unite === "ha");
  if (!l || l.quantite <= 0) return undefined;
  const gain = margePrevue(c) / l.quantite;
  return {
    id: "FIN-03",
    libelle: "Gain par hectare",
    valeur: `${formatNombre(gain)}${NBSP}FCFA`,
    repere: `Tu factures ${formatFcfa(l.prix_unitaire)} l'hectare.`,
    estimation: true,
    origine: "calcule",
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "Ce qu'il te reste de chaque hectare facturé, une fois les charges payées.",
      dou: "La marge prévue de la saison divisée par les hectares prévus.",
      pourquoi: "Pour savoir si ton prix à l'hectare couvre vraiment tes frais.",
      faire: "Si le gain baisse, regarde le carburant et l'entretien du motoculteur.",
    },
  };
}

export function mesureRecolteAttendue(c: Cycle): Mesure | undefined {
  const l = c.lignes_revenus?.[0];
  if (!l) return undefined;
  const h = entrepriseActive().historique?.cycles_clos.find((x) => x.activite_id === c.activite_id);
  return {
    id: "PRO-03",
    libelle: "Récolte attendue",
    valeur: `${formatNombre(l.quantite)} ${l.unite}`,
    repere: h ? `L'an dernier : ${formatNombre(h.bilan.rendement_kg)} kg.` : "Aucun repère : première campagne.",
    estimation: true,
    origine: "reference",
    href: `/gestion/cycles/${c.id}`,
    aide: {
      quoi: "Ce que ton plan prévoit de récolter, avec la dernière campagne en repère.",
      dou: "Le plan de la campagne (valeur du référentiel, à valider) et le bilan de la campagne précédente.",
      pourquoi: "Pour savoir si ton objectif est réaliste et prévoir caisses et transport.",
      faire: "Si l'an dernier était loin du prévu, cherche ce qui a pesé : désherbage, eau, prix.",
    },
  };
}

export function mesurePrixPaye(c: Cycle): Mesure | undefined {
  const p = prixPayeMatiere(c);
  if (!p) return undefined;
  return {
    id: "MAR-03",
    libelle: `${p.libelle} payé`,
    valeur: `${formatNombre(p.paye)}${NBSP}FCFA le kg`,
    repere: `Référence : ${formatNombre(p.reference)} FCFA, soit ${p.ecartPct >= 0 ? "+" : "−"}${Math.round(Math.abs(p.ecartPct))}${NBSP}%.`,
    feu: p.feu,
    estimation: true,
    origine: "saisie",
    phrase: p.feu === "vert" ? undefined : `Tu paies le ${p.libelle.toLowerCase()} ${Math.round(p.ecartPct)}${NBSP}% au-dessus de la référence.`,
    href: "/marche/prix",
    aide: {
      quoi: "Le prix que tu as payé pour ta matière première, comparé à la référence.",
      dou: "Le montant que tu as noté pour cet achat divisé par la quantité prévue. La référence est à valider.",
      pourquoi: "Acheter trop cher la matière réduit directement ta marge.",
      faire: "Compare avec d'autres vendeurs ou propose ton prix à l'observatoire.",
    },
  };
}

export function mesureStocks(c: Cycle): Mesure {
  const bas = stocksABasDe(c.activite_id);
  const zero = bas.filter((s) => s.quantite <= 0);
  const feu: Feu = zero.length > 0 ? "rouge" : bas.length > 0 ? "orange" : "vert";
  return {
    id: "RES-01",
    libelle: "À racheter",
    valeur: bas.length === 0 ? "Rien à racheter" : pluriel(bas.length, "produit"),
    detail: bas.map((s) => s.libelle.toLowerCase()).join(", ") || undefined,
    repere: "Un stock au seuil ou en dessous est à racheter.",
    feu,
    estimation: false,
    origine: "saisie",
    phrase: feu === "vert" ? undefined : zero.length > 0 ? `${zero[0].libelle} : il n'en reste plus.` : `${bas[0].libelle} est sous le seuil.`,
    href: "/gestion/ressources",
    aide: {
      quoi: "Les produits dont le stock est au seuil d'alerte, en dessous, ou à zéro.",
      dou: "Les quantités que tu as saisies dans Ressources et le seuil fixé pour chaque produit.",
      pourquoi: "Un stock à zéro bloque le travail du jour.",
      faire: "Passe commande auprès d'un fournisseur de l'annuaire.",
    },
  };
}

/* ---------- Cartes de santé par activité (METRIQUES §7.4) ---------- */

export interface CarteSante {
  activiteId: string;
  cycleId: string;
  nom: string;
  cycleNom: string;
  niveau: Activite["niveau_accompagnement"];
  feu: Feu;
  phrase: string;
  /** Tous les indicateurs de la carte, dans l'ordre du tableau §7.4. */
  mesures: Mesure[];
  /** Le repère du cycle précédent (FIN-08), quand il existe. */
  precedent?: Comparaison;
}

function liste(m: (Mesure | undefined)[]): Mesure[] {
  return m.filter((x): x is Mesure => x !== undefined);
}

/** Les indicateurs de la carte, selon le type d'activité (§7.4). Le feu de la carte est le pire de tous ses feux. */
export function mesuresDeActivite(a: Activite, c: Cycle, jour = 0): Mesure[] {
  switch (a.type_activite) {
    case "vegetal":
      return liste([mesureEcheance(c, jour), mesureRetard(c, jour), mesureAvancement(c, jour), mesureRecolteAttendue(c), mesureRecolteReelle(c), mesureCoutRevient(c), mesureMargeSecurite(c), mesureStocks(c)]);
    case "animal":
      return liste([mesureMortalite(c), mesureJoursAliment(c), mesurePoids(c, jour), mesureIndiceConsommation(c), mesureEcheance(c, jour), mesureRetard(c, jour), mesureAvancement(c, jour), mesureCoutRevient(c), mesureMargeSecurite(c)]);
    case "transformation":
      return liste([mesureRendement(c), mesureCoutRevient(c), mesureMargeSecurite(c), mesureStocks(c), mesurePrixPaye(c), mesureRetard(c, jour), mesureAvancement(c, jour), mesureEcheance(c, jour)]);
    case "services":
      return liste([mesureHectares(c, jour), mesureProchaineMission(c, jour), mesureEncaissement(c), mesureCarburant(c, jour), mesureGainParHectare(c), mesureMargeSecurite(c), mesureRetard(c, jour), mesureAvancement(c, jour)]);
    default:
      return liste([mesureAvancement(c, jour), mesureRetard(c, jour), mesureCoutRevient(c)]);
  }
}

/** Combien d'indicateurs montrer selon le niveau d'accompagnement : Guidé un, Assisté trois, Autonome tous (DESIGN-FRONT.md §8). */
export function nbIndicateursSelonNiveau(niveau: Activite["niveau_accompagnement"], total: number): number {
  return niveau === "guide" ? 1 : niveau === "assiste" ? Math.min(3, total) : total;
}

export function santeActivite(activiteId: string, jour = 0): CarteSante | undefined {
  const a = activite(activiteId);
  const c = cyclesEnCours().find((x) => x.activite_id === activiteId);
  if (!a || !c) return undefined;
  const mesures = mesuresDeActivite(a, c, jour);
  const feu = pireFeu(mesures.map((m) => m.feu)) ?? "vert";
  // La cause la plus grave : la première mesure du pire feu qui porte une phrase.
  const cause = mesures.find((m) => m.feu === feu && m.phrase) ?? mesures.find((m) => m.feu && m.feu !== "vert" && m.phrase);
  return {
    activiteId,
    cycleId: c.id,
    nom: a.nom,
    cycleNom: c.nom,
    niveau: a.niveau_accompagnement,
    feu,
    phrase: feu === "vert" ? "Ton activité suit son plan." : (cause?.phrase ?? "Un chiffre demande ton attention."),
    mesures,
    precedent: comparaisonPrecedente(activiteId),
  };
}

export function santesPour(ids: string[], jour = 0): CarteSante[] {
  return ids.map((id) => santeActivite(id, jour)).filter((x): x is CarteSante => x !== undefined);
}

/** « 2 de tes 4 activités demandent ton attention. » : phrase d'état écrite par le système. */
export function phraseEtat(cartes: CarteSante[]): string {
  const n = cartes.filter((c) => c.feu !== "vert").length;
  if (cartes.length === 0) return "Aucune activité en cours.";
  if (n === 0) return `Tes ${cartes.length} activités vont bien.`;
  if (cartes.length === 1) return "Ton activité demande ton attention.";
  return `${n} de tes ${cartes.length} activités demande${n > 1 ? "nt" : ""} ton attention.`;
}

/* ---------- Mes produits face à la référence (MAR-01 et MAR-03) ---------- */

export interface ProduitFaceReference {
  produit: string;
  sens: "vente" | "achat";
  prix: number;
  reference: number;
  ecartPct: number;
  /** Pas de feu pour un prix de vente très au-dessus de la référence : ce n'est pas un feu vert. */
  feu?: Feu;
  phrase: string;
}

/** Les prix de l'entreprise (vendus et payés) face à la référence, en FCFA le kg. */
export function mesProduitsFaceReference(): ProduitFaceReference[] {
  const out: ProduitFaceReference[] = [];
  for (const c of cyclesEnCours()) {
    const l = c.lignes_revenus?.[0];
    if (!l || l.unite === "ha") continue;
    const ref = referenceDu(c);
    if (!ref) continue;
    const ecartPct = (l.prix_unitaire / ref - 1) * 100;
    const feu = ecartPct > 15 ? undefined : feuPrixVente(ecartPct);
    out.push({
      produit: l.libelle,
      sens: "vente",
      prix: l.prix_unitaire,
      reference: ref,
      ecartPct,
      feu,
      phrase:
        ecartPct > 15
          ? `Tu vends à ${formatFcfa(l.prix_unitaire)} le kg, bien au-dessus de la référence : vérifie que tes clients paient ce prix.`
          : feu === "vert"
            ? `Tu vends au prix de la référence ou près de lui.`
            : `Tu vends ${Math.round(Math.abs(ecartPct))}${NBSP}% sous la référence.`,
    });
    const p = prixPayeMatiere(c);
    if (p) {
      out.push({
        produit: p.libelle,
        sens: "achat",
        prix: p.paye,
        reference: p.reference,
        ecartPct: p.ecartPct,
        feu: p.feu,
        phrase: p.feu === "vert" ? "Tu paies au prix de la référence ou près de lui." : `Tu paies ${Math.round(p.ecartPct)}${NBSP}% au-dessus de la référence.`,
      });
    }
  }
  return out;
}
