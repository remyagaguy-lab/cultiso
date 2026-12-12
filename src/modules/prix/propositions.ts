// Proposer un prix du terrain : écrit en base (« propose »), relu par Cultiso avant toute publication.
import type { SupabaseClient } from "@supabase/supabase-js";
import { schema } from "@/core/schema-core";

export interface ProduitPrix {
  id: string;
  nom: string;
  /** Dernier prix validé au kilo, s'il y en a un. */
  reference: number | null;
}

export interface MaProposition {
  id: string;
  produit: string;
  prix: number;
  date: string;
  statut: "propose" | "valide" | "rejete";
}

function verifier<T>(reponse: { data: T | null; error: { message: string } | null }, quoi: string): T {
  if (reponse.error) throw new Error(`${quoi} : ${reponse.error.message}`);
  return reponse.data as T;
}

export async function lirePropositions(client: SupabaseClient, utilisateurId: string): Promise<{ produits: ProduitPrix[]; miennes: MaProposition[] }> {
  const prix = schema(client, "prix");
  const [produits, references, miennes] = await Promise.all([
    schema(client, "ref").from("produits").select("id, nom").order("nom"),
    prix.from("releves").select("produit_id, prix").eq("statut", "valide").eq("unite", "kg").order("date_releve", { ascending: false }).limit(1000),
    prix.from("releves").select("id, produit_id, prix, date_releve, statut").eq("contributeur", utilisateurId).order("cree_le", { ascending: false }).limit(20),
  ]);
  const derniers = new Map<string, number>();
  for (const r of verifier<{ produit_id: string; prix: number }[]>(references, "références")) {
    if (!derniers.has(r.produit_id)) derniers.set(r.produit_id, Number(r.prix));
  }
  const liste = verifier<{ id: string; nom: string }[]>(produits, "produits");
  const noms = new Map(liste.map((p) => [p.id, p.nom]));
  return {
    produits: liste.map((p) => ({ ...p, reference: derniers.get(p.id) ?? null })),
    miennes: verifier<{ id: string; produit_id: string; prix: number; date_releve: string; statut: MaProposition["statut"] }[]>(miennes, "tes propositions").map((r) => ({
      id: r.id,
      produit: noms.get(r.produit_id) ?? "Produit",
      prix: Number(r.prix),
      date: r.date_releve,
      statut: r.statut,
    })),
  };
}

export async function proposerPrix(client: SupabaseClient, produitId: string, prixKg: number, jour: Date = new Date()): Promise<void> {
  verifier(await schema(client, "prix").from("releves").insert({ produit_id: produitId, prix: prixKg, unite: "kg", date_releve: jour.toISOString().slice(0, 10) }), "proposition");
}
