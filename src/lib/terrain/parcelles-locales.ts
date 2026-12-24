/**
 * Parcelles de l'essai sans compte : contour dessiné et dernière fiche lue, gardés sur l'appareil, par entreprise.
 * Code pur (magasin injecté). À la création du compte, ces contours pourront être repris sur les sites enregistrés.
 */
import { schemaGeometrieParcelle, surfaceHa } from "@/domaines/terrain/geometrie";
import type { FicheLue } from "@/domaines/terrain/service";
import type { GeometrieParcelle } from "@/domaines/terrain/types";
import { ecrireValeur, lireValeur, type MagasinCles } from "@/lib/local/stockage";
import demoGeo from "@/lib/demo/donnees/terrain-geo.json";

export interface ParcelleLocale {
  id: string;
  nom: string;
  geometrie: GeometrieParcelle | null;
  source: "dessin" | "gps" | "import" | "contour_propose" | "demo" | null;
  /** Marge sur la surface (ha) quand le contour a été mesuré sur place. */
  margeHa?: number | null;
  fiche: FicheLue | null;
  ficheLe: string | null;
}

const cle = (entrepriseId: string) => `terrain:parcelles:${entrepriseId}`;

function estParcelle(v: unknown): v is ParcelleLocale {
  if (typeof v !== "object" || v === null) return false;
  const p = v as Record<string, unknown>;
  return typeof p.id === "string" && typeof p.nom === "string" && (p.geometrie === null || schemaGeometrieParcelle.safeParse(p.geometrie).success);
}

const estListe = (v: unknown): v is ParcelleLocale[] => Array.isArray(v) && v.every(estParcelle);

/** Parcelles de départ de la démo (contours fictifs près de Kpalimé). */
export function parcellesDemo(): ParcelleLocale[] {
  return demoGeo.parcelles.map((p) => ({
    id: p.site_id,
    nom: p.nom,
    geometrie: p.geometrie as GeometrieParcelle,
    source: "demo",
    fiche: null,
    ficheLe: null,
  }));
}

export function lireParcelles(magasin: MagasinCles | null, entrepriseId: string, estDemo: boolean): ParcelleLocale[] {
  return lireValeur(magasin, cle(entrepriseId), estDemo ? parcellesDemo() : [], estListe);
}

export function ecrireParcelles(magasin: MagasinCles | null, entrepriseId: string, parcelles: ParcelleLocale[]): boolean {
  return ecrireValeur(magasin, cle(entrepriseId), parcelles);
}

export function nouvelId(): string {
  return `p-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

/** Nom proposé pour une nouvelle parcelle : « Parcelle N » sans doublon. */
export function nomLibre(parcelles: ParcelleLocale[]): string {
  const pris = new Set(parcelles.map((p) => p.nom.toLowerCase()));
  for (let n = parcelles.length + 1; ; n++) if (!pris.has(`parcelle ${n}`)) return `Parcelle ${n}`;
}

export function surface(p: { geometrie: GeometrieParcelle | null }): number | null {
  return p.geometrie ? Math.round(surfaceHa(p.geometrie) * 100) / 100 : null;
}
