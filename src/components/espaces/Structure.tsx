"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@solar-icons/react/linear";
import "@/components/espaces/dashboard/dashboard.css";

/* ---------- Conteneur de page ---------- */

export function PageEspace({ children, large = false }: { children: React.ReactNode; large?: boolean }) {
  return (
    <div className={`mx-auto w-full ${large ? "max-w-[1440px]" : "max-w-[1160px]"} px-4 sm:px-6 lg:px-7 py-4 sm:py-6 space-y-5`}>
      {children}
    </div>
  );
}

/* ---------- En-tête d'écran : titre compact, statut factuel condensé, action calibrée 32px ---------- */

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
    <header className="flex flex-col @2xl:flex-row @2xl:items-center @2xl:justify-between gap-3 pb-0.5">
      <div className="min-w-0">
        {signature && (
          <p className="m-0 mb-0.5 text-[11.5px] leading-4 font-medium text-[var(--cul-ink-muted)]">{signature}</p>
        )}
        <h1 className="m-0 font-title font-bold text-[var(--cul-ink-display)] text-[20px] leading-7 sm:text-[22px] sm:leading-7 tracking-[-0.02em]">{titre}</h1>
        {etat && <p className="m-0 mt-0.5 text-[12.5px] leading-4.5 text-[var(--cul-ink-muted)]">{etat}</p>}
      </div>
      {action &&
        (action.href ? (
          <Link href={action.href} className="cul-focus cul-btn-primary shrink-0 self-start @2xl:self-auto">
            {action.libelle}
          </Link>
        ) : (
          <button type="button" onClick={action.onClick} className="cul-focus cul-btn-primary shrink-0 self-start @2xl:self-auto">
            {action.libelle}
          </button>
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
      className={`dash-carte p-4 ${className}`}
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
    <div className="flex items-center justify-between gap-3 mb-2.5">
      <h2 id={id} className="m-0 font-title font-semibold text-foreground text-[14.5px] leading-5">
        {titre}
      </h2>
      {lien && (
        <Link
          href={lien.href}
          className="cul-focus text-[12.5px] leading-4 font-semibold text-t-brand no-underline inline-flex items-center gap-1 shrink-0 min-h-7 px-2 -mr-2 rounded-[7px] hover:bg-sunken transition-colors"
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
    <div className="flex flex-col items-center text-center gap-3.5 py-10 px-6 border border-border rounded-[var(--ork-use-radius-card)] bg-surface">
      {icone && <div className="text-t-brand" aria-hidden="true">{icone}</div>}
      <p className="m-0 text-[15px] leading-6 text-foreground max-w-[44ch]">{pourquoi}</p>
      {action.href ? (
        <Link href={action.href} className="cul-focus cul-btn-primary">
          {action.libelle}
        </Link>
      ) : (
        <button type="button" onClick={action.onClick} className="cul-focus cul-btn-primary">
          {action.libelle}
        </button>
      )}
      {exemple && (
        <Link href={exemple.href} className="cul-focus text-[13.5px] font-semibold text-t-brand no-underline hover:underline">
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
      className={`cul-pastille cul-teinte-${teinte} !flex h-auto !rounded-[var(--ork-use-radius-control)] !whitespace-normal !items-start w-full !px-3 !py-2.5 !text-[14px] !leading-5 !font-medium`}
    >
      {children}
    </div>
  );
}
