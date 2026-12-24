"use client";

import React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Book2Icon,
  BoxIcon,
  ChartSquareIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  LayersMinimalisticIcon,
  MapPointIcon,
  SettingsIcon,
  UserCheckIcon,
  UsersGroupTwoRoundedIcon,
  WalletMoneyIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { useRubriques } from "@/components/ui/Rubriques";
import { activite, activitesVisibles, cyclesActuels, cyclesEnCours, type Membre } from "@/lib/demo";

interface OngletGestion {
  cle: string;
  href: string;
  libelle: string;
  exact?: boolean;
  icone: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  si?: (m: Membre) => boolean;
}

const dirige = (m: Membre) => m.role === "proprietaire" || m.role === "gerant";

/** Des écrans qui relient de vrais comptes : rien à montrer dans la démonstration. */
const RESEAU = ["missions", "cooperative", "conservation"];

const ONGLETS_GESTION: OngletGestion[] = [
  { cle: "apercu", href: "/gestion", libelle: "Vue d'ensemble", exact: true, icone: LayersMinimalisticIcon },
  { cle: "taches", href: "/gestion/taches", libelle: "Tâches", icone: CheckCircleIcon },
  { cle: "cycles", href: "/gestion/cycles", libelle: "Cycles", icone: ClipboardListIcon },
  { cle: "journal", href: "/gestion/journal", libelle: "Journal", icone: Book2Icon },
  { cle: "ressources", href: "/gestion/ressources", libelle: "Ressources", icone: BoxIcon },
  { cle: "equipe", href: "/gestion/equipe", libelle: "Équipe", icone: UsersGroupTwoRoundedIcon },
  {
    cle: "finances",
    href: "/gestion/finances",
    libelle: "Finances",
    icone: WalletMoneyIcon,
    si: (m) => m.finances !== "aucun",
  },
  { cle: "terrain", href: "/gestion/terrain", libelle: "Terrain", icone: MapPointIcon },
  {
    cle: "activites",
    href: "/gestion/activites",
    libelle: "Activités & sites",
    icone: ChartSquareIcon,
    si: (m) => m.role !== "ouvrier",
  },
  { cle: "missions", href: "/gestion/missions", libelle: "Travail saisonnier", icone: UserCheckIcon, si: dirige },
  { cle: "cooperative", href: "/gestion/cooperative", libelle: "Coopérative", icone: UsersGroupTwoRoundedIcon, si: dirige },
  { cle: "conservation", href: "/gestion/conservation", libelle: "Conservation", icone: BoxIcon, si: dirige },
  {
    cle: "parametres",
    href: "/gestion/parametres",
    libelle: "Paramètres",
    icone: SettingsIcon,
    si: dirige,
  },
];

export function OngletsGestion() {
  const { estDemo, estExploitationPrete, membreActif, optionsEntreprise } = useDemo();
  const chemin = usePathname() ?? "/gestion";
  const router = useRouter();
  const ouvert = useRubriques();

  if (!estExploitationPrete) return null;

  const visiblesIds = new Set(activitesVisibles(membreActif).map((a) => a.id));
  const premiersCycles = cyclesEnCours().filter((c) => visiblesIds.has(c.activite_id));
  const tousCyclesVisibles = cyclesActuels().filter((c) => visiblesIds.has(c.activite_id));
  const premierCycleHref = premiersCycles[0] ? `/gestion/cycles/${premiersCycles[0].id}` : "/gestion";
  const matchCycle = chemin.match(/^\/gestion\/cycles\/([^/]+)/);
  const cycleActifId = matchCycle?.[1] ?? "";

  const actifs = ONGLETS_GESTION.filter((o) => {
    if (o.si && !o.si(membreActif)) return false;
    if (!ouvert(o.href) || (estDemo && RESEAU.includes(o.cle))) return false;
    if (o.cle === "terrain" && !optionsEntreprise.modules.terrainMeteo) return false;
    if (o.cle === "equipe" && !optionsEntreprise.modules.equipeTemps) return false;
    if (o.cle === "finances" && !optionsEntreprise.modules.financesDetaillees) return false;
    return true;
  });

  const estActif = (o: OngletGestion) => {
    if (o.exact) return chemin === o.href;
    if (o.cle === "cycles") return chemin.startsWith("/gestion/cycles");
    return chemin === o.href || chemin.startsWith(`${o.href}/`);
  };

  return (
    <div className="lg:hidden border-b border-border bg-surface">
      <div className="max-w-[1280px] mx-auto px-4 flex items-center justify-between gap-3">
        <nav
          aria-label="Modules de l'espace Gestion"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-2 pr-4 min-w-0 flex-1"
        >
          {actifs.map((o) => {
            const Icone = o.icone;
            const actif = estActif(o);
            const cible = o.cle === "cycles" ? premierCycleHref : o.href;
            return (
              <Link
                key={o.cle}
                href={cible}
                aria-current={actif ? "page" : undefined}
                className={`cul-focus relative shrink-0 inline-flex items-center gap-1.5 min-h-(--cible-min) px-2.5 rounded-full border text-[13px] whitespace-nowrap no-underline transition-colors ${
                  actif
                    ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                    : "border-transparent bg-sunken/70 text-muted font-medium hover:text-foreground hover:bg-sunken"
                }`}
              >
                <Icone
                  className={`w-3.5 h-3.5 shrink-0 ${actif ? "text-[var(--cul-pill-active-fg)]" : "text-muted"}`}
                  aria-hidden
                />
                <span>{o.libelle}</span>
              </Link>
            );
          })}
        </nav>

        {/* Sélecteur rapide de cycle sur tablette (768–1023 px où l'arbre est replié) */}
        {tousCyclesVisibles.length > 0 && (
          <div className="hidden md:flex lg:hidden items-center shrink-0">
            <select
              aria-label="Changer de cycle"
              value={cycleActifId}
              onChange={(e) => {
                if (e.target.value) router.push(`/gestion/cycles/${e.target.value}`);
              }}
              className="cul-focus min-h-8 h-8 max-w-[190px] px-2.5 rounded-[8px] border border-border bg-surface text-[12.5px] font-medium text-foreground"
            >
              <option value="">Aller à un cycle…</option>
              {tousCyclesVisibles.map((c) => (
                <option key={c.id} value={c.id}>
                  {activite(c.activite_id)?.nom} · {c.nom}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>
    </div>
  );
}
