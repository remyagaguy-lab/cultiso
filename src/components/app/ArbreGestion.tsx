"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AltArrowRightIcon } from "@solar-icons/react/linear";
import { sitesActuels, activitesActuelles, cyclesActuels, activitesVisibles, type Activite, type Cycle, type Membre, type Site } from "@/lib/demo";

/**
 * Arbre Site > Activité > Cycle de l'espace Gestion (DESIGN-FRONT.md §5.3).
 * Éléments natifs <details> : repliables au clavier et au lecteur d'écran sans état à gérer.
 */
export function ArbreGestion({ membre, onNavigate }: { membre: Membre; onNavigate?: () => void }) {
  const chemin = usePathname() ?? "";
  const visibles = activitesVisibles(membre);
  const sites = sitesActuels();
  const racines = sites.filter((s) => s.parent_id === null);

  const idsActivites = new Set(visibles.map((a) => a.id));
  const cyclesDe = (a: Activite): Cycle[] =>
    cyclesActuels().filter((c) => c.activite_id === a.id && c.statut === "en_cours");

  // Un site est affiché s'il porte, directement ou plus bas, une activité visible.
  const contientVisible = (site: Site): boolean =>
    activitesActuelles().some((a) => a.site_id === site.id && idsActivites.has(a.id)) ||
    sites.filter((s) => s.parent_id === site.id).some(contientVisible);

  const rendreActivite = (a: Activite) => (
    <li key={a.id}>
      <p className="m-0 px-2 py-1 text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">{a.nom}</p>
      <ul className="list-none m-0 p-0 pl-1.5 flex flex-col gap-0.5">
        {cyclesDe(a).map((c) => {
          const href = `/gestion/cycles/${c.id}`;
          const actif = chemin === href || chemin.startsWith(`${href}/`);
          const clos = c.statut === "cloture";
          const taches = c.taches ?? [];
          const restantes = taches.filter((t) => t.etat !== "terminee").length;
          const retards = taches.filter((t) => t.etat !== "terminee" && !t.recurrence && t.debut_jour + t.duree_jours <= 0).length;
          const pointClass = clos
            ? "bg-border"
            : retards > 0
              ? "bg-[var(--cul-feu-rouge-fg)]"
              : "bg-[var(--cul-feu-vert-fg)]";

          return (
            <li key={c.id}>
              <Link
                href={href}
                onClick={onNavigate}
                aria-current={actif ? "page" : undefined}
                className={`cul-focus flex items-center gap-2 min-h-(--cible-min) px-2.5 rounded-[var(--ork-use-radius-control)] border text-[13px] no-underline transition-colors ${
                  actif
                    ? "bg-[var(--ork-use-background-selected)] border-[var(--ork-use-border-selected)]/25 text-[var(--ork-use-text-selected)] font-semibold"
                    : "border-transparent text-muted hover:bg-sunken hover:text-foreground"
                }`}
              >
                <span className={`w-2 h-2 rounded-full shrink-0 ${pointClass}`} aria-hidden="true" />
                <span className="truncate flex-1">{c.nom}</span>
                {clos ? (
                  <span className="text-[11px] font-medium px-1.5 py-0.5 rounded bg-sunken text-muted shrink-0">Clos</span>
                ) : restantes > 0 ? (
                  <span
                    className={`text-[11px] tabular-nums px-1.5 py-0.5 rounded-full shrink-0 ${
                      actif
                        ? "bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)] font-semibold"
                        : retards > 0
                          ? "bg-[var(--cul-feu-rouge-bg)] text-[var(--cul-feu-rouge-fg)] font-semibold"
                          : "bg-sunken text-muted"
                    }`}
                    title={retards > 0 ? `${retards} en retard sur ${restantes} restantes` : `${restantes} tâches restantes`}
                  >
                    {restantes}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
      </ul>
    </li>
  );

  const rendreSite = (site: Site, niveau: number): React.ReactNode => {
    if (!contientVisible(site)) return null;
    const enfants = sites.filter((s) => s.parent_id === site.id);
    const activites = activitesActuelles().filter((a) => a.site_id === site.id && idsActivites.has(a.id));
    return (
      <li key={site.id}>
        <details open className="group">
          <summary className="cul-focus flex items-center gap-1.5 min-h-(--cible-min) px-2 rounded-[var(--ork-use-radius-control)] cursor-pointer list-none text-[13px] font-medium text-foreground hover:bg-sunken [&::-webkit-details-marker]:hidden">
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
