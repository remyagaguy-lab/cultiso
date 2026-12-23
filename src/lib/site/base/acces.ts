/** Qui appelle ? Supabase vérifie le jeton et donne le rôle : la liste de l'équipe n'existe qu'à un seul endroit. */
import { variableServeur } from "@/core/env";
import type { ErreurSite } from "./lignes";
import type { Membre } from "./executer";

const REFUS: ErreurSite = { code: "42501", message: "Accès refusé." };

export async function lireMembre(req: Request): Promise<{ membre: Membre } | { erreur: ErreurSite; statut: number }> {
  const jeton = req.headers.get("Authorization")?.replace(/^Bearer /, "").trim();
  if (!jeton) return { erreur: REFUS, statut: 401 };
  try {
    const r = await fetch(`${variableServeur("NEXT_PUBLIC_SUPABASE_URL")}/rest/v1/rpc/role_courant`, {
      method: "POST", cache: "no-store", signal: AbortSignal.timeout(8000), body: "{}",
      headers: { apikey: variableServeur("NEXT_PUBLIC_SUPABASE_ANON_KEY"), Authorization: `Bearer ${jeton}`, "Content-Type": "application/json", "Content-Profile": "site" },
    });
    const corps: unknown = await r.json().catch(() => null);
    if (!r.ok) {
      const e = corps as Partial<ErreurSite> | null;
      return { erreur: { code: e?.code ?? "42501", message: "Accès non vérifié." }, statut: r.status === 401 ? 401 : 403 };
    }
    // Sur les contenus, le super admin a exactement les droits d'un admin.
    const role = corps === "super_admin" ? "admin" : corps;
    if (role !== "admin" && role !== "redaction") return { erreur: REFUS, statut: 403 };
    // Le jeton vient d'être accepté par Supabase : l'identifiant qu'il porte est sûr.
    const { sub } = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(jeton.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")), (c) => c.charCodeAt(0)))) as { sub?: string };
    return sub ? { membre: { id: sub, role } } : { erreur: REFUS, statut: 403 };
  } catch {
    return { erreur: { code: "XX000", message: "La vérification de l'accès n'a pas abouti." }, statut: 503 };
  }
}
export const BASE_ABSENTE: ErreurSite = { code: "42P01", message: "La base du site n'est pas installée." };
