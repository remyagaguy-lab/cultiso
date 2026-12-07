/**
 * @jest-environment node
 *
 * Test d'intégration des tables de la v0.3 (migrations 20261128100000 et 20261128110000) sur la base Supabase LOCALE.
 * Lancement : `npm run db:start` puis `npm run test:base-locale`. Ignoré dans `npm test`.
 *
 * Le scénario est en SQL (v03-base-locale.sql) : chaque rôle est simulé avec ses claims JWT et SET ROLE authenticated,
 * donc la sécurité par ligne s'applique comme en production. Tout se joue dans une transaction annulée à la fin :
 * aucune donnée ne reste, et le test ne redémarre ni ne réinitialise la base partagée avec les autres sessions.
 */
import { execSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const actif = process.env.CULTISIA_BASE_LOCALE === "1";
const decrire = actif ? describe : describe.skip;

const RACINE = path.resolve(__dirname, "../../..");
const lire = (relatif: string) => readFileSync(path.join(RACINE, relatif), "utf8");

function conteneurBase(): string {
  const nom = execSync('docker ps --filter "name=supabase_db_" --format "{{.Names}}"', { encoding: "utf8" }).trim().split(/\r?\n/)[0];
  if (!nom) throw new Error("Base locale introuvable : lance `npm run db:start`.");
  return nom;
}

function jouer(sql: string): { statut: number | null; sortie: string } {
  const r = spawnSync("docker", ["exec", "-i", conteneurBase(), "psql", "-U", "postgres", "-v", "ON_ERROR_STOP=1", "-q"], {
    input: sql,
    encoding: "utf8",
    maxBuffer: 20 * 1024 * 1024,
  });
  return { statut: r.status, sortie: `${r.stdout}\n${r.stderr}` };
}

decrire("base locale : tables v0.3 (entreprise, sites, activités, cycles, tâches, opérations)", () => {
  it("applique le scénario par rôle sur la base locale (annulé à la fin)", () => {
    const r = jouer(`BEGIN;\n${lire("src/core/__tests__/v03-base-locale.sql")}\nROLLBACK;\n`);
    if (r.statut !== 0 || !r.sortie.includes("V03_OK")) throw new Error(r.sortie);
    expect(r.sortie).toContain("V03_OK");
  });
  // Le retour arrière en chaîne (compte, conseil, T3, T2, socle v0.3) puis le rejeu des migrations sont testés dans v03-t3-conseil-compte-base-locale.test.ts.
});
