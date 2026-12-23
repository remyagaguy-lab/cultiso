import type { CodeIntention, FiliereSaisie } from "@/domaines/entreprise/intentions";

/** Les réponses en cours, gardées sur l'appareil : une coupure de réseau ou un rechargement ne fait rien perdre. */
export interface Brouillon {
  id: string;
  index: number;
  intentions: CodeIntention[];
  nom: string;
  region: string;
  ville: string;
  forme: string;
  filieres: FiliereSaisie[];
  sites: string[];
}

export const brouillonNeuf = (): Brouillon => ({
  id: crypto.randomUUID(), index: 0, intentions: [], nom: "", region: "", ville: "", forme: "individuelle", filieres: [], sites: [""],
});

const cle = (compte: string) => `cultiso_configuration_${compte}`;
const CLE_FAITE = "cultiso_configuration_faite";

export function lireBrouillon(compte: string): Brouillon {
  try {
    const lu: unknown = JSON.parse(localStorage.getItem(cle(compte)) ?? "null");
    if (lu && typeof lu === "object" && "id" in lu && Array.isArray((lu as Brouillon).intentions)) return { ...brouillonNeuf(), ...(lu as Partial<Brouillon>) };
  } catch {
    /* Brouillon illisible : on repart de zéro. */
  }
  return brouillonNeuf();
}

export function garderBrouillon(compte: string, b: Brouillon): void {
  try {
    localStorage.setItem(cle(compte), JSON.stringify(b));
  } catch {
    /* Stockage plein ou bloqué : la configuration continue sans copie. */
  }
}

/** La configuration est terminée sur cet appareil : le brouillon part, l'application s'ouvre sans attendre le réseau. */
export function noterConfigurationFaite(compte: string): void {
  try {
    localStorage.removeItem(cle(compte));
    localStorage.setItem(CLE_FAITE, compte);
  } catch {
    /* L'application relira la réponse en ligne. */
  }
}

/** Quelqu'un a déjà un espace configuré sur cet appareil : l'application s'ouvre tout de suite, même sans réseau. */
export function dejaEntreIci(): boolean {
  try {
    return localStorage.getItem(CLE_FAITE) !== null;
  } catch {
    return false;
  }
}

/** À la déconnexion : la prochaine personne sur cet appareil repasse par la vérification. */
export function oublierConfiguration(): void {
  try {
    localStorage.removeItem(CLE_FAITE);
  } catch {
    /* rien à oublier */
  }
}
