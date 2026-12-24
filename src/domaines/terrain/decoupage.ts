/**
 * Découper un terrain en parcelles de surface voulue, et dire où planter les piquets. Même algorithme sur Android (ui/terrain/ParcelSplit.kt).
 *
 * Les coupes partent toutes du même côté (celui du chemin) : chaque parcelle garde son accès.
 * Un piquet se place au ruban, à une distance donnée d'un vrai coin : aucune erreur de GPS ne s'y ajoute.
 */
import { metresParDegre } from "./geometrie";
import { aireXy, type Xy } from "./compensation";

export interface Piquet { x: number; y: number; /** Le piquet est sur le côté qui va du coin [cote] au suivant (le premier coin porte le numéro 0). */ cote: number; depuisM: number; resteM: number }
export interface Part { points: Xy[]; surfaceM2: number }
export interface Decoupage { parts: Part[]; /** Une paire de piquets par coupe. */ coupes: [Piquet, Piquet][] }

const cap = (p: readonly Xy[], cote: number): Xy => {
  const [a, b] = [p[cote], p[(cote + 1) % p.length]];
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
  return [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
};

/** Ce qui reste du polygone entre deux droites perpendiculaires au côté choisi. */
function tranche(p: readonly Xy[], d: Xy, de: number, a: number): Xy[] {
  const garder = (q: readonly Xy[], limite: number, sens: number) =>
    q.flatMap((v, i) => {
      const w = q[(i + 1) % q.length];
      const [s, t] = [sens * (v[0] * d[0] + v[1] * d[1] - limite), sens * (w[0] * d[0] + w[1] * d[1] - limite)];
      const sortie: Xy[] = s >= 0 ? [v] : [];
      if ((s > 0 && t < 0) || (s < 0 && t > 0)) sortie.push([v[0] + ((w[0] - v[0]) * s) / (s - t), v[1] + ((w[1] - v[1]) * s) / (s - t)]);
      return sortie;
    });
  return garder(garder(p, de, 1), a, -1);
}

function piquets(p: readonly Xy[], d: Xy, k: number): Piquet[] {
  return p.flatMap((v, i) => {
    const w = p[(i + 1) % p.length];
    const [s, t] = [v[0] * d[0] + v[1] * d[1] - k, w[0] * d[0] + w[1] * d[1] - k];
    if (s === t || s * t > 0 || t === 0) return [];
    const f = s / (s - t);
    const l = Math.hypot(w[0] - v[0], w[1] - v[1]);
    return [{ x: v[0] + (w[0] - v[0]) * f, y: v[1] + (w[1] - v[1]) * f, cote: i, depuisM: f * l, resteM: (1 - f) * l }];
  });
}

/** [surfaces] : en m², dans l'ordre où l'on avance le long du côté [cote]. Ce qui dépasse forme une dernière part. */
export function decouperXy(p: readonly Xy[], surfaces: readonly number[], cote = 0): Decoupage {
  const total = aireXy(p);
  if (p.length < 3 || total <= 0) throw new Error("Il faut d'abord un contour.");
  if (surfaces.length === 0 || surfaces.some((s) => !(s > 0))) throw new Error("Chaque parcelle doit avoir une surface.");
  const demande = surfaces.reduce((s, v) => s + v, 0);
  if (demande > total * 1.000001) throw new Error("Les parcelles demandées dépassent la surface du terrain.");
  const d = cap(p, cote);
  const le = p.map((v) => v[0] * d[0] + v[1] * d[1]);
  const [min, max] = [Math.min(...le), Math.max(...le)];
  // Un reste de moins d'un millième n'est pas une parcelle de plus : il tient aux arrondis.
  const cibles = total - demande > total * 0.001 ? [...surfaces, total - demande] : [...surfaces];
  const limites = [min];
  let cumul = 0;
  for (const s of cibles.slice(0, -1)) {
    cumul += s;
    let [bas, haut] = [limites[limites.length - 1], max];
    for (let i = 0; i < 60; i++) {
      const m = (bas + haut) / 2;
      if (aireXy(tranche(p, d, min - 1, m)) < cumul) bas = m;
      else haut = m;
    }
    limites.push((bas + haut) / 2);
  }
  const coupes = limites.slice(1).map((k) => {
    const s = piquets(p, d, k);
    if (s.length !== 2) throw new Error("Le terrain a un creux dans ce sens : pars d'un autre côté.");
    return s as [Piquet, Piquet];
  });
  limites.push(max);
  const parts = cibles.map((_, i) => {
    const points = tranche(p, d, i === 0 ? min - 1 : limites[i], i === cibles.length - 1 ? max + 1 : limites[i + 1]);
    return { points, surfaceM2: aireXy(points) };
  });
  return { parts, coupes };
}

export const partsEgales = (surfaceM2: number, nombre: number): number[] => Array.from({ length: nombre }, () => surfaceM2 / nombre);

type Lngt = { lng: number; lat: number };
export interface DecoupageGeo { parts: { points: Lngt[]; surfaceM2: number }[]; coupes: [Piquet, Piquet][] }

/** Comme [decouperXy], pour un contour en longitude et latitude. [demande] : un nombre de parts égales, ou des surfaces en m². */
export function decouper(points: readonly Lngt[], demande: { egales: number } | { surfaces: number[] }, cote = 0): DecoupageGeo {
  if (points.length < 3) throw new Error("Il faut d'abord un contour.");
  const o = points[0];
  const m = metresParDegre(points.reduce((s, p) => s + p.lat, 0) / points.length);
  const xy = points.map((p) => [(p.lng - o.lng) * m.x, (p.lat - o.lat) * m.y] as Xy);
  const r = decouperXy(xy, "egales" in demande ? partsEgales(aireXy(xy), demande.egales) : demande.surfaces, cote);
  return { coupes: r.coupes, parts: r.parts.map((p) => ({ surfaceM2: p.surfaceM2, points: p.points.map(([x, y]) => ({ lng: o.lng + x / m.x, lat: o.lat + y / m.y })) })) };
}
