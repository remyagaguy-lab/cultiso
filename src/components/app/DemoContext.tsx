"use client";

import React, { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";
import { DEMO, definirDonneesEffectives, membre as trouverMembre, type Membre } from "@/lib/demo";
import { appliquerEtat, type EtatLocal } from "@/lib/local/etat";
import { useEtatLocal } from "@/lib/local/hooks";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "./localStore";
import { useAppWorkspace } from "./AppWorkspaceContext";

const CLE_MEMBRE = "cultiso_demo_membre";
const MEMBRE_PAR_DEFAUT = "m-akouvi";

interface DemoContextValue {
  /** Vrai quand l'entreprise active est la démo « Domaine de Kloto ». */
  estDemo: boolean;
  /** Le membre dont on voit l'écran (« voir comme »). Seul le mode démo permet d'en changer. */
  membreActif: Membre;
  membres: Membre[];
  choisirMembre: (id: string) => void;
  /** Saisies de l'appareil (niveau, tâches, journal, lancements). Dans le contexte pour que les écrans se redessinent quand elles changent. */
  etatLocal: EtatLocal;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const { activeWorkspace } = useAppWorkspace();
  const estDemo = Boolean(activeWorkspace.isDemo);

  const enregistre = useSyncExternalStore(
    subscribeLocalStore,
    () => getLocalItem(CLE_MEMBRE),
    () => MEMBRE_PAR_DEFAUT,
  );

  const membreActif = useMemo(
    () => trouverMembre(enregistre ?? MEMBRE_PAR_DEFAUT) ?? DEMO.membres[0],
    [enregistre],
  );

  const etatLocal = useEtatLocal();
  // Les fonctions de @/lib/demo lisent cette version : la démo plus les saisies de l'appareil. Valeur dérivée, recalculée seulement si l'état change.
  useMemo(() => {
    definirDonneesEffectives(estDemo ? appliquerEtat({ activites: DEMO.activites, cycles: DEMO.cycles }, etatLocal) : null);
  }, [estDemo, etatLocal]);

  const choisirMembre = useCallback((id: string) => setLocalItem(CLE_MEMBRE, id), []);

  const value = useMemo<DemoContextValue>(
    () => ({ estDemo, membreActif, membres: DEMO.membres, choisirMembre, etatLocal }),
    [estDemo, membreActif, choisirMembre, etatLocal],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo doit être utilisé à l'intérieur de DemoProvider.");
  return ctx;
}
