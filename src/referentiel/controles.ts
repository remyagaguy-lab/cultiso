// Données des contrôles du §3.6 : seuils (ref.seuils_controles) et liens modèle de charge ↔ intrant de la fiche technique
// (ref.lien_modele_intrant). Aucune valeur n'est écrite ici : les deux tables sont vides tant qu'une source ne les remplit pas, et un seuil
// absent veut dire « seuil inconnu » (le moteur donne alors la mesure, sans jugement). Lecture tolérante : table absente = rien.
import { z } from "zod";
import type { ClientBase } from "@/core/exploitation";
import type { StatutDonnee } from "./index";

export const CODES_SEUIL = ["ecart_intrants", "ecart_masse_salariale", "concentration_max"] as const;
export type CodeSeuil = (typeof CODES_SEUIL)[number];

/** Clé du seuil dans `seuilsControles` du moteur. */
const CLE_MOTEUR: Record<CodeSeuil, "ecartIntrants" | "ecartMasseSalariale" | "concentrationMax"> = {
  ecart_intrants: "ecartIntrants",
  ecart_masse_salariale: "ecartMasseSalariale",
  concentration_max: "concentrationMax",
};

export interface SeuilRef {
  code: CodeSeuil;
  valeur: number;
  pays: string | null;
  speculationCode: string | null;
  source: string;
  statut: StatutDonnee;
}

export interface SeuilsLus {
  /** À passer tel quel à `calculerFinances` (`seuilsControles`) ; vide si aucun seuil n'a de source. */
  seuilsControles: { ecartIntrants?: number; ecartMasseSalariale?: number; concentrationMax?: number };
  retenus: SeuilRef[];
  /** Plusieurs seuils applicables au même contrôle sans que le périmètre tranche : aucun n'est retenu. */
  ambigus: CodeSeuil[];
}

const schemaSeuil = z.object({
  code: z.enum(CODES_SEUIL),
  valeur: z.coerce.number().gt(0).max(1),
  pays: z.string().nullable(),
  speculation_code: z.string().nullable(),
  source: z.string().min(1),
  statut: z.enum(["brouillon_ia", "a_valider", "validee"]),
});

/**
 * Pur : choisit, pour chaque contrôle, le seuil le plus précis qui s'applique (spéculation ET pays, puis spéculation, puis pays, puis général).
 * Deux seuils de même précision pour le même contrôle : ambigu, aucun n'est retenu (on ne tranche pas entre deux sources).
 */
export function choisirSeuils(lignes: unknown[], { pays, speculationCodes = [] }: { pays?: string; speculationCodes?: string[] } = {}): SeuilsLus {
  const seuils = lignes.map((l) => schemaSeuil.safeParse(l)).flatMap((r) => (r.success ? [{ code: r.data.code, valeur: r.data.valeur, pays: r.data.pays, speculationCode: r.data.speculation_code, source: r.data.source, statut: r.data.statut }] : []));
  const sortie: SeuilsLus = { seuilsControles: {}, retenus: [], ambigus: [] };
  for (const code of CODES_SEUIL) {
    const applicables = seuils.filter((s) => s.code === code && (s.pays === null || s.pays === pays) && (s.speculationCode === null || speculationCodes.includes(s.speculationCode)));
    if (applicables.length === 0) continue;
    const precision = (s: SeuilRef) => (s.speculationCode !== null ? 2 : 0) + (s.pays !== null ? 1 : 0);
    const meilleure = Math.max(...applicables.map(precision));
    const finalistes = applicables.filter((s) => precision(s) === meilleure);
    if (finalistes.length > 1) {
      sortie.ambigus.push(code);
      continue;
    }
    sortie.seuilsControles[CLE_MOTEUR[code]] = finalistes[0].valeur;
    sortie.retenus.push(finalistes[0]);
  }
  return sortie;
}

interface RequeteRef {
  select(colonnes: string): PromiseLike<{ data: Record<string, unknown>[] | null; error: { message: string } | null }>;
}
const table = (client: ClientBase, nom: string): RequeteRef => (client.schema("ref") as unknown as { from(t: string): RequeteRef }).from(nom);

/** Lit les seuils du référentiel. Table absente ou illisible : aucun seuil, et la raison est rendue (jamais silencieuse). */
export async function lireSeuilsControles(client: ClientBase, contexte: { pays?: string; speculationCodes?: string[] } = {}): Promise<SeuilsLus & { indisponible: string | null }> {
  try {
    const { data, error } = await table(client, "seuils_controles").select("*");
    if (error) return { ...choisirSeuils([]), indisponible: `Seuils des contrôles non lisibles (${error.message}) : aucun seuil appliqué.` };
    return { ...choisirSeuils(data ?? [], contexte), indisponible: null };
  } catch (erreur) {
    return { ...choisirSeuils([]), indisponible: `Seuils des contrôles non lisibles (${erreur instanceof Error ? erreur.message : String(erreur)}) : aucun seuil appliqué.` };
  }
}

export interface LienIntrant {
  modeleChargeId: string;
  variante: string;
  codeFiche: "fumure_fond" | "fumure_couverture";
  intrant: string;
  uniteModele: string;
  uniteEchelle: string;
  uniteFiche: string;
  source: string;
  statut: StatutDonnee;
}

const schemaLien = z.object({
  modele_charge_id: z.string().min(1),
  variante: z.string().min(1),
  code_fiche: z.enum(["fumure_fond", "fumure_couverture"]),
  intrant: z.string().min(1),
  unite_modele: z.string().min(1),
  unite_echelle: z.string().min(1),
  unite_fiche: z.string().min(1),
  source: z.string().min(1),
  statut: z.enum(["brouillon_ia", "a_valider", "validee"]),
});

export const versLiens = (lignes: unknown[]): LienIntrant[] =>
  lignes.flatMap((l) => {
    const r = schemaLien.safeParse(l);
    return r.success
      ? [{ modeleChargeId: r.data.modele_charge_id, variante: r.data.variante, codeFiche: r.data.code_fiche, intrant: r.data.intrant, uniteModele: r.data.unite_modele, uniteEchelle: r.data.unite_echelle, uniteFiche: r.data.unite_fiche, source: r.data.source, statut: r.data.statut }]
      : [];
  });

/** Lit les liens modèle de charge ↔ intrant. Table absente ou illisible : aucun lien (le contrôle n'est alors pas alimenté). */
export async function lireLiensIntrants(client: ClientBase): Promise<LienIntrant[]> {
  try {
    const { data, error } = await table(client, "lien_modele_intrant").select("*");
    return error ? [] : versLiens(data ?? []);
  } catch {
    return [];
  }
}
