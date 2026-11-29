"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@solar-icons/react/linear";
import { Button } from "antd";

/* ---------- Conteneur de page ---------- */

export function PageEspace({ children, large = false }: { children: React.ReactNode; large?: boolean }) {
  return (
    <div className={`mx-auto w-full ${large ? "max-w-[1280px]" : "max-w-[1120px]"} px-4 sm:px-6 py-5 sm:py-8 space-y-6`}>
      {children}
    </div>
  );
}

/* ---------- En-tête d'écran : titre, une phrase d'état, une action principale (DESIGN-FRONT.md §5.2) ---------- */

export interface ActionPrincipale {
  libelle: string;
  href?: string;
  onClick?: () => void;
}

export function EnTeteEcran({
  titre,
  etat,
  action,
  signature,
}: {
  titre: string;
  etat?: string;
  action?: ActionPrincipale;
  signature?: string;
}) {
  return (
    <header className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
      <div className="min-w-0">
        {signature && (
          <p className="m-0 mb-1 text-xs font-semibold uppercase tracking-wider text-muted">{signature}</p>
        )}
        <h1 className="m-0 font-title font-bold text-foreground text-[22px] leading-7 sm:text-2xl sm:leading-8">{titre}</h1>
        {etat && <p className="m-0 mt-1 text-[15px] leading-6 text-muted">{etat}</p>}
      </div>
      {action &&
        (action.href ? (
          <Link href={action.href} className="no-underline shrink-0">
            <Button type="primary" size="large" className="w-full sm:w-auto">
              {action.libelle}
            </Button>
          </Link>
        ) : (
          <Button type="primary" size="large" onClick={action.onClick} className="shrink-0 w-full sm:w-auto">
            {action.libelle}
          </Button>
        ))}
    </header>
  );
}

/* ---------- Carte et section ---------- */

export function Carte({
  children,
  className = "",
  as: Tag = "section",
  ...rest
}: {
  children: React.ReactNode;
  className?: string;
  as?: "section" | "div" | "article" | "li";
} & React.HTMLAttributes<HTMLElement>) {
  return (
    <Tag
      className={`bg-surface border border-border rounded-[var(--ork-use-radius-card)] p-4 sm:p-5 ${className}`}
      {...(rest as React.HTMLAttributes<HTMLElement>)}
    >
      {children}
    </Tag>
  );
}

export function TitreSection({
  titre,
  lien,
  id,
}: {
  titre: string;
  lien?: { libelle: string; href: string };
  id?: string;
}) {
  return (
    <div className="flex items-baseline justify-between gap-3 mb-3">
      <h2 id={id} className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">
        {titre}
      </h2>
      {lien && (
        <Link
          href={lien.href}
          className="cul-focus text-[14px] leading-5 font-semibold text-t-brand no-underline inline-flex items-center gap-1 shrink-0 min-h-11"
        >
          {lien.libelle}
          <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      )}
    </div>
  );
}

/* ---------- Widget (DESIGN-FRONT.md §6.1) : titre, contenu, origine, lien vers l'écran source ---------- */

export function Widget({
  titre,
  children,
  origine,
  lien,
  taille = "moyen",
}: {
  titre: string;
  children: React.ReactNode;
  /** Badge d'origine : les widgets sans origine sont refusés (règle « aucun chiffre sans origine »). */
  origine: React.ReactNode;
  lien?: { libelle: string; href: string };
  taille?: "petit" | "moyen" | "grand";
}) {
  const id = React.useId();
  const colonnes = taille === "grand" ? "md:col-span-2 xl:col-span-2" : "";
  return (
    <Carte as="section" className={`flex flex-col gap-3 ${colonnes}`} aria-labelledby={id}>
      <div className="flex items-start justify-between gap-2">
        <h2 id={id} className="m-0 text-[14px] leading-5 font-semibold text-muted">
          {titre}
        </h2>
        {origine}
      </div>
      <div className="flex-1 min-w-0">{children}</div>
      {lien && (
        <Link
          href={lien.href}
          className="cul-focus text-[14px] leading-5 font-semibold text-t-brand no-underline inline-flex items-center gap-1 self-start"
        >
          {lien.libelle}
          <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
        </Link>
      )}
    </Carte>
  );
}

export function ChiffreCle({ valeur, legende }: { valeur: string; legende?: string }) {
  return (
    <div>
      <div className="font-mono-numbers font-bold text-foreground text-[26px] leading-8">{valeur}</div>
      {legende && <div className="text-[14px] leading-5 text-muted mt-0.5">{legende}</div>}
    </div>
  );
}

/* ---------- État vide guidé (DESIGN-FRONT.md §6.6) ---------- */

export function EtatVide({
  pourquoi,
  action,
  exemple,
  icone,
}: {
  pourquoi: string;
  action: ActionPrincipale;
  exemple?: { libelle: string; href: string };
  icone?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col items-center text-center gap-3 py-8 px-4 border border-dashed border-border rounded-[var(--ork-use-radius-card)] bg-sunken/50">
      {icone && <div className="text-t-brand" aria-hidden="true">{icone}</div>}
      <p className="m-0 text-[16px] leading-6 text-foreground max-w-[44ch]">{pourquoi}</p>
      {action.href ? (
        <Link href={action.href} className="no-underline">
          <Button type="primary" size="large">{action.libelle}</Button>
        </Link>
      ) : (
        <Button type="primary" size="large" onClick={action.onClick}>{action.libelle}</Button>
      )}
      {exemple && (
        <Link href={exemple.href} className="cul-focus text-[14px] font-semibold text-t-brand no-underline">
          {exemple.libelle}
        </Link>
      )}
    </div>
  );
}

/* ---------- Barre prévu contre réel ---------- */

export function BarrePrevuReel({
  pct,
  libelle,
  teinte,
}: {
  pct: number;
  libelle: string;
  teinte?: "vert" | "orange" | "rouge";
}) {
  const borne = Math.max(0, Math.min(100, pct));
  const choix = teinte ?? (pct > 100 ? "rouge" : "vert");
  return (
    <div
      role="progressbar"
      aria-label={libelle}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(borne)}
      aria-valuetext={`${Math.round(pct)} % du budget consommé`}
      className={`cul-barre cul-teinte-${choix}`}
      style={{ ["--cul-teinte" as string]: `var(--cul-feu-${choix}-fg)` }}
    >
      <span style={{ width: `${borne}%` }} />
    </div>
  );
}

/* ---------- Bandeaux ---------- */

export function Bandeau({
  ton = "info",
  children,
}: {
  ton?: "info" | "orange" | "rouge";
  children: React.ReactNode;
}) {
  const teinte = ton === "orange" ? "orange" : ton === "rouge" ? "rouge" : "calcule";
  return (
    <div
      role={ton === "info" ? "note" : "alert"}
      className={`cul-pastille cul-teinte-${teinte} !rounded-[var(--ork-use-radius-control)] !whitespace-normal !items-start w-full !px-3 !py-2 !text-[14px] !leading-5 !font-medium`}
    >
      {children}
    </div>
  );
}
