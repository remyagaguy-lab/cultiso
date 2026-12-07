"use client";

import React from "react";
import { DocumentTextIcon } from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import type { Membre } from "@/lib/demo";
import { useEtatPret } from "@/lib/local/hooks";
import { aUnAcces } from "@/lib/demo/equipe";
import { AccesCoupe } from "./AccesCoupe";
import { EtatVide, PageEspace } from "./Structure";

/**
 * Affiche l'écran sur l'entreprise active (Domaine de Kloto en démo ou entreprise créée).
 * Si une entreprise distante est encore vierge et sans modèle local, propose de l'initialiser proprement.
 */
export function SiDemo({ children }: { children: (membre: Membre) => React.ReactNode }) {
  const { estExploitationPrete, membreActif } = useDemo();
  const { workspaces, setActiveWorkspaceId } = useAppWorkspace();
  const pret = useEtatPret();

  if (estExploitationPrete) {
    // Avant l'hydratation, l'état de l'appareil n'est pas lu : on affiche un squelette discret sans fuite démo.
    if (!pret) {
      return (
        <div aria-busy="true" aria-label="Chargement de l'espace" className="min-h-[60vh]">
          <PageEspace>
            <div className="h-8 w-48 rounded-[var(--ork-use-radius-control)] bg-sunken animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="h-28 rounded-[var(--ork-use-radius-card)] bg-sunken/80 border border-border animate-pulse" />
              <div className="h-28 rounded-[var(--ork-use-radius-card)] bg-sunken/80 border border-border animate-pulse" />
              <div className="h-28 rounded-[var(--ork-use-radius-card)] bg-sunken/80 border border-border animate-pulse" />
            </div>
          </PageEspace>
        </div>
      );
    }
    // Accès coupé (pause, invitation non acceptée, poste jamais activé) : valable pour tous les écrans passant par SiDemo. Le conseiller passe par Experts.
    if (membreActif.role !== "conseiller" && !aUnAcces(membreActif.id)) return <AccesCoupe membre={membreActif} />;
    return <>{children(membreActif)}</>;
  }

  const demo = workspaces.find((w) => w.isDemo);
  return (
    <PageEspace>
      <EtatVide
        icone={<DocumentTextIcon className="w-8 h-8" />}
        pourquoi="Cet écran se remplit dès que tu initialises cette entreprise depuis un modèle clé en main ou avec Cultisia."
        action={{ libelle: "Initialiser mon entreprise", href: "/accueil/creation" }}
      />
      {demo && (
        <p className="m-0 text-center">
          <button
            type="button"
            onClick={() => setActiveWorkspaceId(demo.id)}
            className="cul-focus bg-transparent border-0 cursor-pointer text-[14px] font-semibold text-t-brand underline min-h-11"
          >
            Voir la démo « {demo.name} »
          </button>
        </p>
      )}
    </PageEspace>
  );
}
