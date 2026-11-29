"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AltArrowRightIcon } from "@solar-icons/react/linear";
import { DEMO, activitesActuelles, cyclesActuels, activitesVisibles, type Activite, type Cycle, type Membre, type Site } from "@/lib/demo";

/**
 * Arbre Site > Activité > Cycle de l'espace Gestion (DESIGN-FRONT.md §5.3).
 * Éléments natifs <details> : repliables au clavier et au lecteur d'écran sans état à gérer.
 */
export function ArbreGestion({ membre, onNavigate }: { membre: Membre; onNavigate?: () => void }) {
  const chemin = usePathname() ?? "";
  const visibles = activitesVisibles(membre);
  const racines = DEMO.sites.filter((s) => s.parent_id === null);

  const idsActivites = new Set(visibles.map((a) => a.id));
  const cyclesDe = (a: Activite): Cycle[] =>
    cyclesActuels().filter((c) => c.activite_id === a.id && c.statut === "en_cours");

  // Un site est affiché s'il porte, directement ou plus bas, une activité visible.
  const contientVisible = (site: Site): boolean =>
    activitesActuelles().some((a) => a.site_id === site.id && idsActivites.has(a.id)) ||
    DEMO.sites.filter((s) => s.parent_id === site.id).some(contientVisible);

  const rendreActivite = (a: Activite) => (
    <li key={a.id}>
      <p className="m-0 px-2 py-1 text-[13px] font-semibold text-foreground">{a.nom}</p>
      <ul className="list-none m-0 p-0 pl-2">
        {cyclesDe(a).map((c) => {
          const href = `/gestion/cycles/${c.id}`;
          const actif = chemin === href || chemin.startsWith(`${href}/`);
          return (
            <li key={c.id}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={actif ? "page" : undefined}
                className={`cul-focus flex items-center min-h-9 px-2 rounded-[var(--ork-use-radius-control)] text-[13px] no-underline ${
                  actif ? "bg-selected text-t-brand font-semibold" : "text-muted hover:bg-sunken hover:text-foreground"
                }`}
              >
                <span className="truncate">{c.nom}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </li>
  );

  const rendreSite = (site: Site, niveau: number): React.ReactNode => {
    if (!contientVisible(site)) return null;
    const enfants = DEMO.sites.filter((s) => s.parent_id === site.id);
    const activites = activitesActuelles().filter((a) => a.site_id === site.id && idsActivites.has(a.id));
    return (
      <li key={site.id}>
        <details open className="group">
          <summary className="cul-focus flex items-center gap-1.5 min-h-9 px-2 rounded-[var(--ork-use-radius-control)] cursor-pointer list-none text-[13px] font-medium text-foreground hover:bg-sunken [&::-webkit-details-marker]:hidden">
            <AltArrowRightIcon className="w-3 h-3 text-muted shrink-0 transition-transform group-open:rotate-90" aria-hidden="true" />
            <span className="truncate">{site.nom.replace(/ \(siège\)$/, "")}</span>
          </summary>
          <ul className="list-none m-0 p-0 pl-3 border-l border-border ml-3">
            {activites.map(rendreActivite)}
            {enfants.map((s) => rendreSite(s, niveau + 1))}
          </ul>
        </details>
      </li>
    );
  };

  return (
    <nav aria-label="Sites, activités et cycles">
      <ul className="list-none m-0 p-0">{racines.map((r) => rendreSite(r, 0))}</ul>
    </nav>
  );
}
