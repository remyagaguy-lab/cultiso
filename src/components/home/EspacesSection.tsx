import React from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  BoxIcon,
  CalculatorIcon,
  ChecklistMinimalisticIcon,
  GraphUpIcon,
  HomeSmileIcon,
  ShieldCheckIcon,
  Shop2Icon,
  StarsIcon,
} from "@solar-icons/react/linear";

const PILIERS_BENTO = [
  {
    eyebrow: "ESPACE 01 · ACCUEIL",
    titre: "Décisions du jour",
    description:
      "Votre tour de contrôle : actions prioritaires « Aujourd'hui », alertes critiques et suivi rapide.",
    href: "/accueil",
    cta: "Ouvrir mon espace",
    teinte: "bg-[var(--cul-pill-active-bg)]/60",
    icone: "accueil",
  },
  {
    eyebrow: "ESPACE 02 · CULTIPLAN",
    titre: "Simulation & Financement",
    description:
      "Modèles par filière pré-remplis, 3 scénarios en FCFA, BFR et dossier bancable SYSCOHADA.",
    href: "/cultiplan",
    cta: "Simuler",
    teinte: "bg-[var(--ork-use-background-action-subtle)]/55",
    icone: "projets",
  },
  {
    eyebrow: "ESPACE 03 · CULTIMA",
    titre: "Gestion & Terrain",
    description:
      "Cycles, tâches, journal dépenses/recettes, plan contre réel, équipe, parcelles et météo.",
    href: "/gestion",
    cta: "Découvrir",
    teinte: "bg-surface",
    icone: "gestion",
  },
  {
    eyebrow: "ESPACE 04 · MARCHÉ",
    titre: "Cours des prix & Ventes",
    description:
      "Observatoire des prix locaux, Place du Marché UEMOA, vitrines vendeurs et suivi livraison.",
    href: "/place-du-marche",
    cta: "Explorer",
    teinte: "bg-surface",
    icone: "marche",
  },
] as const;

const CAPACITES_GRILLE = [
  { label: "Cultisia IA (5 rôles)", href: "/cultisia", icone: "ai" },
  { label: "Experts Cultiso", href: "/experts", icone: "experts" },
  { label: "Cours des prix live", href: "/cours-des-prix", icone: "prix" },
  { label: "Stockage Cultistock", href: "/stockage", icone: "stock" },
] as const;

function IconeBento({ id }: { id: string }) {
  const cls = "w-5 h-5 text-t-brand";
  switch (id) {
    case "accueil":
      return <HomeSmileIcon className={cls} />;
    case "projets":
      return <CalculatorIcon className={cls} />;
    case "gestion":
      return <ChecklistMinimalisticIcon className={cls} />;
    case "marche":
      return <Shop2Icon className={cls} />;
    case "ai":
      return <StarsIcon className="w-4 h-4 text-t-action" />;
    case "experts":
      return <ShieldCheckIcon className="w-4 h-4 text-t-brand" />;
    case "prix":
      return <GraphUpIcon className="w-4 h-4 text-t-brand" />;
    default:
      return <BoxIcon className="w-4 h-4 text-t-brand" />;
  }
}

export function EspacesSection() {
  return (
    <section className="w-full bg-background px-4 sm:px-6 py-16 lg:py-20 border-t border-border">
      <div className="max-w-[1200px] mx-auto space-y-10">
        <div className="text-center max-w-[780px] mx-auto space-y-3">
          <div className="text-[11.5px] font-bold uppercase tracking-[0.12em] text-t-brand font-mono-numbers">
            UNE SEULE PLATEFORME · ZÉRO RESSAISIE
          </div>
          <h2 className="text-[clamp(26px,3.6vw,40px)] font-title font-bold text-foreground tracking-[-0.02em] leading-[1.15] m-0">
            Tous vos outils agricoles{" "}
            <span className="text-muted font-semibold">connectés dans un même logiciel.</span>
          </h2>
          <p className="text-[15.5px] text-muted leading-relaxed m-0">
            Structure unifiée <strong className="text-foreground">Entreprise &gt; Site &gt; Activité &gt; Cycle &gt; Tâche</strong> : vos hypothèses de projet alimentent directement votre pilotage quotidien et vos ventes.
          </p>
        </div>

        {/* Matrice architecturale 1px inspirée ClickUp */}
        <div className="rounded-2xl border border-border bg-surface overflow-hidden">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-border">
            {PILIERS_BENTO.map((pilier) => (
              <Link
                key={pilier.eyebrow}
                href={pilier.href}
                className={`group p-6 flex flex-col justify-between gap-5 ${pilier.teinte} hover:bg-sunken/70 transition-colors no-underline`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-muted font-mono-numbers">
                      {pilier.eyebrow}
                    </span>
                    <div className="w-9 h-9 rounded-xl bg-surface border border-border flex items-center justify-center shrink-0">
                      <IconeBento id={pilier.icone} />
                    </div>
                  </div>
                  <h3 className="font-title font-bold text-[18px] text-foreground m-0 group-hover:text-t-brand transition-colors">
                    {pilier.titre}
                  </h3>
                  <p className="text-[13.5px] text-muted leading-relaxed m-0">
                    {pilier.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-t-brand">
                  <span>{pilier.cta}</span>
                  <ArrowRightIcon className="w-3.5 h-3.5 group-hover:translate-x-1 transition-transform" />
                </span>
              </Link>
            ))}
          </div>

          {/* Barre inférieure 1px des couches transversales */}
          <div className="border-t border-border grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-border bg-background/60">
            {CAPACITES_GRILLE.map((cap) => (
              <Link
                key={cap.label}
                href={cap.href}
                className="px-5 py-3.5 flex items-center justify-between gap-2 text-[13px] font-semibold text-foreground hover:bg-sunken hover:text-t-brand transition-colors no-underline"
              >
                <span className="inline-flex items-center gap-2 min-w-0 truncate">
                  <IconeBento id={cap.icone} />
                  <span className="truncate">{cap.label}</span>
                </span>
                <ArrowRightIcon className="w-3.5 h-3.5 text-muted shrink-0" />
              </Link>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
