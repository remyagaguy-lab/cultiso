"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightDownIcon, ArrowRightUpIcon, DangerTriangleIcon, CheckCircleIcon } from "@solar-icons/react/linear";
import type { OrigineChiffre } from "@/lib/demo";
import { Origine } from "./Origine";
import "./accueil.css";

export interface DeltaKpi {
  texte: string;
  /** « vigilance » prend l'orange avec pictogramme ; « bon » le vert ; « neutre » reste en gris. */
  ton: "bon" | "vigilance" | "neutre";
  sens?: "haut" | "bas";
}

/**
 * Tuile de chiffre clé : libellé, valeur, variation ou état, visuel de tendance, origine discrète.
 * Toute la tuile mène à l'écran de détail (lien étiré sur le libellé), l'origine reste cliquable au-dessus.
 */
export function KpiTile({
  label,
  valeur,
  suffixe,
  delta,
  visuel,
  tendance,
  origine,
  detailOrigine,
  href,
  className = "",
}: {
  label: string;
  valeur: string;
  suffixe?: string;
  delta?: DeltaKpi;
  /** Petit visuel à droite de la valeur (anneau, points). */
  visuel?: React.ReactNode;
  /** Courbe ou colonnes pleine largeur sous la valeur. */
  tendance?: React.ReactNode;
  origine: OrigineChiffre;
  detailOrigine?: string;
  href: string;
  className?: string;
}) {
  const IconeDelta =
    delta?.ton === "vigilance" ? DangerTriangleIcon : delta?.ton === "bon" ? CheckCircleIcon : delta?.sens === "bas" ? ArrowRightDownIcon : ArrowRightUpIcon;
  const couleurDelta = delta?.ton === "vigilance" ? "var(--cul-feu-orange-fg)" : delta?.ton === "bon" ? "var(--cul-feu-vert-fg)" : "var(--ork-use-text-subtle)";

  return (
    <article className={`acc-tuile acc-entree relative flex flex-col gap-2.5 bg-surface border border-border rounded-[var(--ork-use-radius-card)] p-4 min-w-0 ${className}`}>
      <div className="flex items-start justify-between gap-2 min-h-10 sm:min-h-5">
        <h2 className="m-0 text-[13px] leading-5 font-semibold text-muted min-w-0">
          <Link
            href={href}
            aria-label={`${label} : ${valeur}${suffixe ? ` ${suffixe}` : ""}${delta ? `. ${delta.texte}` : ""}. Voir le détail`}
            className="cul-focus text-muted no-underline after:absolute after:inset-0 after:content-[''] after:rounded-[var(--ork-use-radius-card)]"
          >
            {label}
          </Link>
        </h2>
        <span className="relative z-10 shrink-0">
          <Origine origine={origine} detail={detailOrigine} compact />
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <p className="m-0 whitespace-nowrap font-title font-semibold text-foreground text-[28px] leading-9 tracking-[-0.02em]">
          {valeur}
          {suffixe && <span className="ml-1.5 text-[13px] leading-5 font-medium text-muted tracking-normal">{suffixe}</span>}
        </p>
        {visuel}
      </div>

      {tendance}

      {delta && (
        <p className="m-0 mt-auto inline-flex items-start gap-1 text-[13px] leading-5 font-medium min-w-0" style={{ color: couleurDelta }}>
          <IconeDelta className="w-3.5 h-3.5 shrink-0 mt-[3px]" aria-hidden="true" />
          <span>{delta.texte}</span>
        </p>
      )}
    </article>
  );
}
