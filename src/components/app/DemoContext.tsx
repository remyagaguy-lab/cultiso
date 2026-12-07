"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import {
  DEMO,
  definirDonneesEffectives,
  definirEntrepriseActive,
  membre as trouverMembre,
  type EntrepriseDemo,
  type Membre,
} from "@/lib/demo";
import { definirEquipe, membresEffectifs } from "@/lib/demo/equipe";
import { definirMesuresSaisies } from "@/lib/demo/metriques";
import { cleEtatPourEntreprise } from "@/lib/entreprise/registre";
import type { OptionsEntreprise } from "@/lib/entreprise/options";
import {
  appliquerEtat,
  optionsEffectivesDe,
  type EtatLocal,
} from "@/lib/local/etat";
import { notifierChangementCleEtat, synchroniserCleEtatActive, useEtatLocal } from "@/lib/local/hooks";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "./localStore";
import { useAppWorkspace } from "./AppWorkspaceContext";

const CLE_MEMBRE = "cultiso_demo_membre";
const MEMBRE_PAR_DEFAUT = "m-akouvi";

interface DemoContextValue {
  /** Vrai uniquement quand l'entreprise active est la démo « Domaine de Kloto ». */
  estDemo: boolean;
  /** Vrai quand l'entreprise active dispose d'une exploitation chargée (démo ou entreprise créée localement). */
  estExploitationPrete: boolean;
  /** Jeu de données complet de l'entreprise active (Domaine de Kloto ou entreprise créée). */
  entrepriseCourante: EntrepriseDemo;
  /** Options modulaires (Option B) effectives pour l'entreprise active. */
  optionsEntreprise: OptionsEntreprise;
  /** Le membre dont on voit l'écran (« voir comme »). Seul le mode démo permet d'en changer. */
  membreActif: Membre;
  membres: Membre[];
  choisirMembre: (id: string) => void;
  /** Saisies de l'appareil pour l'entreprise active (niveau, tâches, journal, options, champs JSONB). */
  etatLocal: EtatLocal;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const { activeWorkspace, localEnterprises } = useAppWorkspace();
  const estDemo = Boolean(activeWorkspace.isDemo);
  const entrepriseLocale = useMemo(
    () => localEnterprises.find((e) => e.id === activeWorkspace.id),
    [localEnterprises, activeWorkspace.id],
  );
  const estExploitationPrete = estDemo || Boolean(entrepriseLocale);
  const entrepriseCourante = entrepriseLocale?.snapshot ?? DEMO;

  const cleCible = cleEtatPourEntreprise(activeWorkspace.id);

  // Bascule immédiatement la clé pour la lecture synchrone de cette entreprise, puis notifie après commit.
  synchroniserCleEtatActive(cleCible);

  useEffect(() => {
    notifierChangementCleEtat();
  }, [cleCible]);

  const enregistre = useSyncExternalStore(
    subscribeLocalStore,
    () => getLocalItem(CLE_MEMBRE),
    () => MEMBRE_PAR_DEFAUT,
  );

  const etatLocal = useEtatLocal();

  // Synchronise entreprise -> équipe -> mesures -> données à chaque bascule ou saisie locale.
  useMemo(() => {
    definirEntrepriseActive(estExploitationPrete ? entrepriseCourante : DEMO);
    definirEquipe(estExploitationPrete ? etatLocal.equipe : null);
    definirMesuresSaisies(estExploitationPrete ? etatLocal.mesures : null);
    definirDonneesEffectives(
      estExploitationPrete
        ? appliquerEtat(
            {
              activites: entrepriseCourante.activites,
              cycles: entrepriseCourante.cycles,
              sites: entrepriseCourante.sites,
            },
            etatLocal,
          )
        : null,
    );
  }, [estExploitationPrete, entrepriseCourante, etatLocal]);

  const membreActif = useMemo(
    () =>
      estDemo
        ? trouverMembre(enregistre ?? MEMBRE_PAR_DEFAUT) ?? entrepriseCourante.membres[0]
        : entrepriseCourante.membres[0],
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [estDemo, enregistre, etatLocal.equipe, entrepriseCourante],
  );

  const optionsEntreprise = useMemo(
    () => optionsEffectivesDe(etatLocal, entrepriseLocale?.optionsInitiales),
    [etatLocal, entrepriseLocale],
  );

  const choisirMembre = useCallback((id: string) => setLocalItem(CLE_MEMBRE, id), []);

  const value = useMemo<DemoContextValue>(
    () => ({
      estDemo,
      estExploitationPrete,
      entrepriseCourante,
      optionsEntreprise,
      membreActif,
      membres: membresEffectifs(etatLocal.equipe ?? undefined),
      choisirMembre,
      etatLocal,
    }),
    [
      estDemo,
      estExploitationPrete,
      entrepriseCourante,
      optionsEntreprise,
      membreActif,
      choisirMembre,
      etatLocal,
    ],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo doit être utilisé à l'intérieur de DemoProvider.");
  return ctx;
}
