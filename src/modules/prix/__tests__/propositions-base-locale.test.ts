/**
 * @jest-environment node
 *
 * Proposer un prix, sur la base Supabase LOCALE (Docker). Ignoré dans `npm test`.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { schema } from "@/core/schema-core";
import { lirePropositions, proposerPrix } from "../propositions";

const decrire = process.env.CULTISIA_BASE_LOCALE === "1" ? describe : describe.skip;

decrire("base locale : proposer un prix", () => {
  let service: SupabaseClient;
  let client: SupabaseClient;
  let anonyme: SupabaseClient;
  let moi = "";

  beforeAll(async () => {
    const statut = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })) as { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string };
    service = createClient(statut.API_URL, statut.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    anonyme = createClient(statut.API_URL, statut.ANON_KEY, { auth: { persistSession: false } });
    const email = `essai-prix-${randomUUID().slice(0, 8)}@cultiso.test`;
    const motDePasse = randomUUID();
    const cree = await service.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
    if (cree.error) throw cree.error;
    moi = cree.data.user.id;
    client = createClient(statut.API_URL, statut.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const session = await client.auth.signInWithPassword({ email, password: motDePasse });
    if (session.error) throw session.error;
  }, 120_000);

  afterAll(async () => {
    await schema(service, "prix").from("releves").delete().eq("contributeur", moi);
    await service.auth.admin.deleteUser(moi);
  });

  it("garde la proposition en attente, visible de son auteur seulement", async () => {
    const { produits } = await lirePropositions(client, moi);
    expect(produits.length).toBeGreaterThan(0);
    await proposerPrix(client, produits[0].id, 275);
    const { miennes } = await lirePropositions(client, moi);
    expect(miennes).toMatchObject([{ produit: produits[0].nom, prix: 275, statut: "propose" }]);
    const publics = await schema(anonyme, "prix").from("releves").select("id").eq("contributeur", moi);
    expect(publics.data).toEqual([]);
  }, 60_000);
});
