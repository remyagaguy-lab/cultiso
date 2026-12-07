"use client";

import React, { useEffect, useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BoltIcon, CloseIcon, MaximizeSquare2Icon } from "@solar-icons/react/linear";
import { StarsIcon as StarsBoldDuotoneIcon } from "@solar-icons/react/bold-duotone";
import { SharedChat } from "@/components/cultisia/SharedChat";
import { activite, activitesActuelles, cycle, entrepriseActive, tacheParId, type EntrepriseDemo } from "@/lib/demo";
import { useAppWorkspace } from "./AppWorkspaceContext";
import { useDemo } from "./DemoContext";

interface ContexteEcran {
  label: string;
  greeting: string;
  subtitle: string;
  suggestions: string[];
}

function resoudreContexte(pathname: string | null, entCourante: EntrepriseDemo): ContexteEcran {
  const nomEnt = entCourante.entreprise.nom;
  const acts = activitesActuelles();
  const filierePrincipale = acts[0]?.nom;
  const premiereFiliere = filierePrincipale ? `« ${filierePrincipale} »` : "ton activité";

  if (!pathname) {
    return {
      label: nomEnt,
      greeting: `Prête sur ${nomEnt}`,
      subtitle: "Expertise agricole, agroalimentaire & actions Cultiso",
      suggestions: [
        `Fais le point sur les priorités et risques de ${premiereFiliere}`,
        "Quelles optimisations techniques ou agrobusiness recommandes-tu ?",
        "Prépare une saisie ou résume mes tâches à faire aujourd'hui",
      ],
    };
  }

  const matchCycle = pathname.match(/^\/gestion\/cycles\/([^/]+)/);
  if (matchCycle) {
    const c = cycle(matchCycle[1]);
    const act = c ? activite(c.activite_id) : null;
    const label = c ? (act ? `${act.nom} · ${c.nom}` : c.nom) : "Cycle de gestion";
    const sujet = act?.nom ?? c?.nom ?? "ce cycle";
    return {
      label,
      greeting: `Expertise & pilotage : ${label}`,
      subtitle: "Agronomie, conduite d'élevage, transformation & budget",
      suggestions: [
        `Quelles bonnes pratiques techniques appliquer maintenant sur ${sujet} ?`,
        `Analyse les charges prévues vs réelles sur ${c?.nom ?? "ce cycle"}`,
        "Quels risques sanitaires, climatiques ou d'intrants anticiper ?",
        "Prépare une saisie de dépense ou note technique au Journal",
      ],
    };
  }

  const matchTache = pathname.match(/^\/gestion\/taches\/([^/]+)/);
  if (matchTache) {
    const trouve = tacheParId(matchTache[1]);
    const titre = trouve?.tache.titre ?? "Fiche tâche";
    return {
      label: titre,
      greeting: titre,
      subtitle: "Méthode de terrain, intrants accessibles & traçabilité",
      suggestions: [
        "Explique pas à pas comment bien réaliser cette intervention sur le terrain",
        "Quels intrants, dosages de référence ou alternatives agroécologiques prévoir ?",
        "Enregistre une dépense liée à cette tâche dans le Journal",
      ],
    };
  }

  const matchProjet = pathname.match(/^\/projets\/([^/]+)/);
  if (matchProjet && matchProjet[1] !== "nouveau") {
    const plan = entCourante.plans.find((p) => p.id === matchProjet[1]);
    return {
      label: plan?.nom ?? "Projet agricole",
      greeting: plan?.nom ?? "Analyse de projet",
      subtitle: "Agroéconomie, dimensionnement, BFR & rentabilité",
      suggestions: [
        "Quelles hypothèses de prix ou de rendement sont les plus sensibles ?",
        "Quel fonds de roulement sécuriser avant de démarrer ce cycle ?",
        "Compare ce projet avec mes activités déjà en cours",
      ],
    };
  }

  if (pathname.startsWith("/gestion/finances") || pathname.includes("/budget")) {
    return {
      label: `${nomEnt} · Finances`,
      greeting: `Trésorerie & marges · ${nomEnt}`,
      subtitle: "Agroéconomie, cash-flow, coûts de revient & crédit",
      suggestions: [
        "Comment évolue ma trésorerie disponible et mon besoin d'ici la récolte ?",
        "Où réduire les coûts de production sans pénaliser le rendement ?",
        "Prépare une écriture comptable ou dépense dans le Journal",
      ],
    };
  }

  if (pathname.startsWith("/gestion/ressources")) {
    return {
      label: `${nomEnt} · Ressources`,
      greeting: "Stocks, intrants & cheptel",
      subtitle: "Rations animales, intrants agricoles & approvisionnements",
      suggestions: [
        "Quels intrants ou aliments commander en priorité avant rupture ?",
        "Calcule les besoins de ration ou d'engrais pour les cycles actifs",
        "Quel calendrier sanitaire ou entretien matériel prévoir ?",
      ],
    };
  }

  if (pathname.startsWith("/gestion/journal") || pathname.startsWith("/gestion")) {
    return {
      label: `${nomEnt} · Gestion`,
      greeting: `Copilote gestion · ${nomEnt}`,
      subtitle: "Enregistrement assisté, suivi technique & pilotage terrain",
      suggestions: [
        "Prépare une dépense ou recette (ex : 2 sacs d'aliment à 18 500 FCFA)",
        `Quels points techniques surveiller cette semaine sur ${premiereFiliere} ?`,
        "Résume les tâches en retard et les mouvements récents",
      ],
    };
  }

  if (pathname.startsWith("/explorer") || pathname.startsWith("/projets") || pathname.startsWith("/cultiplan")) {
    return {
      label: "Projets & filières",
      greeting: "Conception de projets agricoles",
      subtitle: "Cultures maraîchères, élevage, transformation & étude économique",
      suggestions: [
        "Compare deux filières rentables adaptées au climat et marché togolais",
        "Quels équipements et procédés prévoir pour transformer en jus, farine ou gari ?",
        "Quel capital de départ faut-il pour lancer 500 poulets de chair ou 0,5 ha de tomate ?",
      ],
    };
  }

  if (pathname.startsWith("/marche")) {
    return {
      label: "Marché & commercialisation",
      greeting: "Prix, marges & débouchés",
      subtitle: "Cours locaux FCFA, positionnement prix & vente B2B/boutique",
      suggestions: [
        "Mes prix sont-ils compétitifs face aux cours du marché local ?",
        "Quel conditionnement ou conservation améliore ma marge nette ?",
        "Aide-moi à fixer le bon prix plancher de vente selon mes coûts",
      ],
    };
  }

  if (pathname.startsWith("/experts")) {
    return {
      label: "Experts Cultiso",
      greeting: "Préparer un diagnostic expert",
      subtitle: "Agronomie, médecine vétérinaire, qualité agroalimentaire",
      suggestions: [
        "Synthétise mon problème technique pour l'agronome ou le vétérinaire",
        "Quelles mesures ou observations terrain joindre avant consultation ?",
        "Quels signaux d'alerte justifient une intervention rapide ?",
      ],
    };
  }

  return {
    label: `${nomEnt} · Accueil`,
    greeting: `Comment puis-je t'aider sur ${nomEnt} ?`,
    subtitle: "Expert production végétale, animale, agroalimentaire & agent Cultiso",
    suggestions: [
      `Fais le point sur les priorités à faire et les risques sur ${premiereFiliere}`,
      "Pose une question technique (maladie, fertilisation, alimentation ou transformation)",
      "Prépare une saisie ou analyse la rentabilité d'un cycle",
    ],
  };
}

/**
 * Copilote latéral Cultisia accessible depuis n'importe quelle vue (modèle ClickUp Brain).
 * S'adapte au contexte (entreprise, espace, cycle) et s'ajuste proprement quand la barre latérale 2 est ouverte.
 */
export function CultisiaSidePanel({ barreEpinglee = false }: { barreEpinglee?: boolean }) {
  const pathname = usePathname();
  const { isCultisiaOpen, closeCultisia, cultisiaContext, tokensBalance } = useAppWorkspace();
  const { estExploitationPrete, entrepriseCourante } = useDemo();
  const creditsAffiches = estExploitationPrete
    ? entrepriseActive().compte.credits_cultisia.solde
    : tokensBalance;

  const contexte = useMemo(() => resoudreContexte(pathname, entrepriseCourante), [pathname, entrepriseCourante]);

  useEffect(() => {
    if (!isCultisiaOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        closeCultisia();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCultisiaOpen, closeCultisia]);

  if (!isCultisiaOpen) return null;

  return (
    <aside
      aria-label="Assistant Cultisia"
      className={`fixed inset-y-0 right-0 z-40 w-full sm:w-[360px] h-full bg-surface border-l border-border flex flex-col shrink-0 shadow-overlay ${
        barreEpinglee
          ? "xl:static xl:z-auto xl:w-[336px] 2xl:w-[384px] xl:shadow-none"
          : "lg:static lg:z-auto lg:w-[348px] xl:w-[376px] lg:shadow-none"
      }`}
    >
      <div className="min-h-[52px] shrink-0 px-3.5 py-2 border-b border-border bg-sunken/70 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="ork-avatar ork-avatar--ai w-8 h-8 flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <StarsBoldDuotoneIcon className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <div className="text-[13px] font-title font-bold text-foreground flex items-center gap-1.5 truncate">
              <span className="truncate">Cultisia</span>
              <span className="ork-avatar-ai-label shrink-0">IA</span>
            </div>
            <div className="text-[11px] text-muted truncate" title={contexte.label}>
              Contexte : <span className="text-foreground font-medium">{contexte.label}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          <Link
            href="/compte?onglet=abonnement"
            onClick={closeCultisia}
            title="Voir mon solde de crédits Cultisia"
            className="inline-flex items-center gap-1 px-2 h-7 rounded-full bg-[var(--ork-use-background-brand-subtle)] border border-[var(--ork-use-border-selected)] text-[11px] font-semibold text-t-brand no-underline hover:bg-selected transition-colors tabular-nums"
          >
            <BoltIcon className="w-3 h-3 text-t-action shrink-0" aria-hidden="true" />
            {creditsAffiches.toLocaleString("fr-FR")}
          </Link>
          <Link
            href="/cultisia"
            onClick={closeCultisia}
            title="Ouvrir en plein écran"
            aria-label="Ouvrir Cultisia en plein écran"
            className="p-1.5 rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-surface transition-colors"
          >
            <MaximizeSquare2Icon className="w-4 h-4" />
          </Link>
          <button
            type="button"
            onClick={closeCultisia}
            aria-label="Fermer le panneau Cultisia"
            className="p-1.5 rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-surface transition-colors"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-hidden">
        <SharedChat
          key={cultisiaContext}
          toolContext={cultisiaContext}
          title="Cultisia"
          subtitle={contexte.subtitle}
          contextualGreeting={contexte.greeting}
          isEmbedded={true}
          hideSidebar={true}
          headingLevel="h2"
          contextualSuggestions={contexte.suggestions}
        />
      </div>
    </aside>
  );
}
