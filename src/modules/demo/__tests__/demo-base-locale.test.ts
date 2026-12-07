/**
 * @jest-environment node
 *
 * La démo, un compte neuf et « Demander une démo », sur la base Supabase LOCALE (Docker).
 * Comptes d'essai uniquement. Lancement : `npm run test:base-locale`. Ignoré dans `npm test`.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import type { ClientBase } from "@/core/exploitation";
import { listerMesPlans } from "@/modules/cultiplan/service";
import type { Database } from "@/types/supabase";
import { chargerDemo } from "../charger";

const decrire = process.env.CULTISIA_BASE_LOCALE === "1" ? describe : describe.skip;

decrire("base locale : démo réservée à son compte, compte neuf vide", () => {
  let statut: { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string };
  let service: SupabaseClient<Database>;
  const ids: string[] = [];
  let proprietaire: ClientBase;
  let proprietaireId: string;
  let nouveau: ClientBase;

  const client = () => createClient<Database>(statut.API_URL, statut.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });

  async function compteDEssai(): Promise<{ id: string; client: ClientBase }> {
    const email = `test-${randomUUID()}@cultiso.test`;
    const motDePasse = randomUUID();
    const cree = await service.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
    if (cree.error) throw cree.error;
    ids.push(cree.data.user.id);
    const c = client();
    const session = await c.auth.signInWithPassword({ email, password: motDePasse });
    if (session.error) throw session.error;
    return { id: cree.data.user.id, client: c };
  }

  beforeAll(async () => {
    statut = JSON.parse(execSync(`npx supabase status -o json${process.env.SUPABASE_WORKDIR ? ` --workdir "${process.env.SUPABASE_WORKDIR}"` : ""}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
    if (!statut.API_URL.includes("127.0.0.1") && !statut.API_URL.includes("localhost")) throw new Error("Ce test ne tourne que sur la base locale.");
    service = createClient<Database>(statut.API_URL, statut.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    execSync("node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/importer-referentiel.mjs", {
      stdio: "ignore",
      env: { ...process.env, REFERENTIEL_API_URL: statut.API_URL, REFERENTIEL_CLE_SERVICE: statut.SERVICE_ROLE_KEY },
    });
    ({ id: proprietaireId, client: proprietaire } = await compteDEssai());
    ({ client: nouveau } = await compteDEssai());
  }, 300000);

  afterAll(async () => {
    await service.schema("org").from("entreprises").delete().eq("cree_par", proprietaireId);
    for (const id of ids) await service.auth.admin.deleteUser(id);
  });

  it("charge la démo, puis la remet à zéro sans doublon", async () => {
    const premier = await chargerDemo({ service, proprietaire, proprietaireId });
    expect(premier).toMatchObject({ sites: 7, activites: 4, cycles: 5, plans: 2 });
    expect(premier.taches).toBeGreaterThan(20);
    expect(premier.operations).toBeGreaterThan(20);

    const second = await chargerDemo({ service, proprietaire, proprietaireId });
    expect(second.entrepriseId).not.toBe(premier.entrepriseId);
    const miennes = await proprietaire.schema("org").from("entreprises").select("id, statut");
    expect(miennes.data).toEqual([{ id: second.entrepriseId, statut: "demo" }]);
    expect(await listerMesPlans(proprietaire)).toHaveLength(2);
  }, 300000);

  it("un compte neuf ne voit rien : ni la démo, ni ses plans, ni ses opérations", async () => {
    for (const lecture of [
      await nouveau.schema("org").from("entreprises").select("id"),
      await nouveau.schema("exploitation").from("sites").select("id"),
      await nouveau.schema("exploitation").from("activites").select("id"),
      await nouveau.schema("ops").from("operations").select("id"),
      await nouveau.schema("plan").from("lignes").select("id"),
    ]) {
      expect(lecture.error).toBeNull();
      expect(lecture.data).toEqual([]);
    }
    expect(await listerMesPlans(nouveau)).toEqual([]);
  });

  it("« Demander une démo » s'enregistre, avec ou sans compte, et ne se relit pas depuis le site", async () => {
    const contact = `essai-${randomUUID().slice(0, 8)}`;
    for (const c of [client(), nouveau]) {
      const ajout = await c.schema("compte").from("demandes_demo").insert({ nom: "Essai", contact, entreprise: null, message: null });
      expect(ajout.error).toBeNull();
      const lecture = await c.schema("compte").from("demandes_demo").select("id");
      expect(lecture.data ?? []).toEqual([]);
    }
    const enregistrees = await service.schema("compte").from("demandes_demo").select("statut").eq("contact", contact);
    expect(enregistrees.data).toEqual([{ statut: "nouvelle" }, { statut: "nouvelle" }]);
    await service.schema("compte").from("demandes_demo").delete().eq("contact", contact);
  });
});
