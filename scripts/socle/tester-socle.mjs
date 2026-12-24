// Teste le schéma de base (supabase/migrations, scénarios dans supabase/tests) dans des bases ISOLÉES du conteneur Supabase local.
// Les bases s'appellent toutes « socle_v1_* » ; la base locale partagée (« postgres ») n'est jamais touchée.
//   1. un modèle reçoit la doublure d'Auth et les migrations ; il est gardé, et refait seulement si l'une d'elles change ;
//   2. chaque groupe de scénarios se joue dans sa propre copie, en parallèle ; les copies sont supprimées à la fin.
// Usage : npm run db:start (si besoin), puis node scripts/socle/tester-socle.mjs [début du nom d'un scénario]
//         node scripts/socle/tester-socle.mjs --nettoyer supprime les modèles.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DOSSIER = path.join(RACINE, "supabase", "migrations");
const TESTS = path.join(RACINE, "supabase", "tests");
const CONTENEUR = process.env.SOCLE_CONTENEUR ?? "supabase_db_cultiso.com";
// À partir d'ici, les migrations changent encore : elles forment un second modèle, posé sur le premier.
const EN_COURS = "20261224";
// L'ancien schéma public et les données volumineuses s'appuient sur des tables que la base de test n'a pas
// (public) ou sur un fichier gardé hors du dépôt (cantons).
const HORS_TEST = /^(20261218\d+_|20261222120000_|20261222121000_|20261222140000_)/;

function psql(base, sql) {
  return new Promise((resolve) => {
    const p = spawn("docker", ["exec", "-i", CONTENEUR, "psql", "-U", "supabase_admin", "-d", base, "-v", "ON_ERROR_STOP=1", "-qAt"]);
    let sortie = "";
    let erreur = "";
    p.stdout.setEncoding("utf8").on("data", (d) => (sortie += d));
    p.stderr.setEncoding("utf8").on("data", (d) => (erreur += d));
    p.on("close", (code) => resolve({ ok: code === 0, sortie: sortie.trim(), erreur: erreur.trim() }));
    p.stdin.on("error", () => {});
    p.stdin.end(sql);
  });
}

// Une seule connexion pour toute la liste ; \echo dit quel fichier est en cours si l'un d'eux casse.
async function jouer(base, fichiers) {
  const sql = fichiers.map((f) => `\\echo ▸ ${path.basename(f)}\n${readFileSync(f, "utf8")}\n`).join("");
  const r = await psql(base, sql);
  console.log(r.sortie);
  if (!r.ok) console.error(`✗ ${r.erreur.split("\n").filter((l) => !l.startsWith("NOTICE")).join("\n")}`);
  return r.ok;
}

async function modele(prefixe, fichiers, depuis) {
  const h = createHash("sha256").update(depuis ?? "");
  for (const f of fichiers) h.update(readFileSync(f));
  const nom = `${prefixe}_${h.digest("hex").slice(0, 12)}`;
  const anciennes = (await psql("postgres", `SELECT datname FROM pg_database WHERE datname LIKE '${prefixe}\\_%'`)).sortie.split("\n").filter(Boolean);
  if (anciennes.includes(nom)) return nom;
  for (const a of anciennes) await psql("postgres", `DROP DATABASE IF EXISTS ${a};`);
  const essai = `${prefixe}x`;
  await psql("postgres", `DROP DATABASE IF EXISTS ${essai};\nCREATE DATABASE ${essai}${depuis ? ` TEMPLATE ${depuis}` : ""};`);
  const ok = await jouer(essai, fichiers);
  await psql("postgres", ok ? `ALTER DATABASE ${essai} RENAME TO ${nom};` : `DROP DATABASE IF EXISTS ${essai};`);
  return ok ? nom : null;
}

const filtre = process.argv[2] ?? "";
if (filtre === "--nettoyer") {
  const r = await psql("postgres", "SELECT datname FROM pg_database WHERE datname LIKE 'socle\\_v1\\_%'");
  for (const b of r.sortie.split("\n").filter(Boolean)) await psql("postgres", `DROP DATABASE IF EXISTS ${b};`);
  process.exit(0);
}

const migrations = readdirSync(DOSSIER).filter((f) => /^\d+_.+\.sql$/.test(f) && !HORS_TEST.test(f)).sort();
const chemin = (f) => path.join(DOSSIER, f);
const stable = await modele("socle_v1_stable", [path.join(TESTS, "00_auth_stub.sql"), ...migrations.filter((f) => f < EN_COURS).map(chemin)]);
const complet = stable && (await modele("socle_v1_complet", migrations.filter((f) => f >= EN_COURS).map(chemin), stable));
if (!complet) process.exit(1);

// 10 à 29 : un même récit qui s'enchaîne. À partir de 30 : chaque scénario se suffit.
const scenarios = readdirSync(TESTS).filter((f) => /^[1-9]\d_.+\.sql$/.test(f) && f.startsWith(filtre)).sort();
const groupes = [scenarios.filter((f) => f < "30"), ...scenarios.filter((f) => f >= "30").map((f) => [f])].filter((g) => g.length > 0);
for (const [i] of groupes.entries()) await psql("postgres", `DROP DATABASE IF EXISTS socle_v1_essai${i};\nCREATE DATABASE socle_v1_essai${i} TEMPLATE ${complet};`);
const resultats = await Promise.all(groupes.map((g, i) => jouer(`socle_v1_essai${i}`, g.map((f) => path.join(TESTS, f)))));
for (const [i] of groupes.entries()) await psql("postgres", `DROP DATABASE IF EXISTS socle_v1_essai${i};`);
const vert = groupes.length > 0 && resultats.every(Boolean);
console.log(vert ? "✓ tous les scénarios passent" : "✗ au moins un scénario échoue");
process.exit(vert ? 0 : 1);
