/**
 * Accorder les coins mesurés au GPS avec des côtés mesurés au ruban. Même algorithme sur Android (ui/terrain/TapeAdjustment.kt).
 *
 * Le ruban donne les longueurs, le GPS donne les angles : ensemble, ils fixent la forme bien mieux que chacun seul.
 * C'est la compensation des géomètres : chaque mesure pèse selon sa précision, et celle qui contredit les autres est signalée.
 */
import { metresParDegre } from "./geometrie";
import type { Lecture } from "./mesure";

export type Xy = [number, number];
type Matrice = number[][];

/** Un côté se mesure à 5 cm près, plus 3 mm par mètre : ruban mal tendu, terrain en pente. */
export const ecartRuban = (m: number) => 0.05 + 0.003 * m;
/** Au-delà, un côté contredit les autres mesures : une chance sur mille que ce soit le hasard. */
const LIMITE = 3.3;
const TIRAGES = 400;

export const aireXy = (p: readonly Xy[]) => Math.abs(p.reduce((s, [x, y], i) => s + x * p[(i + 1) % p.length][1] - p[(i + 1) % p.length][0] * y, 0)) / 2;

function inverse(m: Matrice): Matrice | null {
  const n = m.length;
  const a = m.map((l, i) => [...l, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (Math.abs(a[i][c]) > Math.abs(a[p][c])) p = i;
    if (Math.abs(a[p][c]) < 1e-14) return null;
    [a[c], a[p]] = [a[p], a[c]];
    const d = a[c][c];
    for (let j = 0; j < 2 * n; j++) a[c][j] /= d;
    for (let i = 0; i < n; i++) if (i !== c && a[i][c] !== 0) {
      const f = a[i][c];
      for (let j = c; j < 2 * n; j++) a[i][j] -= f * a[c][j];
    }
  }
  return a.map((l) => l.slice(n));
}

function cholesky(m: Matrice): Matrice {
  const l = m.map(() => m.map(() => 0));
  for (let i = 0; i < m.length; i++)
    for (let j = 0; j <= i; j++) {
      let s = m[i][j];
      for (let k = 0; k < j; k++) s -= l[i][k] * l[j][k];
      l[i][j] = i === j ? Math.sqrt(Math.max(s, 0)) : l[j][j] > 0 ? s / l[j][j] : 0;
    }
  return l;
}

/** Tirage au sort toujours identique : la même mesure donne toujours la même marge. */
export function tirage(graine: number): () => number {
  let a = graine | 0;
  const u = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return () => {
    const [p, q] = [u(), u()];
    return Math.sqrt(-2 * Math.log(1 - p)) * Math.cos(2 * Math.PI * q);
  };
}

interface Cote { i: number; longueur: number; sigma: number }

/** Les coins les plus vraisemblables. [c] : à quel point les erreurs des coins varient ensemble (la même pour x et y). */
function accorder(depart: readonly Xy[], c: Matrice, cotes: readonly Cote[]): { points: Xy[]; tension: number[] } | null {
  const n = depart.length;
  let x = depart.map((p) => [...p] as Xy);
  let tension: number[] = [];
  for (let tour = 0; tour < 12; tour++) {
    const u = cotes.map(({ i }) => {
      const [a, b] = [x[i], x[(i + 1) % n]];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
      return { l, d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l] as Xy };
    });
    const cov = (a: number, b: number) => {
      const [i, j, k, m] = [cotes[a].i, (cotes[a].i + 1) % n, cotes[b].i, (cotes[b].i + 1) % n];
      return (u[a].d[0] * u[b].d[0] + u[a].d[1] * u[b].d[1]) * (c[j][m] - c[j][k] - c[i][m] + c[i][k]);
    };
    const s = cotes.map((q, a) => cotes.map((_, b) => cov(a, b) + (a === b ? q.sigma ** 2 : 0)));
    const inv = inverse(s);
    if (!inv) return null;
    const ecart = cotes.map((q, a) => {
      const [i, j] = [q.i, (q.i + 1) % n];
      const recul = [0, 1].reduce((t, k) => t + u[a].d[k] * (depart[j][k] - x[j][k] - depart[i][k] + x[i][k]), 0);
      return q.longueur - u[a].l - recul;
    });
    if (tour === 0) tension = ecart.map((e, a) => Math.abs(e) / Math.sqrt(s[a][a]));
    const g = inv.map((l) => l.reduce((t, v, b) => t + v * ecart[b], 0));
    const suivant = depart.map((p, m) => [0, 1].map((k) => p[k] + cotes.reduce((t, q, a) => t + (c[m][(q.i + 1) % n] - c[m][q.i]) * u[a].d[k] * g[a], 0)) as Xy);
    const pas = Math.max(...suivant.map((p, m) => Math.hypot(p[0] - x[m][0], p[1] - x[m][1])));
    x = suivant;
    if (pas < 1e-4) break;
  }
  return { points: x, tension };
}

export interface Compensation { points: Xy[]; surfaceM2: number; margeM2: number; perimetreM: number; margePerimetreM: number; /** Côtés qui contredisent les autres mesures. */ suspects: number[] }

/**
 * [longueurs][i] : du coin i au suivant, au ruban, ou null. La marge vient de 400 mesures simulées autour du résultat :
 * une formule directe la sous-estimerait sur un petit terrain, où les angles restent flous.
 */
export function compenserXy(points: readonly Xy[], covariance: Matrice, longueurs: readonly (number | null)[]): Compensation | null {
  const n = points.length;
  const cotes = longueurs.flatMap((l, i) => (l && l > 0 && i < n ? [{ i, longueur: l, sigma: ecartRuban(l) }] : []));
  if (n < 3) return null;
  const r = cotes.length ? accorder(points, covariance, cotes) : { points: points.map((p) => [...p] as Xy), tension: [] };
  if (!r) return null;
  const longueur = (p: readonly Xy[], i: number) => Math.hypot(p[(i + 1) % n][0] - p[i][0], p[(i + 1) % n][1] - p[i][1]);
  const suspects = cotes.filter((q, a) => r.tension[a] > LIMITE || Math.abs(longueur(r.points, q.i) - q.longueur) > LIMITE * q.sigma).map((q) => q.i);
  const surface = aireXy(r.points);
  const [l, tirer] = [cholesky(covariance), tirage(20261224)];
  const tour = (p: readonly Xy[]) => p.reduce((s, _, i) => s + longueur(p, i), 0);
  const perimetre = tour(r.points);
  const ecarts: [number, number][] = [];
  for (let k = 0; k < TIRAGES; k++) {
    const z = points.map(() => [tirer(), tirer()]);
    const p = r.points.map((q, i) => [0, 1].map((a) => q[a] + l[i].reduce((t, v, j) => t + v * z[j][a], 0)) as Xy);
    const c = cotes.map((q) => ({ ...q, longueur: longueur(r.points, q.i) + q.sigma * tirer() }));
    const e = c.length ? accorder(p, covariance, c)?.points : p;
    if (e) ecarts.push([Math.abs(aireXy(e) - surface), Math.abs(tour(e) - perimetre)]);
  }
  const pire = (k: 0 | 1) => ecarts.map((e) => e[k]).sort((a, b) => a - b)[Math.floor(0.95 * ecarts.length)];
  return { points: r.points, surfaceM2: surface, margeM2: pire(0), perimetreM: perimetre, margePerimetreM: pire(1), suspects };
}

/** Pour des coins lus un par un au GPS. */
export function compenser(points: readonly Lecture[], longueurs: readonly (number | null)[]): (Omit<Compensation, "points"> & { points: Lecture[] }) | null {
  if (points.length < 3) return null;
  const m = metresParDegre(points[0].lat);
  const xy = points.map((p) => [(p.lng - points[0].lng) * m.x, (p.lat - points[0].lat) * m.y] as Xy);
  const c = points.map((p, i) => points.map((_, j) => (i === j ? (p.precision / 1.515) ** 2 : 0)));
  const r = compenserXy(xy, c, longueurs);
  return r && { ...r, points: r.points.map(([x, y], i) => ({ lng: points[0].lng + x / m.x, lat: points[0].lat + y / m.y, precision: points[i].precision })) };
}
