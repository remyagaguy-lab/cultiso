"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useDemo } from "@/components/app/DemoContext";
import { Bandeau, PageEspace } from "@/components/espaces/Structure";
import { RefusMarche } from "@/domaines/marche/commerce";
import { createClient } from "@/lib/supabase/client";

export interface CompteMarche {
  client: ReturnType<typeof createClient>;
  userId: string | null;
  /** L'entreprise active si elle vient de la base ; `null` pour un compte personnel. */
  entrepriseId: string | null;
  entrepriseNom: string;
  pret: boolean;
}

/** Qui agit : le compte connecté, et l'entreprise active quand il y en a une. Un ménage achète sans entreprise. */
export function useCompteMarche(): CompteMarche {
  const client = useMemo(() => createClient(), []);
  const { ecriture, entrepriseCourante, chargement } = useDemo();
  const [userId, setUserId] = useState<string | null | undefined>(undefined);
  useEffect(() => {
    let monte = true;
    client.auth.getSession().then(
      ({ data }) => monte && setUserId(data.session?.user.id ?? null),
      () => monte && setUserId(null),
    );
    return () => {
      monte = false;
    };
  }, [client]);
  return {
    client,
    userId: userId ?? null,
    entrepriseId: ecriture ? entrepriseCourante.entreprise.id : null,
    entrepriseNom: entrepriseCourante.entreprise.nom,
    pret: userId !== undefined && !chargement,
  };
}

/** Vrai pour une entreprise gardée sur l'appareil (démonstration) : elle garde les écrans de démonstration. */
export function useMarcheDemo(): boolean {
  const { estExploitationPrete, ecriture } = useDemo();
  return estExploitationPrete && !ecriture;
}

export const phraseErreur = (e: unknown) => (e instanceof RefusMarche ? e.message : "L'action n'a pas abouti. Vérifie ta connexion puis réessaie.");

/** Lit, puis relit après chaque geste ou à intervalle fixe. Une réponse arrivée trop tard est ignorée. */
export function useLecture<T>(lire: (() => Promise<T>) | null, toutesLesMs?: number) {
  const [donnees, setDonnees] = useState<T | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const tour = useRef(0);

  const relire = useCallback(async () => {
    if (!lire) return;
    const moi = ++tour.current;
    try {
      const lu = await lire();
      if (moi === tour.current) {
        setDonnees(lu);
        setErreur(null);
      }
    } catch (e) {
      if (moi === tour.current) setErreur(phraseErreur(e));
    }
  }, [lire]);

  useEffect(() => {
    const compteur = tour;
    void Promise.resolve().then(relire);
    const minuterie = toutesLesMs ? setInterval(() => document.visibilityState === "visible" && void relire(), toutesLesMs) : null;
    return () => {
      compteur.current++;
      if (minuterie) clearInterval(minuterie);
    };
  }, [relire, toutesLesMs]);

  /** Fait un geste, relit, et dit s'il a réussi. */
  const agir = useCallback(
    async (geste: () => Promise<unknown>): Promise<boolean> => {
      setErreur(null);
      setEnCours(true);
      try {
        await geste();
        await relire();
        return true;
      } catch (e) {
        await relire();
        setErreur(phraseErreur(e));
        return false;
      } finally {
        setEnCours(false);
      }
    },
    [relire],
  );
  return { donnees, erreur, enCours, relire, agir };
}

export function Chargement() {
  return (
    <div aria-busy="true" aria-label="Chargement" className="grid grid-cols-1 @2xl:grid-cols-3 gap-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-28 rounded-[var(--ork-use-radius-card)] bg-sunken animate-pulse" />
      ))}
    </div>
  );
}

export function SansCompte() {
  return (
    <PageEspace>
      <Bandeau>Connecte-toi pour voir cette page.</Bandeau>
    </PageEspace>
  );
}

export const nombre = (n: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 }).format(n);
export const dateCourte = (d: string) => new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" }).format(new Date(d));

/** La position de l'appareil, demandée au moment du geste seulement. `null` si elle est refusée ou introuvable. */
export function positionAppareil(): Promise<{ lat: number; lng: number; precision: number } | null> {
  return new Promise((resoudre) => {
    if (!("geolocation" in navigator)) return resoudre(null);
    navigator.geolocation.getCurrentPosition(
      (p) => resoudre({ lat: p.coords.latitude, lng: p.coords.longitude, precision: Math.round(p.coords.accuracy) }),
      () => resoudre(null),
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    );
  });
}
