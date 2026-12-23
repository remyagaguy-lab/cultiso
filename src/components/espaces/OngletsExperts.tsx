"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AddCircleIcon, UserCheckIcon } from "@solar-icons/react/linear";

export const ONGLETS_EXPERTS = [
  { href: "/cultisia/experts", libelle: "Mes demandes", exact: true, icone: UserCheckIcon },
  { href: "/cultisia/experts/nouvelle", libelle: "Demander un expert", exact: false, icone: AddCircleIcon },
] as const;

export function OngletsExperts({ children }: { children: React.ReactNode }) {
  const chemin = usePathname() ?? "/cultisia/experts";

  return (
    <>
      <div className="lg:hidden bg-surface border-b border-border">
        <div className="max-w-[1280px] mx-auto px-4 flex items-center justify-between gap-2">
          <nav aria-label="Experts" className="min-w-0 flex-1 overflow-x-auto no-scrollbar">
            <ul className="m-0 p-0 pr-5 list-none flex items-center gap-1.5 py-2">
              {ONGLETS_EXPERTS.map((o) => {
                const Icone = o.icone;
                const actif = o.exact ? chemin === o.href : chemin === o.href || chemin.startsWith(`${o.href}/`);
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
        </div>
      </div>
      {children}
    </>
  );
}
