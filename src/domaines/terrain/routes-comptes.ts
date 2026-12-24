/**
 * Actions des routes réservées aux comptes : suivi d'un site, fiche, contour, alertes, règles, appareils, drone.
 * Toute lecture passe par le client de l'utilisateur (RLS) ; le client de service n'écrit qu'ensuite ce que la base lui réserve.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import { MODELES_REGLES } from "@/domaines/regles/moteur";
import { schemaGeometrieParcelle, schemaPolygone } from "./geometrie";
import { ClientPerception } from "./perception";
import { calculerFicheSite, clientService, definirContour, ErreurTerrain, lireFicheEnregistree, lireSite } from "./service";

async function utilisateurId(client: SupabaseClient): Promise<string> {
  const { data, error } = await client.auth.getUser();
  if (error || !data.user) throw new ErreurTerrain("Session expirée : reconnecte-toi.", "refuse");
  return data.user.id;
}

/** Sites de toutes les entreprises de l'utilisateur (RLS), avec l'état du dessin et de la fiche. */
export async function listerSites(client: SupabaseClient) {
  const { data: sites, error } = await client
    .schema("exploitation")
    .from("sites_terrain")
    .select("id, entreprise_id, nom, type_site, latitude, longitude, surface_mesuree_ha, source_geometrie")
    .order("nom")
    .limit(300);
  if (error) throw new ErreurTerrain(`Lecture des sites impossible : ${error.message}`, "base");
  const ids = (sites ?? []).map((s) => s.id as string);
  const [fiches, alertes] = ids.length
    ? await Promise.all([
        client.schema("terrain").from("fiches_site").select("site_id, calculee_le").in("site_id", ids),
        client.schema("terrain").from("alertes").select("site_id").in("site_id", ids).in("statut", ["ouverte", "vue"]).limit(1000),
      ])
    : [{ data: [], error: null }, { data: [], error: null }];
  if (fiches.error || alertes.error) throw new ErreurTerrain("Lecture des fiches impossible.", "base");
  const fichePar = new Map((fiches.data ?? []).map((f) => [f.site_id as string, f.calculee_le as string]));
  const alertesPar = new Map<string, number>();
  for (const a of alertes.data ?? []) alertesPar.set(a.site_id as string, (alertesPar.get(a.site_id as string) ?? 0) + 1);
  return {
    sites: (sites ?? []).map((s) => ({
      ...s,
      dessine: s.source_geometrie !== null,
      fiche_calculee_le: fichePar.get(s.id as string) ?? null,
      alertes_ouvertes: alertesPar.get(s.id as string) ?? 0,
    })),
  };
}

/** Un contrôle au décamètre : il s'ajoute aux mesures du site sans toucher au contour. */
export const schemaControle = z.object({ id: z.uuid(), surface_ha: z.number().positive().max(50_000) });
export async function enregistrerControle(client: SupabaseClient, siteId: string, d: z.infer<typeof schemaControle>) {
  if (!z.guid().safeParse(siteId).success) throw new ErreurTerrain("Identifiant de site invalide.", "invalide");
  const { error } = await client.schema("exploitation").rpc("enregistrer_mesure", { p_site: siteId, p_methode: "decametre", p_surface_ha: d.surface_ha, p_id: d.id });
  if (error) throw new ErreurTerrain(error.code === "42501" ? error.message : `Enregistrement impossible : ${error.message}`, error.code === "42501" ? "refuse" : "base");
  return { surface_ha: d.surface_ha };
}

/** Tout ce qu'il faut pour l'écran d'un site : contour, fiche, mesures récentes, alertes, appareils, règles. */
export async function suiviSite(client: SupabaseClient, siteId: string) {
  const site = await lireSite(client, siteId);
  const depuis = new Date(Date.now() - 400 * 86_400_000).toISOString();
  const [fiche, obs, alertes, appareils, regles, mesures] = await Promise.all([
    lireFicheEnregistree(client, siteId),
    client.schema("terrain").from("observations").select("grandeur, valeur, valeur_texte, unite, observe_le, source, statut").eq("site_id", siteId)
      .gte("observe_le", depuis).order("observe_le", { ascending: false }).limit(1000),
    client.schema("terrain").from("alertes").select("id, origine, gravite, titre, message, conseil, valeur, statut, declenchee_le")
      .eq("site_id", siteId).in("statut", ["ouverte", "vue"]).order("declenchee_le", { ascending: false }).limit(50),
    client.schema("terrain").from("appareils").select("id, nom, type, protocole, grandeurs, etat, derniere_mesure_le, batterie_pct").eq("site_id", siteId),
    client.schema("terrain").from("regles").select("id, nom, grandeur, operateur, seuil, gravite, active").eq("entreprise_id", site.entreprise_id)
      .or(`site_id.is.null,site_id.eq.${siteId}`),
    client.schema("exploitation").from("mesures_terrain").select("id, methode, surface_ha, precision_m, marge_ha, mesure_le, actuelle").eq("site_id", siteId)
      .order("mesure_le", { ascending: false }).limit(10),
  ]);
  // Les mesures arrivent avec la migration 20261224093000 : tant qu'elle n'est pas appliquée, l'écran marche sans elles.
  for (const r of [obs, alertes, appareils, regles]) if (r.error) throw new ErreurTerrain(`Lecture impossible : ${r.error.message}`, "base");
  return { site, fiche, observations: obs.data ?? [], alertes: alertes.data ?? [], appareils: appareils.data ?? [], regles: regles.data ?? [], mesures: mesures.error ? undefined : (mesures.data ?? []) };
}

export function recalculerFiche(client: SupabaseClient, siteId: string) {
  return calculerFicheSite(client, siteId);
}

export const schemaContourSite = z.object({
  geometrie: schemaGeometrieParcelle,
  source: z.enum(["dessin", "gps", "contour_propose", "import"]).default("dessin"),
  // Comment le contour a été mesuré, et de combien il peut se tromper.
  mesure: z
    .object({
      id: z.uuid(),
      methode: z.enum(["gps_coins", "gps_marche", "gps_tour", "recepteur_precis", "releve_geometre"]),
      precision_m: z.number().min(0).max(100).nullable(),
      marge_ha: z.number().min(0).max(50_000).nullable(),
      points: z.array(z.object({ lng: z.number(), lat: z.number(), precision: z.number() })).max(2000),
    })
    .optional(),
});

export async function enregistrerContour(client: SupabaseClient, siteId: string, d: z.infer<typeof schemaContourSite>) {
  const surface = await definirContour(client, siteId, d.geometrie, d.source, d.mesure);
  return { surface_mesuree_ha: surface };
}

/** Le découpage d'un site en parcelles. Le même envoi répété (réseau coupé) ne découpe qu'une fois. */
export const schemaDecoupage = z.object({
  id: z.uuid(),
  parcelles: z.array(z.object({ nom: z.string().trim().min(1).max(120), geometrie: schemaPolygone })).min(2).max(51),
  /** Accord donné pour retirer les parcelles d'un découpage précédent, si elles n'ont jamais servi. */
  remplacer: z.boolean().default(false),
});

export async function decouperSite(client: SupabaseClient, siteId: string, d: z.infer<typeof schemaDecoupage>) {
  if (!z.guid().safeParse(siteId).success) throw new ErreurTerrain("Identifiant de site invalide.", "invalide");
  const { data, error } = await client.schema("exploitation").rpc("decouper_site", { p_site: siteId, p_id: d.id, p_parcelles: d.parcelles, p_remplacer: d.remplacer });
  if (error) {
    const connue = error.code === "42501" ? "refuse" : error.code === "23514" ? "invalide" : error.code === "23505" ? "existe" : "base";
    throw new ErreurTerrain(connue === "base" ? "Le découpage n'a pas pu être enregistré." : error.message, connue);
  }
  return { parcelles: data as number };
}

export const schemaStatutAlerte = z.object({ statut: z.enum(["vue", "traitee", "ignoree"]) });

export async function traiterAlerte(client: SupabaseClient, alerteId: string, d: z.infer<typeof schemaStatutAlerte>) {
  if (!z.uuid().safeParse(alerteId).success) throw new ErreurTerrain("Identifiant d'alerte invalide.", "invalide");
  const moi = await utilisateurId(client);
  const maj = d.statut === "vue" ? { statut: "vue" } : { statut: d.statut, traitee_par: moi, traitee_le: new Date().toISOString() };
  const { data, error } = await client.schema("terrain").from("alertes").update(maj).eq("id", alerteId).select("id, statut").maybeSingle();
  if (error) throw new ErreurTerrain(`Mise à jour impossible : ${error.message}`, "base");
  if (!data) throw new ErreurTerrain("Alerte introuvable.", "introuvable");
  return data;
}

export const schemaNouvelleRegle = z.union([
  z.object({ entreprise_id: z.uuid(), site_id: z.uuid().nullable().default(null), modele: z.enum(MODELES_REGLES.map((m) => m.code) as [string, ...string[]]), seuil: z.number().optional() }),
  z.object({
    entreprise_id: z.uuid(),
    site_id: z.uuid().nullable().default(null),
    nom: z.string().trim().min(2).max(160),
    grandeur: z.string().regex(/^[a-z][a-z0-9_]{1,59}$/),
    agregat: z.enum(["derniere", "moyenne", "somme", "min", "max"]).default("derniere"),
    fenetre_heures: z.number().int().min(1).max(2160).default(24),
    operateur: z.enum(["<", "<=", ">", ">="]),
    seuil: z.number(),
    gravite: z.enum(["info", "attention", "urgent"]).default("attention"),
    message: z.string().trim().min(5).max(300),
    conseil: z.string().trim().max(500).optional(),
  }),
]);

export async function poserRegle(client: SupabaseClient, d: z.infer<typeof schemaNouvelleRegle>) {
  let ligne: Record<string, unknown>;
  if ("modele" in d) {
    const m = MODELES_REGLES.find((x) => x.code === d.modele)!;
    const { code, pour, ...reste } = m;
    void pour;
    ligne = { ...reste, modele_code: code, seuil: d.seuil ?? m.seuil, entreprise_id: d.entreprise_id, site_id: d.site_id };
  } else {
    ligne = { ...d };
  }
  const { data, error } = await client.schema("terrain").from("regles").insert(ligne).select("id, nom").single();
  if (error) {
    if (error.code === "42501") throw new ErreurTerrain("Seuls le propriétaire et le gérant posent des règles.", "refuse");
    if (error.code === "23503") throw new ErreurTerrain("Grandeur ou site inconnu.", "invalide");
    throw new ErreurTerrain(`Règle non enregistrée : ${error.message}`, "base");
  }
  return data;
}

export const schemaNouvelAppareil = z.object({
  entreprise_id: z.uuid(),
  site_id: z.uuid(),
  nom: z.string().trim().min(2).max(120),
  type: z.enum(["capteur_sol", "station_meteo", "capteur_air", "capteur_eau", "passerelle", "drone", "autre"]),
  protocole: z.enum(["http", "lorawan", "mqtt", "manuel"]).default("http"),
  identifiant_externe: z.string().trim().min(2).max(80).optional(),
  grandeurs: z.array(z.string().regex(/^[a-z][a-z0-9_]{1,59}$/)).max(20).default([]),
  silence_max_heures: z.number().int().min(1).max(720).default(24),
});

/** Pose un appareil et rend son jeton une seule fois (seule son empreinte est gardée). */
export async function poserAppareil(client: SupabaseClient, d: z.infer<typeof schemaNouvelAppareil>) {
  const { data, error } = await client.schema("terrain").from("appareils").insert(d).select("id, nom").single();
  if (error) {
    if (error.code === "42501") throw new ErreurTerrain("Seuls le propriétaire et le gérant posent des appareils.", "refuse");
    if (error.code === "23514") throw new ErreurTerrain(error.message, "invalide");
    if (error.code === "23505") throw new ErreurTerrain("Cet identifiant d'appareil est déjà utilisé.", "invalide");
    throw new ErreurTerrain(`Appareil non enregistré : ${error.message}`, "base");
  }
  const { data: jeton, error: e2 } = await client.schema("terrain").rpc("creer_jeton_appareil", { p_appareil: data.id });
  if (e2) throw new ErreurTerrain(`Jeton non créé : ${e2.message}`, "base");
  return { appareil: data, jeton, note: "Copie ce jeton maintenant : il ne sera plus jamais affiché." };
}

const TAILLE_MAX_DRONE = 200 * 1024 * 1024;

/** Orthophoto de drone : analyse, rangement dans le stockage de l'entreprise, fiche d'image. */
export async function importerDrone(client: SupabaseClient, formulaire: FormData, perception = new ClientPerception(), admin = clientService()) {
  const fichier = formulaire.get("fichier");
  const siteId = String(formulaire.get("site_id") ?? "");
  const bandePir = formulaire.get("bande_pir") ? Number(formulaire.get("bande_pir")) : undefined;
  if (!(fichier instanceof Blob) || fichier.size === 0) throw new ErreurTerrain("Ajoute une orthophoto GeoTIFF.", "invalide");
  if (fichier.size > TAILLE_MAX_DRONE) throw new ErreurTerrain("Image trop lourde (200 Mo au plus).", "invalide");
  const site = await lireSite(client, siteId);
  const nom = fichier instanceof File ? fichier.name : "orthophoto.tif";
  const analyse = await perception.analyserDrone(fichier, nom, site.contour ?? undefined, bandePir);
  const chemin = `${site.entreprise_id}/${site.id}/drone-${new Date().toISOString().replace(/[:.]/g, "-")}.tif`;
  const { error: e1 } = await client.storage.from("terrain").upload(chemin, fichier, { contentType: "image/tiff", upsert: false });
  if (e1) throw new ErreurTerrain(`Rangement de l'image impossible : ${e1.message}`, "base");
  const { data, error: e2 } = await admin.schema("terrain").from("imageries").insert({
    entreprise_id: site.entreprise_id,
    site_id: site.id,
    type: analyse.bandes >= 4 && bandePir ? "drone_multispectral" : "drone_rgb",
    chemin,
    prise_le: analyse.date_prise ? new Date(analyse.date_prise.replace(/^(\d{4}):(\d{2}):(\d{2})/, "$1-$2-$3")).toISOString() : new Date().toISOString(),
    resolution_m: analyse.resolution_m,
    indices: { indice: analyse.indice, ...analyse.statistiques, zones_faibles_pct: analyse.zones_faibles_pct },
    source: "Orthophoto de drone importée",
  }).select("id").single();
  if (e2) throw new ErreurTerrain(`Fiche d'image non enregistrée : ${e2.message}`, "base");
  return { imagerie_id: data.id, chemin, analyse };
}
