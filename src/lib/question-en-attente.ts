/** La question écrite sur le site public, gardée sur l'appareil jusqu'à l'ouverture de Cultisia. */
const CLE = "cultiso_question";
const DUREE = 7 * 24 * 3600 * 1000;

export function garderQuestion(texte: string): void {
  const propre = texte.trim().slice(0, 1000);
  try {
    if (propre) localStorage.setItem(CLE, JSON.stringify({ texte: propre, le: Date.now() }));
  } catch {
    /* Stockage indisponible : la personne réécrira sa question. */
  }
}

export function lireQuestion(maintenant = Date.now()): string | null {
  try {
    const lu: unknown = JSON.parse(localStorage.getItem(CLE) ?? "null");
    if (!lu || typeof lu !== "object") return null;
    const { texte, le } = lu as { texte?: unknown; le?: unknown };
    return typeof texte === "string" && typeof le === "number" && maintenant - le < DUREE ? texte : null;
  } catch {
    return null;
  }
}

/** Lit la question et l'efface : elle ne se présente qu'une fois. */
export function prendreQuestion(): string | null {
  const question = lireQuestion();
  try {
    localStorage.removeItem(CLE);
  } catch {
    /* rien à effacer */
  }
  return question;
}
