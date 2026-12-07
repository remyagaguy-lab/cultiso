/**
 * Actions des routes ouvertes sans compte (essai sur une parcelle dessinée, démonstration) :
 * même lecture que pour un site enregistré, sans rien écrire en base.
 */
import { z } from "zod";
import { schemaGeometrieParcelle, schemaZone, surfaceHa } from "./geometrie";
import { lireMeteo, lireRendement, lireVegetation } from "./interpretation";
import { ClientPerception, type ZoneParcelle } from "./perception";
import { clientService, ErreurTerrain, lireFiche, referenceRendement } from "./service";
import { CULTURES_MODELISEES, type GeometrieParcelle } from "./types";

/** Surface au-delà de laquelle l'essai sans compte refuse l'analyse. */
export const SURFACE_MAX_ESSAI_HA = 50;

function verifierSurface(g: ZoneParcelle): void {
  if (g.type !== "Point" && surfaceHa(g as GeometrieParcelle) > SURFACE_MAX_ESSAI_HA) {
    throw new ErreurTerrain(`Zone trop grande pour l'essai (plus de ${SURFACE_MAX_ESSAI_HA} ha) : crée ton compte pour suivre une grande exploitation.`, "invalide");
  }
}

export const schemaDemandeZone = z.object({ geometrie: schemaZone });
export const schemaDemandeParcelle = z.object({ geometrie: schemaGeometrieParcelle });

export async function apercu(d: z.infer<typeof schemaDemandeZone>, perception = new ClientPerception()) {
  verifierSurface(d.geometrie);
  return lireFiche(await perception.fiche(d.geometrie));
}

export async function meteo(d: z.infer<typeof schemaDemandeZone>, perception = new ClientPerception()) {
  const previsions = await perception.meteo(d.geometrie);
  return { previsions, lecture: lireMeteo(previsions) };
}

export const schemaDemandeSerie = z.object({
  geometrie: schemaZone,
  debut: z.iso.date().optional(),
  fin: z.iso.date().optional(),
});

export async function satellite(d: z.infer<typeof schemaDemandeSerie>, perception = new ClientPerception()) {
  verifierSurface(d.geometrie);
  const serie = await perception.serieSatellite(d.geometrie, { debut: d.debut, fin: d.fin });
  return { serie, lecture: lireVegetation(serie) };
}

export const schemaDemandeImage = z.object({ geometrie: schemaGeometrieParcelle, genre: z.enum(["ndvi", "couleur"]).default("ndvi") });

export async function image(d: z.infer<typeof schemaDemandeImage>, perception = new ClientPerception()) {
  verifierSurface(d.geometrie);
  return perception.imageSatellite(d.geometrie, d.genre);
}

export async function radar(d: z.infer<typeof schemaDemandeSerie>, perception = new ClientPerception()) {
  verifierSurface(d.geometrie);
  return perception.radar(d.geometrie, { debut: d.debut, fin: d.fin });
}

export const schemaDemandeContour = z.object({ longitude: z.number().min(-180).max(180), latitude: z.number().min(-90).max(90) });

export async function contour(d: z.infer<typeof schemaDemandeContour>, perception = new ClientPerception()) {
  return perception.proposerContour(d.longitude, d.latitude);
}

export const schemaDemandeRendement = z.object({
  geometrie: schemaZone,
  culture: z.enum(CULTURES_MODELISEES),
  mois_semis: z.number().int().min(1).max(12),
  irrigue: z.boolean().default(false),
});

export async function rendement(d: z.infer<typeof schemaDemandeRendement>, perception = new ClientPerception()) {
  verifierSurface(d.geometrie);
  const modele = await perception.rendement(d.geometrie, d.culture, d.mois_semis, d.irrigue);
  let reference = null;
  try {
    reference = await referenceRendement(clientService(), d.culture);
  } catch {
    reference = null; // référentiel injoignable : on montre seulement l'effet de l'eau
  }
  return { modele, reference, lecture: lireRendement(modele, reference) };
}
