import type { MetadataRoute } from "next";
import { CATALOGUE } from "@/contenu/catalogue";
import { FILIERES } from "@/contenu/filieres";
import { PAGES_SITE } from "@/contenu/pages";
import { lireArticles, lireCategories } from "@/lib/site/articles";
import { lienArticle } from "@/lib/site/types";

export const revalidate = 3600;
const SITE = "https://www.cultiso.com";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [articles, categories] = await Promise.all([lireArticles(), lireCategories()]);
  return [
    ...PAGES_SITE.map((p) => ({ url: `${SITE}${p.chemin === "/" ? "" : p.chemin}` })),
    { url: `${SITE}/discuter` },
    { url: `${SITE}/cours-des-prix`, changeFrequency: "daily" as const },
    ...CATALOGUE.map((p) => ({ url: `${SITE}/catalogue/${p.slug}` })),
    ...FILIERES.map((f) => ({ url: `${SITE}/filieres/${f.slug}` })),
    ...categories.filter((c) => articles.some((a) => a.categorie === c.cle)).map((c) => ({ url: `${SITE}/blog/categorie/${c.cle}` })),
    ...articles.map((a) => ({ url: `${SITE}${lienArticle(a.slug)}`, lastModified: a.modifie_le })),
    ...["/mentions-legales", "/confidentialite", "/cgv", "/credits-photos"].map((c) => ({ url: `${SITE}${c}` })),
  ];
}
