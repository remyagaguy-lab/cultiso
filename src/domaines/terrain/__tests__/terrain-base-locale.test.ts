/**
 * @jest-environment node
 *
 * Le suivi d'une parcelle sur la base Supabase LOCALE (Docker) : contour, fiche, règle, capteur, mesures, alertes.
 * Le service de perception (satellite, météo) est remplacé par une réponse fixe.
 * Lancement : `npm run test:base-locale`. Ignoré dans `npm test`.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import { randomUUID } from "node:crypto";
import { schema } from "@/core/schema-core";
import { carre } from "../geometrie";
import type { ClientPerception } from "../perception";
import { enregistrerContour, listerSites, poserAppareil, poserRegle, suiviSite, traiterAlerte } from "../routes-comptes";
import { calculerFicheSite, ingererMesures, veille } from "../service";

const decrire = process.env.CULTISIA_BASE_LOCALE === "1" ? describe : describe.skip;

const perception = {
  fiche: async () => ({
    centre: { longitude: 1.2, latitude: 6.5 },
    surface_ha: 1,
    sol: null,
    climat: null,
    vegetation: null,
    erreurs: [],
    version_calcul: "essai",
    calculee_le: new Date().toISOString(),
  }),
  meteo: async () => ({ jours: [], source: { nom: "essai" } }),
} as unknown as ClientPerception;

decrire("base locale : terrain", () => {
  let service: SupabaseClient;
  let moi: SupabaseClient;
  let autre: SupabaseClient;
  let entrepriseId: string;
  let siteId: string;
  const ids: string[] = [];
  let statut: { API_URL: string; ANON_KEY: string; SERVICE_ROLE_KEY: string };

  async function compteDEssai() {
    const email = `essai-terrain-${randomUUID().slice(0, 8)}@cultiso.test`;
    const motDePasse = randomUUID();
    const cree = await service.auth.admin.createUser({ email, password: motDePasse, email_confirm: true });
    if (cree.error) throw cree.error;
    ids.push(cree.data.user.id);
    const client = createClient(statut.API_URL, statut.ANON_KEY, { auth: { persistSession: false, autoRefreshToken: false } });
    const session = await client.auth.signInWithPassword({ email, password: motDePasse });
    if (session.error) throw session.error;
    return client;
  }

  beforeAll(async () => {
    statut = JSON.parse(execSync("npx supabase status -o json", { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }));
    service = createClient(statut.API_URL, statut.SERVICE_ROLE_KEY, { auth: { persistSession: false } });
    moi = await compteDEssai();
    autre = await compteDEssai();
    const entreprise = await schema(moi, "org").from("entreprises").insert({ nom: "Ferme d'essai" }).select("id").single();
    if (entreprise.error) throw entreprise.error;
    entrepriseId = (entreprise.data as { id: string }).id;
    const site = await schema(moi, "exploitation")
      .from("sites")
      .insert({ entreprise_id: entrepriseId, nom: "Parcelle B2", type_site: "parcelle" })
      .select("id")
      .single();
    if (site.error) throw site.error;
    siteId = (site.data as { id: string }).id;
  }, 120_000);

  afterAll(async () => {
    for (const id of ids) {
      await schema(service, "org").from("entreprises").delete().eq("cree_par", id);
      await service.auth.admin.deleteUser(id);
    }
  });

  it("dessine une parcelle : surface mesurée, position, source, invisible pour un autre compte", async () => {
    expect((await listerSites(moi)).sites).toMatchObject([{ id: siteId, dessine: false, latitude: null, surface_mesuree_ha: null }]);
    const { surface_mesuree_ha } = await enregistrerContour(moi, siteId, { geometrie: carre(1.2, 6.5, 100) as Parameters<typeof enregistrerContour>[2]["geometrie"], source: "gps" });
    expect(surface_mesuree_ha).toBeCloseTo(1, 1);
    const [site] = (await listerSites(moi)).sites;
    expect(site).toMatchObject({ dessine: true, source_geometrie: "gps" });
    expect(Number(site.latitude)).toBeCloseTo(6.5, 3);
    expect(Number(site.longitude)).toBeCloseTo(1.2, 3);
    expect((await listerSites(autre)).sites).toEqual([]);
    await expect(suiviSite(autre, siteId)).rejects.toMatchObject({ code: "introuvable" });
  });

  it("range la fiche, ouvre une alerte sur une mesure de capteur et la traite", async () => {
    await calculerFicheSite(moi, siteId, perception, service);
    await poserRegle(moi, { entreprise_id: entrepriseId, site_id: siteId, modele: "sol_sec" });
    const pose = await poserAppareil(moi, {
      entreprise_id: entrepriseId,
      site_id: siteId,
      nom: "Sonde B2",
      type: "capteur_sol",
      protocole: "http",
      grandeurs: ["humidite_sol_pct"],
      silence_max_heures: 24,
    });
    const bilan = await ingererMesures(service, String(pose.jeton), { mesures: [{ grandeur: "humidite_sol_pct", valeur: 12 }] });
    expect(bilan).toMatchObject({ inserees: 1, alertes: 1 });

    const suivi = await suiviSite(moi, siteId);
    expect(suivi.fiche).not.toBeNull();
    expect(suivi.observations).toHaveLength(1);
    expect(suivi.appareils).toHaveLength(1);
    expect(suivi.regles).toHaveLength(1);
    expect(suivi.site.contour).not.toBeNull();
    expect(suivi.alertes).toHaveLength(1);
    await traiterAlerte(moi, suivi.alertes[0].id as string, { statut: "traitee" });
    expect((await suiviSite(moi, siteId)).alertes).toEqual([]);

    const tour = await veille(service, perception);
    expect(tour.erreurs).toEqual([]);
    expect(tour.sites_meteo).toBeGreaterThanOrEqual(1);
  }, 60_000);
});
