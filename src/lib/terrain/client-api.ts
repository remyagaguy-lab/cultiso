/**
 * Appels du navigateur vers /api/terrain/* : routes ouvertes (essai sans compte) et routes du compte (jeton Supabase).
 * Les types viennent du domaine terrain ; rien n'est recalculé ici.
 */
import type { MethodeMesure } from "@/domaines/terrain/mesure";
import { createClient } from "@/lib/supabase/client";
import type { LectureMeteo, LectureRendement, LectureVegetation, ReferenceRendement } from "@/domaines/terrain/interpretation";
import type { FicheLue } from "@/domaines/terrain/service";
import type {
  AnalyseDrone,
  ContourPropose,
  CultureModelisee,
  GeometrieParcelle,
  ImageSatellite,
  Previsions,
  RendementModele,
  SerieRadar,
  SerieVegetation,
} from "@/domaines/terrain/types";

export class ErreurTerrainApi extends Error {
  constructor(message: string, readonly statut: number, readonly code?: string) {
    super(message);
    this.name = "ErreurTerrainApi";
  }
}

async function lire<T>(reponse: Response): Promise<T> {
  const corps = (await reponse.json().catch(() => ({}))) as { error?: string; code?: string };
  if (!reponse.ok) throw new ErreurTerrainApi(corps.error ?? "Une erreur est survenue. Réessaie dans un instant.", reponse.status, corps.code);
  return corps as T;
}

async function ouvert<T>(chemin: string, corps: unknown, signal?: AbortSignal): Promise<T> {
  return lire<T>(await fetch(`/api/terrain/${chemin}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps), signal }));
}

/** Jeton de la session en cours, ou null si personne n'est connecté (ou Supabase non configuré). */
export async function jetonSession(): Promise<string | null> {
  try {
    const { data } = await createClient().auth.getSession();
    return data.session?.access_token ?? null;
  } catch {
    return null;
  }
}

async function compte<T>(chemin: string, init: RequestInit = {}): Promise<T> {
  const jeton = await jetonSession();
  if (!jeton) throw new ErreurTerrainApi("Connecte-toi pour suivre tes sites.", 401, "non_authentifie");
  const json = typeof init.body === "string";
  return lire<T>(
    await fetch(`/api/terrain/${chemin}`, {
      ...init,
      headers: { ...init.headers, Authorization: `Bearer ${jeton}`, ...(json ? { "Content-Type": "application/json" } : {}) },
    }),
  );
}

type Zone = GeometrieParcelle | { type: "Point"; coordinates: [number, number] };

/* ---------- Essai sans compte ---------- */

export const essai = {
  fiche: (geometrie: Zone, signal?: AbortSignal) => ouvert<FicheLue>("apercu", { geometrie }, signal),
  meteo: (geometrie: Zone) => ouvert<{ previsions: Previsions; lecture: LectureMeteo | null }>("meteo", { geometrie }),
  satellite: (geometrie: Zone, debut?: string) => ouvert<{ serie: SerieVegetation; lecture: LectureVegetation }>("satellite", { geometrie, debut }),
  image: (geometrie: GeometrieParcelle, genre: "ndvi" | "couleur") => ouvert<ImageSatellite>("image", { geometrie, genre }),
  radar: (geometrie: Zone) => ouvert<SerieRadar>("radar", { geometrie }),
  contour: (longitude: number, latitude: number) => ouvert<ContourPropose>("contour", { longitude, latitude }),
  rendement: (geometrie: Zone, culture: CultureModelisee, moisSemis: number, irrigue: boolean) =>
    ouvert<{ modele: RendementModele; reference: ReferenceRendement | null; lecture: LectureRendement }>("rendement", {
      geometrie,
      culture,
      mois_semis: moisSemis,
      irrigue,
    }),
};

/* ---------- Compte ---------- */

export interface SiteListe {
  id: string;
  entreprise_id: string;
  nom: string;
  type_site: string;
  latitude: number | null;
  longitude: number | null;
  surface_mesuree_ha: number | null;
  source_geometrie: string | null;
  dessine: boolean;
  fiche_calculee_le: string | null;
  alertes_ouvertes: number;
}

export interface AlerteSite {
  id: string;
  origine: string;
  gravite: "info" | "attention" | "urgent";
  titre: string;
  message: string;
  conseil: string | null;
  valeur: number | null;
  statut: "ouverte" | "vue";
  declenchee_le: string;
}

export interface AppareilSite {
  id: string;
  nom: string;
  type: string;
  protocole: string;
  grandeurs: string[];
  etat: string;
  derniere_mesure_le: string | null;
  batterie_pct: number | null;
}

export interface RegleSite {
  id: string;
  nom: string;
  grandeur: string;
  operateur: string;
  seuil: number;
  gravite: string;
  active: boolean;
}

export interface SuiviSite {
  site: SiteListe & { contour: GeometrieParcelle | null };
  fiche: (FicheLue & { calculeeLe: string }) | null;
  observations: Array<{ grandeur: string; valeur: number | null; unite: string | null; observe_le: string; source: string; statut: string }>;
  alertes: AlerteSite[];
  appareils: AppareilSite[];
  regles: RegleSite[];
  mesures?: MesureSite[];
}

export interface MesureSite {
  id: string;
  methode: MethodeMesure;
  surface_ha: number;
  precision_m: number | null;
  marge_ha: number | null;
  mesure_le: string;
  actuelle: boolean;
}

/** Ce que l'appareil envoie avec un contour mesuré sur place. */
export interface MesureEnvoyee {
  id: string;
  methode: "gps_coins" | "gps_marche" | "gps_tour" | "recepteur_precis" | "releve_geometre";
  precision_m: number | null;
  marge_ha: number | null;
  points: { lng: number; lat: number; precision: number }[];
}

export const monCompte = {
  sites: () => compte<{ sites: SiteListe[] }>("sites"),
  suivi: (siteId: string) => compte<SuiviSite>(`sites/${siteId}`),
  recalculer: (siteId: string) => compte<FicheLue>(`sites/${siteId}/fiche`, { method: "POST" }),
  contour: (siteId: string, geometrie: GeometrieParcelle, source: "dessin" | "gps" | "contour_propose" | "import", mesure?: MesureEnvoyee) =>
    compte<{ surface_mesuree_ha: number }>(`sites/${siteId}/contour`, { method: "PUT", body: JSON.stringify({ geometrie, source, mesure }) }),
  controler: (siteId: string, surfaceHa: number) =>
    compte<{ surface_ha: number }>(`sites/${siteId}/controle`, { method: "POST", body: JSON.stringify({ id: crypto.randomUUID(), surface_ha: surfaceHa }) }),
  decouper: (siteId: string, id: string, parcelles: { nom: string; geometrie: GeometrieParcelle }[], remplacer = false) =>
    compte<{ parcelles: number }>(`sites/${siteId}/decoupage`, { method: "POST", body: JSON.stringify({ id, parcelles, remplacer }) }),
  traiterAlerte: (alerteId: string, statut: "vue" | "traitee" | "ignoree") =>
    compte<{ id: string; statut: string }>(`alertes/${alerteId}`, { method: "PATCH", body: JSON.stringify({ statut }) }),
  poserRegle: (entrepriseId: string, siteId: string | null, modele: string, seuil?: number) =>
    compte<{ id: string; nom: string }>("regles", { method: "POST", body: JSON.stringify({ entreprise_id: entrepriseId, site_id: siteId, modele, seuil }) }),
  poserAppareil: (d: { entreprise_id: string; site_id: string; nom: string; type: string; protocole: string; grandeurs: string[]; identifiant_externe?: string }) =>
    compte<{ appareil: { id: string; nom: string }; jeton: string; note: string }>("appareils", { method: "POST", body: JSON.stringify(d) }),
  importerDrone: (siteId: string, fichier: File, bandePir?: number) => {
    const formulaire = new FormData();
    formulaire.append("fichier", fichier, fichier.name);
    formulaire.append("site_id", siteId);
    if (bandePir) formulaire.append("bande_pir", String(bandePir));
    return compte<{ imagerie_id: string; chemin: string; analyse: AnalyseDrone }>("drone", { method: "POST", body: formulaire });
  },
};
