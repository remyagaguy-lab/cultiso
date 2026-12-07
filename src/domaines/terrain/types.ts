/**
 * Réponses du service de perception (services/perception), validées à l'entrée du serveur Next.js.
 * Schémas souples : une partie absente devient null plutôt qu'une erreur, la fiche reste utile.
 */
import { z } from "zod";

export const schemaSource = z.object({
  nom: z.string(),
  licence: z.string().optional(),
  lien: z.string().optional(),
  resolution_m: z.number().optional(),
  modele: z.string().optional(),
});
export type SourceDonnee = z.infer<typeof schemaSource>;

const statistique = z.object({
  moyenne: z.number(),
  mediane: z.number().optional(),
  p10: z.number().optional(),
  p90: z.number().optional(),
  ecart_type: z.number().optional(),
  pixels: z.number().optional(),
});

export const schemaSol = z.object({
  proprietes: z.record(z.string(), z.object({ unite: z.string(), "0_20": statistique.optional(), "20_50": statistique.optional() })),
  source: schemaSource.nullable(),
  erreurs: z.array(z.string()).default([]),
});
export type SolMesure = z.infer<typeof schemaSol>;

const serieMensuelle = z.array(z.number().nullable()).length(12);
export const schemaClimat = z.object({
  normales: z.object({
    pluie_mm_par_mois: serieMensuelle,
    pluie_annuelle_mm: z.number(),
    temperature_moyenne_c: serieMensuelle,
    temperature_max_c: serieMensuelle,
    temperature_min_c: serieMensuelle,
    humidite_relative_pct: serieMensuelle.optional(),
    ensoleillement_mj: serieMensuelle.optional(),
    altitude_m: z.number().nullable().optional(),
    periode: z.string().optional(),
    source: schemaSource,
  }),
  pluie_12_mois: z.object({
    mois: z.array(z.object({ mois: z.string(), pluie_mm: z.number().nullable() })),
    source: schemaSource,
    erreur: z.string().optional(),
  }),
});
export type ClimatMesure = z.infer<typeof schemaClimat>;

export const schemaPointVegetation = z.object({
  date: z.string(),
  scene: z.string(),
  part_claire: z.number(),
  nuages_scene_pct: z.number().optional(),
  ndvi: statistique,
  ndmi: statistique.partial().optional(),
});
export const schemaSerieVegetation = z.object({
  points: z.array(schemaPointVegetation),
  scenes_examinees: z.number(),
  scenes_ecartees: z.number(),
  source: schemaSource,
});
export type SerieVegetation = z.infer<typeof schemaSerieVegetation>;
export type PointVegetation = z.infer<typeof schemaPointVegetation>;

export const schemaSerieRadar = z.object({
  points: z.array(z.object({ date: z.string(), scene: z.string(), vv_db: z.number(), vh_db: z.number().nullable().optional(), rapport_vh_vv_db: z.number().optional() })),
  scenes_examinees: z.number(),
  source: schemaSource,
});
export type SerieRadar = z.infer<typeof schemaSerieRadar>;

export const schemaJourMeteo = z.object({
  date: z.string(),
  pluie_mm: z.number().nullable(),
  probabilite_pluie_pct: z.number().nullable(),
  temperature_max_c: z.number().nullable(),
  temperature_min_c: z.number().nullable(),
  eto_mm: z.number().nullable(),
  vent_max_ms: z.number().nullable(),
  humidite_relative_pct: z.number().nullable(),
});
export const schemaMeteo = z.object({ jours: z.array(schemaJourMeteo), source: schemaSource });
export type Previsions = z.infer<typeof schemaMeteo>;
export type JourMeteo = z.infer<typeof schemaJourMeteo>;

const coin = z.tuple([z.number(), z.number()]);
export const schemaImage = z.object({
  date: z.string(),
  scene: z.string(),
  genre: z.enum(["ndvi", "couleur"]),
  png_base64: z.string(),
  coins: z.tuple([coin, coin, coin, coin]),
  source: schemaSource,
});
export type ImageSatellite = z.infer<typeof schemaImage>;

export const schemaGeometrie = z.object({
  type: z.enum(["Polygon", "MultiPolygon"]),
  coordinates: z.array(z.unknown()),
});
export type GeometrieParcelle = { type: "Polygon"; coordinates: number[][][] } | { type: "MultiPolygon"; coordinates: number[][][][] };

export const schemaContour = z.object({
  geometrie: schemaGeometrie,
  surface_ha: z.number(),
  date_image: z.string(),
  scene: z.string(),
  confiance: z.number(),
  methode: z.string(),
  source: schemaSource,
});
export type ContourPropose = z.infer<typeof schemaContour>;

const quantiles = z.object({ p10: z.number(), p50: z.number(), p90: z.number() });
export const schemaRendement = z.object({
  culture: z.string(),
  culture_modele: z.string(),
  mois_semis: z.number(),
  irrigue: z.boolean(),
  classe_sol: z.string(),
  indice_eau: quantiles,
  irrigation_mm: quantiles,
  annees_seches: z.number(),
  annees: z.array(z.object({ annee: z.number(), indice_eau: z.number(), irrigation_mm: z.number(), recolte: z.string() })),
  n_annees: z.number(),
  sable_pct: z.number(),
  argile_pct: z.number(),
  cellule: z.string(),
  periode: z.tuple([z.string(), z.string()]),
  source: schemaSource,
  meteo_source: schemaSource,
});
export type RendementModele = z.infer<typeof schemaRendement>;

export const schemaFiche = z.object({
  centre: z.object({ longitude: z.number(), latitude: z.number() }),
  surface_ha: z.number().nullable(),
  sol: schemaSol.nullable(),
  climat: schemaClimat.nullable(),
  vegetation: schemaSerieVegetation.nullable(),
  erreurs: z.array(z.string()),
  version_calcul: z.string(),
  calculee_le: z.string(),
});
export type FicheMesuree = z.infer<typeof schemaFiche>;

export const schemaDrone = z.object({
  indice: z.enum(["vari", "ndvi"]),
  statistiques: statistique,
  zones_faibles_pct: z.number(),
  seuil_faible: z.number(),
  resolution_m: z.number(),
  taille_px: z.tuple([z.number(), z.number()]),
  bandes: z.number(),
  date_prise: z.string().nullable(),
  apercu_png_base64: z.string(),
  coins: z.tuple([coin, coin, coin, coin]),
});
export type AnalyseDrone = z.infer<typeof schemaDrone>;

/** Cultures que le modèle de rendement sait simuler (codes du référentiel Cultiso). */
export const CULTURES_MODELISEES = [
  "mais", "riz", "sorgho", "soja", "haricot", "niebe", "coton", "tomate", "pomme_de_terre", "tournesol", "ble", "teff", "quinoa", "canne_a_sucre",
] as const;
export type CultureModelisee = (typeof CULTURES_MODELISEES)[number];
