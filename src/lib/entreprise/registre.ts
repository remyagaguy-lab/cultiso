// Persistance locale des entreprises créées par l'utilisateur et des modèles de cycles enregistrés.
// Code pur injectable (sans appel direct window) pour rester 100 % testable sous Jest.

import { PREFIXE, ecrireValeur, lireValeur, type MagasinCles } from "@/lib/local/stockage";
import type { EntrepriseEnregistree, ModeleCycleUtilisateur } from "./modeles";

export const CLE_ENTREPRISES = "entreprises";
export const CLE_MODELES_CYCLES = "modeles_cycles";

export function cleEtatPourEntreprise(workspaceId: string): string {
  return workspaceId === "demo-domaine-kloto" ? "etat" : `etat_${workspaceId}`;
}

function estEntrepriseEnregistree(v: unknown): v is EntrepriseEnregistree {
  return (
    typeof v === "object" &&
    v !== null &&
    typeof (v as EntrepriseEnregistree).id === "string" &&
    typeof (v as EntrepriseEnregistree).nom === "string" &&
    typeof (v as EntrepriseEnregistree).snapshot === "object" &&
    (v as EntrepriseEnregistree).snapshot !== null
  );
}

function estModeleCycle(v: unknown): v is ModeleCycleUtilisateur {
  return (
    typeof v === "object" &&
    v !== null &&
    typeof (v as ModeleCycleUtilisateur).id === "string" &&
    typeof (v as ModeleCycleUtilisateur).nom === "string" &&
    typeof (v as ModeleCycleUtilisateur).cycleModele === "object"
  );
}

export function lireEntreprisesLocales(magasin: MagasinCles | null): EntrepriseEnregistree[] {
  return lireValeur<EntrepriseEnregistree[]>(
    magasin,
    CLE_ENTREPRISES,
    [],
    (v): v is EntrepriseEnregistree[] => Array.isArray(v) && v.every(estEntrepriseEnregistree),
  );
}

/**
 * Les copies visibles par ce compte (sans compte : celles qui n'ont pas de propriétaire). Un appareil partagé ne montre
 * pas à un compte les entreprises d'un autre. Les copies d'avant cette règle vont au premier compte qui ouvre l'application.
 */
export function entreprisesDuCompte(magasin: MagasinCles | null, compteId: string | null): EntrepriseEnregistree[] {
  let toutes = lireEntreprisesLocales(magasin);
  if (compteId && toutes.some((e) => !e.compteId)) {
    toutes = toutes.map((e) => (e.compteId ? e : { ...e, compteId }));
    sauverEntreprisesLocales(magasin, toutes);
  }
  return toutes.filter((e) => (e.compteId ?? null) === compteId);
}

export function sauverEntreprisesLocales(
  magasin: MagasinCles | null,
  liste: EntrepriseEnregistree[],
): boolean {
  return ecrireValeur(magasin, CLE_ENTREPRISES, liste);
}

export function ajouterEntrepriseLocale(
  magasin: MagasinCles | null,
  entreprise: EntrepriseEnregistree,
): EntrepriseEnregistree[] {
  const existantes = lireEntreprisesLocales(magasin).filter((e) => e.id !== entreprise.id);
  const suivant = [entreprise, ...existantes];
  sauverEntreprisesLocales(magasin, suivant);
  return suivant;
}

export function lireModelesCycles(magasin: MagasinCles | null): ModeleCycleUtilisateur[] {
  return lireValeur<ModeleCycleUtilisateur[]>(
    magasin,
    CLE_MODELES_CYCLES,
    [],
    (v): v is ModeleCycleUtilisateur[] => Array.isArray(v) && v.every(estModeleCycle),
  );
}

export function ajouterModeleCycle(
  magasin: MagasinCles | null,
  modele: ModeleCycleUtilisateur,
): ModeleCycleUtilisateur[] {
  const existants = lireModelesCycles(magasin).filter((m) => m.id !== modele.id);
  const suivant = [modele, ...existants];
  ecrireValeur(magasin, CLE_MODELES_CYCLES, suivant);
  return suivant;
}

export function magasinNavigateurSecurise(): MagasinCles | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function estCleEtatEntreprise(key: string | null, workspaceId: string): boolean {
  if (key === null) return true;
  return key === PREFIXE + cleEtatPourEntreprise(workspaceId) || key === PREFIXE + CLE_ENTREPRISES;
}
