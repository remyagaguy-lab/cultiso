import { json } from "@/modules/cultiplan/http";
import { BASE_ABSENTE, lireMembre } from "@/lib/site/base/acces";
import { PDF_MAX, reconnaitre } from "@/lib/site/base/fichier";
import type { ErreurSite } from "@/lib/site/base/lignes";
import { ouvrirBase, ouvrirFichiers } from "@/lib/site/base/stockage";

const refuser = (error: ErreurSite, statut: number) => json({ data: null, error }, statut);
const mesure = (v: FormDataEntryValue | null) => { const n = Number(v); return Number.isInteger(n) && n > 0 && n < 20_000 ? n : null; };

/** Reçoit une photo (WebP, déjà réduite par le navigateur) ou un PDF, le range et crée sa fiche. */
export async function POST(req: Request): Promise<Response> {
  const acces = await lireMembre(req);
  if ("erreur" in acces) return refuser(acces.erreur, acces.statut);
  const trop = { code: "P0001", message: "Ce fichier est trop lourd : 20 Mo au plus pour un PDF." };
  if (Number(req.headers.get("Content-Length") ?? 0) > PDF_MAX + 100_000) return refuser(trop, 413);
  const [base, fichiers] = await Promise.all([ouvrirBase(), ouvrirFichiers()]);
  if (!base || !fichiers) return refuser(BASE_ABSENTE, 503);

  const f = await req.formData().catch(() => null);
  const fichier = f?.get("fichier");
  if (!f || !(fichier instanceof Blob)) return refuser({ code: "23514", message: "Fichier absent." }, 400);
  const contenu = new Uint8Array(await fichier.arrayBuffer());
  const sorte = reconnaitre(contenu);
  if (!sorte) return refuser({ code: "P0001", message: "Ce fichier n'est ni une photo ni un PDF." }, 415);
  if (contenu.length > sorte.max) return refuser(trop, 413);

  const id = crypto.randomUUID();
  const chemin = `${id}.${sorte.extension}`;
  const url = `/medias/${chemin}`;
  const nom = String(f.get("nom") ?? "").trim().slice(0, 160) || (sorte.type === "photo" ? "photo" : "document");
  const le = new Date().toISOString();
  try {
    await fichiers.poser(chemin, contenu, sorte.mime);
    await base.batch([
      base.prepare("INSERT INTO medias (id, type, url, chemin, nom, largeur, hauteur, poids, cree_le, cree_par) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
        .bind(id, sorte.type, url, chemin, nom, sorte.type === "photo" ? mesure(f.get("largeur")) : null, sorte.type === "photo" ? mesure(f.get("hauteur")) : null, contenu.length, le, acces.membre.id),
      base.prepare("INSERT INTO journal (le, par, action, objet, cible) VALUES (?, ?, 'cree', 'medias', ?)").bind(le, acces.membre.id, nom),
    ]);
  } catch (e) {
    console.error("[site] envoi de fichier", e);
    await fichiers.retirer(chemin).catch(() => undefined);
    return refuser({ code: "XX000", message: "Le fichier n'a pas pu être rangé." }, 500);
  }
  return json({ data: { url, nom, type: sorte.type }, error: null });
}
