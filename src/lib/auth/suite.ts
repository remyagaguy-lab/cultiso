import { useSyncExternalStore } from "react";

const DEFAUT = "/accueil";

/** La page où revenir après connexion : un chemin de ce site seulement, jamais une autre adresse. */
export function suiteSure(valeur: string | null): string {
  return valeur && /^\/(?![/\\])[\w\-./]*$/.test(valeur) ? valeur : DEFAUT;
}

export const lireSuite = () => suiteSure(new URLSearchParams(window.location.search).get("suite"));

export const avecSuite = (chemin: string, suite: string) => (suite === DEFAUT ? chemin : `${chemin}?suite=${encodeURIComponent(suite)}`);

export const useSuite = () => useSyncExternalStore(() => () => {}, lireSuite, () => DEFAUT);
