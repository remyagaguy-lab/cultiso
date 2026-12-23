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
  formatNombre,
  jourRelatif,
  phaseCourante,
  prochaineTache,
  retardJours,
  sitePath,
  type Cycle,
  type Tache,
} from "@/lib/demo";
import { comparaisonPrecedente } from "@/lib/demo/metriques";
import { BarrePrevuReel, Carte } from "./Structure";
import { FeuPastille, OrigineBadge } from "./Pastilles";

/* ---------- Carte de cycle compacte anti-wrapping ---------- */

export function CarteCycle({ cycle }: { cycle: Cycle }) {
  const act = activite(cycle.activite_id);
  const { feu, raison } = feuCycle(cycle);
  const { faites, total } = avancement(cycle);
  const pct = consommePct(cycle);
  const suivante = prochaineTache(cycle);
  const site = act ? sitePath(act.site_id).slice(-1)[0] : "";
  const enRetard = suivante ? retardJours(suivante) > 0 : false;
  const precedent = comparaisonPrecedente(cycle.activite_id);

  return (
    <Carte as="article" className="cul-carte-lien relative flex flex-col justify-between gap-2.5">
      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] leading-4 text-[var(--cul-ink-muted)] truncate">
            {site} · {phaseCourante(cycle)}
          </span>
          <FeuPastille feu={feu} className="shrink-0" />
        </div>

        <h3 className="m-0 font-title text-[15px] leading-5 font-semibold text-foreground line-clamp-2">
          <Link href={`/gestion/cycles/${cycle.id}`} className="cul-focus no-underline text-foreground after:absolute after:inset-0 after:content-['']">
            {act?.nom} · {cycle.nom}
          </Link>
        </h3>
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-baseline justify-between gap-2 text-[12.5px] leading-4">
          <span className="font-semibold text-foreground tabular-nums whitespace-nowrap">
            {formatNombre(depenseReelle(cycle))}{" "}
            <span className="font-normal text-[11.5px] text-[var(--cul-ink-muted)]">/ {formatFcfa(budgetPrevu(cycle))}</span>
          </span>
          <span
            className="text-[12px] font-bold tabular-nums whitespace-nowrap shrink-0"
            style={{
              color:
                feu === "vert"
                  ? "var(--cul-emerald-fg)"
                  : feu === "orange"
                    ? "var(--cul-amber-fg)"
                    : "var(--cul-danger-fg)",
            }}
          >
            {Math.round(pct)} %
          </span>
        </div>
        <BarrePrevuReel pct={pct} libelle={`Argent dépensé sur ${cycle.nom}`} teinte={feu === "vert" ? "vert" : feu} />
      </div>

      <div className="pt-2 border-t border-border/70 flex items-center justify-between gap-2 text-[12px] leading-4">
        {suivante ? (
          <span className="min-w-0 flex items-center gap-1.5 truncate">
            <ArrowRightIcon
              className={`w-3.5 h-3.5 shrink-0 ${enRetard ? "text-[var(--cul-danger-fg)]" : "text-t-brand"}`}
              aria-hidden="true"
            />
            <span
              className={`truncate ${enRetard ? "font-semibold text-[var(--cul-danger-fg)]" : "text-[var(--cul-ink-secondary)]"}`}
            >
              {enRetard ? "Retard : " : ""}
              {suivante.titre}
            </span>
          </span>
        ) : (
          <span className="text-[var(--cul-ink-muted)] truncate">
            {precedent ? `${precedent.ecartPct >= 0 ? "+" : "−"}${Math.abs(precedent.ecartPct)} % vs prévu` : "Cycle actif"}
          </span>
        )}
        <span className="text-[var(--cul-ink-muted)] tabular-nums whitespace-nowrap shrink-0">
          {faites}/{total} tâches
        </span>
      </div>
      <p className="sr-only">{raison}</p>
    </Carte>
  );
}

/* ---------- Ligne de tâche (DESIGN-FRONT.md §6.3) ---------- */

const ETAT: Record<Tache["etat"], string> = { terminee: "Faite", en_cours: "En cours", a_faire: "À faire" };

export function LigneTache({
  tache,
  jour = 0,
  onOuvrir,
  onBasculer,
  responsable,
}: {
  tache: Tache;
  jour?: number;
  onOuvrir?: (tache: Tache) => void;
  onBasculer?: (tache: Tache) => void;
  responsable?: string;
}) {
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

  const caseClasse = `w-5 h-5 rounded-md border-2 shrink-0 flex items-center justify-center transition-colors ${
    tache.etat === "terminee"
      ? "bg-primary border-[var(--ork-use-background-brand-bold)] text-on-primary"
      : "border-border-strong hover:border-primary"
  }`;

  return (
    <li className="cul-carte-lien relative flex items-center gap-3 min-h-12 px-3.5 py-2.5 border-b border-border last:border-b-0 hover:bg-sunken/40 transition-colors">
      {onBasculer ? (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onBasculer(tache);
          }}
          aria-label={tache.etat === "terminee" ? `Rouvrir ${tache.titre}` : `Marquer ${tache.titre} comme faite`}
          className={`cul-focus relative z-10 cursor-pointer bg-transparent ${caseClasse}`}
        >
          {tache.etat === "terminee" && <span className="text-[12px] leading-none">✓</span>}
        </button>
      ) : (
        <span aria-hidden="true" className={caseClasse}>
          {tache.etat === "terminee" && <span className="text-[12px] leading-none">✓</span>}
        </span>
      )}
      <div className="min-w-0 flex-1">
        {onOuvrir ? (
          <button
            type="button"
            onClick={() => onOuvrir(tache)}
            className="cul-focus w-full text-left bg-transparent border-0 p-0 cursor-pointer text-[15px] leading-5 font-medium text-foreground after:absolute after:inset-0 after:content-['']"
          >
            <span className={tache.etat === "terminee" ? "line-through decoration-1 text-muted" : ""}>{tache.titre}</span>
          </button>
        ) : (
          <Link
            href={`/gestion/taches/${tache.id}`}
            className="cul-focus text-[15px] leading-5 font-medium text-foreground no-underline after:absolute after:inset-0 after:content-['']"
          >
            <span className={tache.etat === "terminee" ? "line-through decoration-1 text-muted" : ""}>{tache.titre}</span>
          </Link>
        )}
        <p className={`m-0 mt-0.5 text-[13px] leading-4 flex flex-wrap items-center gap-1.5 ${retard > 0 ? "text-[var(--cul-feu-rouge-fg)] font-semibold" : "text-muted"}`}>
          {retard > 0 && <ClockCircleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
          <span>{echeance}</span>
          {tache.fiche?.produit_et_dose_bloques && <span>· produit et dose en attente d&apos;un expert</span>}
        </p>
      </div>
      <div className="flex items-center gap-2 shrink-0">
        {responsable && (
          <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-sunken text-muted text-[11px] font-medium">
            {responsable}
          </span>
        )}
        <span
          className={`text-[12px] leading-4 font-semibold px-2 py-0.5 rounded-full shrink-0 ${
            tache.etat === "terminee"
              ? "bg-[var(--cul-feu-vert-bg)] text-[var(--cul-feu-vert-fg)]"
              : tache.etat === "en_cours"
                ? "bg-selected text-t-brand"
                : "bg-sunken text-muted"
          }`}
        >
          {ETAT[tache.etat]}
        </span>
      </div>
    </li>
  );
}

export function OrigineLigne({ origine }: { origine: string }) {
  return <OrigineBadge origine={origine === "ajustee_terrain" || origine === "ajoutee_terrain" ? "ajustee" : origine === "saisie_utilisateur" ? "saisie" : origine === "reference" ? "reference" : "estimation"} />;
}
