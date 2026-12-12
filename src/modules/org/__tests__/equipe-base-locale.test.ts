/**
 * @jest-environment node
 *
 * Inviter, accepter, voir l'équipe, désactiver : sur la base Supabase LOCALE (Docker). Aucun envoi.
 * Lancement : `npm run test:base-locale`. Ignoré dans `npm test`.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { schema } from "@/core/schema-core";
import { lireEntrepriseComplete } from "@/modules/exploitation/lecture-entreprise";
import { accepterInvitation, desactiverPoste, inviter, lireEquipe, voirInvitation } from "../equipe";

const decrire = process.env.CULTISIA_BASE_LOCALE === "1" ? describe : describe.skip;

decrire("base locale : équipe et invitations", () => {
  let service: SupabaseClient;
  let statut: { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string };
  const ids: string[] = [];

  async function compteDEssai(nom: string) {
    const email = `essai-equipe-${randomUUID().slice(0, 8)}@cultiso.test`;
    const motDePasse = randomUUID();
    const cree = await service.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
    if (cree.error) throw cree.error;
    ids.push(cree.data.user.id);
    const client = createClient(statut.API_URL, statut.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const session = await client.auth.signInWithPassword({ email, password: motDePasse });
    if (session.error) throw session.error;
    return { id: cree.data.user.id, nom, email, client };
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

  it("rend un lien, donne le poste à l'acceptation, puis le retire", async () => {
    const patron = await compteDEssai("Patron");
    const entreprise = await schema(patron.client, "org").from("entreprises").insert({ nom: "Ferme d'essai" }).select("id").single();
    const id = (entreprise.data as { id: string }).id;
    const activite = await schema(patron.client, "exploitation")
      .from("activites")
      .insert({ entreprise_id: id, type_activite: "vegetal", libelle: "Tomate", libre: true })
      .select("id")
      .single();
    const activiteId = (activite.data as { id: string }).id;
    const ouvrier = await compteDEssai("Ouvrier");

    const jeton = await inviter(patron.client, { entrepriseId: id, poste: "operateur", contact: ouvrier.email, activites: [activiteId], statutTravail: "saisonnier" });
    expect((await lireEquipe(patron.client, id)).invitations).toMatchObject([{ poste: "operateur", contact: ouvrier.email, lienValide: true }]);
    expect((await lireEntrepriseComplete(patron.client, id, patron))?.equipe?.attributions.map((a) => a.poste)).toEqual(["dirigeant"]);

    expect(await voirInvitation(ouvrier.client, jeton)).toMatchObject({ entreprise: "Ferme d'essai", poste: "operateur", activites: ["Tomate"], lienValide: true });
    await accepterInvitation(ouvrier.client, jeton);
    await expect(accepterInvitation(ouvrier.client, jeton)).rejects.toThrow("Lien d'invitation invalide ou déjà utilisé.");

    const apres = (await lireEntrepriseComplete(patron.client, id, patron))!.equipe!.attributions;
    expect(apres.map((a) => a.poste)).toEqual(["dirigeant", "operateur"]);
    expect(apres[1]).toMatchObject({ membreId: ouvrier.id, activites: [activiteId], statutTravail: "saisonnier", statut: "actif" });
    expect((await lireEquipe(patron.client, id)).contacts[ouvrier.id]).toBe(ouvrier.email);
    expect((await lireEntrepriseComplete(ouvrier.client, id, ouvrier))?.equipe?.attributions.some((a) => a.membreId === ouvrier.id)).toBe(true);
    await expect(desactiverPoste(ouvrier.client, apres[1].id)).rejects.toThrow("Poste introuvable.");

    await desactiverPoste(patron.client, apres[1].id);
    expect((await lireEntrepriseComplete(patron.client, id, patron))?.equipe?.attributions.map((a) => a.poste)).toEqual(["dirigeant"]);
    expect(await lireEntrepriseComplete(ouvrier.client, id, ouvrier)).toBeNull();
  }, 60_000);
});
