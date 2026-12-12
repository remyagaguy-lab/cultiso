/**
 * @jest-environment node
 *
 * Le solde de crédits d'une entreprise, lu avec le client de l'utilisateur, sur la base Supabase LOCALE (Docker).
 * Lancement : `npm run test:base-locale`. Ignoré dans `npm test`.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { schema } from "@/core/schema-core";
import { lireCompte } from "../lecture";

const decrire = process.env.CULTISIA_BASE_LOCALE === "1" ? describe : describe.skip;

decrire("base locale : compte d'une entreprise", () => {
  let service: SupabaseClient;
  let statut: { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string };
  const ids: string[] = [];

  async function compteDEssai() {
    const email = `essai-compte-${randomUUID().slice(0, 8)}@cultiso.test`;
    const motDePasse = randomUUID();
    const cree = await service.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
    if (cree.error) throw cree.error;
    ids.push(cree.data.user.id);
    const client = createClient(statut.API_URL, statut.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const session = await client.auth.signInWithPassword({ email, password: motDePasse });
    if (session.error) throw session.error;
    return { id: cree.data.user.id, client };
  }

  beforeAll(() => {
    statut = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
    service = createClient(statut.API_URL, statut.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
  }, 120_000);

  afterAll(async () => {
    for (const id of ids) {
      await schema(service, "org").from("entreprises").delete().eq("cree_par", id);
      await service.auth.admin.deleteUser(id);
    }
  });

  it("montre au propriétaire son solde offert puis ses débits, et rien à un autre compte", async () => {
    const proprietaire = await compteDEssai();
    const entreprise = await schema(proprietaire.client, "org").from("entreprises").insert({ nom: "Ferme d'essai" }).select("id").single();
    expect(entreprise.error).toBeNull();
    const id = (entreprise.data as { id: string }).id;

    expect(await lireCompte(proprietaire.client, id)).toEqual({ solde: 20000, consommesCeMois: 0, formule: null });

    const debit = await schema(service, "compte").rpc("debiter", { p_user: proprietaire.id, p_montant: 150, p_entreprise: id });
    expect(debit.error).toBeNull();
    expect(await lireCompte(proprietaire.client, id)).toEqual({ solde: 19850, consommesCeMois: 150, formule: null });

    const autre = await compteDEssai();
    expect(await lireCompte(autre.client, id)).toEqual({ solde: null, consommesCeMois: 0, formule: null });
  }, 60_000);
});
