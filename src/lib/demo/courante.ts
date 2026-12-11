import entreprise from "./donnees/entreprise-demo.json";
import { ENTREPRISE_VIDE } from "@/lib/entreprise/vide";
import type { EntrepriseDemo } from "./types";

/** Jeu de référence « Domaine de Kloto » : sert au chargeur de démo et aux tests, jamais d'affichage par défaut. */
export const DEMO = entreprise as unknown as EntrepriseDemo;

let active: EntrepriseDemo = ENTREPRISE_VIDE;

/** Définit l'entreprise lue par les écrans (celle de la base). Sans valeur : l'espace vide, jamais la démo. */
export function definirEntrepriseActive(d: EntrepriseDemo | null): void {
  active = d ?? ENTREPRISE_VIDE;
}

export function entrepriseActive(): EntrepriseDemo {
  return active;
}
