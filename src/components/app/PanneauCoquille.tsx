"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AltArrowLeftIcon, PinIcon } from "@solar-icons/react/linear";
import type { EspaceCoquille } from "./coquilles";

const actifSur = (chemin: string, l: { href: string; exact?: boolean }) => chemin === l.href || (!l.exact && chemin.startsWith(`${l.href}/`));

/** Le panneau latéral des cadres « Moi », « Partenaire » et « Cultiso » : les pages de l'onglet, rien d'autre. */
export function PanneauCoquille({ espace, isPinned, onTogglePin, onNavigate }: { espace: EspaceCoquille; isPinned: boolean; onTogglePin?: () => void; onNavigate?: () => void }) {
  const chemin = usePathname() ?? "";
  const geste = isPinned ? "Réduire le panneau latéral" : "Ancrer le panneau latéral";
  return (
    <div className="flex flex-col h-full bg-surface text-foreground min-w-0">
      <div className="h-(--barre-haute) shrink-0 px-3 border-b border-border flex items-center justify-between gap-2">
        <span className="font-title font-bold text-[14px] text-foreground truncate">{espace.nom}</span>
        {onTogglePin && (
          <button type="button" onClick={onTogglePin} aria-label={geste} title={`${geste} (Ctrl+\\)`} className="cul-focus w-7 h-7 rounded-[7px] text-muted hover:text-foreground hover:bg-sunken flex items-center justify-center transition-colors">
            {isPinned ? <AltArrowLeftIcon className="w-4 h-4" /> : <PinIcon className="w-4 h-4 text-t-brand" />}
          </button>
        )}
      </div>
      <ul className="flex-1 overflow-y-auto list-none m-0 px-2.5 py-3 grid gap-0.5 content-start custom-scrollbar">
        {espace.liens.map((l) => {
          const actif = actifSur(chemin, l);
          return (
            <li key={l.href}>
              <Link href={l.href} onClick={onNavigate} aria-current={actif ? "page" : undefined} className={`cul-focus cul-rail-item flex items-center text-[13px] no-underline ${actif ? "" : "text-muted hover:text-foreground font-medium"}`}>
                <span className="truncate">{l.libelle}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Les mêmes pages en haut de l'écran, sur téléphone et tablette. Le Marché a déjà ses onglets. */
export function OngletsCoquille({ espace }: { espace: EspaceCoquille | undefined }) {
  const chemin = usePathname() ?? "";
  if (!espace || espace.liens.length < 2 || espace.cle === "marche") return null;
  return (
    <nav aria-label={espace.nom} className="lg:hidden bg-surface border-b border-border overflow-x-auto no-scrollbar">
      <ul className="m-0 px-4 py-2 list-none flex items-center gap-1.5 w-max">
        {espace.liens.map((l) => {
          const actif = actifSur(chemin, l);
          return (
            <li key={l.href}>
              <Link href={l.href} aria-current={actif ? "page" : undefined} className={`cul-focus inline-flex items-center min-h-(--cible-min) px-3 rounded-full border text-[13px] no-underline whitespace-nowrap transition-colors ${actif ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold" : "border-transparent bg-sunken/70 text-muted hover:text-foreground font-medium"}`}>
                {l.libelle}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
