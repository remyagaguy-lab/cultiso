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
import { schema } from "@/core/schema-core";
import { listerMesPlans } from "@/modules/cultiplan/service";
import donneesDemo from "@/lib/demo/donnees/entreprise-demo.json";
import type { Activite, Cycle, EntrepriseDemo } from "@/lib/demo/types";
import { planContreReel } from "@/lib/demo";
import { ecrireBudgetCycle } from "@/modules/exploitation/budget-cycle";
import { creerEcriture } from "@/modules/exploitation/ecriture-entreprise";
import { lireEntrepriseComplete } from "@/modules/exploitation/lecture-entreprise";
import type { Database } from "@/types/supabase";
import { chargerDemo } from "../charger";

const decrire = process.env.CULTISIA_BASE_LOCALE === "1" ? describe : describe.skip;

const budgetPrevu = (c: Cycle): number => (c.lignes_charges ?? []).reduce((somme, l) => somme + l.quantite * l.prix_unitaire, 0);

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

  it("la démo chargée se relit comme l'écran la lit ; un autre compte n'en lit rien", async () => {
    const miennes = await proprietaire.schema("org").from("entreprises").select("id");
    const entrepriseId = miennes.data?.[0]?.id as string;
    const lue = await lireEntrepriseComplete(proprietaire, entrepriseId, { id: proprietaireId, nom: "Akouvi Mensah" });
    expect(lue).not.toBeNull();
    const e = lue!;
    expect(e.entreprise).toMatchObject({ nom: "Domaine de Kloto", localisation: { pays: "Togo", region: "Plateaux", ville: "Kpalimé" } });
    expect(e.sites).toHaveLength(7);
    expect(e.activites.map((a) => a.nom).sort()).toEqual(["Gari de manioc", "Labour au motoculteur", "Poulet de chair", "Tomate"].sort());
    expect(e.cycles).toHaveLength(5);
    expect(e.cycles.filter((c) => c.statut === "en_cours").length).toBeGreaterThan(0);
    const tomate = e.cycles.find((c) => c.nom === "Campagne de contre-saison");
    expect(tomate?.taches?.length).toBeGreaterThan(5);
    expect(tomate?.operations?.some((o) => o.type === "depense" && (o.montant ?? 0) > 0)).toBe(true);
    // Les dates reviennent en jours relatifs : la campagne a démarré avant aujourd'hui et finit après.
    expect(tomate?.debut_jour).toBeLessThan(0);
    expect(tomate?.fin_prevue_jour).toBeGreaterThan(0);
    expect(e.finances.comptes).toHaveLength(3);
    expect(e.entreprise.tresorerie_disponible).toBeGreaterThan(0);
    expect(e.membres.find((m) => m.id === proprietaireId)).toMatchObject({ role: "proprietaire", nom: "Akouvi Mensah", vue_accueil: "proprietaire" });
    expect(e.profil_feux?.dimensions).toHaveLength(7);
    // Le budget prévu de chaque cycle vient du plan figé que le cycle référence : mêmes lignes et mêmes totaux que la démo.
    const source = (donneesDemo as unknown as EntrepriseDemo).cycles.find((c) => c.nom === "Campagne de contre-saison")!;
    expect(tomate?.lignes_charges).toHaveLength(source.lignes_charges!.length);
    expect(tomate?.lignes_revenus).toHaveLength(source.lignes_revenus!.length);
    expect(budgetPrevu(tomate!)).toBe(budgetPrevu(source));
    expect(budgetPrevu(tomate!)).toBeGreaterThan(0);
    expect(tomate?.lignes_charges?.find((l) => l.cle === "irrigation")).toMatchObject({ origine: "ajustee_terrain", valeur_reference: 60000, type_charge: "energie" });
    // Les dépenses de la démo rattachées à une ligne le restent : le réel se compare au prévu ligne par ligne.
    const rattachees = source.operations!.filter((o) => o.ligne_cle).length;
    expect(rattachees).toBeGreaterThan(0);
    expect(tomate?.operations?.filter((o) => o.ligne_cle).length).toBe(rattachees);
    const ecarts = planContreReel(tomate!);
    expect(ecarts.reduce((somme, l) => somme + l.reel, 0)).toBeGreaterThan(0);
    // Un autre compte n'en lit rien : l'entreprise lui est invisible.
    expect(await lireEntrepriseComplete(nouveau, entrepriseId, { id: randomUUID(), nom: "Autre" })).toBeNull();
  });

  it("les écritures de Gestion passent par la base, avec les droits du compte", async () => {
    const miennes = await proprietaire.schema("org").from("entreprises").select("id");
    const entrepriseId = miennes.data?.[0]?.id as string;
    const lire = async () => (await lireEntrepriseComplete(proprietaire, entrepriseId, { id: proprietaireId, nom: "Akouvi Mensah" }))!;
    const avant = await lire();
    const cycle = avant.cycles.find((c) => c.nom === "Campagne de contre-saison")!;
    const tache = cycle.taches!.find((t) => t.etat !== "terminee")!;
    const caisse = avant.finances.comptes[0];
    const ecriture = creerEcriture(proprietaire, entrepriseId, caisse.id, async () => {});

    await ecriture.basculerTache(tache.id, true);
    await ecriture.noterTache(tache.id, "Vu ce matin");
    await ecriture.definirNiveau(cycle.activite_id, "autonome");
    const ligneNpk = cycle.lignes_charges!.find((l) => l.cle === "engrais_npk")!;
    const reelNpkAvant = planContreReel(cycle).find((l) => l.cle === "engrais_npk")!.reel;
    await ecriture.ajouterOperation({ activiteId: cycle.activite_id, cycleId: cycle.id, type: "depense", libelle: "Essai : 2 sacs de NPK", montant: 12000, planLigneId: ligneNpk.id });
    await ecriture.ajouterOperation({ activiteId: cycle.activite_id, cycleId: cycle.id, type: "observation", libelle: "Essai : feuilles saines" });
    await ecriture.ajouterTache(cycle.activite_id, cycle.id, { id: "local", ordre: 99, titre: "Essai : arroser", categorie: "entretien", debut_jour: 2, duree_jours: 1, etat: "a_faire", assigne_a: "local" });

    const apres = await lire();
    const cycleApres = apres.cycles.find((c) => c.id === cycle.id)!;
    const tacheApres = cycleApres.taches!.find((t) => t.id === tache.id)!;
    expect(tacheApres).toMatchObject({ etat: "terminee", note: "Vu ce matin" });
    expect(apres.activites.find((a) => a.id === cycle.activite_id)?.niveau_accompagnement).toBe("autonome");
    expect(cycleApres.operations?.some((o) => o.libelle === "Essai : 2 sacs de NPK" && o.type === "depense" && o.montant === 12000 && o.jour === 0)).toBe(true);
    expect(cycleApres.operations?.some((o) => o.libelle === "Essai : feuilles saines" && o.type === "observation")).toBe(true);
    expect(cycleApres.taches!.find((t) => t.titre === "Essai : arroser")).toMatchObject({ etat: "a_faire", debut_jour: 2, assigne_a: "" });
    // La dépense se rattache à sa ligne de budget : le réel de la ligne monte de ce montant, le prévu ne bouge pas.
    const npkApres = planContreReel(cycleApres).find((l) => l.cle === "engrais_npk")!;
    expect(npkApres.reel).toBe(reelNpkAvant + 12000);
    expect(npkApres.prevu).toBe(ligneNpk.quantite * ligneNpk.prix_unitaire);
    // La dépense touche la caisse.
    expect(apres.entreprise.tresorerie_disponible).toBe(avant.entreprise.tresorerie_disponible - 12000);

    await ecriture.basculerTache(tache.id, false);
    expect((await lire()).cycles.find((c) => c.id === cycle.id)!.taches!.find((t) => t.id === tache.id)!.etat).not.toBe("terminee");

    // Un nouveau cycle (copie) et une activité libre, avec leurs tâches ; l'unité inconnue n'empêche rien.
    const copie = await ecriture.creerCycle({ ...cycle, id: "local", nom: "Essai : campagne suivante", debut_jour: 10, fin_prevue_jour: 80 });
    const libre = await ecriture.creerActivite(
      { id: "local", nom: "Essai : soja", type_activite: "vegetal", site_id: "local", taille: { valeur: 2, unite: "sacs-inconnus" }, niveau_accompagnement: "assiste", responsable_id: proprietaireId, statut: "en_cours", libelle_cycle: "Campagne", profondeur_demo: "personnalise", activite_libre: true },
      { id: "local", activite_id: "local", nom: "Campagne 1", statut: "en_cours", debut_jour: 0, fin_prevue_jour: 60, taille: { valeur: 2, unite: "sacs-inconnus" }, taches: [{ id: "t", ordre: 1, titre: "Préparer soja", categorie: "preparation", debut_jour: 0, duree_jours: 3, etat: "en_cours", assigne_a: proprietaireId }] },
    );
    const final = await lire();
    expect(final.cycles.find((c) => c.id === copie)).toMatchObject({ nom: "Essai : campagne suivante", activite_id: cycle.activite_id });
    expect(final.cycles.find((c) => c.id === copie)?.taches?.length).toBe(cycle.taches!.length);
    // La copie emporte le budget prévu du cycle d'origine, dans son propre plan de suivi.
    const copieLue = final.cycles.find((c) => c.id === copie)!;
    expect(copieLue.lignes_charges).toHaveLength(cycle.lignes_charges!.length);
    expect(budgetPrevu(copieLue)).toBe(budgetPrevu(cycle));
    expect(final.activites.find((a) => a.id === libre.activiteId)).toMatchObject({ nom: "Essai : soja", activite_libre: true });
    expect(final.cycles.find((c) => c.id === libre.cycleId)?.taches).toHaveLength(1);

    // Un autre compte ne peut rien écrire : l'écriture est refusée, pas ignorée.
    const intrus = creerEcriture(nouveau, entrepriseId, caisse.id, async () => {});
    await expect(intrus.basculerTache(tache.id, true)).rejects.toThrow(/refusée|introuvable/);
    await expect(intrus.ajouterOperation({ activiteId: cycle.activite_id, cycleId: cycle.id, type: "depense", libelle: "Intrus", montant: 1 })).rejects.toThrow();
    await expect(intrus.definirNiveau(cycle.activite_id, "guide")).rejects.toThrow(/refusée|introuvable/);
  }, 120000);

  it("le budget d'un cycle suivi ne consomme pas la simulation gratuite d'une entreprise ordinaire", async () => {
    const { id: moi, client: c } = await compteDEssai();
    const creee = await c.schema("org").from("entreprises").insert({ nom: "Ferme d'essai" }).select("id").single();
    expect(creee.error).toBeNull();
    const entrepriseId = creee.data!.id as string;
    const ecriture = creerEcriture(c, entrepriseId, null, async () => {});
    const budget = { lignes_charges: [{ cle: "semences", libelle: "Semences", type_charge: "intrants", unite: "kg", quantite: 10, prix_unitaire: 900, origine: "reference" }], lignes_revenus: [{ cle: "vente", libelle: "Maïs", unite: "kg", quantite: 1000, prix_unitaire: 200, pertes: 0.1, origine: "estimation" }] };
    const activite: Activite = { id: "local", nom: "Maïs d'essai", type_activite: "vegetal", site_id: "local", niveau_accompagnement: "assiste", responsable_id: moi, statut: "en_cours", libelle_cycle: "Campagne", profondeur_demo: "personnalise", activite_libre: true } as Activite;
    const modele = (nom: string): Cycle => ({ id: "local", activite_id: "local", nom, statut: "en_cours", debut_jour: 0, fin_prevue_jour: 60, ...budget, taches: [] });
    const premier = await ecriture.creerActivite(activite, modele("Campagne 1"));
    const second = await ecriture.creerCycle({ ...modele("Campagne 2"), activite_id: premier.activiteId });

    const projets = await schema(c, "plan").from("projets").select("nature, statut").eq("entreprise_id", entrepriseId);
    expect(projets.data).toHaveLength(2);
    expect(projets.data!.every((p) => p.nature === "suivi" && p.statut === "lance")).toBe(true);
    // La simulation gratuite reste entière : une passe, la suivante est refusée par le quota.
    const simulation = await schema(c, "plan").from("projets").insert({ entreprise_id: entrepriseId, titre: "Ma simulation" }).select("id");
    expect(simulation.error).toBeNull();
    const autre = await schema(c, "plan").from("projets").insert({ entreprise_id: entrepriseId, titre: "Une autre" }).select("id");
    expect(autre.error?.message).toMatch(/QUOTA_SIMULATIONS/);
    // Un projet « suivi » ne se crée pas à la main : ce serait un moyen d'échapper au quota.
    const faux = await schema(c, "plan").from("projets").insert({ entreprise_id: entrepriseId, titre: "Faux suivi", nature: "suivi" }).select("id");
    expect(faux.error?.message).toMatch(/SUIVI_RESERVE/);
    // Le budget se relit, et un autre compte ne peut pas en écrire un pour ce cycle.
    const lue = (await lireEntrepriseComplete(c, entrepriseId, { id: moi, nom: "Moi" }))!;
    expect(lue.cycles).toHaveLength(2);
    for (const cy of lue.cycles) {
      expect(cy.lignes_charges).toHaveLength(1);
      expect(cy.lignes_revenus?.[0]).toMatchObject({ cle: "vente", pertes: 0.1 });
    }
    await expect(ecrireBudgetCycle(nouveau, second, { charges: budget.lignes_charges, revenus: [] })).rejects.toThrow(/SUIVI_DROIT/);
    await expect(ecrireBudgetCycle(c, second, { charges: budget.lignes_charges, revenus: [] })).rejects.toThrow(/SUIVI_DEJA_BUDGETE/);
  }, 120000);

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
