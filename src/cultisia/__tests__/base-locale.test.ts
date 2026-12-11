/**
 * @jest-environment node
 *
 * Test d'intégration de Cultisia sur le schéma socle v1 (org, exploitation, ops, plan, prix, ref, compte, ia),
 * sur la base Supabase LOCALE (Docker). Ne touche jamais la base en ligne.
 * Lancement : `npm run db:start` puis `npm run test:base-locale`. Ignoré dans `npm test`.
 * `SUPABASE_WORKDIR` désigne une autre pile locale que celle du dépôt.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { CreditsSupabase } from "../supabase/credits";
import { DonneesSupabase } from "../supabase/donnees";
import type { Embeddeur } from "../supabase/embeddings";
import { TerrainSupabase } from "../supabase/terrain";
import { appel, FauxModele, texte, usage, type TourScripte } from "../llm/faux-modele";
import { fabriqueSupabase, traiterCultisia, type FabriqueCultisia } from "../serveur";
import { calculerPlan } from "../outils/calcul";
import { lireSSE } from "../test-utils/utilitaires";

const actif = process.env.CULTISIA_BASE_LOCALE === "1";
const decrire = actif ? describe : describe.skip;

interface StatutLocal {
  API_URL: string;
  ANON_KEY: string;
  SERVICE_ROLE_KEY: string;
}

const vecteur = (valeur: number) => Array.from({ length: 384 }, (_, i) => (i === 0 ? valeur : 0.01));
const embeddeurFixe = (v: number[] | null): Embeddeur => ({ requete: async () => v });

/** Source des deux relevés de maïs de `supabase/seed.sql` (Lomé, Adawlato à 350 ; Kara). */
const NOM_SOURCE = "Donnée de test locale";

decrire("base locale : Cultisia sur le schéma socle v1", () => {
  let statut: StatutLocal;
  let admin: SupabaseClient;
  const utilisateurs: { id: string; jeton: string }[] = [];
  const entreprises: string[] = [];
  let entrepriseId: string;

  const clientDe = (jeton: string) =>
    createClient(statut.API_URL, statut.ANON_KEY, {
      global: { headers: { Authorization: `Bearer ${jeton}` } },
      auth: { persistSession: false, autoRefreshToken: false },
    });

  async function creerUtilisateur(): Promise<{ id: string; jeton: string }> {
    const email = `test-${randomUUID()}@cultiso.test`;
    const motDePasse = randomUUID();
    const { data, error } = await admin.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
    if (error) throw error;
    const anonyme = createClient(statut.API_URL, statut.ANON_KEY, { auth: { persistSession: false } });
    const session = await anonyme.auth.signInWithPassword({ email, password: motDePasse });
    if (session.error) throw session.error;
    const u = { id: data.user.id, jeton: session.data.session.access_token };
    utilisateurs.push(u);
    return u;
  }

  beforeAll(async () => {
    statut = JSON.parse(execSync(`npx supabase status -o json${process.env.SUPABASE_WORKDIR ? ` --workdir "${process.env.SUPABASE_WORKDIR}"` : ""}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
    if (!statut.API_URL.includes("127.0.0.1") && !statut.API_URL.includes("localhost")) {
      throw new Error("Ce test ne tourne que sur la base locale.");
    }
    admin = createClient(statut.API_URL, statut.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const proprietaire = await creerUtilisateur();
    await creerUtilisateur();

    // L'entreprise du premier utilisateur : il en devient propriétaire (déclencheur de la base) et reçoit son solde offert.
    const ent = await clientDe(proprietaire.jeton).schema("org").from("entreprises").insert({ nom: "Ferme test de Tsévié", ville: "Tsévié", region: "Maritime" }).select("id").single();
    if (ent.error) throw ent.error;
    entrepriseId = ent.data.id;
    entreprises.push(entrepriseId);

    const site = await clientDe(proprietaire.jeton)
      .schema("exploitation")
      .from("sites")
      .insert({ entreprise_id: entrepriseId, nom: "Parcelle nord", type_site: "parcelle", unite_production: true, surface_ha: 2 });
    if (site.error) throw site.error;
    const op = await clientDe(proprietaire.jeton)
      .schema("ops")
      .from("operations")
      .insert({ entreprise_id: entrepriseId, type_operation: "depense", libelle: "Engrais", montant: 72000, date_operation: "2026-11-10" });
    if (op.error) throw op.error;

    // Données de départ du référentiel (tomate, poulet de chair…) : le script refuse toute adresse qui n'est pas locale.
    execSync("node --disable-warning=MODULE_TYPELESS_PACKAGE_JSON scripts/importer-referentiel.mjs", {
      stdio: "ignore",
      env: { ...process.env, REFERENTIEL_API_URL: statut.API_URL, REFERENTIEL_CLE_SERVICE: statut.SERVICE_ROLE_KEY },
    });
  }, 300000);

  afterAll(async () => {
    await admin.schema("ia").from("savoir_documents").delete().like("id", "DOC-9999%");
    for (const id of entreprises) await admin.schema("org").from("entreprises").delete().eq("id", id);
    for (const u of utilisateurs) await admin.auth.admin.deleteUser(u.id);
  });

  it("lit les prix sans tenir compte des accents, avec la source, en FCFA", async () => {
    const donnees = new DonneesSupabase(clientDe(utilisateurs[0].jeton), embeddeurFixe(null));
    for (const terme of ["mais", "maïs", "MAÏS"]) {
      // Seulement les prix du seed : d'autres relevés (annonces importées) peuvent exister en local.
      const lignes = (await donnees.chercherPrix(terme)).filter((l) => l.source === NOM_SOURCE);
      expect(lignes.map((l) => l.lieu)).toEqual(["Lomé, Adawlato", "Kara"]);
      expect(lignes[0]).toMatchObject({ produit: "Maïs grain", prix: 350, devise: "FCFA", unite: "kg", date: "2026-11-20", source: NOM_SOURCE });
    }
  });

  it("lit l'entreprise du propriétaire, et rien pour un autre utilisateur (RLS)", async () => {
    const proprietaire = new DonneesSupabase(clientDe(utilisateurs[0].jeton), embeddeurFixe(null));
    const resume = await proprietaire.lireExploitation(entrepriseId);
    expect(resume).toMatchObject({ nom: "Ferme test de Tsévié", statut: "en_projet", surface: 2, uniteSurface: "ha", localisation: "Tsévié, Maritime", plans: [] });
    expect(resume?.operations).toEqual([{ date: "2026-11-10", type: "expense", categorie: "Engrais", montant: 72000, description: null }]);

    const autre = new DonneesSupabase(clientDe(utilisateurs[1].jeton), embeddeurFixe(null));
    expect(await autre.lireExploitation(entrepriseId)).toBeNull();
  });

  it("liste les sites de l'entreprise, sans polygone, et refuse un autre compte", async () => {
    const parcelles = await new TerrainSupabase(clientDe(utilisateurs[0].jeton)).listerParcelles(entrepriseId);
    expect(parcelles).toEqual([expect.objectContaining({ nom: "Parcelle nord", type: "parcelle", surfaceHa: 2, dessinee: false })]);
    expect(await new TerrainSupabase(clientDe(utilisateurs[1].jeton)).listerParcelles(entrepriseId)).toEqual([]);
  });

  it("outils de calcul : référentiel, ateliers de l'exploitation, plan calculé par les moteurs", async () => {
    const donnees = new DonneesSupabase(clientDe(utilisateurs[0].jeton), embeddeurFixe(null));
    const catalogue = await donnees.listerSpeculations();
    // Données de départ importées en local (npm run referentiel:importer).
    expect(catalogue.map((s) => s.code)).toEqual(expect.arrayContaining(["tomate", "poulet_chair"]));
    const entree = await donnees.preparerBudget({ ateliers: [{ id: "a1", speculationCode: "tomate", taille: 1 }], contexte: {} });
    expect(entree.modelesCharges.length).toBeGreaterThan(0);

    expect(await donnees.lireAteliersEtContexte(entrepriseId)).toEqual({ ateliers: [], contexte: {} });
    const autre = new DonneesSupabase(clientDe(utilisateurs[1].jeton), embeddeurFixe(null));
    expect(await autre.lireAteliersEtContexte(entrepriseId)).toBeNull();

    const r = await calculerPlan.executer!({ ateliers: [{ speculation: "tomate", taille: 1 }] }, { module: "cultiplan", utilisateurId: utilisateurs[0].id, donnees });
    expect(r.contenu).toContain("Plan calculé pour Tomate : 1 ha");
    expect(r.contenu).toContain("estimations");
  });

  it("lit le référentiel : cultures, sols, zones", async () => {
    const donnees = new DonneesSupabase(clientDe(utilisateurs[0].jeton), embeddeurFixe(null));
    expect((await donnees.chercherCultures("cassava")).map((c) => c.slug)).toEqual(expect.arrayContaining(["cassava"]));
    expect((await donnees.chercherSols("sandy loam")).map((s) => s.slug)).toEqual(["sandyloam"]);
    expect(await donnees.listerZones()).toHaveLength(5);
  });

  it("recherche hybride du savoir : mots-clés seuls sans vecteur, « maïs » trouvé, tables fermées en lecture directe", async () => {
    const doc = "DOC-99990";
    const savoir = admin.schema("ia");
    await savoir.from("savoir_documents").delete().eq("id", doc);
    expect((await savoir.from("savoir_documents").insert({ id: doc, titre: "Test fiche maïs", annee: 2020, domaine: "test" })).error).toBeNull();
    const insertion = await savoir.from("savoir_morceaux").insert([
      { doc_id: doc, rang: 0, contexte: "Fiche technique test sur la chenille légionnaire du maïs.", texte: "Test > Lutte\n\nTraitement zorglubine contre la chenille.", embedding: `[${vecteur(1).join(",")}]` },
      { doc_id: doc, rang: 1, contexte: "Fiche technique test sur l'élevage de poulets.", texte: "Test > Élevage\n\nRations zorglubine des poussins.", embedding: `[${vecteur(-1).join(",")}]` },
    ]);
    expect(insertion.error).toBeNull();
    try {
      const sansVecteur = new DonneesSupabase(clientDe(utilisateurs[0].jeton), embeddeurFixe(null));
      const extraits = await sansVecteur.chercherSavoir("Comment traiter le maïs à la zorglubine ?");
      expect(extraits[0]?.document).toBe("Test fiche maïs (2020)");
      expect(extraits[0]?.contenu).toContain("Traitement zorglubine contre la chenille.");
      expect(extraits[0]?.contenu).not.toContain("Test > Lutte");

      const avecVecteur = new DonneesSupabase(clientDe(utilisateurs[0].jeton), embeddeurFixe(vecteur(-1)));
      expect((await avecVecteur.chercherSavoir("rations zorglubine"))[0]?.contenu).toContain("Rations zorglubine des poussins.");

      const direct = await clientDe(utilisateurs[0].jeton).schema("ia").from("savoir_morceaux").select("texte");
      expect(direct.data ?? []).toEqual([]);
      const anonyme = await createClient(statut.API_URL, statut.ANON_KEY).schema("ia").rpc("chercher_savoir", { p_question: "maïs" });
      expect(anonyme.error).not.toBeNull();
    } finally {
      await savoir.from("savoir_documents").delete().eq("id", doc);
    }
  });

  it("débite les crédits de l'entreprise : 20 000 offerts une fois, débit atomique, mouvements au grand livre", async () => {
    const u = utilisateurs[0];
    const credits = new CreditsSupabase(admin);
    expect(await credits.solde(u.id)).toBe(20000);
    expect(await credits.solde(u.id, entrepriseId)).toBe(20000);
    expect(await credits.debiter(u.id, 120, entrepriseId)).toBe(19880);
    expect(await credits.solde(u.id)).toBe(19880);

    const mouvements = await admin.schema("compte").from("mouvements").select("delta, motif, solde_apres").eq("entreprise_id", entrepriseId).order("created_at");
    expect(mouvements.data).toEqual([
      { delta: 20000, motif: "offert", solde_apres: 20000 },
      { delta: -120, motif: "conversation", solde_apres: 19880 },
    ]);

    // Le propriétaire lit son portefeuille mais ne peut ni le modifier ni débiter.
    const proprietaire = clientDe(u.jeton);
    expect((await proprietaire.schema("compte").from("portefeuilles").select("solde").eq("entreprise_id", entrepriseId).single()).data).toEqual({ solde: 19880 });
    expect((await proprietaire.schema("compte").from("portefeuilles").update({ solde: 999999 }).eq("entreprise_id", entrepriseId)).error).not.toBeNull();
    expect((await proprietaire.schema("compte").rpc("debiter", { p_user: u.id, p_montant: 1 })).error?.message).toMatch(/permission denied/);
    expect((await admin.schema("compte").rpc("debiter", { p_user: u.id, p_montant: -5 })).error?.message).toMatch(/invalide/);
  });

  it("sans entreprise, le solde personnel offert reste débité par le serveur seul", async () => {
    const u = utilisateurs[1];
    const credits = new CreditsSupabase(admin);
    expect(await credits.solde(u.id)).toBe(20000);
    expect(await credits.debiter(u.id, 120)).toBe(19880);
    expect(await credits.debiter(u.id, 19880)).toBe(0);
    expect(await credits.solde(u.id)).toBe(0);
    expect((await clientDe(u.jeton).schema("compte").rpc("debiter_personnel", { p_user_id: u.id, p_montant: -1000 })).error?.message).toMatch(/permission denied/);
  });

  it("de bout en bout : route réelle, Supabase local, faux modèle (aucune dépense)", async () => {
    Object.assign(process.env, {
      NEXT_PUBLIC_SUPABASE_URL: statut.API_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: statut.ANON_KEY,
      SUPABASE_SERVICE_ROLE_KEY: statut.SERVICE_ROLE_KEY,
      CULTISIA_FOURNISSEUR: "openrouter",
      OPENROUTER_API_KEY: "cle-factice-jamais-appelee",
    });
    const reelle = fabriqueSupabase();
    const avecFauxModele = (tours: TourScripte[]): FabriqueCultisia => ({
      ...reelle,
      dependances: (jeton) => ({ ...reelle.dependances(jeton), modele: new FauxModele(tours) }),
    });
    const u = await creerUtilisateur();
    const { data: session } = await clientDe(u.jeton).schema("ia").from("conversations").insert({ user_id: u.id, titre: "E2E" }).select("id").single();
    const appeler = (fabrique: FabriqueCultisia, corps: Record<string, unknown>) =>
      traiterCultisia(
        new Request("http://localhost/api/cultisia", {
          method: "POST",
          headers: { Authorization: `Bearer ${u.jeton}`, "Content-Type": "application/json" },
          body: JSON.stringify(corps),
        }),
        (b) => b,
        { fabrique },
      );

    const reponse = await appeler(
      avecFauxModele([[appel("lire_prix", { produits: ["maïs"], lieu: "Lomé" }), usage(300)], [texte("350 FCFA/kg à Lomé."), usage(200)]]),
      { module: "cultisia", sessionId: session!.id, messages: [{ role: "user", content: "Prix du maïs à Lomé ?" }] },
    );
    expect(reponse.status).toBe(200);
    const evenements = await lireSSE(reponse.body!);
    expect(evenements[0]).toMatchObject({ type: "sources" });
    expect(evenements[0].sources).toEqual(
      expect.arrayContaining([expect.objectContaining({ file_name: "Cours des prix Cultiso : Maïs grain (2026-11-20)" })]),
    );
    expect(evenements.at(-1)).toEqual({ type: "done", jetons: 500, solde: 19500 });

    const { data: rattachee } = await clientDe(u.jeton).schema("ia").from("conversations").select("module").eq("id", session!.id).single();
    expect(rattachee).toEqual({ module: "cultisia" });

    await new CreditsSupabase(admin).debiter(u.id, 19500);
    const refus = await appeler(avecFauxModele([]), { module: "cultisia", messages: [{ role: "user", content: "Encore ?" }] });
    expect(refus.status).toBe(402);
  });

  it("rattache une conversation à l'entreprise et au module, et refuse un module inconnu", async () => {
    const u = utilisateurs[0];
    const client = clientDe(u.jeton).schema("ia");
    const { data: session, error } = await client.from("conversations").insert({ user_id: u.id, titre: "Test" }).select("id").single();
    expect(error).toBeNull();
    const maj = await client.from("conversations").update({ entreprise_id: entrepriseId, module: "cultima" }).eq("id", session!.id);
    expect(maj.error).toBeNull();
    const mauvais = await client.from("conversations").update({ module: "cultishop" }).eq("id", session!.id);
    expect(mauvais.error?.message).toMatch(/conversations_module_check/);
    // Une entreprise dont on n'est pas membre ne se rattache pas.
    const etrangere = await clientDe(utilisateurs[1].jeton).schema("ia").from("conversations").insert({ user_id: utilisateurs[1].id, titre: "Intrus", entreprise_id: entrepriseId });
    expect(etrangere.error).not.toBeNull();
  });

  it("partage par lien : une seule conversation, sans message système, et chacun garde les siennes", async () => {
    const u = utilisateurs[0];
    const client = clientDe(u.jeton).schema("ia");
    const partage = randomUUID();
    const { data: conv } = await client.from("conversations").insert({ user_id: u.id, titre: "Partagée", partage_id: partage }).select("id").single();
    await admin.schema("ia").from("messages").insert([
      { conversation_id: conv!.id, role: "system", contenu: "consigne interne" },
      { conversation_id: conv!.id, role: "user", contenu: "Bonjour" },
      { conversation_id: conv!.id, role: "assistant", contenu: "Bonjour, je suis Cultisia." },
    ]);

    const anonyme = createClient(statut.API_URL, statut.ANON_KEY, { auth: { persistSession: false } }).schema("ia");
    const lu = await anonyme.rpc("lire_partage", { p_partage: partage });
    expect(lu.error).toBeNull();
    expect((lu.data as Array<{ titre: string; role: string; contenu: string }>).map((l) => [l.titre, l.role, l.contenu])).toEqual([
      ["Partagée", "user", "Bonjour"],
      ["Partagée", "assistant", "Bonjour, je suis Cultisia."],
    ]);
    expect((await anonyme.rpc("lire_partage", { p_partage: randomUUID() })).data).toEqual([]);
    // Pas de liste des conversations partagées : la lecture directe est fermée à un visiteur et à un autre compte.
    expect((await anonyme.from("conversations").select("id")).data ?? []).toEqual([]);
    expect((await clientDe(utilisateurs[1].jeton).schema("ia").from("conversations").select("id").eq("id", conv!.id)).data).toEqual([]);
    expect((await clientDe(utilisateurs[1].jeton).schema("ia").from("messages").select("id").eq("conversation_id", conv!.id)).data).toEqual([]);
  });
});
