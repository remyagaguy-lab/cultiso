// Teste le schéma de base (supabase/migrations, scénarios dans supabase/tests) dans une base ISOLÉE du conteneur Supabase local.
// Crée la base « socle_v1_test », applique la doublure d'Auth, les migrations dans l'ordre, puis le scénario,
// et supprime la base à la fin. La base locale partagée (« postgres ») n'est jamais touchée.
// Usage : npm run db:start (si besoin), puis node scripts/socle/tester-socle.mjs
import { spawnSync } from "node:child_process";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const DOSSIER = path.join(RACINE, "supabase", "migrations");
const TESTS = path.join(RACINE, "supabase", "tests");
const CONTENEUR = process.env.SOCLE_CONTENEUR ?? "supabase_db_cultiso.com";
const BASE = "socle_v1_test";

function psql(base, sql, titre) {
  const r = spawnSync("docker", ["exec", "-i", CONTENEUR, "psql", "-U", "supabase_admin", "-d", base, "-v", "ON_ERROR_STOP=1", "-q"], {
    input: sql,
    encoding: "utf8",
  });
  if (r.status !== 0) {
    console.error(`\n✗ ${titre}\n${r.stderr || r.stdout}`);
    return false;
  }
  if (r.stdout.trim()) console.log(r.stdout.trim());
  console.log(`✓ ${titre}`);
  return true;
}

const fichiers = readdirSync(DOSSIER).filter((f) => /^\d{4}_.+\.sql$/.test(f)).sort();
let ok = psql("postgres", `DROP DATABASE IF EXISTS ${BASE};\nCREATE DATABASE ${BASE};`, `base ${BASE} créée`);
ok &&= psql(BASE, readFileSync(path.join(TESTS, "00_auth_stub.sql"), "utf8"), "doublure d'Auth");
for (const f of fichiers) {
  if (!ok) break;
  ok = psql(BASE, readFileSync(path.join(DOSSIER, f), "utf8"), f);
}
for (const f of readdirSync(TESTS).filter((f) => /^[1-9]\d_.+\.sql$/.test(f)).sort()) {
  if (!ok) break;
  ok = psql(BASE, readFileSync(path.join(TESTS, f), "utf8"), f);
}
psql("postgres", `DROP DATABASE IF EXISTS ${BASE};`, `base ${BASE} supprimée`);
process.exit(ok ? 0 : 1);
