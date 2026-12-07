// Service du plan persistant de Cultiplan : générer un plan depuis une exploitation, le lire, corriger ses lignes,
// changer ses hypothèses, le recalculer, le dupliquer (« Et si ? »).
// Toujours appelé avec le client Supabase de l'utilisateur (son jeton) : les droits de la base s'appliquent.
// Les résultats sont TOUJOURS ceux du moteur (src/moteurs/), recalculés après chaque changement, jamais saisis.
import { z } from "zod";
import { lireExploitation, type ClientBase } from "@/core/exploitation";
import { nouvelleVersion, versionDeTravail } from "@/core/exploitation/dossier";
import { ErreurMoteur, genererBudget, VERSION_MOTEURS, type EntreeBudget, type ResultatFinance } from "@/moteurs";
import { calculerAvecFinancement, type ResultatPlan } from "./calcul-plan";
import { schemaFinancementDetaille } from "./financement-demande";
import { resoudreBaremes } from "./baremes-plan";
import { schemaMontee, type Montee } from "@/moteurs/calendrier";
import { schemaCredit } from "@/moteurs/credit";
import { HORIZON_PAR_DEFAUT, schemaEcartsScenarios, schemaFinance, TAUX_ACTUALISATION_PAR_DEFAUT, type EntreeFinance, type LigneCharge, type LigneRevenu } from "@/moteurs/finance";
import { preparerBudget } from "@/referentiel";
import type { Database, Json } from "@/types/supabase";
import { erreurBase, ErreurPlan } from "./erreurs";
import { CHAMPS_HYPOTHESES, depuisRangees, ecrireHypotheses } from "./hypotheses-base";
import {
  appliquerCorrection,
  depuisBudget,
  depuisSaisie,
  verifier,
  versJson,
  versLigne,
  versMoteur,
  type Auteur,
  type CibleLigne,
  type CorrectionLigne,
  type LignePlan,
  type NouvelleLigne,
} from "./lignes";
import { appliquerCalendrier, lireCalendrierReferentiel } from "./calendrier";
import { deduireDuProfil, lireProfil } from "./profil";
import { lierIntrantsAuxItineraires } from "./intrants-itineraire";
import { lireSeuilsControles } from "@/referentiel/controles";
import { injecterPrix, lireRelevesRecents, produitsDesignes } from "./prix";

export const STATUTS_PLAN = ["brouillon", "lance", "archive"] as const;
export type StatutPlan = (typeof STATUTS_PLAN)[number];

const champsHypotheses = {
  horizonAnnees: z.number().int().min(1, "au moins 1 an").max(10, "au plus 10 ans"),
  // Horizon libre (M17) : si l'un est renseigné, il l'emporte sur `horizonAnnees` (les mois d'abord, puis les cycles). null = non utilisé.
  horizonMois: z.number().int().min(1, "au moins 1 mois").max(120, "au plus 120 mois").nullable(),
  horizonCycles: z.number().positive().max(120).nullable(),
  // Montée en production par atelier (M2, R4) : lue du référentiel à la génération, corrigeable ensuite.
  montee: z.array(schemaMontee),
  tauxActualisation: z.number().min(0).max(1),
  hausseCharges: z.number().min(-0.5).max(1),
  haussePrix: z.number().min(-0.5).max(1),
  // Ménage (M3) : null = coût de vie non renseigné, le revenu du ménage n'est alors pas évalué.
  prelevementsAnnuels: z.number().min(0, "le coût de vie ne peut pas être négatif").nullable(),
  revenusExterieursAnnuels: z.number().min(0),
  salairesAnnuels: z.number().min(0),
  impotsAnnuels: z.number().min(0),
  // Sensibilité (M5) : écarts de prix et de charges des scénarios pessimiste et optimiste, baisse du test du prix bas (null = automatique).
  ecartsScenarios: schemaEcartsScenarios,
  baissePrixBas: z.number().min(-0.9).max(0).nullable(),
};
export const schemaHypotheses = z.object({
  horizonAnnees: champsHypotheses.horizonAnnees.default(HORIZON_PAR_DEFAUT),
  horizonMois: champsHypotheses.horizonMois.default(null),
  horizonCycles: champsHypotheses.horizonCycles.default(null),
  montee: champsHypotheses.montee.default([]),
  tauxActualisation: champsHypotheses.tauxActualisation.default(TAUX_ACTUALISATION_PAR_DEFAUT),
  hausseCharges: champsHypotheses.hausseCharges.default(0),
  haussePrix: champsHypotheses.haussePrix.default(0),
  prelevementsAnnuels: champsHypotheses.prelevementsAnnuels.default(null),
  revenusExterieursAnnuels: champsHypotheses.revenusExterieursAnnuels.default(0),
  salairesAnnuels: champsHypotheses.salairesAnnuels.default(0),
  impotsAnnuels: champsHypotheses.impotsAnnuels.default(0),
  ecartsScenarios: champsHypotheses.ecartsScenarios.prefault({}),
  baissePrixBas: champsHypotheses.baissePrixBas.default(null),
});
export type Hypotheses = z.output<typeof schemaHypotheses>;

const champsFinancement = {
  apport: z.number().min(0, "l'apport ne peut pas être négatif"),
  /** Entrée du moteur de crédit ; null = pas de crédit. */
  credit: schemaCredit.nullable(),
  /** Mois où le crédit est tiré (0 = démarrage ; M1). */
  moisTirageCredit: z.number().int().min(0).max(120),
  /** Règle du financeur visé (R11) pour les contrôles M4, par exemple { nom: "ANPGF", apportMinimum: 0.2 } ; null = aucune. */
  regleFinanceur: schemaFinance.shape.regleFinanceur.unwrap().nullable(),
  /** Financement détaillé (M6) : prêts datés, crédit de campagne, chaîne de valeur, subventions, apport en nature, taxe. Quand il existe, il remplace `apport` et `credit` dans la grille (moteur 2.1.0). null = financement simple. */
  detaille: schemaFinancementDetaille.nullable(),
};
export const schemaFinancement = z.object({
  apport: champsFinancement.apport.default(0),
  credit: champsFinancement.credit.default(null),
  moisTirageCredit: champsFinancement.moisTirageCredit.default(0),
  regleFinanceur: champsFinancement.regleFinanceur.default(null),
  detaille: champsFinancement.detaille.optional(),
});
export type Financement = z.output<typeof schemaFinancement>;

// Changements partiels : SANS valeur par défaut, pour qu'un champ absent garde sa valeur enregistrée.
const hypothesesPartielles = z.object(champsHypotheses).partial().strict();
const financementPartiel = z.object(champsFinancement).partial().strict();

export const schemaGeneration = z.object({
  titre: z.string().trim().min(2).max(120).optional(),
  hypotheses: hypothesesPartielles.optional(),
  financement: financementPartiel.optional(),
});

export const schemaModificationPlan = z
  .object({
    titre: z.string().trim().min(2).max(120),
    statut: z.enum(STATUTS_PLAN),
    hypotheses: hypothesesPartielles,
    financement: financementPartiel,
  })
  .partial()
  .strict()
  .refine((m) => Object.keys(m).length > 0, { message: "aucune modification fournie" });

export interface InfosGeneration {
  /** Ateliers dont la spéculation n'a aucun modèle dans le référentiel. */
  ateliersSansModele: string[];
  /** Prix du marché qui ont remplacé une référence. */
  prixMarche: { produit: string; prix: number; source: string; date: string }[];
  /** Origine des valeurs reprises du profil du porteur (coût de vie, revenus extérieurs, apport). */
  origineProfil?: string[];
  /** Calendrier et profil pluriannuel du référentiel (R1, R4) : ce qui a été appliqué, ce qui manque, les variantes à choisir. */
  calendrier?: { notes: string[]; aChoisir: { speculationCode: string; type: "itineraire" | "profil"; variantes: string[] }[] };
}

export interface ResumePlan {
  id: string;
  exploitationId: string;
  titre: string;
  version: number;
  varianteDe: string | null;
  statut: StatutPlan;
  versionMoteur: string | null;
  /** Vrai si le plan a été calculé par une version majeure des moteurs plus ancienne que l'actuelle (ou jamais calculé) : ses chiffres sont à recalculer (brouillon) ou à lire avec prudence (figé). */
  moteurObsolete: boolean;
  calculeLe: string | null;
  majLe: string;
}

export interface Plan extends ResumePlan {
  hypotheses: Hypotheses;
  financement: Financement;
  resultats: ResultatPlan | null;
  generation: InfosGeneration;
  lignes: LignePlan[];
}

export interface OptionsService {
  /** Date du jour (pour l'ancienneté des prix) ; injectable dans les tests. */
  aujourdhui?: Date;
}

// Un « plan » de l'API est une version du dossier de simulation (plan.versions) dont le budget a été généré.
type RangeePlan = Database["plan"]["Tables"]["versions"]["Row"];

const majeure = (version: string) => Number.parseInt(version.split(".")[0], 10);
/** Un plan est obsolète si sa version majeure des moteurs est plus ancienne que l'actuelle ; sans version enregistrée, il n'a jamais été calculé. */
export const moteurObsolete = (version: string | null): boolean => version !== null && majeure(version) < majeure(VERSION_MOTEURS);

const COLONNES_RESUME = "id, entreprise_id, projet_id, revision, variante_de, libelle, statut, version_moteur, calcule_le, maj_le";

type RangeeResume = Pick<RangeePlan, "id" | "entreprise_id" | "revision" | "variante_de" | "libelle" | "statut" | "version_moteur" | "calcule_le" | "maj_le">;

const versResume = (p: RangeeResume): ResumePlan => ({
  id: p.id,
  exploitationId: p.entreprise_id,
  titre: p.libelle ?? "Plan sans titre",
  version: p.revision,
  varianteDe: p.variante_de,
  statut: p.statut as StatutPlan,
  versionMoteur: p.version_moteur,
  moteurObsolete: moteurObsolete(p.version_moteur),
  calculeLe: p.calcule_le,
  majLe: p.maj_le,
});

function versPlan(p: RangeePlan, hypotheses: Hypotheses, lignes: LignePlan[]): Plan {
  const generation = (p.generation ?? {}) as Partial<InfosGeneration>;
  return {
    ...versResume(p),
    hypotheses,
    financement: schemaFinancement.parse(p.financement ?? {}),
    resultats: (p.resultats ?? null) as unknown as ResultatPlan | null,
    generation: { ateliersSansModele: generation.ateliersSansModele ?? [], prixMarche: generation.prixMarche ?? [], origineProfil: generation.origineProfil ?? [], calendrier: generation.calendrier ?? { notes: [], aChoisir: [] } },
    lignes,
  };
}

const cibleDe = (plan: Pick<ResumePlan, "id" | "exploitationId">): CibleLigne => ({ entrepriseId: plan.exploitationId, versionId: plan.id });

/** Efface le budget d'une version sans toucher à ses activités : elle redevient un dossier en cours. */
async function viderVersion(client: ClientBase, versionId: string): Promise<boolean> {
  const plan = client.schema("plan");
  for (const table of ["lignes", "hypotheses"] as const) {
    const sup = await plan.from(table).delete().eq("version_id", versionId);
    if (sup.error) throw erreurBase(sup.error);
  }
  const { data, error } = await plan
    .from("versions")
    .update({ generation: null, resultats: null, version_moteur: null, calcule_le: null, statut: "brouillon", libelle: null, variante_de: null, financement: {}, revision: 1 })
    .eq("id", versionId)
    .select("id");
  if (error) throw erreurBase(error);
  return data.length > 0;
}

/**
 * Entrée du générateur de budget pour des ateliers et un contexte terrain : référentiel (preparerBudget)
 * puis prix du marché récents dans la même unité. Utilisée par le plan et par les outils de calcul de Cultisia.
 */
export async function preparerEntreeBudget(
  client: ClientBase,
  exploitation: Parameters<typeof preparerBudget>[1],
  { aujourdhui = new Date() }: OptionsService = {},
): Promise<EntreeBudget> {
  const entree = await preparerBudget(client, exploitation);
  const releves = await lireRelevesRecents(client, produitsDesignes(entree), aujourdhui);
  return injecterPrix(entree, releves);
}

function exigerBrouillon(plan: Pick<ResumePlan, "statut">): void {
  if (plan.statut !== "brouillon") {
    throw new ErreurPlan("Ce plan est figé (lancé ou archivé). Duplique-le pour tester une variante.", "fige");
  }
}

/**
 * Génère un plan depuis les ateliers et le contexte terrain d'une exploitation, l'enregistre et le calcule.
 * La version de travail est remplie ; si elle l'est déjà, une nouvelle version du même projet est ouverte.
 */
export async function genererPlan(
  client: ClientBase,
  exploitationId: string,
  entree: z.input<typeof schemaGeneration> = {},
  options: OptionsService = {},
): Promise<Plan> {
  const g = verifier(schemaGeneration, entree);
  let version = await versionDeTravail(client, exploitationId);
  let ouverte = false;
  if (version && (version.genere || version.figee || version.statut !== "brouillon")) {
    version = (await nouvelleVersion(client, version)).version;
    ouverte = true;
  }
  const exploitation = await lireExploitation(client, exploitationId);
  if (!version || exploitation.ateliers.length === 0) {
    throw new ErreurPlan("Ajoute au moins un atelier avant de générer le plan.", "invalide");
  }
  const cible: CibleLigne = { entrepriseId: exploitationId, versionId: version.id };
  try {
    const entreeBudget = await preparerEntreeBudget(client, exploitation, options);
    const budget = genererBudget(entreeBudget);
    // R1, R4, M2 : profil mensuel du cycle, déclaration de la période improductive et montée en production du référentiel (variantes absentes : rien d'appliqué).
    const refCalendaire = await lireCalendrierReferentiel(client, exploitation.ateliers.map((a) => a.speculationCode));
    const calendrier = appliquerCalendrier(
      budget.charges,
      budget.revenus,
      exploitation.ateliers.map((a) => ({ atelierId: a.id, speculationCode: a.speculationCode })),
      refCalendaire,
    );
    // INTRANTS_ECART_ITINERAIRE : quantité attendue d'après la fiche technique, seulement pour les modèles liés à un intrant (aucun lien aujourd'hui).
    calendrier.notes.push(...(await lierIntrantsAuxItineraires(client, budget.charges, exploitation.ateliers.map((a) => ({ atelierId: a.id, speculationCode: a.speculationCode, taille: a.taille })))));
    // Profil du porteur (R9) : coût de vie, revenus extérieurs et apport déclarés alimentent M3, M4 et R11.
    // Ce que la demande précise elle-même l'emporte sur le profil.
    const deduit = deduireDuProfil(await lireProfil(client, exploitationId, { tolerant: true }));

    const hypotheses = schemaHypotheses.parse({ ...deduit.hypotheses, montee: calendrier.montee, ...g.hypotheses });
    await ecrireHypotheses(client, cible, hypotheses, CHAMPS_HYPOTHESES, new Set([...Object.keys(deduit.hypotheses), ...Object.keys(g.hypotheses ?? {})]));

    const lignes = [...budget.charges, ...budget.revenus].map((l, i) => depuisBudget(cible, l, budget.journal, i));
    if (lignes.length > 0) {
      const insertion = await client.schema("plan").from("lignes").insert(lignes, { defaultToNull: false });
      if (insertion.error) throw erreurBase(insertion.error);
    }

    const titre = g.titre ?? `Plan de ${exploitation.nom}`;
    const ecriture = await client
      .schema("plan")
      .from("versions")
      .update({
        libelle: titre,
        financement: versJson(schemaFinancement.parse({ ...deduit.financement, ...g.financement })),
        generation: versJson({
          ateliersSansModele: budget.ateliersSansModele,
          origineProfil: deduit.origines,
          calendrier: { notes: calendrier.notes, aChoisir: calendrier.aChoisir },
          prixMarche: (entreeBudget.prix ?? []).map((p) => ({ produit: p.produitId.split("|")[0], prix: p.prix, source: p.source, date: p.date })),
        } satisfies InfosGeneration),
      })
      .eq("id", version.id)
      .select("id");
    if (ecriture.error) throw erreurBase(ecriture.error);
    if (ecriture.data.length === 0) throw new ErreurPlan("Tu n'as pas le droit de modifier ce plan.", "refuse");
  } catch (erreur) {
    // Rien à moitié : une version ouverte ici disparaît, la version de travail redevient un dossier en cours.
    if (ouverte) await client.schema("plan").from("versions").delete().eq("id", version.id);
    else await viderVersion(client, version.id);
    throw erreur;
  }
  await client.schema("plan").from("projets").update({ statut: "calcule" }).eq("id", version.projetId).eq("statut", "brouillon");
  return recalculer(client, version.id, { premierCalcul: true });
}

export async function listerPlans(client: ClientBase, exploitationId: string): Promise<ResumePlan[]> {
  const { data, error } = await client
    .schema("plan")
    .from("versions")
    .select(COLONNES_RESUME)
    .eq("entreprise_id", exploitationId)
    .not("generation", "is", null)
    .order("cree_le", { ascending: false });
  if (error) throw erreurBase(error);
  return data.map(versResume);
}

export interface PlanDeLaListe extends ResumePlan {
  /** Nom de l'exploitation (projet) du plan. */
  exploitationNom: string | null;
}

/** Tous les plans que l'utilisateur peut voir (les siens et ceux d'une exploitation partagée), du plus récent au plus ancien. */
export async function listerMesPlans(client: ClientBase): Promise<PlanDeLaListe[]> {
  const { data, error } = await client.schema("plan").from("versions").select(COLONNES_RESUME).not("generation", "is", null).order("maj_le", { ascending: false });
  if (error) throw erreurBase(error);
  const ids = [...new Set(data.map((p) => p.entreprise_id))];
  const noms = new Map<string, string>();
  if (ids.length > 0) {
    const lecture = await client.schema("org").from("entreprises").select("id, nom").in("id", ids);
    if (lecture.error) throw erreurBase(lecture.error);
    for (const c of lecture.data) noms.set(c.id, c.nom);
  }
  return data.map((p) => ({ ...versResume(p), exploitationNom: noms.get(p.entreprise_id) ?? null }));
}

const lireRangeesLignes = (client: ClientBase, planId: string) =>
  client.schema("plan").from("lignes").select("*").eq("version_id", planId).order("ordre").order("cree_le");

export async function lirePlan(client: ClientBase, planId: string): Promise<Plan> {
  const [plan, hypotheses, lignes] = await Promise.all([
    client.schema("plan").from("versions").select("*").eq("id", planId).not("generation", "is", null).maybeSingle(),
    client.schema("plan").from("hypotheses").select("cle, valeur").eq("version_id", planId),
    lireRangeesLignes(client, planId),
  ]);
  if (plan.error) throw erreurBase(plan.error);
  if (!plan.data) throw new ErreurPlan("Plan introuvable.", "introuvable");
  if (hypotheses.error) throw erreurBase(hypotheses.error);
  if (lignes.error) throw erreurBase(lignes.error);
  return versPlan(plan.data, schemaHypotheses.parse(depuisRangees(hypotheses.data)), lignes.data.map(versLigne));
}

/** Entrée du moteur financier pour un plan (lignes, hypothèses, financement). */
export function entreeFinance(plan: Pick<Plan, "lignes" | "hypotheses" | "financement">): EntreeFinance {
  const charges: LigneCharge[] = [];
  const revenus: LigneRevenu[] = [];
  for (const l of plan.lignes) {
    const m = versMoteur(l);
    if ("charge" in m) charges.push(m.charge);
    else revenus.push(m.revenu);
  }
  const { prelevementsAnnuels, revenusExterieursAnnuels, baissePrixBas, horizonMois, horizonCycles, ...hypotheses } = plan.hypotheses;
  return {
    charges,
    revenus,
    ...hypotheses,
    horizonMois: horizonMois ?? undefined,
    horizonCycles: horizonCycles ?? undefined,
    moisTirageCredit: plan.financement.moisTirageCredit,
    menage: prelevementsAnnuels === null ? undefined : { prelevementsAnnuels, revenusExterieursAnnuels },
    sensibilite: baissePrixBas === null ? undefined : { baissePrixBas },
    apport: plan.financement.apport,
    credit: plan.financement.credit ?? undefined,
    regleFinanceur: plan.financement.regleFinanceur ?? undefined,
  };
}

/**
 * Recalcule un plan en brouillon avec la version actuelle des moteurs et enregistre le résultat.
 * La version du plan augmente à chaque recalcul ; la version des moteurs est enregistrée avec le résultat.
 */
export async function recalculer(client: ClientBase, planId: string, { premierCalcul = false } = {}): Promise<Plan> {
  const plan = await lirePlan(client, planId);
  exigerBrouillon(plan);
  let resultats: ResultatPlan;
  try {
    // Seuils des contrôles du §3.6 : ceux de ref.seuils_controles qui ont une source (aucun aujourd'hui) ; sans seuil, le moteur donne la mesure sans jugement.
    const { seuilsControles } = await lireSeuilsControles(client);
    const entree = entreeFinance(plan);
    resultats = calculerAvecFinancement(Object.keys(seuilsControles).length > 0 ? { ...entree, seuilsControles } : entree, plan.financement.detaille ?? null).resultats;
  } catch (erreur) {
    if (erreur instanceof ErreurMoteur) throw new ErreurPlan(`Calcul impossible : ${erreur.message}`, "invalide", erreur.details);
    throw erreur;
  }
  const { data, error } = await client
    .schema("plan")
    .from("versions")
    .update({
      resultats: resultats as unknown as Json,
      version_moteur: resultats.versionMoteur ?? VERSION_MOTEURS,
      calcule_le: new Date().toISOString(),
      revision: premierCalcul ? plan.version : plan.version + 1,
    })
    .eq("id", planId)
    .select("*")
    .maybeSingle();
  if (error) throw erreurBase(error);
  if (!data) throw new ErreurPlan("Tu n'as pas le droit de modifier ce plan.", "refuse");
  return versPlan(data, plan.hypotheses, plan.lignes);
}

/** Change le titre, le statut, les hypothèses ou le financement ; recalcule si le plan reste en brouillon. */
export async function modifierPlan(client: ClientBase, planId: string, modification: z.input<typeof schemaModificationPlan>): Promise<Plan> {
  const m = verifier(schemaModificationPlan, modification);
  const plan = await lirePlan(client, planId);
  const touchesCalcul = m.hypotheses !== undefined || m.financement !== undefined;
  if (touchesCalcul) exigerBrouillon(plan);

  const maj: Database["plan"]["Tables"]["versions"]["Update"] = {};
  if (m.titre !== undefined) maj.libelle = m.titre;
  if (m.statut !== undefined) maj.statut = m.statut;
  if (m.financement !== undefined) {
    const financement = verifier(schemaFinancement, { ...plan.financement, ...m.financement });
    // Le plafond d'un crédit de campagne lu dans un barème de `ref` est (re)résolu à chaque enregistrement.
    if (financement.detaille) financement.detaille = await resoudreBaremes(client, financement.detaille);
    maj.financement = versJson(financement);
  }
  if (m.hypotheses !== undefined) {
    const champs = Object.keys(m.hypotheses);
    await ecrireHypotheses(client, cibleDe(plan), schemaHypotheses.parse({ ...plan.hypotheses, ...m.hypotheses }), champs, new Set(champs));
  }
  let statut: string = plan.statut;
  if (Object.keys(maj).length > 0) {
    const { data, error } = await client.schema("plan").from("versions").update(maj).eq("id", planId).select("id, statut").maybeSingle();
    if (error) throw erreurBase(error);
    if (!data) throw new ErreurPlan("Tu n'as pas le droit de modifier ce plan.", "refuse");
    statut = data.statut;
  }
  return touchesCalcul && statut === "brouillon" ? recalculer(client, planId) : lirePlan(client, planId);
}

/** Ajoute une ligne (saisie de l'utilisateur ou proposition de Cultisia confirmée), puis recalcule. */
export async function ajouterLigne(client: ClientBase, planId: string, entree: NouvelleLigne, auteur: Auteur = "utilisateur"): Promise<Plan> {
  const plan = await lirePlan(client, planId);
  exigerBrouillon(plan);
  const ordre = plan.lignes.reduce((max, l) => Math.max(max, l.ordre), -1) + 1;
  const { error } = await client.schema("plan").from("lignes").insert(depuisSaisie(cibleDe(plan), entree, auteur, ordre));
  if (error) throw erreurBase(error);
  return recalculer(client, planId);
}

/** Corrige une ligne : elle prend l'origine de son auteur (« utilisateur » ou « cultisia »), puis le plan est recalculé. */
export async function corrigerLigne(
  client: ClientBase,
  planId: string,
  ligneId: string,
  correction: CorrectionLigne,
  auteur: Auteur = "utilisateur",
): Promise<Plan> {
  const plan = await lirePlan(client, planId);
  exigerBrouillon(plan);
  const ligne = plan.lignes.find((l) => l.id === ligneId);
  if (!ligne) throw new ErreurPlan("Ligne introuvable dans ce plan.", "introuvable");
  const { data, error } = await client
    .schema("plan")
    .from("lignes")
    .update(appliquerCorrection(ligne, correction, auteur))
    .eq("id", ligneId)
    .select("id");
  if (error) throw erreurBase(error);
  if (data.length === 0) throw new ErreurPlan("Tu n'as pas le droit de modifier ce plan.", "refuse");
  return recalculer(client, planId);
}

export async function supprimerLigne(client: ClientBase, planId: string, ligneId: string): Promise<Plan> {
  const plan = await lirePlan(client, planId);
  exigerBrouillon(plan);
  const { data, error } = await client.schema("plan").from("lignes").delete().eq("id", ligneId).eq("version_id", planId).select("id");
  if (error) throw erreurBase(error);
  if (data.length === 0) throw new ErreurPlan("Ligne introuvable ou non modifiable.", "introuvable");
  return recalculer(client, planId);
}

/**
 * « Et si ? » : copie un plan (même lancé) en une variante en brouillon, avec ses lignes, puis la calcule.
 * La variante est une version du même projet : elle ne compte pas dans le quota de simulations.
 */
export async function dupliquerPlan(client: ClientBase, planId: string, titre?: string): Promise<Plan> {
  const source = await lirePlan(client, planId);
  const t = verifier(z.string().trim().min(2).max(120).optional(), titre);
  const plan = client.schema("plan");
  const origine = await plan.from("versions").select("projet_id").eq("id", planId).single();
  if (origine.error) throw erreurBase(origine.error);
  const { version, correspondance } = await nouvelleVersion(
    client,
    { id: planId, projetId: origine.data.projet_id, entrepriseId: source.exploitationId },
    { variante_de: source.id, libelle: t ?? `Et si ? ${source.titre}`.slice(0, 120) },
  );
  try {
    const ecriture = await plan
      .from("versions")
      .update({ financement: versJson(source.financement), generation: versJson(source.generation) })
      .eq("id", version.id)
      .select("id");
    if (ecriture.error) throw erreurBase(ecriture.error);
    // La montée en production vise les ateliers : elle suit leurs copies.
    const montee = source.hypotheses.montee.map((m) => ({ ...m, atelierId: correspondance.get(m.atelierId) ?? m.atelierId }));
    await ecrireHypotheses(client, { entrepriseId: source.exploitationId, versionId: version.id }, { ...source.hypotheses, montee }, CHAMPS_HYPOTHESES, new Set());
    const lecture = await lireRangeesLignes(client, planId);
    if (lecture.error) throw erreurBase(lecture.error);
    if (lecture.data.length > 0) {
      const copies = lecture.data.map(({ id: _id, cree_le: _c, maj_le: _m, ...reste }) => {
        void _id;
        void _c;
        void _m;
        return { ...reste, version_id: version.id, activite_id: reste.activite_id ? (correspondance.get(reste.activite_id) ?? null) : null };
      });
      const insertion = await plan.from("lignes").insert(copies, { defaultToNull: false });
      if (insertion.error) throw erreurBase(insertion.error);
    }
  } catch (erreur) {
    await plan.from("versions").delete().eq("id", version.id);
    throw erreur;
  }
  return recalculer(client, version.id, { premierCalcul: true });
}

/**
 * Supprime un plan. La dernière version d'un projet n'est pas effacée : son budget l'est, et le dossier
 * (activités saisies) reste, pour ne pas faire perdre la simulation du compte.
 */
export async function supprimerPlan(client: ClientBase, planId: string): Promise<void> {
  const introuvable = () => new ErreurPlan("Plan introuvable, ou tu n'as pas le droit de le supprimer.", "introuvable");
  const plan = client.schema("plan");
  const cible = await plan.from("versions").select("projet_id").eq("id", planId).not("generation", "is", null).maybeSingle();
  if (cible.error) throw erreurBase(cible.error);
  if (!cible.data) throw introuvable();
  const autres = await plan.from("versions").select("id").eq("projet_id", cible.data.projet_id).neq("id", planId).limit(1);
  if (autres.error) throw erreurBase(autres.error);
  if (autres.data.length === 0) {
    if (!(await viderVersion(client, planId))) throw introuvable();
    return;
  }
  const { data, error } = await plan.from("versions").delete().eq("id", planId).select("id");
  if (error) throw erreurBase(error);
  if (data.length === 0) throw introuvable();
}

export interface BilanPlansObsoletes {
  /** Brouillons recalculés avec le moteur actuel. */
  recalcules: string[];
  /** Plans lancés ou archivés (figés) calculés par une version plus ancienne : marqués `moteurObsolete`, non recalculés ; dupliquer pour obtenir une variante recalculée. */
  marques: string[];
  /** Brouillons dont le recalcul a échoué, avec la raison. */
  echecs: { planId: string; raison: string }[];
}

/** Recalcule les brouillons calculés par une version majeure plus ancienne des moteurs et signale les plans figés dans ce cas (M1, moteur 2.0.0). */
export async function recalculerPlansObsoletes(client: ClientBase): Promise<BilanPlansObsoletes> {
  const bilan: BilanPlansObsoletes = { recalcules: [], marques: [], echecs: [] };
  for (const p of (await listerMesPlans(client)).filter((x) => x.moteurObsolete)) {
    if (p.statut !== "brouillon") {
      bilan.marques.push(p.id);
      continue;
    }
    try {
      await recalculer(client, p.id);
      bilan.recalcules.push(p.id);
    } catch (erreur) {
      bilan.echecs.push({ planId: p.id, raison: erreur instanceof Error ? erreur.message : String(erreur) });
    }
  }
  return bilan;
}

export type { Montee };
