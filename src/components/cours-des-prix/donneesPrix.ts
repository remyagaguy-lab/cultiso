import { createClient } from "@supabase/supabase-js";
import type { PriceRecord, Product } from "@/types/prices";

/** Catégories du catalogue montrées dans les cours (ni intrants, ni services, ni équipements, ni emballages). */
const CATEGORIES: Record<string, string> = {
  produit_vegetal: "Végétal",
  produit_animal: "Animal",
  produit_halieutique: "Poisson",
  produit_transforme: "Transformé",
  coproduit: "Coproduit",
  autre: "Autre",
};

export interface FiltresPrix {
  productId?: string;
  location?: string;
  category?: string;
}

export interface DonneesCoursDesPrix {
  products: Product[];
  locations: string[];
  initialData: PriceRecord[];
}

/** Ligne de la vue `prix.releves_publics`. */
interface RelevePublic {
  id: string;
  produit_id: string;
  produit_nom: string;
  categorie: string;
  marche_nom: string | null;
  pays: string;
  prix: number;
  unite_libelle: string;
  date_releve: string;
  cree_le: string;
}

const COLONNES = "id, produit_id, produit_nom, categorie, marche_nom, pays, prix, unite_libelle, date_releve, cree_le";

function versReleve(l: RelevePublic): PriceRecord {
  return {
    id: l.id,
    product_id: l.produit_id,
    price: Number(l.prix),
    location: l.marche_nom,
    country: l.pays,
    record_date: l.date_releve,
    created_at: l.cree_le,
    // L'unité est celle du relevé, pas l'unité habituelle du produit.
    product: {
      id: l.produit_id,
      name: l.produit_nom,
      category: CATEGORIES[l.categorie] ?? "Autre",
      default_unit: l.unite_libelle,
    },
  };
}

/** Relevés validés, du plus récent au plus ancien. Clé anonyme : la base n'ouvre que ce qui est public. */
export async function lireReleves(filtres: FiltresPrix, limite: number): Promise<PriceRecord[]> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle) return [];

  const categories = Object.keys(CATEGORIES).filter((c) => !filtres.category || CATEGORIES[c] === filtres.category);
  if (categories.length === 0) return [];

  let requete = createClient(url, cle, { auth: { persistSession: false } })
    .schema("prix")
    .from("releves_publics")
    .select(COLONNES)
    .in("categorie", categories)
    .order("date_releve", { ascending: false })
    .order("cree_le", { ascending: false });
  if (filtres.productId) requete = requete.eq("produit_id", filtres.productId);
  if (filtres.location) requete = requete.eq("marche_nom", filtres.location);

  const { data, error } = await requete.limit(limite);
  if (error) throw new Error(error.message);
  return ((data ?? []) as unknown as RelevePublic[]).map(versReleve);
}

export async function chargerDonneesCoursDesPrix(): Promise<DonneesCoursDesPrix> {
  try {
    const releves = await lireReleves({}, 2000);
    const produits = new Map<string, Product>();
    const marches = new Set<string>();
    for (const r of releves) {
      if (r.product && !produits.has(r.product.id)) produits.set(r.product.id, r.product);
      if (r.location) marches.add(r.location);
    }
    return {
      products: Array.from(produits.values()).sort((a, b) => a.name.localeCompare(b.name, "fr")),
      locations: Array.from(marches).sort((a, b) => a.localeCompare(b, "fr")),
      initialData: releves.slice(0, 100),
    };
  } catch (err) {
    console.error("Erreur lors du chargement des cours des prix:", err);
    return { products: [], locations: [], initialData: [] };
  }
}
