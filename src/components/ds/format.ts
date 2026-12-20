// Nombres à la française du design system : espace fine insécable pour les milliers, virgule décimale, vrai signe moins.
const FINE = "\u202f";
const INSECABLE = "\u00a0";

export function formatNombre(n: number, decimales = 0): string {
  return n
    .toLocaleString("fr-FR", { maximumFractionDigits: decimales, minimumFractionDigits: decimales })
    .replace(/[\u202f\u00a0]/g, FINE)
    .replace("-", "\u2212");
}

/** « 2 450 000 FCFA » : montant sans décimale, unité après une espace insécable. */
export function formatMontant(n: number): string {
  return `${formatNombre(n)}${INSECABLE}FCFA`;
}

/** « + 12,4 % » ou « − 8,1 % » (signe, espace fine, valeur, espace fine, pourcent). */
export function formatEcart(pourcent: number, decimales = 1): string {
  const signe = pourcent > 0 ? `+${FINE}` : pourcent < 0 ? `\u2212${FINE}` : "";
  return `${signe}${formatNombre(Math.abs(pourcent), decimales)}${FINE}%`;
}
