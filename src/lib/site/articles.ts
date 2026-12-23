/**
 * Lecture publique des articles, côté serveur.
 * La base commande ; les textes livrés avec le code (src/contenu/articles) servent tant qu'ils n'ont pas été importés
 * dans l'administration, ou si la base ne répond pas. Le site n'est donc jamais vide.
 */
import { cache } from "react";
import { ARTICLES_LIVRES } from "@/contenu/articles";
import { lireSite as lire } from "./lecture";
import { CATEGORIES_DEPART, type ArticlePublic, type Categorie } from "./types";

const CHAMPS = "type,slug,anciens_slugs,titre,resume,contenu,points_cles,categorie,image_url,image_alt,auteur,appel_titre,appel_label,appel_lien,seo_titre,seo_description,a_la_une,publie_le,modifie_le";

/** Assemble la base et les textes livrés. Séparé de la lecture pour être testé. */
export function assembler(base: ArticlePublic[] | null, importees: string[] | null, livres: ArticlePublic[], maintenant = Date.now()): ArticlePublic[] {
  const pris = new Set([...(importees ?? []), ...(base ?? []).flatMap((a) => [a.slug, ...a.anciens_slugs])]);
  const tous = [...(base ?? []), ...livres.filter((a) => !pris.has(a.slug))].filter((a) => Date.parse(a.publie_le) <= maintenant);
  tous.sort((a, b) => Date.parse(b.publie_le) - Date.parse(a.publie_le) || a.slug.localeCompare(b.slug));
  // Une seule « une » : celle de la base d'abord, sinon la plus récente.
  const une = (base ?? []).find((a) => a.a_la_une) ?? tous.find((a) => a.a_la_une);
  return tous.map((a) => ({ ...a, a_la_une: a.slug === une?.slug }));
}

/** Tout ce qui est en ligne, pages libres comprises. Une seule lecture par page affichée. */
const lireTout = cache(async (): Promise<ArticlePublic[]> => {
  const [base, importees] = await Promise.all([
    lire<"articles", ArticlePublic>("articles", `SELECT ${CHAMPS} FROM articles WHERE statut = 'publie' AND publie_le <= ? ORDER BY publie_le DESC LIMIT 300`, new Date().toISOString()),
    // Les textes livrés déjà importés, même retirés depuis : le site n'affiche plus leur version livrée.
    lire("articles", "SELECT slug, anciens_slugs FROM articles WHERE origine = 'depot'"),
  ]);
  return assembler(base, importees?.flatMap((a) => [a.slug, ...a.anciens_slugs]) ?? null, ARTICLES_LIVRES);
});

/** Le blog et les guides : une page libre n'y paraît jamais. */
export const lireArticles = async (): Promise<ArticlePublic[]> => (await lireTout()).filter((a) => a.type !== "page");
export const lirePagesLibres = async (): Promise<ArticlePublic[]> => (await lireTout()).filter((a) => a.type === "page");

export async function lireCategories(): Promise<Categorie[]> {
  const c = await lire("categories", "SELECT cle, nom, description, ordre FROM categories ORDER BY ordre");
  return c?.length ? c : CATEGORIES_DEPART;
}

/** L'article demandé, ou l'adresse actuelle si l'adresse demandée est une ancienne. */
export async function trouverArticle(slug: string): Promise<{ article: ArticlePublic; tous: ArticlePublic[] } | { versSlug: string } | null> {
  const tous = await lireArticles();
  const article = tous.find((a) => a.slug === slug);
  if (article) return { article, tous };
  const actuel = tous.find((a) => a.anciens_slugs.includes(slug));
  return actuel ? { versSlug: actuel.slug } : null;
}

/** Trois lectures pour continuer : même catégorie d'abord, puis les plus récentes. */
export function lecturesLiees(article: ArticlePublic, tous: ArticlePublic[], n = 3): ArticlePublic[] {
  const autres = tous.filter((a) => a.slug !== article.slug);
  return [...autres.filter((a) => a.categorie === article.categorie), ...autres.filter((a) => a.categorie !== article.categorie)].slice(0, n);
}
