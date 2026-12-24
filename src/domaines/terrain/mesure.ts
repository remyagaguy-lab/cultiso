/**
 * Mesurer un terrain et dire de combien on peut se tromper. Même algorithme sur Android (ui/terrain/MesureTerrain.kt).
 *
 * Principe : la surface ne vaut que par ses coins. On lit chaque coin plusieurs fois, on écarte les mauvaises lectures,
 * et on calcule la marge sur la surface. Moyenner dix lectures prises en 30 secondes n'annule PAS l'erreur commune
 * (ionosphère, arbres) : la précision d'un coin n'est donc jamais annoncée meilleure que celle de l'appareil.
 */
import { metresParDegre } from "./geometrie";
import type { GeometrieParcelle } from "./types";

export interface Lecture {
  lng: number;
  lat: number;
  /** Rayon annoncé par l'appareil, en mètres (Android : 68 %). */
  precision: number;
}
export interface PointMesure extends Lecture {
  lectures: number;
}
export type MethodeMesure = "gps_coins" | "gps_marche" | "gps_tour" | "recepteur_precis" | "releve_geometre" | "dessin" | "satellite" | "decametre";
type Xy = [number, number];

/** Au-delà, une lecture ne sert pas à placer un coin. */
export const PRECISION_MAX_M = 10;
/** En dessous, un récepteur de précision (RTK, PPP) est branché : un téléphone seul n'annonce pas cela. */
export const PRECISION_RECEPTEUR_M = 0.5;
export const LECTURES_MIN = 8;
/** Un rayon à 68 % vaut 1,515 écart-type par axe (loi normale à deux dimensions). */
const RAYON_68 = 1.515;

const mediane = (v: number[]) => {
  const t = [...v].sort((a, b) => a - b);
  return t.length % 2 ? t[(t.length - 1) / 2] : (t[t.length / 2 - 1] + t[t.length / 2]) / 2;
};
const enMetres = (origine: { lng: number; lat: number }) => {
  const m = metresParDegre(origine.lat);
  return (p: { lng: number; lat: number }): Xy => [(p.lng - origine.lng) * m.x, (p.lat - origine.lat) * m.y];
};

/** Un coin à partir de plusieurs lectures ; null si aucune n'est assez précise. */
export function combiner(lectures: readonly Lecture[]): PointMesure | null {
  const bonnes = lectures.filter((l) => l.precision > 0 && l.precision <= PRECISION_MAX_M);
  if (bonnes.length === 0) return null;
  const centre = { lng: mediane(bonnes.map((l) => l.lng)), lat: mediane(bonnes.map((l) => l.lat)) };
  const xy = enMetres(centre);
  const ecart = (l: Lecture) => Math.hypot(...xy(l));
  const dispersion = mediane(bonnes.map(ecart));
  const gardees = bonnes.filter((l) => ecart(l) <= Math.max(3 * dispersion, 0.02));
  const poids = gardees.map((l) => 1 / l.precision ** 2);
  const total = poids.reduce((s, p) => s + p, 0);
  const moyenne = (f: (l: Lecture) => number) => gardees.reduce((s, l, i) => s + f(l) * poids[i], 0) / total;
  return {
    lng: moyenne((l) => l.lng),
    lat: moyenne((l) => l.lat),
    precision: Math.max(mediane(gardees.map((l) => l.precision)), dispersion),
    lectures: gardees.length,
  };
}

export function surfaceM2(points: readonly { lng: number; lat: number }[]): number {
  if (points.length < 3) return 0;
  const p = points.map(enMetres(points[0]));
  return Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;
}

/** Marge sur la surface (m², à 95 %) : l'erreur de chaque coin joue sur la distance entre ses deux voisins. */
export function margeM2(points: readonly Lecture[]): number {
  const n = points.length;
  if (n < 3) return 0;
  const p = points.map(enMetres(points[0]));
  const variance = points.reduce((s, pt, i) => {
    const [a, b] = [p[(i + n - 1) % n], p[(i + 1) % n]];
    return s + ((pt.precision / RAYON_68) ** 2 * ((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2)) / 4;
  }, 0);
  return 1.96 * Math.sqrt(variance);
}

/** Longueur de chaque côté, en mètres, dans l'ordre des coins (le dernier revient au départ), et sa marge à 95 %. */
export function cotesM(points: readonly Lecture[]): { longueur: number; marge: number }[] {
  if (points.length < 3) return [];
  const p = points.map(enMetres(points[0]));
  return points.map((a, i) => {
    const j = (i + 1) % points.length;
    return { longueur: Math.hypot(p[j][0] - p[i][0], p[j][1] - p[i][1]), marge: (1.96 * Math.hypot(a.precision, points[j].precision)) / RAYON_68 };
  });
}

/** Marge sur le tour (m, à 95 %). Sur un bord droit, un coin déplacé allonge un côté et raccourcit l'autre : les marges ne s'additionnent pas. */
export function margePerimetreM(points: readonly Lecture[]): number {
  const n = points.length;
  if (n < 3) return 0;
  const p = points.map(enMetres(points[0]));
  const vers = (a: Xy, b: Xy): Xy => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  };
  const variance = points.reduce((s, pt, i) => {
    const [u, v] = [vers(p[i], p[(i + n - 1) % n]), vers(p[i], p[(i + 1) % n])];
    return s + (pt.precision / RAYON_68) ** 2 * ((u[0] + v[0]) ** 2 + (u[1] + v[1]) ** 2);
  }, 0);
  return 1.96 * Math.sqrt(variance);
}

/** Vrai si deux côtés se croisent : la surface serait fausse. */
export function seCroise(points: readonly { lng: number; lat: number }[]): boolean {
  const n = points.length;
  const sens = (a: Lngt, b: Lngt, c: Lngt) => Math.sign((b.lng - a.lng) * (c.lat - a.lat) - (b.lat - a.lat) * (c.lng - a.lng));
  for (let i = 0; i < n; i++)
    for (let j = i + 2; j < n; j++) {
      if (i === 0 && j === n - 1) continue;
      const [a, b, c, d] = [points[i], points[i + 1], points[j], points[(j + 1) % n]];
      if (sens(a, b, c) * sens(a, b, d) < 0 && sens(c, d, a) * sens(c, d, b) < 0) return true;
    }
  return false;
}
type Lngt = { lng: number; lat: number };

/** Réduit une marche à ses vrais coins (Douglas-Peucker sur la boucle) : les tremblements du GPS n'ajoutent pas de côtés. */
export function simplifierMarche(trace: readonly Lecture[], toleranceM?: number): Lecture[] {
  const bons = trace.filter((l) => l.precision > 0 && l.precision <= PRECISION_MAX_M);
  if (bons.length < 4) return bons;
  if (toleranceM === undefined) {
    // À pas lents, les tremblements se croisent : on lisse un peu plus, jamais au-delà de deux fois la précision.
    const precision = mediane(bons.map((l) => l.precision));
    let coins: Lecture[] = [];
    for (const facteur of [0.5, 0.75, 1, 1.5, 2]) {
      coins = simplifierMarche(bons, Math.max(0.5, precision * facteur));
      if (!seCroise(coins)) return coins;
    }
    return coins;
  }
  const seuil = toleranceM;
  const xy = bons.map(enMetres(bons[0]));
  const distance = (i: number, a: number, b: number) => {
    const [dx, dy] = [xy[b][0] - xy[a][0], xy[b][1] - xy[a][1]];
    const l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((xy[i][0] - xy[a][0]) * dx + (xy[i][1] - xy[a][1]) * dy) / l2)) : 0;
    return Math.hypot(xy[i][0] - xy[a][0] - t * dx, xy[i][1] - xy[a][1] - t * dy);
  };
  const gardes = new Set<number>();
  const couper = (a: number, b: number) => {
    let [pire, d] = [-1, seuil];
    for (let i = a + 1; i < b; i++) if (distance(i, a, b) > d) [pire, d] = [i, distance(i, a, b)];
    if (pire < 0) return;
    gardes.add(pire);
    couper(a, pire);
    couper(pire, b);
  };
  const loin = xy.reduce((m, p, i) => (Math.hypot(...p) > Math.hypot(...xy[m]) ? i : m), 0);
  gardes.add(0).add(loin);
  couper(0, loin);
  couper(loin, xy.length - 1);
  // Le retour au départ n'est pas un coin de plus.
  const fin = xy.length - 1;
  if (Math.hypot(...xy[fin]) > 2 * seuil) gardes.add(fin);
  const coins = [...gardes].sort((a, b) => a - b).filter((i) => i === 0 || Math.hypot(...xy[i]) > 2 * seuil || i === loin);
  return coins.map((i) => bons[i]);
}

export function enPolygone(points: readonly Lngt[]): GeometrieParcelle | null {
  if (points.length < 3) return null;
  const r = (v: number) => Math.round(v * 1e8) / 1e8;
  const a = points.map((p) => [r(p.lng), r(p.lat)]);
  return { type: "Polygon", coordinates: [[...a, a[0]]] };
}

/** Surface d'un terrain à quatre côtés mesuré au décamètre : ses quatre côtés et une diagonale (de A à C). null si c'est impossible. */
export function surfaceDecametre(ab: number, bc: number, cd: number, da: number, ac: number): number | null {
  const heron = (a: number, b: number, c: number) => {
    const s = (a + b + c) / 2;
    const v = s * (s - a) * (s - b) * (s - c);
    return v > 0 ? Math.sqrt(v) : null;
  };
  const [t1, t2] = [heron(ab, bc, ac), heron(cd, da, ac)];
  return t1 !== null && t2 !== null ? t1 + t2 : null;
}

/** UTM (WGS 84, hémisphère nord) vers longitude et latitude. Le Togo est dans le fuseau 31 (méridien 3° Est), sauf l'ouest du 0°. */
export function utmVersGeo(est: number, nord: number, fuseau = 31): Lngt {
  const [a, f, k0] = [6378137, 1 / 298.257223563, 0.9996];
  const e2 = f * (2 - f);
  const ep2 = e2 / (1 - e2);
  const e1 = (1 - Math.sqrt(1 - e2)) / (1 + Math.sqrt(1 - e2));
  const mu = nord / k0 / (a * (1 - e2 / 4 - (3 * e2 ** 2) / 64 - (5 * e2 ** 3) / 256));
  const phi =
    mu + ((3 * e1) / 2 - (27 * e1 ** 3) / 32) * Math.sin(2 * mu) + ((21 * e1 ** 2) / 16 - (55 * e1 ** 4) / 32) * Math.sin(4 * mu) + ((151 * e1 ** 3) / 96) * Math.sin(6 * mu);
  const [s, c, t] = [Math.sin(phi), Math.cos(phi), Math.tan(phi) ** 2];
  const [n, r] = [a / Math.sqrt(1 - e2 * s * s), (a * (1 - e2)) / (1 - e2 * s * s) ** 1.5];
  const [cc, d] = [ep2 * c * c, (est - 500000) / ((a / Math.sqrt(1 - e2 * s * s)) * k0)];
  const lat =
    phi - ((n * Math.sqrt(t)) / r) * (d ** 2 / 2 - ((5 + 3 * t + 10 * cc - 4 * cc ** 2 - 9 * ep2) * d ** 4) / 24 + ((61 + 90 * t + 298 * cc + 45 * t ** 2 - 252 * ep2 - 3 * cc ** 2) * d ** 6) / 720);
  const lng = (d - ((1 + 2 * t + cc) * d ** 3) / 6 + ((5 - 2 * cc + 28 * t - 3 * cc ** 2 + 8 * ep2 + 24 * t ** 2) * d ** 5) / 120) / c;
  const deg = 180 / Math.PI;
  return { lng: fuseau * 6 - 183 + lng * deg, lat: lat * deg };
}

/** Lit le relevé d'un géomètre ou d'un récepteur : GeoJSON, KML, GPX, ou un tableau de coordonnées (degrés, ou X et Y en UTM). */
export function lireReleve(texte: string, fuseau = 31): Lngt[] {
  const fermer = (p: Lngt[]) => (p.length > 3 && p[0].lng === p[p.length - 1].lng && p[0].lat === p[p.length - 1].lat ? p.slice(0, -1) : p);
  const verifier = (p: Lngt[]) => {
    if (p.length < 3) throw new Error("Il faut au moins trois points.");
    if (p.some((x) => !(Math.abs(x.lat) <= 90 && Math.abs(x.lng) <= 180))) throw new Error("Des coordonnées sont hors du monde : vérifie l'ordre des colonnes.");
    return fermer(p);
  };
  const net = texte.trim();
  if (net.startsWith("{")) {
    type Noeud = { type?: string; geometry?: Noeud; features?: Noeud[]; coordinates?: unknown };
    let n = JSON.parse(net) as Noeud;
    n = n.features?.find((x) => /Polygon/.test(x.geometry?.type ?? "")) ?? n;
    n = n.geometry ?? n;
    const c = n.coordinates as number[][][] & number[][][][];
    const anneau: number[][] | undefined = n.type === "Polygon" ? c?.[0] : n.type === "MultiPolygon" ? c?.[0]?.[0] : undefined;
    if (!anneau) throw new Error("Ce fichier ne contient pas de contour.");
    return verifier(anneau.map(([lng, lat]) => ({ lng, lat })));
  }
  if (net.startsWith("<")) {
    const kml = /<coordinates>([\s\S]*?)<\/coordinates>/i.exec(net.replace(/<Point[\s\S]*?<\/Point>/gi, ""));
    if (kml) return verifier(kml[1].trim().split(/\s+/).map((c) => c.split(",").map(Number)).map(([lng, lat]) => ({ lng, lat })));
    const gpx = [...net.matchAll(/<(?:trkpt|rtept|wpt)\b([^>]*)>/gi)].map((m) => ({ lat: Number(/lat="([^"]+)"/.exec(m[1])?.[1]), lng: Number(/lon="([^"]+)"/.exec(m[1])?.[1]) }));
    return verifier(gpx);
  }
  const lignes = net.split(/\r?\n/).flatMap((l) => {
    // Virgule décimale acceptée quand les colonnes sont séparées par « ; », une tabulation ou des espaces.
    const colonnes = /[;\t]/.test(l) ? l.split(/[;\t]/).map((c) => c.replace(/\s/g, "").replace(",", ".")) : /,\S*\s+\S*,/.test(l) && !/,\s/.test(l) ? l.trim().split(/\s+/).map((c) => c.replace(",", ".")) : l.trim().split(/[,\s]+/);
    const nombres = colonnes.filter((c) => /^-?\d+(\.\d+)?$/.test(c)).map(Number);
    const paire = nombres.length > 2 ? nombres.slice(-2) : nombres;
    // Borne, X, Y, Z : si les trois dernières valeurs contiennent X et Y en mètres, on ignore l'altitude.
    const i = nombres.findIndex((v, k) => v >= 100000 && v < 1000000 && nombres[k + 1] !== undefined && nombres[k + 1] >= 100000);
    return nombres.length < 2 ? [] : [i >= 0 ? [nombres[i], nombres[i + 1]] : paire];
  });
  const metres = lignes.length > 0 && lignes.every(([x, y]) => x >= 100000 && y >= 100000);
  // En degrés, l'ordre lu est latitude puis longitude, comme sur un téléphone.
  return verifier(lignes.map(([x, y]) => (metres ? utmVersGeo(x, y, fuseau) : { lat: x, lng: y })));
}

export interface Bilan {
  surfaceHa: number;
  margeHa: number;
  margePct: number;
  /** Le tour du terrain, en mètres, pour une clôture par exemple. */
  perimetreM: number;
  /** null après une marche : le tour n'y est qu'une estimation. */
  margePerimetreM: number | null;
  precisionM: number;
  /** Ce que la mesure permet, en clair. */
  avis: string;
}

/**
 * Le bilan d'une marche. Le long d'un côté, l'erreur du GPS dérive lentement : cent points n'y valent pas cent mesures.
 * La marge se calcule donc sur les seuls vrais coins, comme si chacun avait été relevé une fois.
 */
export function bilanMarche(trace: readonly Lecture[]): Bilan | null {
  const points = simplifierMarche(trace);
  if (points.length < 3) return null;
  const coins = simplifierMarche(trace, 2 * mediane(points.map((p) => p.precision)));
  const b = bilan(points, coins.length >= 3 ? coins : points);
  // Le tour d'une marche est une estimation : les tremblements l'allongent, le lissage coupe les courbes. Pas de marge annoncée.
  return b && { ...b, margePerimetreM: null };
}

export function bilan(points: readonly Lecture[], pourLaMarge: readonly Lecture[] = points): Bilan | null {
  const s = surfaceM2(points);
  if (s <= 0) return null;
  const m = margeM2(pourLaMarge);
  const pct = (m / s) * 100;
  return {
    surfaceHa: s / 1e4,
    margeHa: m / 1e4,
    margePct: pct,
    // Le tour se lit sur les vrais coins : chaque tremblement du GPS l'allongerait.
    perimetreM: cotesM(pourLaMarge).reduce((t, c) => t + c.longueur, 0),
    margePerimetreM: margePerimetreM(pourLaMarge),
    precisionM: mediane(points.map((p) => p.precision)),
    avis: avisMesure(pct),
  };
}

export const avisMesure = (pct: number): string =>
  pct <= 2
    ? "Très bonne mesure."
    : pct <= 5
      ? "Bonne mesure : elle suffit pour les semences, les engrais et le budget."
      : pct <= 15
        ? "Mesure moyenne : mesure un ou deux côtés au ruban pour la resserrer."
        : "Mesure trop floue pour cette taille de terrain : mesure les côtés au ruban, ou passe au décamètre.";
