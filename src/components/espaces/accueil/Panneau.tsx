"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@solar-icons/react/linear";
import "./accueil.css";

export interface LienPanneau {
  libelle: string;
  href: string;
}

/** Cadre commun des blocs du tableau de bord : titre court, origine discrète, contenu, un seul lien de détail. */
export function Panneau({
  titre,
  note,
  origine,
  lien,
  className = "",
  children,
  corpsClassName = "",
}: {
  titre: string;
  /** Précision très courte sous le titre (période, unité). */
  note?: string;
  origine?: React.ReactNode;
  lien?: LienPanneau;
  className?: string;
  corpsClassName?: string;
  children: React.ReactNode;
}) {
  const id = React.useId();
  return (
    <section aria-labelledby={id} className={`acc-entree flex flex-col bg-surface border border-border rounded-[var(--ork-use-radius-card)] min-w-0 ${className}`}>
      <header className="flex items-start justify-between gap-3 px-4 sm:px-5 pt-4 sm:pt-5">
        <div className="min-w-0">
          <h2 id={id} className="m-0 font-title font-semibold text-foreground text-[15px] leading-6">
            {titre}
          </h2>
          {note && <p className="m-0 text-[13px] leading-5 text-muted">{note}</p>}
        </div>
        {lien && (
          <Link
            href={lien.href}
            aria-label={`${lien.libelle} : ${titre}`}
            className="cul-focus shrink-0 -mr-2 -mt-1 min-h-11 px-2 inline-flex items-center gap-1 text-[13px] font-semibold text-t-brand no-underline rounded-[var(--ork-use-radius-control)] hover:bg-sunken"
          >
            {lien.libelle}
            <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        )}
      </header>
      <div className={`flex-1 min-w-0 px-4 sm:px-5 pt-3 ${origine ? "pb-3" : "pb-4 sm:pb-5"} ${corpsClassName}`}>{children}</div>
      {origine && <footer className="px-4 sm:px-5 pb-4 pt-0 flex items-center">{origine}</footer>}
    </section>
  );
}

export function Vide({ texte }: { texte: string }) {
  return <p className="m-0 py-6 text-center text-[14px] leading-5 text-muted">{texte}</p>;
}
