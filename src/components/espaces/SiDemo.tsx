"use client";

import React from "react";
import { DocumentTextIcon } from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import type { Membre } from "@/lib/demo";
import { useEtatPret } from "@/lib/local/hooks";
import { EtatVide, PageEspace } from "./Structure";

/**
 * Affiche l'écran sur les données de la démo. Pour une entreprise réelle, l'écran n'est pas encore branché
 * sur la base (tables v0.3 en cours de conception) : on montre un état vide guidé, jamais un tableau vide.
 */
export function SiDemo({ children }: { children: (membre: Membre) => React.ReactNode }) {
  const { estDemo, membreActif } = useDemo();
  const { workspaces, setActiveWorkspaceId } = useAppWorkspace();
  const pret = useEtatPret();

  if (estDemo) {
    // Avant l'hydratation, l'état de l'appareil n'est pas lu : on ne montre pas la démo d'origine un instant.
    if (!pret) return <div aria-busy="true" className="min-h-[60vh]" />;
    return <>{children(membreActif)}</>;
  }

  const demo = workspaces.find((w) => w.isDemo);
  return (
    <PageEspace>
      <EtatVide
        icone={<DocumentTextIcon className="w-8 h-8" />}
        pourquoi="Cet écran se remplit quand ton entreprise est créée avec Cultisia. En attendant, regarde comment il est rempli dans le Domaine de Kloto."
        action={{ libelle: "Créer mon entreprise", href: "/accueil/creation" }}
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
