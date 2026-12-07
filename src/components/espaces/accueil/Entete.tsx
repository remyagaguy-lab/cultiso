"use client";

import React from "react";
import Link from "next/link";
import { CalendarMarkIcon, PenNewSquareIcon, StarsIcon } from "@solar-icons/react/linear";
import { dateDuJour, entrepriseActive, type Membre } from "@/lib/demo";
import { useAppWorkspaceOptionnel } from "@/components/app/AppWorkspaceContext";
import { AvatarMembre } from "@/components/espaces/dashboard/Avatar";
import "./accueil.css";
import "@/components/espaces/dashboard/dashboard.css";

function salutation(): string {
  const h = new Date().getHours();
  return h >= 18 || h < 4 ? "Bonsoir" : "Bonjour";
}

/**
 * En-tête de l'Accueil : ligne d'identité sobre, H1 bicolore, phrase système, 1 CTA primaire + 1 secondaire.
 */
export function Entete({ membre, poste, phrase, rapides = false }: { membre: Membre; poste: string; phrase: string; rapides?: boolean }) {
  const prenom = membre.nom.split(" ")[0];
  const brute = dateDuJour(0);
  const date = brute.charAt(0).toUpperCase() + brute.slice(1);
  const espace = useAppWorkspaceOptionnel();
  return (
    <header className="flex flex-col gap-3 @4xl:flex-row @4xl:items-center @4xl:justify-between pb-0.5">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12px] leading-4 font-medium text-[var(--cul-ink-muted)]">
          <span className="inline-flex items-center gap-1.5 font-semibold text-foreground/85">
            <AvatarMembre membreId={membre.id} taille={20} />
            <span>
              {poste} · {entrepriseActive().entreprise.nom}
            </span>
          </span>
          <span aria-hidden="true" className="hidden sm:inline text-border">·</span>
          <span className="inline-flex items-center gap-1">
            <CalendarMarkIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span suppressHydrationWarning>{date}</span>
          </span>
        </div>
        <h1 className="m-0 mt-1.5 font-title font-bold text-[var(--cul-ink-display)] text-[20px] leading-7 sm:text-[22px] sm:leading-7 tracking-[-0.02em]">
          <span suppressHydrationWarning>{salutation()}</span>{" "}
          <span className="text-t-brand">{prenom}</span>
        </h1>
        <p className="m-0 mt-0.5 text-[12.5px] leading-4.5 text-[var(--cul-ink-muted)]">{phrase}</p>
      </div>
      {rapides && (
        <nav aria-label="Actions rapides" className="flex flex-wrap items-center gap-2 shrink-0">
          <Link href="/gestion/journal" className="cul-focus cul-btn-primary">
            <PenNewSquareIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Saisir
          </Link>
          {espace ? (
            <button type="button" onClick={() => espace.toggleCultisia("cultisia")} className="cul-focus cul-btn-ai">
              <StarsIcon className="w-3.5 h-3.5" aria-hidden="true" />
              Cultisia IA
            </button>
          ) : (
            <Link href="/accueil/aujourdhui" className="cul-focus cul-btn-secondary">
              Aujourd&apos;hui
            </Link>
          )}
        </nav>
      )}
    </header>
  );
}
