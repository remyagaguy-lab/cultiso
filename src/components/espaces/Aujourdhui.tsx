"use client";

import React from "react";
import Link from "next/link";
import { DangerTriangleIcon, ClockCircleIcon, ArrowRightIcon } from "@solar-icons/react/linear";
import { aujourdhuiPour, type ElementAujourdhui, type Membre } from "@/lib/demo";
import { Bandeau, Carte } from "./Structure";
import { NiveauPastille } from "./Pastilles";
import { FicheTache } from "./FicheTache";

/** Un élément d'« Aujourd'hui », dont la densité dépend du niveau d'accompagnement (DESIGN-FRONT.md §8). */
function Element({ e, compact }: { e: ElementAujourdhui; compact: boolean }) {
  const niveau = e.activite.niveau_accompagnement;

  if (e.affichage === "complet" && e.tache && !compact) {
    return (
      <Carte as="div" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[14px] leading-5 font-semibold text-muted">{e.activite.nom}</span>
          <NiveauPastille niveau={niveau} />
        </div>
        <FicheTache tache={e.tache} cycle={e.cycle} />
      </Carte>
    );
  }

  const lien = e.tache ? `/gestion/taches/${e.tache.id}` : "/gestion/finances";
  const alerte = e.affichage === "alerte_retard" || e.affichage === "alerte_seule";
  const Icone = alerte ? DangerTriangleIcon : e.affichage === "annonce" ? ClockCircleIcon : ArrowRightIcon;

  return (
    <li className="list-none">
      <Link
        href={lien}
        className="cul-focus cul-carte-lien flex items-start gap-3 p-3 min-h-14 rounded-[var(--ork-use-radius-control)] border border-border bg-surface no-underline text-foreground"
      >
        <Icone
          className={`w-5 h-5 mt-0.5 shrink-0 ${alerte ? "text-[var(--cul-feu-orange-fg)]" : "text-t-brand"}`}
          aria-hidden="true"
        />
        <span className="min-w-0 flex-1">
          <span className="block text-[13px] leading-4 text-muted">{e.activite.nom}</span>
          <span className="block text-[15px] leading-6 font-medium">{e.message}</span>
          {e.affichage === "complet" && <span className="block text-[13px] leading-4 text-muted">Ouvre la fiche pour voir comment faire.</span>}
        </span>
        <NiveauPastille niveau={niveau} className="shrink-0" />
      </Link>
    </li>
  );
}

export function AujourdhuiListe({ membre, compact = false }: { membre: Membre; compact?: boolean }) {
  const elements = aujourdhuiPour(membre);

  if (elements.length === 0) {
    return <p className="m-0 text-[16px] leading-6 text-foreground">Rien à faire aujourd&apos;hui. Profites-en pour regarder ton budget.</p>;
  }

  const complets = elements.filter((e) => e.affichage === "complet" && !compact);
  const autres = elements.filter((e) => !(e.affichage === "complet" && !compact));

  return (
    <div className="space-y-3">
      {complets.map((e) => (
        <Element key={e.cle} e={e} compact={compact} />
      ))}
      {autres.length > 0 && (
        <ul className="m-0 p-0 space-y-2">
          {autres.map((e) => (
            <Element key={e.cle} e={e} compact={compact} />
          ))}
        </ul>
      )}
    </div>
  );
}

/** Bandeau de l'initiative du guide (météo et calendrier), sans rien décaler seule. */
export function InitiativeGuide() {
  return (
    <Bandeau ton="info">
      <span>
        Pluie prévue dans 3 jours (12 mm), et ton traitement préventif de la tomate est prévu dans 5 jours. Regarde la fiche validée avant de décider. Je ne décale rien sans ton accord.{" "}
        <Link href="/gestion/taches/tom-08" className="font-semibold text-inherit underline">
          Voir la tâche
        </Link>
      </span>
    </Bandeau>
  );
}
