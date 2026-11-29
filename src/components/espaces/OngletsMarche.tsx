"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDemo } from "@/components/app/DemoContext";

export const ONGLETS_MARCHE = [
  { href: "/marche/prix", libelle: "Prix", prefixes: ["/marche/prix", "/marches"] },
  { href: "/marche/boutique", libelle: "Ma boutique", prefixes: ["/marche/boutique"] },
  { href: "/marche/annuaire", libelle: "Annuaire", prefixes: ["/marche/annuaire"] },
] as const;

export function ongletActif(chemin: string | null | undefined): string | undefined {
  if (!chemin) return undefined;
  return ONGLETS_MARCHE.find((o) => o.prefixes.some((p) => chemin === p || chemin.startsWith(`${p}/`)))?.href;
}

/**
 * Onglets du Marché. La boutique et l'annuaire n'existent que dans la démo : hors démo, la navigation ne montre pas
 * ce qui ne marche pas encore, et l'écran des prix reste seul.
 */
export function OngletsMarche({ children }: { children: React.ReactNode }) {
  const { estDemo } = useDemo();
  const chemin = usePathname();
  if (!estDemo) return <>{children}</>;
  const actif = ongletActif(chemin);

  return (
    <>
      <nav aria-label="Marché" className="bg-surface border-b border-border">
        <ul className="m-0 p-0 list-none flex gap-1 px-3 sm:px-6 max-w-[1360px] mx-auto overflow-x-auto">
          {ONGLETS_MARCHE.map((o) => {
            const courant = actif === o.href;
            return (
              <li key={o.href}>
                <Link
                  href={o.href}
                  aria-current={courant ? "page" : undefined}
                  className={`cul-focus inline-flex items-center min-h-11 px-3 text-[15px] no-underline whitespace-nowrap border-b-2 ${
                    courant ? "border-[var(--ork-use-background-brand-bold)] text-t-brand font-semibold" : "border-transparent text-muted hover:text-foreground font-medium"
                  }`}
                >
                  {o.libelle}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {actif === "/marche/prix" && chemin !== "/marche/prix/proposer" && (
        <p className="m-0 px-4 sm:px-6 max-w-[1360px] mx-auto pt-2 text-[14px] leading-5 text-muted">
          Tu as relevé un prix différent sur le terrain ?{" "}
          <Link href="/marche/prix/proposer" className="cul-focus inline-flex items-center min-h-11 font-semibold text-t-brand">
            Proposer mon prix
          </Link>
        </p>
      )}
      {children}
    </>
  );
}
