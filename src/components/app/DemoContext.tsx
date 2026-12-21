"use client";

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  definirDonneesEffectives,
  definirEntrepriseActive,
  membre as trouverMembre,
  type EntrepriseDemo,
  type Membre,
} from "@/lib/demo";
import { definirEquipe, membresEffectifs } from "@/lib/demo/equipe";
import { definirMesuresSaisies } from "@/lib/demo/metriques";
import { cleEtatPourEntreprise } from "@/lib/entreprise/registre";
import { ENTREPRISE_VIDE } from "@/lib/entreprise/vide";
import type { OptionsEntreprise } from "@/lib/entreprise/options";
import {
  appliquerEtat,
  optionsEffectivesDe,
  type EtatLocal,
} from "@/lib/local/etat";
import { notifierChangementCleEtat, synchroniserCleEtatActive, useEtatLocal } from "@/lib/local/hooks";
import { createClient } from "@/lib/supabase/client";
import { creerEcriture, type Ecriture } from "@/modules/exploitation/ecriture-entreprise";
import { lireEntrepriseComplete } from "@/modules/exploitation/lecture-entreprise";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "./localStore";
import { ESPACE_VIDE, useAppWorkspace } from "./AppWorkspaceContext";

const CLE_MEMBRE = "cultiso_demo_membre";
const MEMBRE_PAR_DEFAUT = "m-akouvi";

interface DemoContextValue {
  /** Toujours faux : plus de démonstration dans l'application (elle vit dans son propre compte). */
  estDemo: boolean;
  /** Vrai quand l'entreprise active dispose d'une exploitation chargée. */
  estExploitationPrete: boolean;
  /** Vrai tant que l'entreprise active n'a pas encore été lue : ne rien conclure sur un espace vide. */
  chargement: boolean;
  /** Jeu de données de l'entreprise active (vide tant que rien n'est saisi). */
  entrepriseCourante: EntrepriseDemo;
  /** Options modulaires (Option B) effectives pour l'entreprise active. */
  optionsEntreprise: OptionsEntreprise;
  /** Le membre dont on voit l'écran (« voir comme »). Seul le mode démo permet d'en changer. */
  membreActif: Membre;
  membres: Membre[];
  choisirMembre: (id: string) => void;
  /** Saisies de l'appareil pour l'entreprise active (niveau, tâches, journal, options, champs JSONB). */
  etatLocal: EtatLocal;
  /** Relit l'entreprise active dans la base (après une écriture). */
  rafraichirEntreprise: () => Promise<void>;
  /** Les écritures vers la base, quand l'entreprise active en vient ; `null` pour une entreprise de l'appareil (les écrans gardent alors leurs saisies locales). */
  ecriture: Ecriture | null;
}

/** Une entreprise lue dans la base, rattachée à l'identifiant demandé (une réponse arrivée trop tard est ignorée). */
interface EntrepriseLue {
  id: string;
  donnees: EntrepriseDemo | null;
}

const DemoContext = createContext<DemoContextValue | null>(null);

export function DemoProvider({ children }: { children: React.ReactNode }) {
  const { activeWorkspace, localEnterprises, user, userDisplayName, loadingData } = useAppWorkspace();
  const supabase = useMemo(() => createClient(), []);
  const estDemo = Boolean(activeWorkspace.isDemo);
  const entrepriseLocale = useMemo(
    () => localEnterprises.find((e) => e.id === activeWorkspace.id),
    [localEnterprises, activeWorkspace.id],
  );

  // Une entreprise qui n'est pas dans le navigateur vient de la base : la sécurité par ligne ne rend que celles du compte.
  const idBase = !entrepriseLocale && user && activeWorkspace.id !== ESPACE_VIDE.id ? activeWorkspace.id : null;
  const idUtilisateur = user?.id ?? null;
  const [lue, setLue] = useState<EntrepriseLue | null>(null);
  const [illisible, setIllisible] = useState<string | null>(null);
  // Lit l'entreprise ; `undefined` si la lecture échoue : une panne ne vide jamais l'écran déjà affiché.
  const lecture = useCallback(async (): Promise<EntrepriseDemo | null | undefined> => {
    if (!idBase || !idUtilisateur) return undefined;
    try {
      return await lireEntrepriseComplete(supabase, idBase, { id: idUtilisateur, nom: userDisplayName });
    } catch (erreur: unknown) {
      console.error("Entreprise illisible :", erreur instanceof Error ? erreur.message : erreur);
      return undefined;
    }
  }, [supabase, idBase, idUtilisateur, userDisplayName]);
  useEffect(() => {
    let annule = false;
    void lecture().then((donnees) => {
      if (annule || !idBase) return;
      if (donnees === undefined) setIllisible(idBase);
      else setLue({ id: idBase, donnees });
    });
    return () => {
      annule = true;
    };
  }, [lecture, idBase]);
  const rafraichirEntreprise = useCallback(async (): Promise<void> => {
    const donnees = await lecture();
    if (donnees !== undefined && idBase) setLue({ id: idBase, donnees });
  }, [lecture, idBase]);

  // Les changements de tâches depuis Android (ou un autre navigateur) sont relus dès qu'ils arrivent.
  useEffect(() => {
    if (!idBase || entrepriseLocale) return;
    const rafraichir = () => void rafraichirEntreprise();
    const canal = supabase
      .channel(`cultiso-taches-${idBase}`)
      // Les suppressions Postgres Changes ne suivent pas les politiques RLS de la même manière.
      // Les créations et mises à jour suffisent pour synchroniser les opérations Android.
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "ops", table: "taches", filter: `entreprise_id=eq.${idBase}` },
        rafraichir,
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "ops", table: "taches", filter: `entreprise_id=eq.${idBase}` },
        rafraichir,
      )
      .subscribe();
    return () => {
      void supabase.removeChannel(canal);
    };
  }, [supabase, idBase, entrepriseLocale, rafraichirEntreprise]);

  const entrepriseBase = idBase && lue?.id === idBase ? lue.donnees : null;
  const estExploitationPrete = Boolean(entrepriseLocale) || entrepriseBase !== null;
  const chargement = !estExploitationPrete && (loadingData || (idBase !== null && lue?.id !== idBase && illisible !== idBase));
  const compteCaisse = entrepriseBase?.finances.comptes[0]?.id ?? null;
  const baseLue = entrepriseBase !== null;
  const ecriture = useMemo(
    () => (idBase && baseLue ? creerEcriture(supabase, idBase, compteCaisse, rafraichirEntreprise) : null),
    [supabase, idBase, baseLue, compteCaisse, rafraichirEntreprise],
  );
  const entrepriseCourante = entrepriseLocale?.snapshot ?? entrepriseBase ?? ENTREPRISE_VIDE;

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
    definirEntrepriseActive(entrepriseCourante);
    // Entreprise de la base : les postes viennent d'elle. Entreprise de l'appareil : de l'état local.
    definirEquipe(estExploitationPrete ? (entrepriseCourante.equipe ?? etatLocal.equipe) : null);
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
        : (entrepriseCourante.membres.find((m) => m.id === idUtilisateur) ?? entrepriseCourante.membres[0]),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [estDemo, enregistre, etatLocal.equipe, entrepriseCourante, idUtilisateur],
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
      chargement,
      entrepriseCourante,
      optionsEntreprise,
      membreActif,
      membres: membresEffectifs(etatLocal.equipe ?? undefined),
      choisirMembre,
      etatLocal,
      rafraichirEntreprise,
      ecriture,
    }),
    [
      estDemo,
      estExploitationPrete,
      chargement,
      entrepriseCourante,
      optionsEntreprise,
      membreActif,
      choisirMembre,
      etatLocal,
      rafraichirEntreprise,
      ecriture,
    ],
  );

  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo(): DemoContextValue {
  const ctx = useContext(DemoContext);
  if (!ctx) throw new Error("useDemo doit être utilisé à l'intérieur de DemoProvider.");
  return ctx;
}
