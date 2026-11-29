// Stockage local fiable des saisies de la démo (aucune écriture en base : tout branchement Supabase attend le feu vert).
// Code pur : le stockage est injecté, pour être testé sans navigateur.

export interface MagasinCles {
  getItem(cle: string): string | null;
  setItem(cle: string, valeur: string): void;
  removeItem(cle: string): void;
}

/** Préfixe commun, avec la version du format : un format changé n'écrase pas les anciennes saisies, il les ignore. */
export const PREFIXE = "cultiso:v1:";

export type Validateur<T> = (valeur: unknown) => valeur is T;

/** Lit et valide une valeur ; toute valeur absente, illisible ou invalide redonne la valeur par défaut (jamais d'exception). */
export function lireValeur<T>(magasin: MagasinCles | null, cle: string, defaut: T, valider: Validateur<T>): T {
  if (!magasin) return defaut;
  try {
    const brut = magasin.getItem(PREFIXE + cle);
    if (brut === null) return defaut;
    const analyse: unknown = JSON.parse(brut);
    return valider(analyse) ? analyse : defaut;
  } catch {
    return defaut;
  }
}

/** Écrit une valeur ; retourne faux si le stockage est plein ou indisponible, pour que l'écran le dise. */
export function ecrireValeur<T>(magasin: MagasinCles | null, cle: string, valeur: T): boolean {
  if (!magasin) return false;
  try {
    magasin.setItem(PREFIXE + cle, JSON.stringify(valeur));
    return true;
  } catch {
    return false;
  }
}

export function effacerValeur(magasin: MagasinCles | null, cle: string): void {
  try {
    magasin?.removeItem(PREFIXE + cle);
  } catch {
    // rien à faire : la valeur restera lisible mais invalide au prochain chargement
  }
}

/* ---------- Validateurs simples ---------- */

export const estTableau = <T>(element: (v: unknown) => v is T) => (v: unknown): v is T[] => Array.isArray(v) && v.every(element);

export const estRecord = <T>(element: (v: unknown) => v is T) => (v: unknown): v is Record<string, T> =>
  typeof v === "object" && v !== null && !Array.isArray(v) && Object.values(v).every(element);

export const estTexte = (v: unknown): v is string => typeof v === "string";
export const estBooleen = (v: unknown): v is boolean => typeof v === "boolean";
export const estObjet = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
