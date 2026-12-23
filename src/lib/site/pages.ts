import type { Metadata } from "next";
import { cache } from "react";
import { versSource, type SourcePhoto } from "@/components/site/Photo";
import { pageDepart } from "@/contenu/pages";
import { lireSite } from "./lecture";
import { fr } from "./typo";

export interface PageLue { titre: string; texte: string; photo: SourcePhoto | null; seoTitre: string; seoDescription: string; chemin: string }

/** Une seule lecture par page affichée, même si le titre et le contenu la demandent chacun. */
const lignePage = cache(async (cle: string) => (await lireSite("pages", "SELECT * FROM pages WHERE cle = ?", cle))?.[0]);

/** L'ouverture d'une page : ce que l'administration a changé, sinon le texte livré avec le code. */
export async function lirePage(cle: string): Promise<PageLue> {
  const d = pageDepart(cle);
  const l = await lignePage(cle);
  return {
    titre: fr(l?.titre || d.titre), texte: fr(l?.texte || d.texte), chemin: d.chemin,
    photo: versSource(l?.photo_url, l?.photo_alt ?? "") ?? d.photo ?? null,
    seoTitre: l?.seo_titre || d.seoTitre, seoDescription: l?.seo_description || d.seoDescription,
  };
}

export async function metaPage(cle: string): Promise<Metadata> {
  const p = await lirePage(cle);
  return { title: p.seoTitre, description: p.seoDescription, alternates: { canonical: p.chemin }, openGraph: { title: p.seoTitre, description: p.seoDescription, url: p.chemin } };
}
