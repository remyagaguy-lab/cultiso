/** Accès aux données de l'administration. L'équipe et les comptes : Supabase, droits tenus par la base. Le contenu du site : contenu(), droits tenus par le serveur. */
import { createClient } from "@/lib/supabase/client";
import { contenu, jetonCourant } from "@/lib/site/base/client";
import { nettete, NETTETE_MIN } from "@/lib/site/nettete";
import type { ArticlePublic, LigneArticle } from "@/lib/site/types";

export const base = () => createClient().schema("site");
export const baseCompte = () => createClient().schema("compte");

interface ErreurBase { code?: string; message: string }

/** Le schéma « site » n'est pas encore installé dans cette base. */
export const pasInstallee = (e: ErreurBase) => ["PGRST106", "PGRST202", "PGRST205", "42P01", "3F000"].includes(e.code ?? "");

export function direErreur(e: ErreurBase): string {
  if (e.code === "PGRST202") return "Cette partie n'est pas encore ouverte : elle attend une mise à jour de Supabase (« socle_commun », puis « site_administration »).";
  if (pasInstallee(e)) return "La base du site n'est pas encore installée. Il manque la migration « site_equipe » dans Supabase ou la base D1 du site.";
  switch (e.code) {
    case "40001": return "Quelqu'un a enregistré cet article pendant que tu écrivais. Copie ton texte, recharge la page, puis reporte tes changements.";
    case "23505": return "Cette adresse est déjà prise. Choisis-en une autre.";
    case "23503": return "Cet élément est encore utilisé ailleurs. Change d'abord ce qui s'en sert.";
    case "23514": return "Un champ ne respecte pas les règles : vérifie la longueur du titre, du résumé, du texte et l'adresse.";
    case "42501": return "Ton accès ne permet pas cette action.";
    case "P0001": case "P0002": return e.message;
    default: return "L'action n'a pas abouti. Vérifie ta connexion et réessaie.";
  }
}

export type EtatArticle = "brouillon" | "programme" | "publie" | "archive";
export const etatDe = (a: Pick<LigneArticle, "statut" | "publie_le">, maintenant = Date.now()): EtatArticle =>
  a.statut === "publie" ? (a.publie_le && Date.parse(a.publie_le) > maintenant ? "programme" : "publie") : a.statut === "archive" ? "archive" : "brouillon";
export const ETATS: Record<EtatArticle, { label: string; ton: "neutre" | "vert" | "or" | "info" }> = {
  brouillon: { label: "Brouillon", ton: "or" },
  programme: { label: "Programmé", ton: "info" },
  publie: { label: "En ligne", ton: "vert" },
  archive: { label: "Archivé", ton: "neutre" },
};

/** Demande au site public d'oublier ses pages gardées en mémoire. Sans réponse, elles se renouvellent seules en cinq minutes. */
export async function rafraichirSite(): Promise<boolean> {
  try {
    const r = await fetch("/api/site/rafraichir", { method: "POST", keepalive: true, headers: { Authorization: `Bearer ${await jetonCourant()}` } });
    return r.ok;
  } catch {
    return false;
  }
}

/** Importe les textes livrés avec le code qui ne sont pas encore dans la base. Renvoie leur nombre. */
export async function importerArticlesLivres(presents: string[], livres: ArticlePublic[]): Promise<{ nombre: number; erreur?: string }> {
  const lignes = livres.filter((a) => !presents.includes(a.slug)).map(({ modifie_le: _m, ...a }) => ({ ...a, statut: "publie", origine: "depot" }));
  if (!lignes.length) return { nombre: 0 };
  const { error } = await contenu("articles").insert(lignes);
  return error ? { nombre: 0, erreur: direErreur(error) } : { nombre: lignes.length };
}

const MOMENT = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
export const formaterMoment = (iso: string) => MOMENT.format(new Date(iso));

/** Une photo trop petite serait floue à l'écran : la médiathèque la refuse (règles de marque). */
export class PhotoTropPetite extends Error {}
export class PhotoFloue extends Error {}

/** Réduit une photo avant l'envoi : 1 920 px au plus grand côté, en WebP. */
export async function reduireImage(fichier: File): Promise<{ blob: Blob; largeur: number; hauteur: number }> {
  const image = await createImageBitmap(fichier);
  if (Math.max(image.width, image.height) < 1200) { image.close(); throw new PhotoTropPetite(); }
  const echelle = Math.min(1, 1920 / Math.max(image.width, image.height));
  const toile = document.createElement("canvas");
  toile.width = Math.round(image.width * echelle);
  toile.height = Math.round(image.height * echelle);
  const ctx = toile.getContext("2d");
  if (!ctx) throw new Error("image");
  ctx.drawImage(image, 0, 0, toile.width, toile.height);
  image.close();
  const { data } = ctx.getImageData(0, 0, toile.width, toile.height);
  const gris = new Uint8ClampedArray(data.length / 4);
  for (let i = 0; i < gris.length; i++) gris[i] = data[i * 4] * 0.299 + data[i * 4 + 1] * 0.587 + data[i * 4 + 2] * 0.114;
  if (nettete(gris, toile.width, toile.height) < NETTETE_MIN) throw new PhotoFloue();
  const blob = await new Promise<Blob | null>((ok) => toile.toBlob(ok, "image/webp", 0.82));
  if (!blob) throw new Error("image");
  return { blob, largeur: toile.width, hauteur: toile.height };
}


/** Range un fichier sur Cloudflare R2 et crée sa fiche. Le serveur vérifie l'accès, la nature du fichier et son poids. */
export async function envoyerFichier(fichier: Blob, nom: string, mesures?: { largeur: number; hauteur: number }): Promise<{ data: { url: string }; error: null } | { data: null; error: ErreurBase }> {
  const f = new FormData();
  f.set("fichier", fichier);
  f.set("nom", nom.replace(/\.[^.]+$/, ""));
  if (mesures) { f.set("largeur", String(mesures.largeur)); f.set("hauteur", String(mesures.hauteur)); }
  try {
    const r = await fetch("/api/site/fichiers", { method: "POST", headers: { Authorization: `Bearer ${await jetonCourant()}` }, body: f });
    return (await r.json()) as { data: { url: string }; error: null } | { data: null; error: ErreurBase };
  } catch {
    return { data: null, error: { message: "Le site ne répond pas." } };
  }
}
