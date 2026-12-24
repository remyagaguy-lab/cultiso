/**
 * Couche HTTP des routes /api/terrain/* : authentification, limite d'usage, traduction des erreurs.
 * Les routes restent minces ; la logique est dans service.ts et interpretation.ts.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { z } from "zod";
import { fabriqueSupabase, json } from "@/modules/cultiplan/http";
import { adresseClient, autoriser } from "./limite";
import { ErreurPerception } from "./perception";
import { ErreurTerrain } from "./service";

export { json };

const STATUT_TERRAIN: Record<ErreurTerrain["code"], number> = { invalide: 400, introuvable: 404, refuse: 403, existe: 409, base: 500 };
const STATUT_PERCEPTION: Record<ErreurPerception["code"], number> = { invalide: 422, introuvable: 404, indisponible: 503, non_configure: 503 };

export function reponseErreurTerrain(erreur: unknown): Response {
  if (erreur instanceof ErreurTerrain) return json({ error: erreur.message, code: erreur.code }, STATUT_TERRAIN[erreur.code]);
  if (erreur instanceof ErreurPerception) return json({ error: erreur.message, code: erreur.code }, STATUT_PERCEPTION[erreur.code]);
  console.error("[terrain] erreur inattendue", erreur);
  return json({ error: "Désolé, le service est temporairement indisponible.", code: "base" }, 500);
}

export async function lireJson<S extends z.ZodType>(req: Request, schema: S): Promise<z.infer<S>> {
  let brut: unknown;
  try {
    const texte = await req.text();
    brut = texte.trim() ? JSON.parse(texte) : {};
  } catch {
    throw new ErreurTerrain("Corps de requête illisible (JSON invalide).", "invalide");
  }
  const lu = schema.safeParse(brut);
  if (!lu.success) {
    const details = lu.error.issues.map((i) => `${i.path.join(".") || "(racine)"} : ${i.message}`).join(" ; ");
    throw new ErreurTerrain(`Données invalides : ${details}`, "invalide");
  }
  return lu.data;
}

/** Route ouverte sans compte, limitée par adresse. */
export async function ouverte(req: Request, nom: string, maxParHeure: number, action: () => Promise<unknown>): Promise<Response> {
  if (!autoriser(`${nom}:${adresseClient(req)}`, maxParHeure)) {
    return json({ error: "Trop de demandes en peu de temps : réessaie dans une heure, ou crée ton compte.", code: "limite" }, 429);
  }
  try {
    return json(await action());
  } catch (erreur) {
    return reponseErreurTerrain(erreur);
  }
}

/** Route réservée aux utilisateurs connectés (jeton Supabase) ; la RLS s'applique au client fourni. */
export async function connectee(req: Request, action: (client: SupabaseClient) => Promise<unknown>): Promise<Response> {
  const entete = req.headers.get("Authorization");
  if (!entete?.startsWith("Bearer ")) return json({ error: "Non autorisé", code: "non_authentifie" }, 401);
  let client: SupabaseClient | null;
  try {
    client = await fabriqueSupabase(entete.slice("Bearer ".length).trim());
  } catch (erreur) {
    console.error("[terrain] authentification impossible", erreur);
    return json({ error: "Service indisponible", code: "base" }, 503);
  }
  if (!client) return json({ error: "Jeton invalide", code: "non_authentifie" }, 401);
  try {
    const r = await action(client);
    return r instanceof Response ? r : json(r);
  } catch (erreur) {
    return reponseErreurTerrain(erreur);
  }
}
