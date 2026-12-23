"use client";

import { oublierConfiguration } from "@/components/configuration/brouillon";
import React, { useEffect } from "react";
import { useSynchronisation } from "@/lib/local/hooks";
import { cyclesEnCours } from "@/lib/demo";
import { Bandeau } from "@/components/espaces/Structure";

/** Pages gardées pour le hors ligne : Aujourd'hui, le journal, et la fiche de chaque tâche des cycles en cours. */
export function pagesAGarder(idsTaches: readonly string[]): string[] {
  return ["/accueil", "/accueil/aujourdhui", "/gestion", "/gestion/journal", ...idsTaches.slice(0, 40).map((id) => `/gestion/taches/${id}`)];
}

/** Enregistre le service worker (production seulement) et lui demande de garder les pages utiles. */
export function EnregistrerServiceWorker({ actif }: { actif: boolean }) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !actif || !("serviceWorker" in navigator)) return;
    let annule = false;
    void navigator.serviceWorker
      .register("/sw.js", { scope: "/" })
      .then(() => navigator.serviceWorker.ready)
      .then((reg) => {
        if (annule || !reg.active || !navigator.onLine) return;
        const ids = cyclesEnCours().flatMap((c) => (c.taches ?? []).filter((t) => t.etat !== "terminee").map((t) => t.id));
        reg.active.postMessage({ type: "PRECHARGER", urls: pagesAGarder(ids) });
      })
      .catch(() => {
        // le hors ligne ne marchera pas, mais l'application reste utilisable en ligne
      });
    return () => {
      annule = true;
    };
  }, [actif]);
  return null;
}

/** Efface les pages gardées (à la déconnexion). */
export function viderPagesGardees(): void {
  oublierConfiguration();
  if (typeof navigator === "undefined" || !("serviceWorker" in navigator)) return;
  navigator.serviceWorker.controller?.postMessage({ type: "VIDER" });
}

/** Bandeau hors ligne et compteur d'éléments en attente. Monté une seule fois dans le cadre de l'application. */
export function BandeauHorsLigne({ actif }: { actif: boolean }) {
  const { enAttente, enCours, enLigne, derniereSynchro } = useSynchronisation(actif);
  if (!actif) return null;

  let texte: string | null = null;
  let ton: "info" | "orange" = "info";
  if (!enLigne) {
    ton = "orange";
    texte =
      enAttente > 0
        ? `Tu es hors connexion. ${enAttente} saisie${enAttente > 1 ? "s" : ""} en attente, gardée${enAttente > 1 ? "s" : ""} sur cet appareil. Elle${enAttente > 1 ? "s partiront" : " partira"} au retour du réseau.`
        : "Tu es hors connexion. Aujourd'hui, les fiches de tâche et le journal restent disponibles ; tes saisies sont gardées sur cet appareil.";
  } else if (enCours) {
    texte = `Envoi de ${enAttente} saisie${enAttente > 1 ? "s" : ""} (envoi simulé dans la démo)…`;
  } else if (enAttente > 0) {
    texte = `${enAttente} saisie${enAttente > 1 ? "s" : ""} en attente d'envoi.`;
  }

  return (
    <div className="shrink-0" role="status" aria-live="polite" data-testid="bandeau-hors-ligne" data-derniere-synchro={derniereSynchro ?? ""}>
      {texte && (
        <div className="px-3 sm:px-5 pt-3">
          <Bandeau ton={ton}>{texte}</Bandeau>
        </div>
      )}
    </div>
  );
}
