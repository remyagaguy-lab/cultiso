/** Contenu du site public : les textes sont dans la base du site (Cloudflare D1), l'équipe et les demandes de démo dans Supabase. */
import type { Database } from "@/types/supabase";
import type { LignesSite } from "./base/lignes";

export type LigneArticle = LignesSite["articles"];
export type EcritureArticle = Partial<LigneArticle>;
export type Categorie = LignesSite["categories"];
export type MembreEquipe = Database["site"]["Tables"]["equipe"]["Row"];
export type MessageContact = LignesSite["messages"];
export type DemandeDemoRecue = Database["compte"]["Tables"]["demandes_demo"]["Row"];

/** Une « page » est une page libre du site, à l'adresse /page/…, hors du blog. */
export type TypeArticle = "article" | "guide" | "page";

/** Ce que le site public affiche. */
export type ArticlePublic = Pick<
  LigneArticle,
  | "slug" | "anciens_slugs" | "titre" | "resume" | "contenu" | "points_cles" | "categorie" | "image_url" | "image_alt"
  | "auteur" | "appel_titre" | "appel_label" | "appel_lien" | "seo_titre" | "seo_description" | "a_la_une" | "modifie_le"
> & { type: TypeArticle; publie_le: string };

/** Une carte n'a pas besoin du texte complet. */
export type CarteArticle = Pick<ArticlePublic, "slug" | "type" | "titre" | "resume" | "categorie" | "image_url" | "image_alt" | "publie_le"> & { minutes: number };

/** Catégories de départ, identiques à celles de cloudflare/d1/migrations/0001_site.sql. */
export const CATEGORIES_DEPART: Categorie[] = [
  { cle: "marches", nom: "Marchés et prix", description: "Lire les prix, choisir son moment et son marché.", ordre: 10 },
  { cle: "cultures", nom: "Cultures et climat", description: "Pluie, rendements et choix de culture, chiffres du Togo à l'appui.", ordre: 20 },
  { cle: "elevage", nom: "Élevage et pisciculture", description: "Volaille, petits ruminants et poisson : calculer avant de lancer.", ordre: 30 },
  { cle: "transformation", nom: "Transformation", description: "Le vrai coût de ce que tu produis.", ordre: 40 },
  { cle: "financement", nom: "Projets et financement", description: "Monter un projet et un dossier qui se défendent.", ordre: 50 },
  { cle: "gestion", nom: "Gérer son exploitation", description: "Tenir sa campagne, sa caisse et son équipe.", ordre: 60 },
  { cle: "cultisia", nom: "Cultisia et numérique", description: "Bien se servir de l'intelligence artificielle au champ.", ordre: 70 },
];

export const SUJETS_CONTACT = [
  { cle: "question", label: "Une question sur Cultiso" },
  { cle: "compte", label: "Un problème avec mon compte" },
  { cle: "partenariat", label: "Un partenariat" },
  { cle: "candidature", label: "Rejoindre l'équipe ou devenir expert" },
  { cle: "donnees", label: "Mes données personnelles" },
  { cle: "autre", label: "Autre chose" },
] as const;

export const lienArticle = (slug: string, type: string = "article") => (type === "page" ? `/page/${slug}` : `/blog/${slug}`);
export const minutesDeLecture = (contenu: string) => Math.max(1, Math.round(contenu.split(/\s+/).filter(Boolean).length / 200));

const JOUR = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Lome" });
export const formaterJour = (iso: string) => JOUR.format(new Date(iso)).replace(/^1 /, "1er ");

export function versSlug(texte: string): string {
  return texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/œ/gi, "oe").replace(/æ/gi, "ae").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100).replace(/-+$/, "");
}

export function enCarte(a: ArticlePublic): CarteArticle {
  return { slug: a.slug, type: a.type, titre: a.titre, resume: a.resume, categorie: a.categorie, image_url: a.image_url, image_alt: a.image_alt, publie_le: a.publie_le, minutes: minutesDeLecture(a.contenu) };
}
