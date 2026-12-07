import { createClient } from "@supabase/supabase-js";
import type { PriceRecord, Product } from "@/types/prices";

const HIDDEN_CATEGORIES = new Set(["SERVICE AGRICOLE", "CHARGE FIXE", "INTRANT", "SEMENCE"]);

export interface DonneesCoursDesPrix {
  products: Product[];
  locations: string[];
  initialData: PriceRecord[];
}

export async function chargerDonneesCoursDesPrix(): Promise<DonneesCoursDesPrix> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
  const supabaseKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    "";
  const supabase = supabaseUrl && supabaseKey ? createClient(supabaseUrl, supabaseKey) : null;

  let products: Product[] = [];
  let locations: string[] = [];
  let initialData: PriceRecord[] = [];

  if (!supabase) {
    return { products, locations, initialData };
  }

  try {
    const [productsRes, locationsRes, recordsRes] = await Promise.all([
      supabase.from("products").select("*").order("name"),
      supabase.from("price_records").select("location").not("location", "is", null).limit(2000),
      supabase
        .from("price_records")
        .select(
          `
            id,
            price,
            location,
            record_date,
            product_id,
            product:products (
              id,
              name,
              category,
              default_unit
            )
          `,
        )
        .order("record_date", { ascending: false })
        .limit(100),
    ]);

    if (productsRes.data) {
      products = productsRes.data as Product[];
    }

    if (locationsRes.data) {
      const locationsSet = new Set<string>();
      locationsRes.data.forEach((item) => {
        if (item.location) locationsSet.add(item.location);
      });
      locations = Array.from(locationsSet).sort();
    }

    if (recordsRes.data) {
      initialData = (recordsRes.data as unknown as PriceRecord[]).filter(
        (r) => r.product && !HIDDEN_CATEGORIES.has(r.product.category),
      );
    }
  } catch (err) {
    console.error("Erreur lors du chargement des cours des prix:", err);
  }

  return { products, locations, initialData };
}
