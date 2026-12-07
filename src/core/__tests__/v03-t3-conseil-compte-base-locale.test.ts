/**
 * @jest-environment node
 *
 * Test d'intégration de T3 (renommage physique), du schéma conseil et du schéma compte sur la base Supabase LOCALE
 * (migrations 20261128120000 à 20261128150000). Lancement : `npm run db:start` puis `npm run test:base-locale`. Ignoré dans `npm test`.
 *
 * Scénarios en SQL, joués par psql dans des transactions annulées : aucune donnée ne reste, et le test ne redémarre ni ne réinitialise
 * la base partagée avec les autres sessions. Chaque rôle est simulé avec ses claims JWT, donc la sécurité par ligne s'applique.
 * Le dernier test (supabase-js) vérifie que PostgREST expose bien core, ops, plan, conseil et compte.
 */
import { execSync, spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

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

/** Migrations dans l'ordre, retours arrière dans l'ordre inverse. */
const MIGRATIONS = [
  "supabase/migrations/20261128100000_v03_socle_core.sql",
  "supabase/migrations/20261128110000_v03_cycles_taches_operations.sql",
  "supabase/migrations/20261128120000_v03_t2_vues_completes.sql",
  "supabase/migrations/20261128130000_v03_t3_renommage_physique.sql",
  "supabase/migrations/20261128140000_v03_conseil_demandes.sql",
  "supabase/migrations/20261128150000_v03_compte_credits.sql",
  "supabase/migrations/20261129100000_v03_invitations_postes.sql",
];
const RETOURS = [
  "supabase/en-ligne/20261129_v03_invitations_retour_arriere.sql",
  "supabase/en-ligne/20261128_v03_compte_retour_arriere.sql",
  "supabase/en-ligne/20261128_v03_conseil_retour_arriere.sql",
  "supabase/en-ligne/20261128_v03_t3_retour_arriere.sql",
  "supabase/en-ligne/20261128_v03_t2_retour_arriere.sql",
  "supabase/en-ligne/20261128_v03_retour_arriere.sql",
];
const sansTransaction = (sql: string) => sql.replace(/^\s*(BEGIN|COMMIT);\s*$/gim, "");
const tousLesRetours = () => RETOURS.map((f) => sansTransaction(lire(f))).join("\n");

decrire("base locale : T3, conseil et compte", () => {
  it("scénario par rôle : renommage, anciens noms, demandes d'expertise, crédits par entreprise (annulé à la fin)", () => {
    const r = jouer(`BEGIN;\n${lire("src/core/__tests__/v03-t3-conseil-compte-base-locale.sql")}\nROLLBACK;\n`);
    if (r.statut !== 0 || !r.sortie.includes("T3_CONSEIL_COMPTE_OK")) throw new Error(r.sortie);
    expect(r.sortie).toContain("T3_CONSEIL_COMPTE_OK");
  });

  it("le retour arrière en chaîne remet la base d'avant la v0.3, est rejouable, et les migrations se rejouent ensuite (annulé à la fin)", () => {
    const apres = `
      DO $$
      BEGIN
        IF to_regnamespace('core') IS NOT NULL OR to_regnamespace('ops') IS NOT NULL OR to_regnamespace('conseil') IS NOT NULL OR to_regnamespace('compte') IS NOT NULL THEN
          RAISE EXCEPTION 'ECHEC : des schémas v0.3 restent après le retour arrière';
        END IF;
        IF (SELECT relkind FROM pg_class WHERE oid = 'public.cultisos'::regclass) <> 'r'
           OR (SELECT relkind FROM pg_class WHERE oid = 'public.cultiso_members'::regclass) <> 'r'
           OR (SELECT relkind FROM pg_class WHERE oid = 'public.ateliers'::regclass) <> 'r' THEN
          RAISE EXCEPTION 'ECHEC : les anciennes tables ne sont pas revenues dans public';
        END IF;
        IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'cultisos' AND column_name = 'user_id')
           OR NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'ateliers' AND column_name = 'cultiso_id') THEN
          RAISE EXCEPTION 'ECHEC : colonnes d''origine absentes';
        END IF;
        IF (SELECT is_nullable FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'ateliers' AND column_name = 'speculation_code') <> 'NO' THEN
          RAISE EXCEPTION 'ECHEC : speculation_code doit redevenir obligatoire';
        END IF;
        IF public.est_proprietaire(gen_random_uuid()) IS NULL OR public.peut_modifier(gen_random_uuid()) IS NULL THEN
          RAISE EXCEPTION 'ECHEC : fonctions d''origine absentes';
        END IF;
        RAISE NOTICE 'RETOUR_OK';
      END $$;`;
    const sql = [
      "BEGIN;",
      tousLesRetours(),
      apres,
      // Rejouable : un second passage à vide ne doit pas échouer.
      tousLesRetours(),
      ...MIGRATIONS.map((m) => sansTransaction(lire(m))),
      lire("src/core/__tests__/v03-base-locale.sql"),
      lire("src/core/__tests__/v03-t3-conseil-compte-base-locale.sql"),
      "ROLLBACK;",
    ].join("\n");
    const r = jouer(sql);
    if (r.statut !== 0 || !r.sortie.includes("RETOUR_OK") || !r.sortie.includes("V03_OK") || !r.sortie.includes("T3_CONSEIL_COMPTE_OK")) throw new Error(r.sortie);
    expect(r.sortie).toContain("RETOUR_OK");
  });

  it("PostgREST expose core, ops, plan, conseil et compte, et les anciens noms répondent encore", async () => {
    const statut = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", cwd: RACINE }).replace(/^[^{]*/, ""));
    const admin = createClient(statut.API_URL, statut.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const tables: [string, string][] = [
      ["core", "entreprises"], ["core", "membres"], ["core", "activites"], ["core", "cycles"], ["ops", "operations"],
      ["plan", "reel_par_ligne"], ["conseil", "demandes"], ["compte", "portefeuilles"],
      ["public", "cultisos"], ["public", "ateliers"], ["public", "cultiso_members"],
    ];
    for (const [schema, table] of tables) {
      const r = await admin.schema(schema).from(table).select("*", { count: "exact", head: true });
      expect({ table: `${schema}.${table}`, erreur: r.error?.message ?? null }).toEqual({ table: `${schema}.${table}`, erreur: null });
    }
    // Fonctions serveur : réservées à la clé de service, refusées à l'anon.
    const anon = createClient(statut.API_URL, statut.ANON_KEY, { auth: { persistSession: false } });
    const refus = await anon.schema("compte").rpc("solde", { p_user: "00000000-0000-0000-0000-000000000000" });
    expect(refus.error?.message).toMatch(/permission denied/);
  }, 60000);
});
