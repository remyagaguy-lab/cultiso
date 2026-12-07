import entreprise from "./donnees/entreprise-demo.json";
import type { EntrepriseDemo } from "./types";

export const DEMO = entreprise as unknown as EntrepriseDemo;

let active: EntrepriseDemo = DEMO;

/** Définit le jeu de données d'entreprise actif (par défaut « Domaine de Kloto » en mode démo). */
export function definirEntrepriseActive(d: EntrepriseDemo | null): void {
  active = d ?? DEMO;
}

export function entrepriseActive(): EntrepriseDemo {
  return active;
}
