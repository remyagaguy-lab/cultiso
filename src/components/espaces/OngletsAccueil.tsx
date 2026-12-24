"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BellIcon,
  ChartSquareIcon,
  CheckCircleIcon,
  Home2Icon,
  UsersGroupTwoRoundedIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { useRubriques } from "@/components/ui/Rubriques";
import { alertesPour } from "@/lib/demo";

export const ONGLETS_ACCUEIL = [
  { href: "/accueil", libelle: "Vue d'ensemble", exact: true, icone: Home2Icon },
  { href: "/accueil/aujourdhui", libelle: "À faire", exact: false, icone: CheckCircleIcon },
  { href: "/accueil/point", libelle: "Le point avec toi", exact: false, icone: ChartSquareIcon },
  { href: "/accueil/alertes", libelle: "Alertes", exact: false, icone: BellIcon },
  { href: "/accueil/liens", libelle: "Mes partages", exact: false, icone: UsersGroupTwoRoundedIcon },
] as const;

export function OngletsAccueil({ children }: { children: React.ReactNode }) {
  const { estDemo, estExploitationPrete, membreActif } = useDemo();
  const chemin = usePathname() ?? "/accueil";
  const ouvert = useRubriques();

  if (!estExploitationPrete) return <>{children}</>;

  const nbAlertesImportantes = alertesPour(membreActif).filter((a) => a.niveau === "important").length;

  return (
    <>
      <div className="lg:hidden bg-surface border-b border-border">
        <div className="max-w-[1280px] mx-auto px-4 flex items-center justify-between gap-2">
          <nav aria-label="Accueil" className="min-w-0 flex-1 overflow-x-auto no-scrollbar">
            <ul className="m-0 p-0 pr-5 list-none flex items-center gap-1.5 py-2">
              {ONGLETS_ACCUEIL.filter((o) => ouvert(o.href) && !(estDemo && o.href === "/accueil/liens")).map((o) => {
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
                      {o.href === "/accueil/alertes" && nbAlertesImportantes > 0 && (
                        <span className="ml-0.5 inline-flex items-center justify-center min-w-[18px] h-[18px] px-1 rounded-full bg-danger text-on-danger text-[10.5px] font-bold tabular-nums">
                          {nbAlertesImportantes}
                        </span>
                      )}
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
