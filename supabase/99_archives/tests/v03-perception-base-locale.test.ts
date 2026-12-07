/**
 * @jest-environment node
 *
 * Test d'intégration de la perception (migration 20261206110000) sur la base Supabase LOCALE.
 * Lancement : `npm run db:start` puis `npm run test:base-locale`. Ignoré dans `npm test`.
 * Joue la géographie puis la perception dans des transactions annulées : aucune donnée ne reste.
 */
import { execSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";

const actif = process.env.CULTISIA_BASE_LOCALE === "1";
const decrire = actif ? describe : describe.skip;

const RACINE = path.resolve(__dirname, "../../..");
const lire = (relatif: string) => readFileSync(path.join(RACINE, relatif), "utf8");
const sansTransaction = (sql: string) => sql.replace(/^\s*(BEGIN|COMMIT);\s*$/gim, "");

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

const GEO = "supabase/migrations/20261206100000_v03_geographie_terrain.sql";
const GEO_RETOUR = "supabase/en-ligne/20261206_v03_geographie_terrain_retour_arriere.sql";
const GEO_SCENARIO = "src/core/__tests__/v03-geographie-terrain-base-locale.sql";
const PERCEPTION = "supabase/migrations/20261206110000_v03_perception_capteurs_alertes.sql";
const PERCEPTION_RETOUR = "supabase/en-ligne/20261206_v03_perception_retour_arriere.sql";
const PERCEPTION_SCENARIO = "src/core/__tests__/v03-perception-base-locale.sql";

/** Remet la base dans l'état « sans géographie ni perception », dans la transaction en cours. */
function prealable(): string {
  const r = jouer("SELECT (to_regclass('terrain.appareils') IS NOT NULL)::int || '|' || (to_regclass('terrain.observations') IS NOT NULL)::int AS etat;");
  const perception = /1\|/.test(r.sortie);
  const geo = /\|1/.test(r.sortie);
  return [perception ? sansTransaction(lire(PERCEPTION_RETOUR)) : "", geo ? sansTransaction(lire(GEO_RETOUR)) : ""].join("\n");
}

decrire("base locale : perception (appareils, ingestion, règles, alertes, rendements, demandes, images, stockage)", () => {
  it("scénario par rôle après la géographie (annulé à la fin)", () => {
    const sql = [
      "BEGIN;",
      prealable(),
      sansTransaction(lire(GEO)),
      lire(GEO_SCENARIO),
      sansTransaction(lire(PERCEPTION)),
      lire(PERCEPTION_SCENARIO),
      "ROLLBACK;",
    ].join("\n");
    const r = jouer(sql);
    if (r.statut !== 0 || !r.sortie.includes("PERCEPTION_OK")) throw new Error(r.sortie);
    expect(r.sortie).toContain("PERCEPTION_OK");
  });

  it("retour arrière complet, rejouable, puis rejeu des deux migrations (annulé à la fin)", () => {
    const apresRetour = `
      DO $$
      BEGIN
        IF to_regclass('terrain.appareils') IS NOT NULL OR to_regclass('terrain.alertes') IS NOT NULL
           OR to_regclass('ref.grandeurs') IS NOT NULL OR to_regclass('ref.atlas_rendement') IS NOT NULL THEN
          RAISE EXCEPTION 'ECHEC : des tables de perception restent après le retour arrière';
        END IF;
        IF to_regclass('terrain.observations') IS NULL OR to_regclass('terrain.fiches_site') IS NULL THEN
          RAISE EXCEPTION 'ECHEC : le retour arrière de la perception a touché la géographie';
        END IF;
        RAISE NOTICE 'RETOUR_PERCEPTION_OK';
      END $$;`;
    const sql = [
      "BEGIN;",
      prealable(),
      sansTransaction(lire(GEO)),
      sansTransaction(lire(PERCEPTION)),
      sansTransaction(lire(PERCEPTION_RETOUR)),
      apresRetour,
      sansTransaction(lire(PERCEPTION_RETOUR)),
      sansTransaction(lire(GEO_RETOUR)),
      sansTransaction(lire(GEO)),
      lire(GEO_SCENARIO),
      sansTransaction(lire(PERCEPTION)),
      lire(PERCEPTION_SCENARIO),
      "ROLLBACK;",
    ].join("\n");
    const r = jouer(sql);
    if (r.statut !== 0 || !["RETOUR_PERCEPTION_OK", "PERCEPTION_OK"].every((m) => r.sortie.includes(m))) throw new Error(r.sortie);
    expect(r.sortie).toContain("RETOUR_PERCEPTION_OK");
  });
});
