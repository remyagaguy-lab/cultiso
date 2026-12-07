/**
 * Limite d'usage en mémoire pour les routes ouvertes sans compte (essai sur une parcelle) :
 * elles appellent des services publics gratuits qu'il ne faut pas épuiser.
 * Par instance de serveur : suffisant contre l'abus naïf ; une limite partagée viendra avec un cache commun.
 */
const fenetres = new Map<string, number[]>();

export function autoriser(cle: string, maxParHeure: number, maintenant = Date.now()): boolean {
  const depuis = maintenant - 3_600_000;
  const passes = (fenetres.get(cle) ?? []).filter((t) => t > depuis);
  if (passes.length >= maxParHeure) {
    fenetres.set(cle, passes);
    return false;
  }
  passes.push(maintenant);
  fenetres.set(cle, passes);
  if (fenetres.size > 10_000) {
    for (const [k, v] of fenetres) if (v.every((t) => t <= depuis)) fenetres.delete(k);
  }
  return true;
}

export function adresseClient(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "inconnue";
}

export function viderLimites(): void {
  fenetres.clear();
}
