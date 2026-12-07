/**
 * @jest-environment node
 *
 * Test d'intégration, sur la base Supabase LOCALE : atelier à bandes et cheptel dans le plan, liaison des débouchés (R3) et de la main
 * d'oeuvre (R2) aux contrôles du §3.6. Les courbes, durées et prix ci-dessous sont des valeurs d'ESSAI inventées pour ce test.
 * Lancement : `npm run db:start` puis `npm run test:base-locale`. Ignoré dans `npm test`.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import type { Database } from "@/types/supabase";
import { ajouterAtelier, creerExploitation, type ClientBase } from "@/core/exploitation";
import { ajouterLigne, genererPlan, lirePlan, type Plan } from "..";
import { raccorderAtelierAuPlan } from "../atelier-plan";
import { relierDebouchesAuPlan, relierMainOeuvreAuPlan } from "../controles-donnees";

const actif = process.env.CULTISIA_BASE_LOCALE === "1";
const decrire = actif ? describe : describe.skip;

const BANDES = "test_bandes_plan";
const SANS_COURBES = "test_sans_courbes_plan";

decrire("base locale : atelier animal dans le plan, débouchés et main d'oeuvre", () => {
  let admin: SupabaseClient<Database>;
  let client: ClientBase;
  const ids: string[] = [];
  let exploitationId: string;
  let plan: Plan;

  beforeAll(async () => {
    const statut = JSON.parse(execSync(`npx supabase status -o json${process.env.SUPABASE_WORKDIR ? ` --workdir "${process.env.SUPABASE_WORKDIR}"` : ""}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })) as { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string };
    if (!statut.API_URL.includes("127.0.0.1") && !statut.API_URL.includes("localhost")) throw new Error("Ce test ne tourne que sur la base locale.");
    admin = createClient<Database>(statut.API_URL, statut.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    const email = `test-${randomUUID()}@cultiso.test`;
    const motDePasse = randomUUID();
    const u = await admin.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
    if (u.error) throw u.error;
    ids.push(u.data.user.id);
    const c = createClient<Database>(statut.API_URL, statut.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const s = await c.auth.signInWithPassword({ email, password: motDePasse });
    if (s.error) throw s.error;
    client = c as unknown as ClientBase;

    const ref = admin.schema("ref");
    for (const code of [BANDES, SANS_COURBES]) {
      const r = await ref.from("speculations").upsert({ code, nom: `Test ${code}`, secteur: "animal", unite_echelle: "tête", cycles_par_an: 1 });
      if (r.error) throw r.error;
    }
    const src = { source: "Source d'essai du test", date_source: "2026-11-27" };
    const courbes = (grandeur: string, valeurs: number[]) => valeurs.map((valeur, i) => ({ speculation_code: BANDES, variante: "essai", grandeur, age_mois: i + 1, valeur, unite: "u", ...src }));
    const ins = await ref.from("courbes_age").insert([
      ...courbes("mortalite", [0.1, 0, 0, 0, 0]),
      ...courbes("consommation", [20, 50, 100, 100, 100]),
      ...courbes("production", [0, 0, 0.5, 0.5, 0.5]),
    ] as never);
    if (ins.error) throw ins.error;
    const par = await ref.from("parametres_elevage").insert([
      { speculation_code: BANDES, variante: "essai", code: "age_reforme_mois", valeur: 5, unite: "mois", ...src },
      { speculation_code: BANDES, variante: "essai", code: "jours_par_mois", valeur: 30, unite: "jours", ...src },
    ] as never);
    if (par.error) throw par.error;
    // Un seul investissement dans le référentiel : sa durée de vie (10 ans) sert à amortir l'investissement de la bande.
    const m = await ref.from("modeles_charges").insert(
      [
        { speculation_code: BANDES, type_charge: "intrants", libelle: "Divers", unite: "forfait", quantite: 1, prix_reference: 1000, nature: "variable", classe: "exploitation", ordre: 1 },
        { speculation_code: BANDES, type_charge: "infrastructures", libelle: "Poulailler", unite: "unité", quantite: 1, prix_reference: 500000, base: "an", nature: "fixe", classe: "investissement", duree_vie_ans: 10, ordre: 2, source: "Source d'essai du test" },
      ],
      { defaultToNull: false },
    );
    if (m.error) throw m.error;

    const e = await creerExploitation(client, { nom: "Ferme test atelier", lieu: "Tsévié" });
    exploitationId = e.id;
    await ajouterAtelier(client, e.id, { speculationCode: BANDES, taille: 1, unite: "tête" });
    plan = await genererPlan(client, e.id, { titre: "Plan test atelier" });
  }, 300000);

  afterAll(async () => {
    if (exploitationId) await admin.schema("org").from("entreprises").delete().eq("id", exploitationId);
    for (const id of ids) await admin.auth.admin.deleteUser(id);
    for (const code of [BANDES, SANS_COURBES]) await admin.schema("ref").from("speculations").delete().eq("code", code);
  });

  const bandes = {
    type: "bandes",
    nom: "Pondeuses A",
    speculation: BANDES,
    variante: "essai",
    bandes: [{ debutMois: 1, effectif: 100 }],
    prix: { animal: 1000, aliment: 200, produit: 100, reforme: 2000 },
    chargesFixesMensuelles: [{ libelle: "Gardien", montant: 20000 }],
    investissement: 600000,
  };

  it("raccorde l'atelier à bandes : lignes en série mensuelle, durée de vie du référentiel, trésorerie recalculée", async () => {
    const r = await raccorderAtelierAuPlan(client, plan.id, bandes);
    expect(r.statut).toBe("raccorde");
    expect(r.dureeVie).toMatchObject({ valeur: 10, origine: "referentiel" });
    expect(r.dureeVie?.source).toContain("Source d'essai du test");
    expect(r.lignes.remplacees).toBe(0);
    const lignes = r.plan!.lignes.filter((l) => l.libelle.startsWith("Pondeuses A : "));
    expect(lignes.length).toBe(r.lignes.ajoutees);
    expect(lignes.some((l) => l.sens === "revenu" && l.controles.serieMensuelle)).toBe(true);
    const inv = lignes.find((l) => l.sens === "charge" && l.classe === "investissement");
    expect(inv).toMatchObject({ dureeVieAns: 10, prixUnitaire: 600000 });
    const resultat = r.plan!.resultats!.scenarios.realiste;
    expect(resultat.tresorerieMensuelle[0].sorties).toBeGreaterThanOrEqual(600000);
    expect(resultat.pointBasTresorerie.montant).toBeLessThan(0);
  });

  it("raccorder à nouveau le même nom remplace ses lignes au lieu de les doubler", async () => {
    const avant = (await lirePlan(client, plan.id)).lignes.length;
    const r = await raccorderAtelierAuPlan(client, plan.id, { ...bandes, prix: { ...bandes.prix, produit: 120 } });
    expect(r.lignes.remplacees).toBe(r.lignes.ajoutees);
    expect(r.plan!.lignes.length).toBe(avant);
  });

  it("courbes absentes du référentiel : atelier non évalué, le plan n'est pas touché", async () => {
    const avant = (await lirePlan(client, plan.id)).lignes.length;
    const r = await raccorderAtelierAuPlan(client, plan.id, { ...bandes, nom: "Sans courbes", speculation: SANS_COURBES, variante: undefined });
    expect(r.statut).toBe("non_evalue");
    expect(r.plan).toBeNull();
    expect(r.manques[0]).toContain("aucune courbe");
    expect((await lirePlan(client, plan.id)).lignes.length).toBe(avant);
  });

  it("le cheptel passe aussi par le plan", async () => {
    const r = await raccorderAtelierAuPlan(client, plan.id, {
      type: "troupeau",
      nom: "Troupeau",
      horizonMois: 6,
      categories: [{ code: "femelles", effectifInitial: 10 }],
      mouvements: [{ mois: 3, categorie: "femelles", type: "vente", effectif: 2, prixUnitaire: 50000 }],
    });
    expect(r.statut).toBe("raccorde");
    expect(r.plan!.lignes.some((l) => l.libelle.startsWith("Troupeau : "))).toBe(true);
  });

  it("débouchés (R3) : le client et le volume absorbable arrivent au moteur, VOLUME_HORS_DEBOUCHE se déclenche", async () => {
    const p = await ajouterLigne(client, plan.id, { sens: "revenu", type: "principal", libelle: "Vente de tomates", unite: "kg", quantites: { pessimiste: 800, realiste: 1000, optimiste: 1200 }, prixUnitaire: 300, base: "an", cyclesParAn: 1 });
    const ligne = p.lignes.find((l) => l.libelle === "Vente de tomates")!;
    const r = await relierDebouchesAuPlan(client, plan.id, {
      ligneId: ligne.id,
      produit: "Tomate",
      unite: "kg",
      volumeAn: { pessimiste: 800, realiste: 1000, optimiste: 1200 },
      circuits: [{ circuit: "marche_local", part: 1, client: "Revendeuses", prix: 300, volumeAbsorbable: 600 }],
    });
    expect(r.lignes).toMatchObject({ ajoutees: 1, remplacee: "Vente de tomates" });
    expect(r.plan.lignes.some((l) => l.id === ligne.id)).toBe(false);
    const nouvelle = r.plan.lignes.find((l) => l.sens === "revenu" && l.controles.client === "Revendeuses");
    expect(nouvelle?.controles).toMatchObject({ client: "Revendeuses", debouche: { volumeAbsorbable: 600 } });
    const controles = r.plan.resultats!.scenarios.realiste.controles;
    expect(controles.find((c) => c.code === "VOLUME_HORS_DEBOUCHE")?.niveau).toBe("alerte");
  });

  it("main d'oeuvre (R2) : l'emploi des saisonniers est rangé sur la ligne, MAIN_OEUVRE_SAISONNIERE se déclenche", async () => {
    const p = await ajouterLigne(client, plan.id, { sens: "charge", type: "main_oeuvre", libelle: "Ouvriers saisonniers", unite: "mois", quantite: 12, prixUnitaire: 65000, nature: "variable", classe: "exploitation", base: "an", cyclesParAn: 1, mois: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] });
    const ligne = p.lignes.find((l) => l.libelle === "Ouvriers saisonniers")!;
    const r = await relierMainOeuvreAuPlan(client, plan.id, {
      ligneId: ligne.id,
      type: "saisonnier",
      membres: [{ id: "s1", libelle: "Ouvrier", type: "saisonnier", heuresParMois: [0, 0, 0, 100, 100, 100, 0, 0, 0, 0, 0, 0] }],
      besoinsHeuresParMois: [0, 0, 0, 100, 100, 100, 0, 0, 0, 0, 0, 0],
      salaireMensuel: { valeur: 65000, source: "Devis d'essai du test" },
    });
    expect(r.emploi).toEqual({ effectif: 1, salaireMensuel: 65000, saisonnier: true, moisTravailles: [4, 5, 6] });
    const maj = r.plan.lignes.find((l) => l.id === ligne.id);
    expect(maj?.sens === "charge" && maj.controles.emploi).toMatchObject({ effectif: 1, saisonnier: true });
    expect(r.plan.resultats!.scenarios.realiste.controles.find((c) => c.code === "MAIN_OEUVRE_SAISONNIERE")?.niveau).toBe("alerte");
  });
});
