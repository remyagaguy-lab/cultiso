/**
 * @jest-environment node
 *
 * Test d'intégration des invitations et postes actifs (migration 20261129100000) sur la base Supabase LOCALE.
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

const MIGRATION = "supabase/migrations/20261129100000_v03_invitations_postes.sql";
const RETOUR = "supabase/en-ligne/20261129_v03_invitations_retour_arriere.sql";
const SCENARIO = "src/core/__tests__/v03-invitations-postes-base-locale.sql";

decrire("base locale : invitations et postes actifs", () => {
  it("scénario par rôle : qui invite, jeton à usage unique, un gérant, un responsable par activité, annulation, désactivation (annulé à la fin)", () => {
    // La migration est jouée dans la transaction : elle s'applique donc sur la base locale, qu'elle y soit déjà ou non.
    const dejaLa = jouer("SELECT to_regclass('core.invitations') IS NOT NULL AS present;").sortie.includes("t");
    const prealable = dejaLa ? sansTransaction(lire(RETOUR)) : "";
    const r = jouer(`BEGIN;\n${prealable}\n${sansTransaction(lire(MIGRATION))}\n${lire(SCENARIO)}\nROLLBACK;\n`);
    if (r.statut !== 0 || !r.sortie.includes("INVITATIONS_POSTES_OK")) throw new Error(r.sortie);
    expect(r.sortie).toContain("INVITATIONS_POSTES_OK");
  });

  it("le retour arrière retire tout, est rejouable, laisse le reste intact, et la migration se rejoue ensuite (annulé à la fin)", () => {
    const apres = `
      DO $$
      BEGIN
        IF to_regclass('core.invitations') IS NOT NULL OR to_regclass('core.postes_actifs') IS NOT NULL THEN
          RAISE EXCEPTION 'ECHEC : des tables d''invitation restent après le retour arrière';
        END IF;
        IF EXISTS (SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
                    WHERE n.nspname = 'core' AND p.proname IN ('inviter', 'accepter_invitation', 'desactiver_poste', 'peut_inviter', 'role_du_poste')) THEN
          RAISE EXCEPTION 'ECHEC : des fonctions d''invitation restent';
        END IF;
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'core' AND table_name = 'membres' AND column_name IN ('delegations', 'statut_travail'))
           OR EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'core' AND table_name = 'entreprises' AND column_name = 'gerant_invite_operateurs') THEN
          RAISE EXCEPTION 'ECHEC : des colonnes ajoutées restent';
        END IF;
        IF to_regclass('core.membres') IS NULL OR to_regclass('core.acces_activites') IS NULL OR to_regclass('compte.portefeuilles') IS NULL
           OR to_regprocedure('core.garder_un_proprietaire()') IS NULL OR to_regprocedure('core.role_effectif(uuid)') IS NULL THEN
          RAISE EXCEPTION 'ECHEC : le retour arrière a touché autre chose que les invitations';
        END IF;
        RAISE NOTICE 'RETOUR_OK';
      END $$;`;
    const sql = [
      "BEGIN;",
      jouer("SELECT to_regclass('core.invitations') IS NOT NULL;").sortie.includes("t") ? "" : sansTransaction(lire(MIGRATION)),
      sansTransaction(lire(RETOUR)),
      apres,
      // Rejouable : un second passage à vide ne doit pas échouer.
      sansTransaction(lire(RETOUR)),
      sansTransaction(lire(MIGRATION)),
      lire(SCENARIO),
      "ROLLBACK;",
    ].join("\n");
    const r = jouer(sql);
    if (r.statut !== 0 || !r.sortie.includes("RETOUR_OK") || !r.sortie.includes("INVITATIONS_POSTES_OK")) throw new Error(r.sortie);
    expect(r.sortie).toContain("RETOUR_OK");
  });
});
