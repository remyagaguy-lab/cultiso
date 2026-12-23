"use client";

import React from "react";
import Link from "next/link";
import { DocumentTextIcon } from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import type { Membre } from "@/lib/demo";
import { useEtatPret } from "@/lib/local/hooks";
import { aUnAcces } from "@/lib/demo/equipe";
import { AccesCoupe } from "./AccesCoupe";
import { EtatVide, PageEspace } from "./Structure";

function Squelette() {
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

/**
 * Affiche l'écran sur l'entreprise active. Tant qu'elle n'a rien (ou que le compte n'a pas d'entreprise),
 * dit quoi faire : créer l'entreprise, ou simuler un projet.
 */
export function SiDemo({ children }: { children: (membre: Membre) => React.ReactNode }) {
  const { estExploitationPrete, chargement, membreActif } = useDemo();
  const pret = useEtatPret();

  if (estExploitationPrete) {
    // Avant l'hydratation, l'état de l'appareil n'est pas lu : on affiche un squelette discret sans fuite démo.
    if (!pret) {
      return <Squelette />;
    }
    // Accès coupé (pause, invitation non acceptée, poste jamais activé) : valable pour tous les écrans passant par SiDemo. Le conseiller passe par Experts.
    if (membreActif.role !== "conseiller" && !aUnAcces(membreActif.id)) return <AccesCoupe membre={membreActif} />;
    return <>{children(membreActif)}</>;
  }

  if (chargement) return <Squelette />;

  return (
    <PageEspace>
      <EtatVide
        icone={<DocumentTextIcon className="w-8 h-8" />}
        pourquoi="Ton espace est vide pour le moment. Cet écran se remplit dès que tu crées ton entreprise et ses activités."
        action={{ libelle: "Créer mon entreprise", href: "/accueil/creation" }}
      />
      <p className="m-0 text-center">
        <Link href="/projets/nouveau" className="cul-focus inline-flex items-center min-h-(--cible-tactile) text-[14px] font-semibold text-t-brand underline">
          Tu n&apos;as encore qu&apos;une idée ? Simule ton projet
        </Link>
      </p>
    </PageEspace>
  );
}
