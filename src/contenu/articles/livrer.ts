import type { ArticlePublic } from "@/lib/site/types";

type Livre = Pick<ArticlePublic, "slug" | "titre" | "resume" | "contenu" | "points_cles" | "categorie" | "image_url" | "image_alt" | "publie_le"> & Partial<ArticlePublic>;

/** Un texte livré avec le code. Une fois importé dans l'administration, c'est la base qui commande. */
export const livrer = (a: Livre): ArticlePublic => ({
  type: "article", anciens_slugs: [], auteur: "Équipe Cultiso", appel_titre: "", appel_label: "", appel_lien: "",
  seo_titre: "", seo_description: "", a_la_une: false, modifie_le: a.publie_le, ...a, contenu: a.contenu.trim(),
});
