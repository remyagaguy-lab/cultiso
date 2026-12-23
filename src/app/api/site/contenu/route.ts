import { json } from "@/modules/cultiplan/http";
import { BASE_ABSENTE, lireMembre } from "@/lib/site/base/acces";
import { executer } from "@/lib/site/base/executer";
import type { Demande, ErreurSite } from "@/lib/site/base/lignes";
import { ouvrirBase, ouvrirFichiers } from "@/lib/site/base/stockage";

const STATUTS: Record<string, number> = { "42501": 403, "40001": 409, "23505": 409, "23503": 409, "23514": 400, "42P01": 503 };
const refuser = (error: ErreurSite, statut = STATUTS[error.code] ?? 500) => json({ data: null, error, count: null }, statut);
const TAILLE_MAX = 3_000_000;

/** Toute l'administration du contenu passe ici : l'équipe seulement, une demande à la fois. */
export async function POST(req: Request): Promise<Response> {
  const acces = await lireMembre(req);
  if ("erreur" in acces) return refuser(acces.erreur, acces.statut);
  const base = await ouvrirBase();
  if (!base) return refuser(BASE_ABSENTE);
  let demande: Demande;
  try {
    const texte = await req.text();
    if (texte.length > TAILLE_MAX) return refuser({ code: "23514", message: "Envoi trop lourd." }, 413);
    demande = JSON.parse(texte) as Demande;
    if (!demande || typeof demande !== "object") throw new Error("vide");
  } catch {
    return refuser({ code: "23514", message: "Demande illisible." });
  }
  // Retirer une photo ou un PDF efface aussi son fichier : on garde son nom avant d'effacer la fiche.
  const effacer = demande.table === "medias" && demande.action === "supprimer";
  const r = await executer(base, acces.membre, effacer ? { ...demande, colonnes: ["chemin"] } : demande);
  if (r.error) return refuser(r.error);
  if (effacer) {
    const chemin = r.data?.[0]?.chemin;
    if (typeof chemin === "string") await (await ouvrirFichiers())?.retirer(chemin).catch((e: unknown) => console.error("[site] fichier non effacé", chemin, e));
  }
  return json(r);
}
