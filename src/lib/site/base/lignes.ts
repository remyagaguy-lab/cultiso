/** Les lignes de la base du site (cloudflare/d1/migrations), telles que l'application les manipule. */
export interface LignesSite {
  articles: {
    id: string; type: string; slug: string; anciens_slugs: string[]; titre: string; resume: string; contenu: string; points_cles: string[];
    categorie: string; image_url: string | null; image_alt: string; auteur: string; appel_titre: string; appel_label: string; appel_lien: string;
    seo_titre: string; seo_description: string; a_la_une: boolean; origine: string; statut: string; publie_le: string | null; version: number; cree_le: string; modifie_le: string;
  };
  articles_versions: { article_id: string; version: number; titre: string; resume: string; contenu: string; enregistree_le: string };
  categories: { cle: string; nom: string; description: string; ordre: number };
  pages: { cle: string; titre: string | null; texte: string | null; photo_url: string | null; photo_alt: string | null; seo_titre: string | null; seo_description: string | null; modifie_le: string; modifie_par: string | null };
  reglages: { cle: string; valeur: Record<string, unknown>; modifie_le: string; modifie_par: string | null };
  aide: { id: string; rubrique: string; question: string; reponse: string; ordre: number; publie: boolean; modifie_le: string; modifie_par: string | null };
  medias: { id: string; type: "photo" | "document"; url: string; chemin: string; nom: string; alt: string; credit: string; largeur: number | null; hauteur: number | null; poids: number; cree_le: string; cree_par: string | null };
  messages: { id: string; nom: string; contact: string; sujet: string; message: string; statut: string; note_interne: string; cree_le: string };
  journal: { id: number; le: string; par: string | null; action: string; objet: string; cible: string; detail: string };
}
export type TableSite = keyof LignesSite;

export type Filtre = [colonne: string, sorte: "eq" | "in" | "contient", valeur: unknown];
export interface Demande {
  table: TableSite;
  action: "lire" | "creer" | "modifier" | "poser" | "supprimer";
  /** Colonnes voulues en retour. Absent pour une écriture : rien n'est renvoyé. */
  colonnes?: string[];
  lignes?: Record<string, unknown>[];
  filtres?: Filtre[];
  ordre?: [colonne: string, sens: "asc" | "desc"][];
  limite?: number;
  depart?: number;
  compter?: boolean;
  /** Le nombre seul, sans les lignes. */
  tete?: boolean;
}
export interface ErreurSite { code: string; message: string }
export type Reponse = { data: Record<string, unknown>[] | null; error: null; count: number | null } | { data: null; error: ErreurSite; count: null };
