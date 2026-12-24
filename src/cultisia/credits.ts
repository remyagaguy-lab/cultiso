/**
 * Crédits de Cultisia (en jetons du modèle).
 * - Solde vérifié AVANT l'appel : refus clair s'il est épuisé, sans appeler le modèle.
 * - Débit APRÈS l'appel, selon la consommation réelle.
 * - Aucune recharge automatique. 20 000 jetons offerts une seule fois (solde absent = jamais débité).
 * - Le solde est celui de l'ENTREPRISE (schéma `compte`, v0.3) ; sans entreprise, repli sur le solde personnel d'avant.
 * - Le super admin du site n'a pas de limite : la base répond `SOLDE_ILLIMITE`, et sa consommation reste notée (`compte.usages_ia`).
 */

export const SOLDE_INITIAL = 20000;

/** Valeur rendue par la base pour un compte sans limite (20261224096000_acces_ia_et_mesure.sql). Jamais affichée. */
export const SOLDE_ILLIMITE = 2147483647;

export class CreditsEpuises extends Error {
  constructor(readonly solde: number) {
    super("Tes crédits Cultisia sont épuisés.");
    this.name = "CreditsEpuises";
  }
}

export interface ServiceCredits {
  /** Solde de l'entreprise indiquée (ou de la première entreprise de l'utilisateur, ou son solde personnel s'il n'en a pas). */
  solde(utilisateurId: string, entrepriseId?: string): Promise<number>;
  /** Débite et renvoie le nouveau solde. */
  debiter(utilisateurId: string, jetons: number, entrepriseId?: string): Promise<number>;
}

/** Lit le solde stocké dans `app_metadata.tokens_balance` ; absent = solde initial offert. */
export function soldeDepuisMetadonnees(metadonnees: Record<string, unknown> | undefined | null): number {
  const valeur = metadonnees?.tokens_balance;
  if (typeof valeur === "number" && Number.isFinite(valeur)) return valeur;
  if (typeof valeur === "string" && valeur.trim() !== "" && Number.isFinite(Number(valeur))) return Number(valeur);
  return SOLDE_INITIAL;
}

export async function verifierSolde(credits: ServiceCredits, utilisateurId: string, entrepriseId?: string): Promise<number> {
  const solde = await credits.solde(utilisateurId, entrepriseId);
  if (solde <= 0) throw new CreditsEpuises(solde);
  return solde;
}

/** Fausse implémentation en mémoire, pour les tests et le développement sans base. */
export class CreditsEnMemoire implements ServiceCredits {
  readonly debits: { utilisateurId: string; jetons: number }[] = [];
  constructor(private readonly soldes: Map<string, number> = new Map()) {}

  async solde(utilisateurId: string, entrepriseId?: string): Promise<number> {
    return this.soldes.get(entrepriseId ?? utilisateurId) ?? SOLDE_INITIAL;
  }

  async debiter(utilisateurId: string, jetons: number, entrepriseId?: string): Promise<number> {
    const nouveau = (await this.solde(utilisateurId, entrepriseId)) - jetons;
    this.soldes.set(entrepriseId ?? utilisateurId, nouveau);
    this.debits.push({ utilisateurId, jetons });
    return nouveau;
  }
}
