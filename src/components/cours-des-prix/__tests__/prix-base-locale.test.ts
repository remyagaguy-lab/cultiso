/**
 * @jest-environment node
 *
 * Les cours des prix lus sur la base Supabase LOCALE (Docker), avec la seule clé anonyme.
 * Lancement : `npm run test:base-locale`. Ignoré dans `npm test`.
 */
import { createClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { chargerDonneesCoursDesPrix, lireReleves } from "../donneesPrix";

const decrire = process.env.CULTISIA_BASE_LOCALE === "1" ? describe : describe.skip;

decrire("base locale : cours des prix publics", () => {
  const marche = `Marché d'essai ${randomUUID().slice(0, 8)}`;
  const intrant = `essai_${randomUUID().slice(0, 8)}`;
  let nettoyer: () => Promise<void> = async () => {};

  beforeAll(async () => {
    const statut: { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string } = JSON.parse(
      execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }),
    );
    process.env.NEXT_PUBLIC_SUPABASE_URL = statut.API_URL;
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = statut.ANON_KEY;

    const service = createClient(statut.API_URL, statut.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const prix = service.schema("prix");
    const ref = service.schema("ref");
    const lieu = await prix.from("marches").insert({ nom: marche }).select("id").single();
    const produit = await ref
      .from("produits")
      .insert({ code: intrant, nom: "Engrais d'essai", categorie: "intrant", unite_defaut: "kg" })
      .select("id")
      .single();
    const mais = await ref.from("produits").select("id").eq("code", "mais_grain").single();
    if (lieu.error || produit.error || mais.error) throw lieu.error ?? produit.error ?? mais.error;

    const releve = (produit_id: string, montant: number, statutReleve: string, date_releve: string, unite = "kg") => ({
      produit_id,
      marche_id: lieu.data.id,
      prix: montant,
      unite,
      date_releve,
      statut: statutReleve,
    });
    const releves = await prix.from("releves").insert([
      releve(mais.data.id, 310, "valide", "2026-11-01"),
      releve(mais.data.id, 16000, "valide", "2026-11-03", "sac_50kg"),
      releve(mais.data.id, 999, "propose", "2026-11-05"),
      releve(produit.data.id, 500, "valide", "2026-11-04"),
    ]);
    if (releves.error) throw releves.error;

    nettoyer = async () => {
      await prix.from("releves").delete().eq("marche_id", lieu.data.id);
      await prix.from("marches").delete().eq("id", lieu.data.id);
      await ref.from("produits").delete().eq("id", produit.data.id);
    };
  }, 120_000);

  afterAll(async () => {
    await nettoyer();
  });

  it("ne sort que les relevés validés, sans les intrants, avec l'unité du relevé", async () => {
    const releves = await lireReleves({ location: marche }, 50);
    expect(releves.map((r) => [r.price, r.product?.default_unit, r.product?.category])).toEqual([
      [16000, "sac de 50 kg", "Végétal"],
      [310, "kilogramme", "Végétal"],
    ]);
  });

  it("filtre par catégorie et liste les produits et marchés connus", async () => {
    expect(await lireReleves({ location: marche, category: "Végétal" }, 50)).toHaveLength(2);
    expect(await lireReleves({ location: marche, category: "Animal" }, 50)).toEqual([]);
    expect(await lireReleves({ category: "Inconnue" }, 50)).toEqual([]);
    const donnees = await chargerDonneesCoursDesPrix();
    expect(donnees.locations).toContain(marche);
    expect(donnees.products.map((p) => p.name)).toContain("Maïs grain");
    expect(donnees.products.map((p) => p.name)).not.toContain("Engrais d'essai");
  });
});
