"use client";

import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ETAT_VIDE, retirerEnvoyes, type EtatLocal } from "./etat";
import { synchroniser } from "./file-synchro";
import { creerMagasinEtat, type MagasinEtat } from "./magasin";
import { PREFIXE, type MagasinCles } from "./stockage";

let singleton: MagasinEtat | null = null;

function magasinNavigateur(): MagasinCles | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null; // stockage bloqué (navigation privée stricte)
  }
}

function magasin(): MagasinEtat {
  if (!singleton) {
    singleton = creerMagasinEtat(magasinNavigateur());
    if (typeof window !== "undefined") {
      const m = singleton;
      window.addEventListener("storage", (e) => {
        if (e.key === null || e.key.startsWith(PREFIXE)) m.rafraichir();
      });
    }
  }
  return singleton;
}

const abonner = (rappel: () => void) => magasin().abonner(rappel);
const lire = () => magasin().lire();
const lireServeur = () => ETAT_VIDE;

/** L'état local de l'appareil. Côté serveur et au premier rendu : l'état vide (pas d'écart à l'hydratation). */
export function useEtatLocal(): EtatLocal {
  return useSyncExternalStore(abonner, lire, lireServeur);
}

const aucunAbonnement = () => () => {};

/**
 * Faux côté serveur et pendant l'hydratation, vrai ensuite. Tant qu'il est faux, un écran qui lit l'état de l'appareil
 * ne montre rien : il ne doit pas afficher un instant la démo d'origine (ex. « ce cycle n'existe pas » pour un cycle lancé ici).
 */
export function useEtatPret(): boolean {
  return useSyncExternalStore(aucunAbonnement, () => true, () => false);
}

/** Modifie l'état local. Retourne faux si le stockage est plein ou indisponible (l'écran doit alors le dire). */
export function useModifierEtat(): (f: (e: EtatLocal) => EtatLocal) => boolean {
  return useCallback((f) => magasin().modifier(f), []);
}

function abonnerReseau(rappel: () => void): () => void {
  window.addEventListener("online", rappel);
  window.addEventListener("offline", rappel);
  return () => {
    window.removeEventListener("online", rappel);
    window.removeEventListener("offline", rappel);
  };
}

/** Vrai quand le navigateur se dit connecté. Côté serveur : vrai (aucun bandeau au premier rendu). */
export function useEnLigne(): boolean {
  return useSyncExternalStore(
    abonnerReseau,
    () => navigator.onLine,
    () => true,
  );
}

/** Envoi simulé : la démo n'a aucune base. L'envoi réel remplacera cette fonction, la file reste la même. */
const envoyerSimule = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 150));

export interface EtatSynchro {
  enAttente: number;
  enCours: boolean;
  enLigne: boolean;
  derniereSynchro: string | null;
}

/**
 * Au retour du réseau (et au chargement s'il est là), vide la file dans l'ordre. À monter une seule fois, dans le cadre de l'application.
 */
export function useSynchronisation(actif: boolean): EtatSynchro {
  const etat = useEtatLocal();
  const enLigne = useEnLigne();
  const [enCours, setEnCours] = useState(false);
  const verrou = useRef(false);
  const [relance, setRelance] = useState(0);

  const nb = etat.file.length;
  useEffect(() => {
    if (!actif || !enLigne || nb === 0 || verrou.current) return;
    verrou.current = true;
    setEnCours(true);
    void synchroniser(magasin().lire().file, envoyerSimule)
      .then(({ envoyes }) => {
        if (envoyes.length > 0) {
          magasin().modifier((e) => retirerEnvoyes(e, envoyes, new Date().toISOString()));
          // Une saisie arrivée pendant l'envoi attend le tour suivant.
          if (magasin().lire().file.length > 0) setRelance((n) => n + 1);
        }
      })
      .finally(() => {
        verrou.current = false;
        setEnCours(false);
      });
  }, [actif, enLigne, nb, relance]);

  return { enAttente: nb, enCours, enLigne, derniereSynchro: etat.derniereSynchro };
}
