import { cache } from "react";
import { createClient } from "@supabase/supabase-js";
import { adressePhoto } from "@/contenu/photos";
import { CATALOGUE, type ProduitCatalogue } from "@/contenu/catalogue";
import { calculerCours, coursDuProduit, type LigneCours, type Releve } from "./cours";

export const imageProduit = (p: ProduitCatalogue, largeur: 640 | 1200 = 640) => (p.photo ? adressePhoto(p.photo, largeur) : `/images/produits/${p.slug}.svg`);
const CATEGORIES = ["produit_vegetal", "produit_animal", "produit_halieutique", "produit_transforme", "coproduit", "autre"];
const PAGE = 1000;

/** Tous les relevés publics, page par page (la base en donne mille à la fois). Clé anonyme : seul ce qui est public sort. */
const lireTout = cache(async (): Promise<Releve[]> => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !cle) return [];
  const base = createClient(url, cle, { auth: { persistSession: false } });
  const tout: Releve[] = [];
  for (let debut = 0; debut < 20 * PAGE; debut += PAGE) {
    const { data, error } = await base.schema("prix").from("releves_publics").select("produit_nom, unite_libelle, marche_nom, prix, date_releve")
      .in("categorie", CATEGORIES).order("date_releve", { ascending: false }).order("id").range(debut, debut + PAGE - 1);
    if (error) throw new Error(error.message);
    for (const l of data as { produit_nom: string; unite_libelle: string; marche_nom: string | null; prix: number; date_releve: string }[]) tout.push({ nom: l.produit_nom, unite: l.unite_libelle, ville: l.marche_nom, prix: Number(l.prix), date: l.date_releve });
    if (data.length < PAGE) break;
  }
  return tout;
});

export interface DonneesMarche { lignes: LigneCours[]; autres: LigneCours[]; panne: boolean }
/** Le catalogue avec ses prix, puis les produits relevés que le catalogue ne présente pas encore. */
export async function chargerMarche(): Promise<DonneesMarche> {
  try {
    const releves = await lireTout();
    const lignes = CATALOGUE.flatMap((p): LigneCours[] => {
      const cours = coursDuProduit(p, releves);
      return cours ? [{ slug: p.slug, nom: p.nom, rayon: p.rayon, image: imageProduit(p), dessin: !p.photo, annonce: p.annonce, cours }] : [];
    });
    const connus = new Set(CATALOGUE.flatMap((p) => p.noms.map((n) => `${n}|${p.unite}`)));
    const cles = [...new Set(releves.map((r) => `${r.nom}|${r.unite}`))].filter((k) => !connus.has(k));
    const autres = cles.flatMap((k): LigneCours[] => {
      const [nom, unite] = k.split("|");
      const cours = calculerCours(releves.filter((r) => r.nom === nom && r.unite === unite), unite);
      return cours ? [{ slug: "", nom: nom.replace(/ \(annonce\)$/, ""), rayon: "Autres", image: "", dessin: true, annonce: nom.endsWith("(annonce)"), cours }] : [];
    }).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
    return { lignes, autres, panne: false };
  } catch (e) {
    console.error("Prix du marché indisponibles :", e);
    return { lignes: [], autres: [], panne: true };
  }
}
