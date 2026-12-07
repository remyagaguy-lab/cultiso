// Contrôles du §3.6 qui dépendent de données : le service relie ce que le moteur ne sait pas lire seul.
// - INTRANTS_ECART_ITINERAIRE : quantité attendue d'après la fiche technique du référentiel, seulement si un lien (ref.lien_modele_intrant)
//   dit que le modèle de charge et l'intrant de la fiche sont dans une unité comparable. Aucun lien aujourd'hui (modèles en « forfait »).
// - MAIN_OEUVRE_SAISONNIERE et MASSE_SALARIALE : `emploi` des lignes de main d'oeuvre, tiré des membres de la main d'oeuvre (R2) ; heures
//   par mois tirées de ref.itineraire_mensuel quand l'appelant ne les donne pas. Le salaire n'est JAMAIS deviné : il vient de l'appelant.
// - VOLUME_HORS_DEBOUCHE et concentration : lignes de revenu des débouchés (R3), avec client et volume absorbable.
// Fonctions pures d'abord, services (qui lisent et écrivent le plan) ensuite.
import { z } from "zod";
import type { ClientBase } from "@/core/exploitation";
import type { LigneRevenu } from "@/moteurs/finance";
import { lireCircuits } from "@/referentiel/debouches";
import { lireItinerairesMensuels, type ItineraireMensuel } from "@/referentiel/calendrier";
import { erreurBase, ErreurPlan } from "./erreurs";
import { analyserDebouches, schemaDebouches, type ResultatDebouches } from "./debouches";
import { depuisSaisie, verifier, type ControlesCharge, type NouvelleLigne } from "./lignes";
import { evaluerMainOeuvre, schemaDemandeMainOeuvre, type ResultatMainOeuvreExploitation } from "./main-oeuvre";
import { corrigerLigne, lirePlan, recalculer, type Plan } from "./service";
import type { EntreeMainOeuvre } from "@/moteurs";

export { appliquerReferenceItineraire, type AtelierIntrants } from "./intrants-itineraire";

// ---------------------------------------------------------------------------------------------
// Main d'oeuvre : heures par mois et emploi des lignes
// ---------------------------------------------------------------------------------------------

/**
 * Besoins en heures des mois 1 à 12 de l'an 1 d'après les heures par unité d'échelle et par mois de cycle de `ref.itineraire_mensuel`.
 * Le cycle k démarre au mois `debutMois + arrondi(k × 12 / cyclesParAn)` (comme la grille de M1) ; ce qui tombe après le mois 12 n'est pas compté.
 */
export function besoinsHeuresDepuisItineraire(heuresParUnite: readonly number[], { taille, debutMois = 1, cyclesParAn = 1 }: { taille: number; debutMois?: number; cyclesParAn?: number }): number[] {
  const mois = new Array<number>(12).fill(0);
  const cycles = Math.max(1, Math.ceil(cyclesParAn));
  for (let k = 0; k < cycles; k++) {
    const depart = debutMois + Math.round((k * 12) / cyclesParAn);
    heuresParUnite.forEach((h, j) => {
      const m = depart + j;
      if (m >= 1 && m <= 12) mois[m - 1] += h * taille;
    });
  }
  return mois.map((h) => Math.round(h * 100) / 100);
}

export type TypeEmploye = "salarie" | "saisonnier";
export interface SalaireDonne {
  /** FCFA par mois et par personne. */
  valeur: number;
  source: string;
}

/**
 * `emploi` d'une ligne de main d'oeuvre depuis les membres de R2 : effectif = nombre de membres du type, mois travaillés = mois où au moins un
 * membre a des heures. Salaire mensuel : seulement celui que l'appelant donne (aucune valeur du référentiel n'existe) ; sans lui, le contrôle
 * de masse salariale n'a rien à comparer et ne se déclenche pas.
 */
export function emploiDepuisMembres(membres: NonNullable<EntreeMainOeuvre["membres"]>, type: TypeEmploye, salaire?: SalaireDonne): NonNullable<ControlesCharge["emploi"]> | null {
  const concernes = membres.filter((m) => m.type === type);
  if (concernes.length === 0) return null;
  const travailles = new Set<number>();
  for (const m of concernes) {
    for (let i = 0; i < 12; i++) if ((typeof m.heuresParMois === "number" ? m.heuresParMois : m.heuresParMois[i]) > 0) travailles.add(i + 1);
  }
  return {
    effectif: concernes.length,
    ...(salaire ? { salaireMensuel: salaire.valeur } : {}),
    saisonnier: type === "saisonnier",
    ...(travailles.size > 0 ? { moisTravailles: [...travailles].sort((a, b) => a - b) } : {}),
  };
}

const schemaLiaisonMainOeuvre = schemaDemandeMainOeuvre.extend({
  /** Ligne de charge « main d'oeuvre » du plan à renseigner. */
  ligneId: z.string().min(1),
  type: z.enum(["salarie", "saisonnier"]),
  salaireMensuel: z.object({ valeur: z.number().min(0), source: z.string().trim().min(2, "la source du salaire est obligatoire") }).optional(),
  /** Heures par mois tirées de l'itinéraire du référentiel, si `besoinsHeuresParMois` n'est pas donné. */
  depuisItineraire: z.object({ speculation: z.string().min(1), taille: z.number().positive(), debutMois: z.number().int().min(1).max(12).optional(), cyclesParAn: z.number().positive().optional(), variante: z.string().min(1).optional() }).optional(),
  besoinsHeuresParMois: schemaDemandeMainOeuvre.shape.besoinsHeuresParMois.optional(),
});

export interface ResultatLiaisonMainOeuvre {
  plan: Plan;
  mainOeuvre: ResultatMainOeuvreExploitation;
  emploi: NonNullable<ControlesCharge["emploi"]>;
  /** D'où viennent les heures par mois et le salaire. */
  origines: string[];
}

function choisirItineraire(liste: ItineraireMensuel[], variante?: string): ItineraireMensuel {
  const i = variante ? liste.find((v) => v.variante === variante) : liste.length === 1 ? liste[0] : undefined;
  if (i) return i;
  if (liste.length === 0) throw new ErreurPlan("Le référentiel n'a pas d'itinéraire mensuel pour cette spéculation : donne toi-même les heures par mois (besoinsHeuresParMois).", "invalide");
  throw new ErreurPlan(`Plusieurs itinéraires pour cette spéculation : choisis une variante (${liste.map((v) => v.variante).join(", ")}).`, "invalide");
}

/** Évalue la main d'oeuvre (R2) et range l'`emploi` du type demandé sur la ligne de main d'oeuvre du plan, puis recalcule le plan. */
export async function relierMainOeuvreAuPlan(client: ClientBase, planId: string, corps: unknown): Promise<ResultatLiaisonMainOeuvre> {
  const { ligneId, type, salaireMensuel, depuisItineraire, ...demande } = verifier(schemaLiaisonMainOeuvre, corps);
  const plan = await lirePlan(client, planId);
  const ligne = plan.lignes.find((l) => l.id === ligneId);
  if (!ligne) throw new ErreurPlan("Ligne introuvable dans ce plan.", "introuvable");
  if (ligne.sens !== "charge" || ligne.type !== "main_oeuvre") throw new ErreurPlan("Cette ligne n'est pas une charge de main d'oeuvre.", "invalide");
  const origines: string[] = [];
  let besoins = demande.besoinsHeuresParMois;
  if (!besoins) {
    if (!depuisItineraire) throw new ErreurPlan("Donne les heures par mois (besoinsHeuresParMois) ou la spéculation dont l'itinéraire les fournit (depuisItineraire).", "invalide");
    const itineraires = await lireItinerairesMensuels(client, depuisItineraire.speculation);
    const it = choisirItineraire(itineraires, depuisItineraire.variante);
    if (!it.heuresParUnite) throw new ErreurPlan(`L'itinéraire du référentiel (${it.variante}) ne donne aucune heure de travail par mois : donne-les toi-même.`, "invalide");
    besoins = besoinsHeuresDepuisItineraire(it.heuresParUnite, depuisItineraire);
    origines.push(`Heures par mois : itinéraire du référentiel ${it.variante} (${it.statut}), pour ${depuisItineraire.taille} unité(s) d'échelle.`);
  }
  const mainOeuvre = await evaluerMainOeuvre(client, plan.exploitationId, { ...demande, besoinsHeuresParMois: besoins });
  const membres = (demande.membres ?? []) as NonNullable<EntreeMainOeuvre["membres"]>;
  const emploi = emploiDepuisMembres(membres, type, salaireMensuel);
  if (!emploi) throw new ErreurPlan(`Aucun membre de type « ${type} » dans la main d'oeuvre : donne-les (membres) pour renseigner l'emploi de cette ligne.`, "invalide");
  if (salaireMensuel) origines.push(`Salaire mensuel : ${salaireMensuel.valeur} FCFA, donné par l'appelant (${salaireMensuel.source}).`);
  else origines.push("Salaire mensuel non donné : la masse salariale n'est pas comparée (aucun salaire de référence n'existe).");
  const maj = await corrigerLigne(client, planId, ligneId, { controles: { ...ligne.controles, emploi } });
  return { plan: maj, mainOeuvre, emploi, origines };
}

// ---------------------------------------------------------------------------------------------
// Débouchés (R3) → lignes de revenu du plan
// ---------------------------------------------------------------------------------------------

const TYPES_REVENU_PLAN = ["principal", "coproduit", "sous_produit", "service"] as const;

/** Pur : une ligne de revenu des débouchés (R3) → ligne de plan, avec client, volume absorbable et calendrier dans `controles`. */
export function ligneRevenuDePlan(v: LigneRevenu, unite: string, atelierId?: string | null): NouvelleLigne {
  if (!(TYPES_REVENU_PLAN as readonly string[]).includes(v.typeRevenu)) throw new ErreurPlan(`Type de revenu inconnu : ${v.typeRevenu}.`, "invalide");
  return {
    sens: "revenu",
    type: v.typeRevenu as (typeof TYPES_REVENU_PLAN)[number],
    libelle: v.libelle.slice(0, 120),
    unite,
    quantites: v.quantite,
    prixUnitaire: v.prixUnitaire,
    pertes: v.pertes,
    base: v.base,
    cyclesParAn: v.cyclesParAn,
    mois: v.moisVente ?? null,
    atelierId: atelierId ?? null,
    controles: {
      ...(v.client ? { client: v.client } : {}),
      ...(v.debouche ? { debouche: v.debouche } : {}),
      ...(v.calendrier ? { calendrier: v.calendrier } : {}),
    },
  };
}

const schemaLiaisonDebouches = schemaDebouches.extend({ ligneId: z.string().min(1) });

export interface ResultatLiaisonDebouches {
  plan: Plan;
  debouches: ResultatDebouches;
  lignes: { ajoutees: number; remplacee: string };
  avertissements: string[];
}

/**
 * Remplace une ligne de revenu du plan par les lignes des débouchés (une par circuit et par saison de prix), avec leur client et leur volume
 * absorbable : `VOLUME_HORS_DEBOUCHE` et la concentration se déclenchent alors dans le moteur. Les nouvelles lignes sont ajoutées avant de
 * retirer l'ancienne. Un volume vendable qui diffère de celui de la ligne remplacée est signalé, jamais ajusté en silence.
 */
export async function relierDebouchesAuPlan(client: ClientBase, planId: string, corps: unknown): Promise<ResultatLiaisonDebouches> {
  const { ligneId, ...entree } = verifier(schemaLiaisonDebouches, corps);
  const plan = await lirePlan(client, planId);
  if (plan.statut !== "brouillon") throw new ErreurPlan("Ce plan est figé (lancé ou archivé). Duplique-le pour tester une variante.", "fige");
  const ligne = plan.lignes.find((l) => l.id === ligneId);
  if (!ligne) throw new ErreurPlan("Ligne introuvable dans ce plan.", "introuvable");
  if (ligne.sens !== "revenu") throw new ErreurPlan("Cette ligne n'est pas un revenu.", "invalide");
  const debouches = analyserDebouches(entree, await lireCircuits(client));
  const avertissements: string[] = [];
  const vendable = ligne.quantites.realiste * (1 - ligne.pertes);
  if (Math.abs(vendable - entree.volumeAn.realiste) > 1e-6) {
    avertissements.push(`Le volume vendable des débouchés (${entree.volumeAn.realiste} ${entree.unite}) diffère de celui de la ligne remplacée (${vendable} ${ligne.unite}) : c'est le volume des débouchés qui est compté.`);
  }
  const ordre = plan.lignes.reduce((max, l) => Math.max(max, l.ordre), -1) + 1;
  const nouvelles = debouches.lignesRevenu.map((v, i) => depuisSaisie({ entrepriseId: plan.exploitationId, versionId: planId }, ligneRevenuDePlan(v, entree.unite, ligne.atelierId), "utilisateur", ordre + i));
  if (nouvelles.length === 0) throw new ErreurPlan("Aucune recette dans ces débouchés : la ligne n'est pas remplacée.", "invalide");
  const ins = await client.schema("plan").from("lignes").insert(nouvelles, { defaultToNull: false });
  if (ins.error) throw erreurBase(ins.error);
  const sup = await client.schema("plan").from("lignes").delete().eq("version_id", planId).eq("id", ligneId);
  if (sup.error) throw erreurBase(sup.error);
  return { plan: await recalculer(client, planId), debouches, lignes: { ajoutees: nouvelles.length, remplacee: ligne.libelle }, avertissements };
}
