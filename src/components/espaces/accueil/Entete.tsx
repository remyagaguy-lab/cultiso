"use client";

import React from "react";
import Link from "next/link";
import { Button } from "antd";
import { ArrowRightIcon, CloudRainIcon } from "@solar-icons/react/linear";
import { StarsIcon } from "@solar-icons/react/linear";
import { DEMO, LIBELLE_ROLE, dateDuJour, type Membre } from "@/lib/demo";
import { kpiAlertes } from "@/lib/demo/accueil";
import "./accueil.css";

/** En-tête : bonjour, une ligne d'état courte, une seule action principale (Terre cuite). */
export function Entete({ membre, action = true }: { membre: Membre; action?: boolean }) {
  const prenom = membre.nom.split(" ")[0];
  const { importantes } = kpiAlertes(membre);
  const brute = dateDuJour(0);
  const date = brute.charAt(0).toUpperCase() + brute.slice(1);
  return (
    <header className="flex items-end justify-between gap-4">
      <div className="min-w-0">
        <p className="m-0 text-[13px] leading-5 font-semibold text-muted">
          {LIBELLE_ROLE[membre.role]} · {DEMO.entreprise.nom}
        </p>
        <h1 className="m-0 mt-0.5 font-title font-bold text-foreground text-[24px] leading-8 sm:text-[30px] sm:leading-10 tracking-[-0.02em]">Bonjour {prenom}</h1>
        <p className="m-0 mt-1 text-[15px] leading-6 text-muted">
          <span suppressHydrationWarning>{date}</span>
          {importantes > 0 && (
            <>
              {" · "}
              <span className="font-semibold text-foreground">
                {importantes} alerte{importantes > 1 ? "s" : ""} à traiter
              </span>
            </>
          )}
        </p>
      </div>
      {action && (
        <Link href="/accueil/aujourdhui" className="no-underline shrink-0">
          <Button type="primary" size="large">
            Aujourd&apos;hui
            <ArrowRightIcon className="hidden sm:inline w-4 h-4" aria-hidden="true" />
          </Button>
        </Link>
      )}
    </header>
  );
}

/** Une ligne de Cultisia : l'initiative du guide, sans paragraphe. Elle ne décale jamais rien seule. */
export function BandeauGuide() {
  return (
    <Link
      href="/gestion/taches/tom-08"
      className="acc-entree cul-focus flex items-center gap-3 min-h-11 px-4 py-2 rounded-[var(--ork-use-radius-card)] border border-border bg-sunken no-underline text-foreground hover:border-[var(--ork-use-border-input)] transition-colors"
    >
      <span className="shrink-0 w-7 h-7 rounded-full flex items-center justify-center bg-brand text-on-brand" aria-hidden="true">
        <StarsIcon className="w-3.5 h-3.5" />
      </span>
      <span className="min-w-0 flex-1 text-[14px] leading-5 line-clamp-2">
        <span className="font-semibold">Cultisia</span>
        <span className="text-muted"> · </span>
        <CloudRainIcon className="inline w-4 h-4 -mt-0.5 mr-1 text-muted" aria-hidden="true" />
        Pluie dans 3 jours, traitement tomate dans 5 j
      </span>
      <span className="shrink-0 text-[13px] font-semibold text-t-brand">Voir</span>
    </Link>
  );
}
