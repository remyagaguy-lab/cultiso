// Charge la démo « Domaine de Kloto » dans le compte qui la présente. Relancer le script remet la démo à zéro.
//
//   npm run demo:charger -- --compte <adresse du compte>
//
// Le compte doit déjà exister (le script n'en crée aucun et ne demande aucun mot de passe) : il ouvre la session par un
// lien à usage unique fabriqué avec la clé de service, sans envoyer de message.
// Sans variables d'environnement, la base LOCALE est visée. Une base en ligne demande --en-ligne et les variables
// DEMO_API_URL, DEMO_CLE_ANON, DEMO_CLE_SERVICE (jamais affichées).
import { createClient } from "@supabase/supabase-js";
import { createJiti } from "jiti";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const argument = (nom) => {
  const i = process.argv.indexOf(nom);
  return i > 0 ? process.argv[i + 1] : undefined;
};
const compte = argument("--compte")?.trim().toLowerCase();
if (!compte) {
  console.error("Indique le compte : --compte <adresse>");
  process.exit(1);
}

let cible = { url: process.env.DEMO_API_URL, anon: process.env.DEMO_CLE_ANON, service: process.env.DEMO_CLE_SERVICE };
if (!cible.url) {
  const s = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
  cible = { url: s.API_URL, anon: s.ANON_KEY, service: s.SERVICE_ROLE_KEY };
}
if (!/127\.0\.0\.1|localhost/.test(cible.url) && !process.argv.includes("--en-ligne")) {
  console.error("Refus : base en ligne. Ajoute --en-ligne seulement avec le feu vert de Remyaga.");
  process.exit(1);
}

const sansSession = { auth: { persistSession: false, autoRefreshToken: false } };
const service = createClient(cible.url, cible.service, sansSession);

// Le compte d'abord : generateLink créerait un compte inconnu, ce que ce script ne doit jamais faire.
async function existe() {
  for (let page = 1; ; page++) {
    const { data, error } = await service.auth.admin.listUsers({ page, perPage: 200 });
    if (error) throw error;
    if (data.users.some((u) => u.email?.toLowerCase() === compte)) return true;
    if (data.users.length < 200) return false;
  }
}
if (!(await existe())) {
  console.error("Ce compte n'existe pas. Crée-le d'abord depuis la page d'inscription, puis relance.");
  process.exit(1);
}

const lien = await service.auth.admin.generateLink({ type: "magiclink", email: compte });
if (lien.error) throw lien.error;
const proprietaire = createClient(cible.url, cible.anon, sansSession);
const session = await proprietaire.auth.verifyOtp({ token_hash: lien.data.properties.hashed_token, type: "magiclink" });
if (session.error) throw session.error;

const jiti = createJiti(import.meta.url, { alias: { "@": fileURLToPath(new URL("../../src", import.meta.url)) } });
const { chargerDemo } = await jiti.import("../../src/modules/demo/charger.ts");
const bilan = await chargerDemo({ service, proprietaire, proprietaireId: session.data.user.id });
console.log(JSON.stringify(bilan, null, 2));
await proprietaire.auth.signOut();
