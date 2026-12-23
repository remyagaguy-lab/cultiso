/**
 * Netteté d'une photo : on cherche les détails fins dans 48 zones et on garde la cinquième meilleure.
 * Un fond flou voulu ne pénalise donc pas un sujet net. Sous 20, la photo paraît floue (mesuré sur les photos du site).
 */
export const NETTETE_MIN = 20;
export function nettete(gris: ArrayLike<number>, l: number, h: number): number {
  const n = new Float64Array(48), somme = new Float64Array(48), carres = new Float64Array(48);
  const colonne = Uint8Array.from({ length: l }, (_v, x) => Math.floor((x * 8) / l));
  for (let y = 1; y < h - 1; y++) {
    const rang = Math.floor((y * 6) / h) * 8;
    for (let x = 1, i = y * l + 1; x < l - 1; x++, i++) {
      const v = gris[i - 1] + gris[i + 1] + gris[i - l] + gris[i + l] - 4 * gris[i];
      const z = rang + colonne[x];
      n[z]++; somme[z] += v; carres[z] += v * v;
    }
  }
  return Array.from(n, (nb, z) => (nb ? carres[z] / nb - (somme[z] / nb) ** 2 : 0)).sort((x, y) => y - x)[4];
}
