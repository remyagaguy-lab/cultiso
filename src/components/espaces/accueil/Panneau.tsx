"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@solar-icons/react/linear";
import "./accueil.css";
import "@/components/espaces/dashboard/dashboard.css";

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
    <section aria-labelledby={id} className={`dash-carte acc-entree flex flex-col ${className}`}>
      <header className="flex items-start justify-between gap-2.5 px-4 pt-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h2 id={id} className="m-0 font-title font-semibold text-foreground text-[14.5px] leading-5">
              {titre}
            </h2>
            {origine}
          </div>
          {note && <p className="m-0 mt-0.5 text-[11.5px] leading-4 text-[var(--cul-ink-muted)]">{note}</p>}
        </div>
        {lien && (
          <Link
            href={lien.href}
            aria-label={`${lien.libelle} : ${titre}`}
            className="cul-focus shrink-0 -mr-1.5 -mt-0.5 min-h-7 px-2 inline-flex items-center gap-1 text-[12px] font-semibold text-t-brand no-underline rounded-[7px] hover:bg-sunken transition-colors"
          >
            {lien.libelle}
            <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        )}
      </header>
      <div className={`flex-1 min-w-0 px-4 pt-3 pb-4 ${corpsClassName}`}>{children}</div>
    </section>
  );
}

export function Vide({ texte }: { texte: string }) {
  return <p className="m-0 py-6 text-center text-[14px] leading-5 text-muted">{texte}</p>;
}
