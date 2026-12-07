/**
 * Petits calculs de géométrie côté serveur et navigateur (sans dépendance) : surface, centre, emprise.
 * Surface : formule sphérique de l'aire d'un polygone (rayon terrestre moyen), précise à moins de 0,5 % pour une parcelle.
 */
import { z } from "zod";
import type { GeometrieParcelle } from "./types";

const RAYON_TERRE_M = 6_371_008.8;
const position = z.tuple([z.number().min(-180).max(180), z.number().min(-90).max(90)]);
const anneau = z.array(position).min(4);
export const schemaPolygone = z.object({ type: z.literal("Polygon"), coordinates: z.array(anneau).min(1) });
export const schemaMultiPolygone = z.object({ type: z.literal("MultiPolygon"), coordinates: z.array(z.array(anneau).min(1)).min(1) });
export const schemaGeometrieParcelle = z.union([schemaPolygone, schemaMultiPolygone]);
export const schemaPoint = z.object({ type: z.literal("Point"), coordinates: position });
export const schemaZone = z.union([schemaPolygone, schemaMultiPolygone, schemaPoint]);

const rad = (d: number) => (d * Math.PI) / 180;

function aireAnneau(points: number[][]): number {
  let total = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [lon1, lat1] = points[i];
    const [lon2, lat2] = points[i + 1];
    total += rad(lon2 - lon1) * (2 + Math.sin(rad(lat1)) + Math.sin(rad(lat2)));
  }
  return Math.abs((total * RAYON_TERRE_M * RAYON_TERRE_M) / 2);
}

export function surfaceHa(g: GeometrieParcelle): number {
  const polygones = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
  const m2 = polygones.reduce((s, p) => s + aireAnneau(p[0]) - p.slice(1).reduce((t, trou) => t + aireAnneau(trou), 0), 0);
  return m2 / 10_000;
}

export function emprise(g: GeometrieParcelle): [number, number, number, number] {
  const points = (g.type === "Polygon" ? [g.coordinates] : g.coordinates).flatMap((p) => p[0]);
  const lons = points.map((p) => p[0]);
  const lats = points.map((p) => p[1]);
  return [Math.min(...lons), Math.min(...lats), Math.max(...lons), Math.max(...lats)];
}

export function centre(g: GeometrieParcelle): [number, number] {
  const [o, s, e, n] = emprise(g);
  return [(o + e) / 2, (s + n) / 2];
}

/** Carré de `coteM` mètres centré sur un point (parcelle de démonstration ou de départ). */
export function carre(lon: number, lat: number, coteM: number): GeometrieParcelle {
  const dLat = coteM / 2 / 111_320;
  const dLon = coteM / 2 / (111_320 * Math.cos(rad(lat)));
  const r = (v: number) => Math.round(v * 1e7) / 1e7;
  return {
    type: "Polygon",
    coordinates: [[[r(lon - dLon), r(lat - dLat)], [r(lon + dLon), r(lat - dLat)], [r(lon + dLon), r(lat + dLat)], [r(lon - dLon), r(lat + dLat)], [r(lon - dLon), r(lat - dLat)]]],
  };
}
