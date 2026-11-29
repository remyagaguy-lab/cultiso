"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon, ClockCircleIcon, DangerTriangleIcon, InfoCircleIcon } from "@solar-icons/react/linear";
import {
  DEMO,
  aujourdhuiPour,
  alertesPour,
  indicateursActivite,
  jourRelatif,
  retardJours,
  type Activite,
  type Membre,
} from "@/lib/demo";
import { dernieresOperations, fcfa } from "@/lib/demo/accueil";
import { Origine } from "./Origine";
import { Vide } from "./Panneau";
import "./accueil.css";

/* ---------- Aujourd'hui ---------- */

/** Liste des actions du jour. `grand` : version de l'ouvrier, rangées hautes et texte plus gros, rien d'autre. */
export function ListeJour({ membre, limite = 4, grand = false }: { membre: Membre; limite?: number; grand?: boolean }) {
  // L'ouvrier ne voit que des tâches : les alertes d'argent ne le concernent pas.
  const elements = aujourdhuiPour(membre).filter((e) => !grand || e.tache).slice(0, limite);
  if (elements.length === 0) return <Vide texte="Rien de prévu aujourd'hui." />;

  return (
    <ul className="m-0 p-0 list-none -mx-2">
      {elements.map((e) => {
        const retard = e.tache ? retardJours(e.tache) : 0;
        const alerte = retard > 0 || e.affichage === "alerte_seule";
        const lien = e.tache ? `/gestion/taches/${e.tache.id}` : "/gestion/finances";
        const titre = e.tache ? e.tache.titre : e.message;
        const Icone = alerte ? DangerTriangleIcon : e.affichage === "annonce" ? ClockCircleIcon : null;
        const echeance =
          retard > 0
            ? `En retard de ${retard} jour${retard > 1 ? "s" : ""}`
            : e.tache?.recurrence
              ? "Chaque jour"
              : e.tache
                ? e.tache.etat === "en_cours"
                  ? "En cours"
                  : `Commence ${jourRelatif(e.tache.debut_jour)}`
                : "À encaisser";
        return (
          <li key={e.cle}>
            <Link
              href={lien}
              className={`acc-ligne cul-focus flex items-center gap-3 px-2 rounded-[var(--ork-use-radius-control)] no-underline text-foreground ${grand ? "min-h-[72px] py-3" : "min-h-14 py-2"}`}
            >
              <span
                aria-hidden="true"
                className={`shrink-0 rounded-full flex items-center justify-center border-2 ${grand ? "w-7 h-7" : "w-5 h-5"}`}
                style={{ borderColor: alerte ? "var(--cul-feu-orange-fg)" : "var(--ork-use-border-input)", color: "var(--cul-feu-orange-fg)" }}
              >
                {Icone && <Icone className={grand ? "w-4 h-4" : "w-3 h-3"} />}
              </span>
              <span className="min-w-0 flex-1">
                <span className={`block font-medium ${grand ? "text-[17px] leading-6" : "text-[15px] leading-5 line-clamp-2"}`}>{titre}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[13px] leading-5 text-muted">
                  <span>{e.activite.nom}</span>
                  <span aria-hidden="true">·</span>
                  <span style={alerte ? { color: "var(--cul-feu-orange-fg)", fontWeight: 600 } : undefined}>{echeance}</span>
                </span>
              </span>
              <ArrowRightIcon className="w-4 h-4 shrink-0 text-muted" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- Alertes ---------- */

const CIBLE: Record<string, (c: string) => string> = {
  tache: (c) => `/gestion/taches/${c}`,
  stock: () => "/gestion/ressources",
  finances: () => "/gestion/finances",
  meteo: () => "/gestion/terrain",
};

const SOURCE: Record<string, string> = { tache: "Tâche", stock: "Stock", finances: "Finances", meteo: "Météo" };

export function ListeAlertes({ membre, limite = 4 }: { membre: Membre; limite?: number }) {
  const alertes = alertesPour(membre).slice(0, limite);
  if (alertes.length === 0) return <Vide texte="Aucune alerte." />;
  return (
    <ul className="m-0 p-0 list-none -mx-2">
      {alertes.map((a) => {
        const importante = a.niveau === "important";
        const Icone = importante ? DangerTriangleIcon : InfoCircleIcon;
        return (
          <li key={a.id}>
            <Link
              href={(CIBLE[a.source] ?? (() => "/accueil/alertes"))(a.cible)}
              className="acc-ligne cul-focus flex items-start gap-3 px-2 py-2.5 min-h-14 rounded-[var(--ork-use-radius-control)] no-underline text-foreground"
            >
              <Icone className="w-5 h-5 mt-0.5 shrink-0" style={{ color: importante ? "var(--cul-feu-orange-fg)" : "var(--ork-use-text-subtle)" }} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] leading-5 line-clamp-2">{a.message}</span>
                <span className="block mt-0.5 text-[12px] leading-4 text-muted">
                  <span className="sr-only">{importante ? "À traiter. " : "Information. "}</span>
                  {SOURCE[a.source] ?? "Alerte"} · {jourRelatif(a.jour)}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- Prix du marché ---------- */

export function ListePrix() {
  return (
    <ul className="m-0 p-0 list-none divide-y divide-[var(--ork-use-border-default)]">
      {DEMO.marche.prix_references.map((p) => (
        <li key={p.produit} className="flex items-baseline justify-between gap-3 py-2.5">
          <span className="text-[14px] leading-5 text-foreground">{p.produit}</span>
          <span className="text-[14px] leading-5 font-semibold text-foreground tabular-nums">
            {fcfa(p.prix_fcfa_kg)} <span className="font-normal text-muted">/ kg</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Opérations (comptable) ---------- */

export function ListeOperations({ limite = 6 }: { limite?: number }) {
  const ops = dernieresOperations(limite);
  return (
    <div className="overflow-x-auto -mx-1">
      <table className="w-full border-collapse text-left min-w-[420px]">
        <caption className="sr-only">Dernières opérations saisies</caption>
        <thead>
          <tr className="text-[12px] leading-4 text-muted">
            <th scope="col" className="px-1 py-2 font-medium">Date</th>
            <th scope="col" className="px-1 py-2 font-medium">Opération</th>
            <th scope="col" className="px-1 py-2 font-medium text-right">Montant</th>
            <th scope="col" className="px-1 py-2 font-medium text-right">Origine</th>
          </tr>
        </thead>
        <tbody>
          {ops.map((o) => (
            <tr key={o.id} className="border-t border-border">
              <td className="px-1 py-3 text-[13px] leading-5 text-muted whitespace-nowrap capitalize">{jourRelatif(o.jour)}</td>
              <td className="px-1 py-3 text-[14px] leading-5 text-foreground">
                <span className="block max-w-[280px] truncate">{o.libelle}</span>
                <span className="block text-[12px] leading-4 text-muted">{o.cycle}</span>
              </td>
              <td className="px-1 py-3 text-[14px] leading-5 font-semibold text-foreground tabular-nums text-right whitespace-nowrap">
                {o.type === "recette" ? "+" : "−"}
                {fcfa(o.montant)}
              </td>
              <td className="px-1 py-3 text-right">
                <Origine origine="saisie" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------- Indicateurs d'une activité ---------- */

export function IndicateursActivite({ activite }: { activite: Activite }) {
  const indicateurs = indicateursActivite(activite);
  return (
    <ul className="m-0 p-0 list-none grid gap-4 grid-cols-1 sm:grid-cols-2 xl:grid-cols-1">
      {indicateurs.map((i) => (
        <li key={i.libelle} className="min-w-0">
          <div className="flex items-center justify-between gap-2">
            <p className="m-0 text-[13px] leading-5 text-muted">{i.libelle}</p>
            <Origine origine={i.origine} />
          </div>
          <p className={`m-0 font-title font-semibold text-foreground tracking-[-0.01em] ${i.valeur.length > 10 ? "text-[16px] leading-8" : "text-[22px] leading-8"}`}>{i.valeur}</p>
          {i.detail && <p className="m-0 text-[12px] leading-4 text-muted">{i.detail}</p>}
        </li>
      ))}
    </ul>
  );
}
