"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon, ClockCircleIcon } from "@solar-icons/react/linear";
import {
  activite,
  avancement,
  budgetPrevu,
  consommePct,
  depenseReelle,
  feuCycle,
  formatFcfa,
  jourRelatif,
  phaseCourante,
  prochaineTache,
  retardJours,
  sitePath,
  type Cycle,
  type Tache,
} from "@/lib/demo";
import { BarrePrevuReel, Carte } from "./Structure";
import { FeuPastille, NiveauPastille, OrigineBadge } from "./Pastilles";

/* ---------- Carte de cycle (DESIGN-FRONT.md §6.2) ---------- */

export function CarteCycle({ cycle }: { cycle: Cycle }) {
  const act = activite(cycle.activite_id);
  const { feu, raison } = feuCycle(cycle);
  const { faites, total } = avancement(cycle);
  const pct = consommePct(cycle);
  const suivante = prochaineTache(cycle);
  const site = act ? sitePath(act.site_id).slice(-1)[0] : "";

  return (
    <Carte as="article" className="cul-carte-lien relative flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">
            <Link href={`/gestion/cycles/${cycle.id}`} className="cul-focus no-underline text-foreground after:absolute after:inset-0 after:content-['']">
              {act?.nom} : {cycle.nom.charAt(0).toLowerCase() + cycle.nom.slice(1)}
            </Link>
          </h3>
          <p className="m-0 text-[14px] leading-5 text-muted">{site} · {phaseCourante(cycle)}</p>
        </div>
        <FeuPastille feu={feu} />
      </div>

      <div>
        <div className="flex items-baseline justify-between text-[14px] leading-5 mb-1.5">
          <span className="text-muted">Budget consommé</span>
          <span className="font-mono-numbers font-semibold text-foreground">
            {Math.round(pct)} % · {formatFcfa(depenseReelle(cycle))} sur {formatFcfa(budgetPrevu(cycle))}
          </span>
        </div>
        <BarrePrevuReel pct={pct} libelle={`Budget consommé de ${cycle.nom}`} teinte={feu === "vert" ? "vert" : feu} />
      </div>

      <div className="flex items-center justify-between gap-2 text-[14px] leading-5">
        <span className="text-muted">{faites} tâches faites sur {total}</span>
        {act && <NiveauPastille niveau={act.niveau_accompagnement} />}
      </div>

      {suivante && (
        <p className="m-0 text-[14px] leading-5 text-foreground flex items-start gap-1.5">
          <ArrowRightIcon className="w-4 h-4 mt-0.5 shrink-0 text-t-brand" aria-hidden="true" />
          <span>
            <span className="text-muted">Ensuite : </span>
            {suivante.titre}
          </span>
        </p>
      )}
      <p className="sr-only">{raison}</p>
    </Carte>
  );
}

/* ---------- Ligne de tâche (DESIGN-FRONT.md §6.3) ---------- */

const ETAT: Record<Tache["etat"], string> = { terminee: "Faite", en_cours: "En cours", a_faire: "À faire" };

export function LigneTache({ tache, jour = 0 }: { tache: Tache; jour?: number }) {
  const retard = retardJours(tache, jour);
  const echeance = tache.recurrence
    ? tache.recurrence === "quotidienne"
      ? "Chaque jour"
      : "Régulière"
    : tache.etat === "terminee"
      ? `Faite ${jourRelatif(tache.debut_jour + tache.duree_jours - 1)}`
      : retard > 0
        ? `En retard de ${retard} jour${retard > 1 ? "s" : ""}`
        : `Commence ${jourRelatif(tache.debut_jour)}`;

  return (
    <li className="cul-carte-lien relative flex items-center gap-3 min-h-14 px-3 py-2 border-b border-border last:border-b-0">
      <span
        aria-hidden="true"
        className={`w-5 h-5 rounded-md border-2 shrink-0 flex items-center justify-center ${
          tache.etat === "terminee" ? "bg-brand border-[var(--ork-use-background-brand-bold)] text-on-brand" : "border-border-strong"
        }`}
      >
        {tache.etat === "terminee" && <span className="text-[12px] leading-none">✓</span>}
      </span>
      <div className="min-w-0 flex-1">
        <Link
          href={`/gestion/taches/${tache.id}`}
          className="cul-focus text-[15px] leading-5 font-medium text-foreground no-underline after:absolute after:inset-0 after:content-['']"
        >
          <span className={tache.etat === "terminee" ? "line-through decoration-1 text-muted" : ""}>{tache.titre}</span>
        </Link>
        <p className={`m-0 mt-0.5 text-[13px] leading-4 flex items-center gap-1 ${retard > 0 ? "text-[var(--cul-feu-rouge-fg)] font-semibold" : "text-muted"}`}>
          {retard > 0 && <ClockCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />}
          {echeance}
          {tache.fiche?.produit_et_dose_bloques && " · produit et dose en attente d'un expert"}
        </p>
      </div>
      <span className="text-[12px] leading-4 font-semibold text-muted shrink-0">{ETAT[tache.etat]}</span>
    </li>
  );
}

export function OrigineLigne({ origine }: { origine: string }) {
  return <OrigineBadge origine={origine === "ajustee_terrain" || origine === "ajoutee_terrain" ? "ajustee" : origine === "saisie_utilisateur" ? "saisie" : origine === "reference" ? "reference" : "estimation"} />;
}
