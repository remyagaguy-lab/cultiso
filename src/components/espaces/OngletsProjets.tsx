"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Chart2Icon, LeafIcon, MagnifierIcon } from "@solar-icons/react/linear";

export const ONGLETS_PROJETS = [
  { href: "/projets", libelle: "Mes projets", icone: Chart2Icon },
  { href: "/projets/explorer", libelle: "Explorer les filières", icone: MagnifierIcon },
  { href: "/projets/explorer/semences", libelle: "Semences et engrais", icone: LeafIcon },
] as const;

export function OngletsProjets({ children }: { children?: React.ReactNode }) {
  const chemin = usePathname() ?? "/projets";

  const estActif = (href: string) => {
    if (href === "/projets/explorer/semences") return chemin.startsWith("/projets/explorer/semences");
    if (href === "/projets/explorer") return chemin.startsWith("/projets/explorer") && !chemin.startsWith("/projets/explorer/semences");
    return chemin === "/projets" || (chemin.startsWith("/projets/") && !chemin.startsWith("/projets/nouveau") && !chemin.startsWith("/projets/explorer"));
  };

  return (
    <>
      <div className="lg:hidden bg-surface border-b border-border">
        <div className="max-w-[1280px] mx-auto px-4 flex items-center justify-between gap-2">
          <nav aria-label="Projets" className="min-w-0 flex-1 overflow-x-auto no-scrollbar">
            <ul className="m-0 p-0 pr-5 list-none flex items-center gap-1.5 py-2">
              {ONGLETS_PROJETS.map((o) => {
                const Icone = o.icone;
                const actif = estActif(o.href);
                return (
                  <li key={o.href} className="shrink-0">
                    <Link
                      href={o.href}
                      aria-current={actif ? "page" : undefined}
                      className={`cul-focus relative shrink-0 inline-flex items-center gap-1.5 min-h-(--cible-min) px-2.5 rounded-full border text-[13px] no-underline whitespace-nowrap transition-colors ${
                        actif
                          ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                          : "border-transparent bg-sunken/70 text-muted hover:text-foreground hover:bg-sunken font-medium"
                      }`}
                    >
                      <Icone
                        className={`w-3.5 h-3.5 shrink-0 ${actif ? "text-[var(--cul-pill-active-fg)]" : "text-muted"}`}
                        aria-hidden={true}
                      />
                      <span>{o.libelle}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {chemin !== "/projets/nouveau" && (
            <Link
              href="/projets/nouveau"
              className="cul-focus shrink-0 h-8 min-h-8 px-2.5 rounded-[8px] border border-border bg-surface hover:bg-sunken text-[12.5px] font-semibold text-t-brand no-underline inline-flex items-center"
            >
              + Simuler
            </Link>
          )}
        </div>
      </div>
      {children}
    </>
  );
}
