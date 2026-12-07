"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightUpIcon, LeafIcon, PawIcon, ChefHatIcon, WheelIcon } from "@solar-icons/react/linear";
import "./dashboard.css";

type Icone = React.ComponentType<{ className?: string }>;

/** Icône de métier selon le type d'activité. */
export const ICONE_ACTIVITE: Record<string, Icone> = {
  vegetal: LeafIcon,
  animal: PawIcon,
  transformation: ChefHatIcon,
  services: WheelIcon,
};

/** Teinte sémantique par domaine pour distinguer chaque activité au premier coup d'œil. */
export const TEINTE_ACTIVITE: Record<string, string> = {
  vegetal: "[--dash-teinte:var(--cul-emerald-fg)]",
  animal: "[--dash-teinte:var(--cul-amber-fg)]",
  transformation: "[--dash-teinte:var(--cul-blue-fg)]",
  services: "[--dash-teinte:var(--cul-violet-fg)]",
};

export function PastilleIcone({ icone: I, className = "" }: { icone: Icone; className?: string }) {
  return (
    <span className={`dash-icone ${className}`} aria-hidden="true">
      <I className="w-5 h-5" />
    </span>
  );
}

/**
 * Carte KPI : pastille d'icône, titre et sous-titre, état à droite, contenu libre.
 * Toute la carte mène au détail (lien étiré sur le titre) ; les contrôles internes passent au-dessus (`relative z-10`).
 */
export function CarteKpi({
  icone,
  classeIcone = "",
  titre,
  sousTitre,
  href,
  etat,
  niveauTitre = 3,
  compact = false,
  className = "",
  children,
}: {
  icone: Icone;
  classeIcone?: string;
  titre: string;
  sousTitre?: string;
  href: string;
  etat?: React.ReactNode;
  niveauTitre?: 2 | 3;
  compact?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  const id = React.useId();
  const Titre = niveauTitre === 2 ? "h2" : "h3";
  return (
    <article aria-labelledby={id} className={`dash-carte dash-carte-vive acc-entree relative flex flex-col ${compact ? "gap-2.5 p-3.5" : "gap-3 p-4"} ${className}`}>
      <header className="flex items-start gap-2.5">
        <PastilleIcone icone={icone} className={`${compact ? "!w-8 !h-8 !rounded-[8px]" : "!w-9 !h-9 !rounded-[8px]"} ${classeIcone}`} />
        <div className="min-w-0 flex-1 flex flex-col gap-0.5">
          <div className="flex items-start justify-between gap-2">
            <Titre id={id} className={`m-0 font-title font-semibold text-foreground ${compact ? "text-[14.5px] leading-5" : "text-[15.5px] leading-5"}`}>
              <Link
                href={href}
                className="cul-focus text-foreground no-underline after:absolute after:inset-0 after:content-[''] after:rounded-[inherit]"
              >
                {titre}
              </Link>
            </Titre>
            <ArrowRightUpIcon className="w-4 h-4 mt-0.5 shrink-0 text-[var(--cul-ink-muted)]" aria-hidden="true" />
          </div>
          {sousTitre && <p className="m-0 text-[11.5px] leading-4 text-[var(--cul-ink-muted)] line-clamp-2">{sousTitre}</p>}
        </div>
      </header>
      {etat && <div className="flex items-center">{etat}</div>}
      {children}
    </article>
  );
}

/** Carte héros : surface calme et claire, synthèse lisible, contenu libre. */
export function CarteHero({ titre, action, className = "", children }: { titre: string; action?: React.ReactNode; className?: string; children: React.ReactNode }) {
  const id = React.useId();
  return (
    <section aria-labelledby={id} className={`dash-carte dash-hero acc-entree p-4 flex flex-col gap-3.5 ${className}`}>
      <header className="flex flex-wrap items-center justify-between gap-2.5">
        <h2 id={id} className="m-0 font-title font-semibold text-foreground text-[15px] leading-5">
          {titre}
        </h2>
        {action}
      </header>
      {children}
    </section>
  );
}

/** Carte d'astuce ou d'initiative de Cultisia, en pied de colonne. */
export function CarteAstuce({ icone: I, titre, texte, action, className = "" }: { icone: Icone; titre: string; texte: string; action?: React.ReactNode; className?: string }) {
  const id = React.useId();
  return (
    <aside aria-labelledby={id} className={`dash-carte acc-entree p-4 flex flex-col items-start gap-2.5 ${className}`}>
      <div className="flex items-center gap-2.5">
        <span
          className="inline-flex items-center justify-center w-8 h-8 rounded-[8px] shrink-0 bg-[var(--cul-violet-subtle)] text-[var(--cul-violet-fg)]"
          aria-hidden="true"
        >
          <I className="w-4 h-4" />
        </span>
        <h2 id={id} className="m-0 font-title font-semibold text-foreground text-[14.5px] leading-5">
          {titre}
        </h2>
      </div>
      <p className="m-0 text-[13px] leading-5 text-muted">{texte}</p>
      {action}
    </aside>
  );
}
