/**
 * Service du domaine Terrain (serveur) : relie la base (sites, fiches, observations, règles, alertes)
 * au service de perception et au moteur de règles.
 * - le client « utilisateur » porte le jeton de l'utilisateur : la RLS décide de ce qu'il voit ;
 * - le client « service » (clé de service) n'écrit que ce que la base réserve au service (fiches, observations
 *   automatiques, alertes), toujours après une lecture faite avec les droits de l'utilisateur.
 */
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { variableServeur } from "@/core/env";
import { alertesAppareilsMuets, alertesMeteo, alertesVegetation, evaluer, type AlerteAOuvrir, type Mesure, type Regle } from "@/domaines/regles/moteur";
import { lireClimat, lireSol, lireVegetation, resumer, type ReferenceRendement } from "./interpretation";
import { ClientPerception, type ZoneParcelle } from "./perception";
import type { FicheMesuree, GeometrieParcelle } from "./types";

export class ErreurTerrain extends Error {
  constructor(message: string, readonly code: "invalide" | "introuvable" | "refuse" | "existe" | "base") {
    super(message);
    this.name = "ErreurTerrain";
  }
}

let service: SupabaseClient | null = null;
/** Client avec la clé de service : jamais exposé au navigateur. */
export function clientService(): SupabaseClient {
  return (service ??= createClient(variableServeur("NEXT_PUBLIC_SUPABASE_URL"), variableServeur("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  }));
}

const schemaSite = z.object({
  id: z.string(),
  entreprise_id: z.string(),
  nom: z.string(),
  type_site: z.string(),
  latitude: z.number().nullable(),
  longitude: z.number().nullable(),
  surface_mesuree_ha: z.number().nullable(),
  source_geometrie: z.string().nullable(),
});
export type SiteTerrain = z.infer<typeof schemaSite> & { contour: GeometrieParcelle | null };

/** Site lu avec les droits de l'utilisateur, et son contour. */
export async function lireSite(utilisateur: SupabaseClient, siteId: string): Promise<SiteTerrain> {
  if (!z.guid().safeParse(siteId).success) throw new ErreurTerrain("Identifiant de site invalide.", "invalide");
  const { data, error } = await utilisateur
    .schema("exploitation")
    .from("sites_terrain")
    .select("id, entreprise_id, nom, type_site, latitude, longitude, surface_mesuree_ha, source_geometrie")
    .eq("id", siteId)
    .maybeSingle();
  if (error) throw new ErreurTerrain(`Lecture du site impossible : ${error.message}`, "base");
  if (!data) throw new ErreurTerrain("Site introuvable ou inaccessible.", "introuvable");
  const site = schemaSite.parse(data);
  const { data: contour, error: e2 } = await utilisateur.schema("exploitation").rpc("contour_site", { p_site: siteId });
  if (e2) throw new ErreurTerrain(`Lecture du contour impossible : ${e2.message}`, "base");
  return { ...site, contour: (contour as GeometrieParcelle | null) ?? null };
}

export function zoneDuSite(site: SiteTerrain): ZoneParcelle {
  if (site.contour) return site.contour;
  if (site.latitude !== null && site.longitude !== null) return { type: "Point", coordinates: [site.longitude, site.latitude] };
  throw new ErreurTerrain("Ce site n'a ni contour ni position : dessine-le d'abord sur la carte.", "invalide");
}

/** Enregistre le contour (dessiné, GPS ou proposé puis corrigé) : contrôlé et mesuré par la base. */
export async function definirContour(
  utilisateur: SupabaseClient,
  siteId: string,
  geometrie: GeometrieParcelle,
  source: "dessin" | "gps" | "contour_propose" | "import",
  mesure?: { id: string; methode: string; precision_m: number | null; marge_ha: number | null; points: unknown[] },
): Promise<number> {
  if (mesure) {
    const r = await utilisateur.schema("exploitation").rpc("enregistrer_mesure", {
      p_site: siteId, p_methode: mesure.methode, p_geojson: geometrie, p_precision_m: mesure.precision_m, p_marge_ha: mesure.marge_ha, p_points: mesure.points, p_id: mesure.id,
    });
    if (!r.error) return Number(r.data);
    if (r.error.code === "42501") throw new ErreurTerrain("Seuls le propriétaire et le gérant mesurent les parcelles.", "refuse");
    if (r.error.code === "23514") throw new ErreurTerrain(r.error.message, "invalide");
    // Fonction absente (migration pas encore appliquée) : le contour s'enregistre quand même, sans son détail.
    if (r.error.code !== "PGRST202") throw new ErreurTerrain(`Enregistrement de la mesure impossible : ${r.error.message}`, "base");
  }
  const { data, error } = await utilisateur.schema("exploitation").rpc("definir_contour_site", { p_site: siteId, p_geojson: geometrie, p_source: source });
  if (error) {
    if (error.code === "42501") throw new ErreurTerrain("Seuls le propriétaire et le gérant dessinent les parcelles.", "refuse");
    if (error.code === "23514") throw new ErreurTerrain(error.message, "invalide");
    throw new ErreurTerrain(`Enregistrement du contour impossible : ${error.message}`, "base");
  }
  return Number(data);
}

export interface FicheLue {
  mesures: FicheMesuree;
  lecture: { sol: ReturnType<typeof lireSol>; climat: ReturnType<typeof lireClimat>; vegetation: ReturnType<typeof lireVegetation> };
  resume: string;
}

export function lireFiche(mesures: FicheMesuree, aujourdHui = new Date()): FicheLue {
  const sol = lireSol(mesures.sol);
  const climat = lireClimat(mesures.climat);
  const vegetation = lireVegetation(mesures.vegetation, aujourdHui);
  return { mesures, lecture: { sol, climat, vegetation }, resume: resumer(sol, climat, vegetation) };
}

function sourcesDe(f: FicheMesuree): Array<Record<string, unknown>> {
  return [f.sol?.source, f.climat?.normales.source, f.climat?.pluie_12_mois.source, f.vegetation?.source].filter(
    (s): s is NonNullable<typeof s> => Boolean(s),
  );
}

/** Lignes d'observation (vigueur par image claire) pour terrain.enregistrer_observations. */
export function observationsVegetation(f: FicheMesuree): Array<Record<string, unknown>> {
  return (f.vegetation?.points ?? []).flatMap((p) => {
    const quand = `${p.date}T10:30:00Z`;
    const base = { observe_le: quand, source: "satellite", source_ref: p.scene, fiabilite: Math.round(p.part_claire * 100) / 100 };
    const lignes: Array<Record<string, unknown>> = [{ ...base, grandeur: "ndvi", valeur: p.ndvi.moyenne, donnees: { p10: p.ndvi.p10, p90: p.ndvi.p90 } }];
    if (p.ndmi?.moyenne !== undefined) lignes.push({ ...base, grandeur: "ndwi", valeur: p.ndmi.moyenne, donnees: {} });
    return lignes;
  });
}

/** Calcule (ou recalcule) la fiche d'un site, la range en base et ouvre une alerte si la vigueur chute. */
export async function calculerFicheSite(
  utilisateur: SupabaseClient,
  siteId: string,
  perception = new ClientPerception(),
  admin = clientService(),
): Promise<FicheLue & { site: SiteTerrain }> {
  const site = await lireSite(utilisateur, siteId);
  const mesures = await perception.fiche(zoneDuSite(site));
  const lue = lireFiche(mesures);
  const { error } = await admin.schema("terrain").from("fiches_site").upsert({
    site_id: site.id,
    entreprise_id: site.entreprise_id,
    sol: mesures.sol ?? {},
    climat: mesures.climat ?? {},
    vegetation: mesures.vegetation ?? {},
    resume: lue.resume || null,
    sources: sourcesDe(mesures),
    version_calcul: mesures.version_calcul,
    calculee_le: mesures.calculee_le,
  });
  if (error) throw new ErreurTerrain(`Enregistrement de la fiche impossible : ${error.message}`, "base");
  const lignes = observationsVegetation(mesures);
  if (lignes.length) {
    const { error: e2 } = await admin.schema("terrain").rpc("enregistrer_observations", { p_site: site.id, p_lignes: lignes });
    if (e2) console.error("[terrain] observations satellite non enregistrées", e2.message);
  }
  await ouvrirAlertes(admin, site.entreprise_id, alertesVegetation(site.id, (mesures.vegetation?.points ?? []).map((p) => ({ date: p.date, ndvi: p.ndvi.moyenne }))));
  return { ...lue, site };
}

/** Fiche déjà calculée (null si jamais calculée), lue avec les droits de l'utilisateur. */
export async function lireFicheEnregistree(utilisateur: SupabaseClient, siteId: string): Promise<(FicheLue & { calculeeLe: string }) | null> {
  const { data, error } = await utilisateur
    .schema("terrain")
    .from("fiches_site")
    .select("site_id, sol, climat, vegetation, version_calcul, calculee_le")
    .eq("site_id", siteId)
    .maybeSingle();
  if (error) throw new ErreurTerrain(`Lecture de la fiche impossible : ${error.message}`, "base");
  if (!data) return null;
  const vide = (o: unknown) => !o || (typeof o === "object" && Object.keys(o as object).length === 0);
  const mesures: FicheMesuree = {
    centre: { longitude: 0, latitude: 0 },
    surface_ha: null,
    sol: vide(data.sol) ? null : data.sol,
    climat: vide(data.climat) ? null : data.climat,
    vegetation: vide(data.vegetation) ? null : data.vegetation,
    erreurs: [],
    version_calcul: data.version_calcul,
    calculee_le: data.calculee_le,
  };
  return { ...lireFiche(mesures), calculeeLe: data.calculee_le };
}

/** Ouvre les alertes ; une alerte déjà ouverte avec la même clé est ignorée. Renvoie le nombre d'alertes ouvertes. */
export async function ouvrirAlertes(admin: SupabaseClient, entrepriseId: string, alertes: AlerteAOuvrir[]): Promise<number> {
  let ouvertes = 0;
  for (const a of alertes) {
    const { error } = await admin.schema("terrain").from("alertes").insert({
      entreprise_id: entrepriseId,
      site_id: a.site_id,
      regle_id: a.regle_id,
      origine: a.origine,
      gravite: a.gravite,
      titre: a.titre,
      message: a.message,
      conseil: a.conseil,
      grandeur: a.grandeur,
      valeur: a.valeur,
      cle: a.cle,
      donnees: a.donnees,
    });
    if (!error) ouvertes += 1;
    else if (error.code !== "23505") console.error("[terrain] alerte non ouverte", a.cle, error.message);
  }
  return ouvertes;
}

const schemaRegle = z.object({
  id: z.string(),
  site_id: z.string().nullable(),
  nom: z.string(),
  grandeur: z.string(),
  agregat: z.enum(["derniere", "moyenne", "somme", "min", "max"]),
  fenetre_heures: z.number(),
  operateur: z.enum(["<", "<=", ">", ">="]),
  seuil: z.coerce.number(),
  gravite: z.enum(["info", "attention", "urgent"]),
  message: z.string(),
  conseil: z.string().nullable(),
  active: z.boolean(),
});

/** Évalue les règles actives d'une entreprise sur ses mesures récentes et ouvre les alertes. */
export async function evaluerRegles(admin: SupabaseClient, entrepriseId: string, maintenant = new Date()): Promise<number> {
  const { data: brutes, error } = await admin.schema("terrain").from("regles").select("*").eq("entreprise_id", entrepriseId).eq("active", true);
  if (error) throw new ErreurTerrain(`Lecture des règles impossible : ${error.message}`, "base");
  const regles: Regle[] = (brutes ?? []).map((r) => schemaRegle.parse(r));
  if (regles.length === 0) return 0;
  const fenetre = Math.max(...regles.map((r) => r.fenetre_heures));
  const depuis = new Date(maintenant.getTime() - fenetre * 3_600_000).toISOString();
  const { data: obs, error: e2 } = await admin
    .schema("terrain")
    .from("observations")
    .select("site_id, grandeur, valeur, observe_le, statut")
    .eq("entreprise_id", entrepriseId)
    .in("grandeur", [...new Set(regles.map((r) => r.grandeur))])
    .gte("observe_le", depuis)
    .not("valeur", "is", null)
    .order("observe_le", { ascending: false })
    .limit(10_000);
  if (e2) throw new ErreurTerrain(`Lecture des mesures impossible : ${e2.message}`, "base");
  const mesures: Mesure[] = (obs ?? []).map((o) => ({ ...o, valeur: Number(o.valeur), observe_le: new Date(o.observe_le).toISOString() }));
  return ouvrirAlertes(admin, entrepriseId, evaluer(regles, mesures, maintenant));
}

export const schemaMesuresAppareil = z.object({
  mesures: z
    .array(z.object({ grandeur: z.string().regex(/^[a-z][a-z0-9_]{1,59}$/), valeur: z.number().finite(), observe_le: z.iso.datetime({ offset: true }).optional() }))
    .min(1)
    .max(500),
  batterie: z.number().min(0).max(100).optional(),
});

/** Ingestion des mesures d'un appareil (jeton d'appareil), puis évaluation des règles de son entreprise. */
export async function ingererMesures(admin: SupabaseClient, jeton: string, corps: z.infer<typeof schemaMesuresAppareil>) {
  const { data, error } = await admin.schema("terrain").rpc("ingerer_mesures", { p_jeton: jeton, p_mesures: corps.mesures, p_batterie: corps.batterie ?? null });
  if (error) {
    if (error.code === "28000") throw new ErreurTerrain("Jeton d'appareil inconnu ou appareil retiré.", "refuse");
    if (error.code === "23514") throw new ErreurTerrain(error.message, "invalide");
    throw new ErreurTerrain(`Ingestion impossible : ${error.message}`, "base");
  }
  const r = z.object({ appareil_id: z.string(), entreprise_id: z.string(), site_id: z.string(), inserees: z.number(), rejetees: z.number(), doublons: z.number() }).parse(data);
  const alertes = r.inserees > 0 ? await evaluerRegles(admin, r.entreprise_id) : 0;
  return { inserees: r.inserees, rejetees: r.rejetees, doublons: r.doublons, alertes };
}

/** Uplink ChirpStack (LoRaWAN) : les champs décodés qui portent le nom d'une grandeur deviennent des mesures. */
export function mesuresChirpStack(uplink: unknown): z.infer<typeof schemaMesuresAppareil> | null {
  const lu = z
    .object({ time: z.string().optional(), object: z.record(z.string(), z.unknown()).optional(), batteryLevel: z.number().optional() })
    .safeParse(uplink);
  if (!lu.success || !lu.data.object) return null;
  const quand = lu.data.time && !Number.isNaN(Date.parse(lu.data.time)) ? new Date(lu.data.time).toISOString() : undefined;
  const mesures = Object.entries(lu.data.object)
    .filter(([cle, v]) => /^[a-z][a-z0-9_]{1,59}$/.test(cle) && typeof v === "number" && Number.isFinite(v))
    .map(([grandeur, valeur]) => ({ grandeur, valeur: valeur as number, ...(quand ? { observe_le: quand } : {}) }));
  if (mesures.length === 0) return null;
  return { mesures: mesures.slice(0, 500), ...(lu.data.batteryLevel !== undefined ? { batterie: Math.max(0, Math.min(100, lu.data.batteryLevel)) } : {}) };
}

/** Veille périodique (tâche planifiée) : appareils muets, météo des parcelles dessinées, règles de chaque entreprise. */
export async function veille(admin = clientService(), perception = new ClientPerception(), maintenant = new Date()) {
  const bilan = { appareils_muets: 0, alertes_meteo: 0, alertes_regles: 0, sites_meteo: 0, erreurs: [] as string[] };
  const { data: muets, error } = await admin.schema("terrain").rpc("appareils_muets");
  if (error) bilan.erreurs.push(`appareils : ${error.message}`);
  const parEntreprise = new Map<string, Array<{ appareil_id: string; site_id: string; nom: string; derniere_mesure_le: string | null }>>();
  for (const m of (muets ?? []) as Array<{ appareil_id: string; entreprise_id: string; site_id: string; nom: string; derniere_mesure_le: string | null }>) {
    parEntreprise.set(m.entreprise_id, [...(parEntreprise.get(m.entreprise_id) ?? []), m]);
  }
  for (const [ent, liste] of parEntreprise) bilan.appareils_muets += await ouvrirAlertes(admin, ent, alertesAppareilsMuets(liste));

  const { data: sites, error: e2 } = await admin
    .schema("exploitation")
    .from("sites_terrain")
    .select("id, entreprise_id, latitude, longitude")
    .not("surface_mesuree_ha", "is", null)
    .not("latitude", "is", null)
    .limit(500);
  if (e2) bilan.erreurs.push(`sites : ${e2.message}`);
  for (const s of (sites ?? []) as Array<{ id: string; entreprise_id: string; latitude: number; longitude: number }>) {
    try {
      const prev = await perception.meteo({ type: "Point", coordinates: [s.longitude, s.latitude] });
      bilan.alertes_meteo += await ouvrirAlertes(admin, s.entreprise_id, alertesMeteo(s.id, prev.jours));
      bilan.sites_meteo += 1;
    } catch (e) {
      bilan.erreurs.push(`météo ${s.id} : ${e instanceof Error ? e.message : "erreur"}`);
    }
  }

  const { data: ents, error: e3 } = await admin.schema("terrain").from("regles").select("entreprise_id").eq("active", true).limit(5000);
  if (e3) bilan.erreurs.push(`règles : ${e3.message}`);
  for (const ent of new Set((ents ?? []).map((r: { entreprise_id: string }) => r.entreprise_id))) {
    try {
      bilan.alertes_regles += await evaluerRegles(admin, ent, maintenant);
    } catch (e) {
      bilan.erreurs.push(`règles ${ent} : ${e instanceof Error ? e.message : "erreur"}`);
    }
  }
  return bilan;
}

/** Rendement de référence local (kg/ha) d'une culture dans le référentiel Cultiso, ou null s'il manque. */
export async function referenceRendement(admin: SupabaseClient, culture: string): Promise<ReferenceRendement | null> {
  const { data, error } = await admin
    .schema("ref")
    .from("modeles_revenus")
    .select("libelle, unite, quantite_pessimiste, quantite_realiste, quantite_optimiste, statut, speculations!inner(unite_echelle)")
    .eq("speculation_code", culture)
    .eq("type_revenu", "principal")
    .order("ordre")
    .limit(1)
    .maybeSingle();
  if (error || !data) return null;
  const echelle = (data as { speculations?: { unite_echelle?: string } }).speculations?.unite_echelle;
  const facteur = data.unite === "kg" ? 1 : data.unite === "t" || data.unite === "tonne" ? 1000 : null;
  if (facteur === null || echelle !== "ha") return null;
  return {
    realisteKgHa: Number(data.quantite_realiste) * facteur,
    pessimisteKgHa: Number(data.quantite_pessimiste) * facteur,
    optimisteKgHa: Number(data.quantite_optimiste) * facteur,
    libelle: data.libelle,
    source: data.statut === "validee" ? "référentiel Cultiso" : "référentiel Cultiso, valeur à valider",
  };
}
