/**
 * @jest-environment node
 *
 * Test d'intégration de la géographie et du terrain (migration 20261206100000) sur la base Supabase LOCALE.
 * Lancement : `npm run db:start` puis `npm run test:base-locale`. Ignoré dans `npm test`.
 * Scénarios en SQL, joués par psql dans des transactions annulées : aucune donnée ne reste, la base partagée n'est pas réinitialisée.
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

const MIGRATION = "supabase/migrations/20261206100000_v03_geographie_terrain.sql";
const RETOUR = "supabase/en-ligne/20261206_v03_geographie_terrain_retour_arriere.sql";
const SCENARIO = "src/core/__tests__/v03-geographie-terrain-base-locale.sql";
const dejaLa = () => jouer("SELECT to_regclass('terrain.observations') IS NOT NULL AS present;").sortie.includes("t");

decrire("base locale : géographie des sites, cycles sur sites, observations de terrain", () => {
  it("scénario par rôle : contours, liens cycle-sites, observations, partitions, fiche sol et climat (annulé à la fin)", () => {
    const prealable = dejaLa() ? sansTransaction(lire(RETOUR)) : "";
    const r = jouer(`BEGIN;\n${prealable}\n${sansTransaction(lire(MIGRATION))}\n${lire(SCENARIO)}\nROLLBACK;\n`);
    if (r.statut !== 0 || !r.sortie.includes("GEO_TERRAIN_OK")) throw new Error(r.sortie);
    expect(r.sortie).toContain("GEO_TERRAIN_OK");
  });

  it("reprise de l'existant, retour arrière complet et rejouable, puis rejeu de la migration (annulé à la fin)", () => {
    // Un cycle créé AVANT la migration doit être posé sur le site de son activité par la reprise.
    const avant = `
      DO $$
      DECLARE u UUID := gen_random_uuid(); ent UUID; s UUID; a UUID; c UUID;
      BEGIN
        INSERT INTO auth.users (id, aud, role, email) VALUES (u, 'authenticated', 'authenticated', 'reprise-' || u || '@cultiso.test');
        INSERT INTO ref.speculations (code, nom, secteur, unite_echelle) VALUES ('test_geo_reprise', 'Test reprise', 'vegetal', 'ha');
        INSERT INTO public.cultisos (user_id, name) VALUES (u, 'Reprise géo') RETURNING id INTO ent;
        INSERT INTO core.sites (entreprise_id, nom, type_site) VALUES (ent, 'Parcelle reprise', 'parcelle') RETURNING id INTO s;
        INSERT INTO public.ateliers (cultiso_id, speculation_code, taille, unite, site_id) VALUES (ent, 'test_geo_reprise', 1, 'ha', s) RETURNING id INTO a;
        INSERT INTO core.cycles (entreprise_id, activite_id, nom, debut) VALUES (ent, a, 'Cycle d''avant', DATE '2026-03-01') RETURNING id INTO c;
        PERFORM set_config('geo.reprise_c', c::text, true);
        PERFORM set_config('geo.reprise_s', s::text, true);
      END $$;`;
    const apresRetour = `
      DO $$
      BEGIN
        IF to_regnamespace('terrain') IS NOT NULL OR to_regclass('core.cycle_sites') IS NOT NULL THEN
          RAISE EXCEPTION 'ECHEC : le schéma terrain ou core.cycle_sites restent après le retour arrière';
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'core' AND table_name = 'sites'
                    AND column_name IN ('geometrie', 'source_geometrie', 'surface_mesuree_ha', 'geometrie_maj_le')) THEN
          RAISE EXCEPTION 'ECHEC : des colonnes de géographie restent sur core.sites';
        END IF;
        IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                    WHERE n.nspname = 'core' AND p.proname IN ('voit_cycle', 'definir_contour_site', 'contour_site',
                                                               'preparer_geometrie_site', 'poser_cycle_sur_site_activite')) THEN
          RAISE EXCEPTION 'ECHEC : des fonctions de géographie restent';
        END IF;
        IF to_regclass('core.sites') IS NULL OR to_regclass('core.cycles') IS NULL OR to_regclass('ops.operations') IS NULL
           OR to_regprocedure('core.voit_activite(uuid,uuid)') IS NULL THEN
          RAISE EXCEPTION 'ECHEC : le retour arrière a touché autre chose que la géographie';
        END IF;
        RAISE NOTICE 'RETOUR_OK';
      END $$;`;
    const apresRejeu = `
      DO $$
      BEGIN
        IF NOT EXISTS (SELECT 1 FROM core.cycle_sites
                        WHERE cycle_id = current_setting('geo.reprise_c')::uuid AND site_id = current_setting('geo.reprise_s')::uuid) THEN
          RAISE EXCEPTION 'ECHEC : la reprise n''a pas posé le cycle existant sur le site de son activité';
        END IF;
        RAISE NOTICE 'REPRISE_OK';
      END $$;`;
    const sql = [
      "BEGIN;",
      dejaLa() ? sansTransaction(lire(RETOUR)) : "",
      avant,
      sansTransaction(lire(MIGRATION)),
      apresRejeu,
      sansTransaction(lire(RETOUR)),
      apresRetour,
      // Rejouable : un second passage à vide ne doit pas échouer.
      sansTransaction(lire(RETOUR)),
      sansTransaction(lire(MIGRATION)),
      lire(SCENARIO),
      "ROLLBACK;",
    ].join("\n");
    const r = jouer(sql);
    if (r.statut !== 0 || !["RETOUR_OK", "REPRISE_OK", "GEO_TERRAIN_OK"].every((m) => r.sortie.includes(m))) throw new Error(r.sortie);
    expect(r.sortie).toContain("RETOUR_OK");
  });
});
