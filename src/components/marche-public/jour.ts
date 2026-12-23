/** Utilisable côté serveur comme côté navigateur (un fichier « use client » n'exporte pas de fonction au serveur). */
export const jour = (d: string, court?: boolean) => new Date(`${d}T00:00:00Z`).toLocaleDateString("fr-FR", { day: "numeric", month: court ? "short" : "long", year: "numeric", timeZone: "UTC" });
const UNITES: Record<string, string> = {
  bol: "le bol", plateau: "le plateau", carton: "le carton", bidon: "le bidon", sac: "le sac", "tête": "la tête", kilogramme: "le kilo", kg: "le kilo", litre: "le litre", "unité": "l'unité",
  "kg (bord champ)": "le kilo au champ", "panier (25kg)": "le panier de 25 kg", "tas (5 unités)": "le tas de 5", "100 tubercules": "les 100 tubercules",
};
/** « le bol », « la tête » ; une unité inconnue s'écrit telle quelle, après une virgule. */
export const unite = (u: string) => (UNITES[u] ? ` ${UNITES[u]}` : `, ${u}`);
/** Au-delà de quatre mois après le relevé le plus récent, un prix est annoncé comme ancien. */
export const estVieux = (date: string, plusRecent: string) => Date.parse(plusRecent) - Date.parse(date) > 120 * 86_400_000;
