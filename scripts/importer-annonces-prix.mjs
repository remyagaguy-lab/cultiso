// Importe les annonces de prix WhatsApp (src/data/prix_extraits_togo.json) dans prix.releves.
// Base LOCALE uniquement pour l'instant : l'import en ligne attend le feu vert de Remyaga.
// Un prix demandé par un vendeur entre « proposé » ; --valider l'affiche sur la base locale.
// Le vendeur (numéro de téléphone) n'est jamais importé. Une annonce à l'unité inconnue est écartée.
// Usage : npm run db:start, puis node scripts/importer-annonces-prix.mjs [--valider]
import { createClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";

const { annoncesVersReleves, SOURCE_ANNONCES } = await import("../src/cultisia/prix/annonces.ts");

const statut = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
if (!/^http:\/\/(127\.0\.0\.1|localhost)/.test(statut.API_URL)) {
  console.error("Refus : ce script n'écrit que dans la base locale.");
  process.exit(1);
}
const admin = createClient(statut.API_URL, statut.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
const ref = admin.schema("ref");
const prix = admin.schema("prix");

async function verifier(requete) {
  const { data, error } = await requete;
  if (error) throw error;
  return data;
}

/** Unités des annonces vers ref.unites. Sans unité dite, le prix s'entend à l'unité. */
const UNITES = {
  "unité": "unite", kg: "kg", kilo: "kg", kilos: "kg", tonne: "t", l: "l", hectare: "ha",
  "tête": "tete", male: "tete", femelle: "tete", "sac de 50 kg": "sac_50kg",
};
const unite = (u) => (u ? UNITES[u] : "unite");
const code = (nom) => nom.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 60);

const annonces = JSON.parse(readFileSync(new URL("../src/data/prix_extraits_togo.json", import.meta.url), "utf8"));
const releves = annoncesVersReleves(annonces).filter((r) => unite(r.unite) && code(r.produit));

const source = await verifier(
  ref.from("sources").upsert({ code: "annonces_whatsapp", nom: SOURCE_ANNONCES }, { onConflict: "code" }).select("id").single(),
);

const produits = new Map((await verifier(ref.from("produits").select("id, code"))).map((p) => [p.code, p.id]));
const marches = new Map((await verifier(prix.from("marches").select("id, nom").eq("pays", "TG"))).map((m) => [m.nom, m.id]));

let produitsCrees = 0;
for (const r of releves) {
  const c = code(r.produit);
  if (!produits.has(c)) {
    const cree = await verifier(
      ref.from("produits").insert({ code: c, nom: r.produit, categorie: "autre", unite_defaut: unite(r.unite) }).select("id").single(),
    );
    produits.set(c, cree.id);
    produitsCrees++;
  }
  if (r.lieu && !marches.has(r.lieu)) {
    const cree = await verifier(prix.from("marches").insert({ nom: r.lieu }).select("id").single());
    marches.set(r.lieu, cree.id);
  }
}

// Relancer le script remplace l'import précédent au lieu de le doubler.
await verifier(prix.from("releves").delete().eq("source_id", source.id));
await verifier(
  prix.from("releves").insert(
    releves.map((r) => ({
      produit_id: produits.get(code(r.produit)),
      marche_id: r.lieu ? marches.get(r.lieu) : null,
      prix: r.prix,
      unite: unite(r.unite),
      date_releve: r.date,
      source_id: source.id,
      statut: process.argv.includes("--valider") ? "valide" : "propose",
    })),
  ),
);
console.log(`${releves.length} relevés importés sur ${annonces.length} annonces (${produitsCrees} produits créés).`);
