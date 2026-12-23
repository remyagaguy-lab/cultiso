"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon, ArrowRightUpIcon } from "@solar-icons/react/linear";
import { activite, budgetPrevu, depenseReelle, margePrevue, recetteReelle, revenuPrevu, type Membre } from "@/lib/demo";
import { avancementTemps, prochaineEcheance, type CarteSante } from "@/lib/demo/metriques";
import { cyclesVisibles, fcfa, kpiAlertes, kpiBudget, kpiTaches, margesParCycle, montantCompact } from "@/lib/demo/accueil";
import { CarteHero } from "@/components/espaces/dashboard/Cartes";
import { AnneauParts } from "@/components/espaces/dashboard/Jauges";
import { FeuPastille } from "@/components/espaces/Pastilles";
import { MiniBarres } from "./Visuels";
import { Origine } from "./Origine";
import { MOT_FEU } from "./Sante";

const ORDRE = { rouge: 0, orange: 1, vert: 2 } as const;

function phraseSynthese(triees: CarteSante[]): string {
  const rouges = triees.filter((c) => c.feu === "rouge");
  const oranges = triees.filter((c) => c.feu === "orange");
  if (rouges.length === 0 && oranges.length === 0) {
    return "Toutes tes activités suivent le plan prévu.";
  }
  if (rouges.length > 0 && oranges.length > 0) {
    return `Traite en priorité ${rouges.map((c) => `« ${c.nom} »`).join(" et ")}, puis surveille ${oranges.map((c) => `« ${c.nom} »`).join(" et ")}.`;
  }
  const liste = (rouges.length > 0 ? rouges : oranges).map((c) => `« ${c.nom} »`).join(" et ");
  return rouges.length > 0 ? `Action immédiate requise sur ${liste}.` : `Points de vigilance à contrôler sur ${liste}.`;
}

/**
 * Carte héros « Santé de tes activités » : synthèse exécutive (anneau en parts + compteurs par gravité + orientation),
 * sans répéter la liste détaillée des activités affichée immédiatement en Niveau 2.
 */
export function HeroSante({ cartes, className = "" }: { cartes: CarteSante[]; className?: string }) {
  const n = cartes.length;
  const bonnes = cartes.filter((c) => c.feu === "vert").length;
  const urgentes = cartes.filter((c) => c.feu === "rouge").length;
  const surveiller = cartes.filter((c) => c.feu === "orange").length;
  const triees = [...cartes].sort((a, b) => ORDRE[a.feu] - ORDRE[b.feu]);
  const urgente = triees[0] && triees[0].feu !== "vert" ? triees[0] : undefined;
  const titre = n > 1 ? "Santé de tes activités" : "Santé de ton activité";

  return (
    <CarteHero
      titre={titre}
      className={className}
      action={
        urgente ? (
          <Link href={`/gestion/cycles/${urgente.cycleId}`} className="cul-focus cul-btn-secondary !h-8 !min-h-8 !px-3 !text-[12.5px] !rounded-[8px]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--cul-danger-solid)] shrink-0" aria-hidden="true" />
            Priorité : {urgente.nom}
            <ArrowRightIcon className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
          </Link>
        ) : undefined
      }
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6">
        <div className="shrink-0 self-start sm:self-auto">
          <AnneauParts
            feux={triees.map((c) => c.feu)}
            centre={`${bonnes}/${n}`}
            sousCentre={bonnes === n ? "conformes" : "au vert"}
            libelle={`${bonnes} activité${bonnes > 1 ? "s" : ""} sur ${n} ${bonnes === n ? "conformes" : "au vert"}.`}
            taille={96}
          />
        </div>
        <div className="min-w-0 flex-1 flex flex-col gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            {urgentes > 0 && (
              <FeuPastille feu="rouge" libelle={`${urgentes} urgente${urgentes > 1 ? "s" : ""}`} />
            )}
            {surveiller > 0 && (
              <FeuPastille feu="orange" libelle={`${surveiller} à surveiller`} />
            )}
            {bonnes > 0 && (
              <FeuPastille feu="vert" libelle={`${bonnes} ${MOT_FEU.vert.toLowerCase()}`} />
            )}
          </div>
          <p className="m-0 text-[13.5px] leading-5 text-muted">{phraseSynthese(triees)}</p>
        </div>
      </div>
    </CarteHero>
  );
}

/**
 * Pied Bento du Niveau 1 : trois indicateurs stratégiques non redondants avec la trésorerie ni la prochaine vente :
 * 1) Budget engagé (dépensé vs prévu sur les cycles), 2) Rentabilité prévue (marges des cycles + encaissé),
 * 3) Exécution & alertes (tâches globales, retards et alertes urgentes).
 */
export function BentoMacro({ membre, montreFinances }: { membre: Membre; montreFinances: boolean }) {
  const cycles = cyclesVisibles(membre);
  const budget = kpiBudget(cycles);
  const budgetPct = Math.round(budget.pct);
  const resteBudget = Math.max(0, budget.prevu - budget.reel);

  const marges = margesParCycle(cycles);
  const margeTotale = cycles.reduce((s, c) => s + margePrevue(c), 0);
  const revenusPrevus = cycles.reduce((s, c) => s + revenuPrevu(c), 0);
  const encaisse = cycles.reduce((s, c) => s + recetteReelle(c), 0);
  const encaissePct = revenusPrevus > 0 ? Math.round((encaisse / revenusPrevus) * 100) : 0;

  const taches = kpiTaches(membre);
  const alertes = kpiAlertes(membre);
  const pctGlobal = taches.total > 0 ? Math.round((taches.faites / taches.total) * 100) : 0;

  // Temps moyen écoulé sur les cycles pour jauger le rythme de dépense du budget.
  const avs = cycles.map((c) => avancementTemps(c));
  const tempsMoyen = avs.length > 0 ? Math.round(avs.reduce((s, a) => s + a.tempsPct, 0) / avs.length) : 0;
  const echeances = cycles
    .map((c) => ({ c, e: prochaineEcheance(c) }))
    .filter((x): x is { c: (typeof cycles)[number]; e: NonNullable<ReturnType<typeof prochaineEcheance>> } => x.e !== undefined)
    .sort((a, b) => a.e.jours - b.e.jours);
  const prochaine = echeances[0];
  const prochaineAct = prochaine ? activite(prochaine.c.activite_id)?.nom : undefined;
  const budgetTotalActif = cycles.reduce((s, c) => s + budgetPrevu(c), 0);
  const depenseTotaleActif = cycles.reduce((s, c) => s + depenseReelle(c), 0);
  const ratioBudget = budgetTotalActif > 0 ? Math.min(100, Math.round((depenseTotaleActif / budgetTotalActif) * 100)) : budgetPct;

  // Sans budget écrit, un « 0 % » ou une marge de « +0 FCFA » ne veut rien dire : on montre ce qui est vrai, la dépense.
  const sansBudget = budget.prevu === 0;
  const montreMarge = montreFinances && (revenusPrevus > 0 || !sansBudget);

  return (
    <div className={`@container grid grid-cols-1 gap-4 flex-1 items-stretch ${montreMarge ? "@lg:grid-cols-3" : "@md:grid-cols-2"}`}>
      {montreFinances && sansBudget && (
        <article className="dash-carte dash-carte-vive relative p-4 flex flex-col justify-between gap-3 min-w-0">
          <p className="m-0 text-[12.5px] leading-4 font-medium text-muted">
            <Link href="/gestion/journal" className="cul-focus text-muted no-underline after:absolute after:inset-0 after:content-[''] after:rounded-[inherit]">
              Dépensé jusqu&apos;ici
            </Link>
          </p>
          <p className="m-0 font-title font-bold text-foreground tabular-nums tracking-normal text-[22px] leading-7">{fcfa(budget.reel)}</p>
          <p className="m-0 text-[12px] leading-4 text-muted">Aucun budget prévu pour l&apos;instant.</p>
        </article>
      )}
      {montreFinances && !sansBudget && (
        <article className="dash-carte dash-carte-vive relative p-4 flex flex-col justify-between gap-3 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="m-0 text-[12.5px] leading-4 font-medium text-muted">
              <Link href="/gestion" className="cul-focus text-muted no-underline after:absolute after:inset-0 after:content-[''] after:rounded-[inherit]">
                Budget engagé
              </Link>
            </p>
            <span className="relative z-10 flex items-center gap-1 shrink-0">
              <Origine origine="calcule" compact detail="Cumul des dépenses saisies face au budget prévu des cycles en cours." />
              <ArrowRightUpIcon className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <p className="m-0 font-title font-bold text-foreground tabular-nums tracking-normal text-[22px] leading-7">
              {budgetPct}&nbsp;%
            </p>
            <span className="text-[12px] leading-4 font-medium text-muted tabular-nums">
              {tempsMoyen}&nbsp;% du temps
            </span>
          </div>
          <div className="flex flex-col gap-2">
            <div aria-hidden="true" className="relative w-full h-1.5 rounded-full bg-sunken overflow-visible">
              <div className="h-full rounded-full" style={{ width: `${ratioBudget}%`, background: "var(--ork-use-text-brand)" }} />
              {tempsMoyen > 0 && (
                <span
                  title={`${tempsMoyen} % du temps écoulé en moyenne`}
                  className="absolute -top-0.5 -bottom-0.5 w-0.5 rounded-sm bg-foreground"
                  style={{ left: `${Math.min(100, tempsMoyen)}%` }}
                />
              )}
            </div>
            <p
              title={`${fcfa(budget.reel)} engagés · Reste ${fcfa(resteBudget)}`}
              className="m-0 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[12px] leading-4 text-muted tabular-nums"
            >
              <span><span className="font-semibold text-foreground">{montantCompact(budget.reel)}&nbsp;FCFA</span> engagés</span>
              <span>Reste <span className="font-medium text-foreground">{montantCompact(resteBudget)}</span></span>
            </p>
          </div>
        </article>
      )}

      {montreMarge && (
        <article className="dash-carte dash-carte-vive relative p-4 flex flex-col justify-between gap-3 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="m-0 text-[12.5px] leading-4 font-medium text-muted">
              <Link href="/gestion/finances" className="cul-focus text-muted no-underline after:absolute after:inset-0 after:content-[''] after:rounded-[inherit]">
                Rentabilité prévue
              </Link>
            </p>
            <span className="relative z-10 flex items-center gap-1 shrink-0">
              <Origine origine="calcule" compact detail="Revenus prévus moins charges prévues sur les cycles en cours." />
              <ArrowRightUpIcon className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
            </span>
          </div>
          <div className="flex items-end justify-between gap-2 min-w-0">
            <p className="m-0 font-title font-bold text-foreground tabular-nums tracking-normal text-[15.5px] @lg:text-[16.5px] leading-6 break-words">
              {margeTotale >= 0 ? "+" : "−"}
              {fcfa(Math.abs(margeTotale))}
            </p>
          </div>
          <div className="flex flex-col gap-2">
            {marges.length > 1 && <MiniBarres valeurs={marges.map((m) => m.marge)} hauteur={20} />}
            <p
              title={`Encaissé ${encaissePct} % · ${fcfa(revenusPrevus)} prévus`}
              className="m-0 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[12px] leading-4 text-muted tabular-nums"
            >
              <span>Encaissé <span className="font-semibold text-foreground">{encaissePct}&nbsp;%</span></span>
              <span>Sur <span className="font-medium text-foreground">{montantCompact(revenusPrevus)}&nbsp;FCFA</span></span>
            </p>
          </div>
        </article>
      )}

      <article className="dash-carte dash-carte-vive relative p-4 flex flex-col justify-between gap-3 min-w-0">
        <div className="flex items-start justify-between gap-2">
          <p className="m-0 text-[12.5px] leading-4 font-medium text-muted">
            <Link href="/accueil/alertes" className="cul-focus text-muted no-underline after:absolute after:inset-0 after:content-[''] after:rounded-[inherit]">
              Exécution &amp; alertes
            </Link>
          </p>
          <span className="relative z-10 flex items-center gap-1 shrink-0">
            <Origine origine="calcule" compact detail="Tâches terminées, retards et alertes actives." />
            <ArrowRightUpIcon className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
          </span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <p className="m-0 font-title font-bold text-foreground tabular-nums tracking-normal text-[22px] leading-7">
            {pctGlobal}&nbsp;%
          </p>
          <span className="text-[12px] leading-4 font-medium text-muted tabular-nums">
            {taches.faites}/{taches.total} tâches
          </span>
        </div>
        <div className="flex flex-col gap-2">
          <div aria-hidden="true" className="w-full h-1.5 rounded-full bg-sunken overflow-hidden">
            <div className="h-full rounded-full" style={{ width: `${Math.min(100, pctGlobal)}%`, background: "var(--ork-use-text-brand)" }} />
          </div>
          <p className="m-0 flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[12px] leading-4 text-muted tabular-nums">
            <span><span className="font-semibold text-foreground">{taches.aujourdhui}</span> du jour · <span className="font-semibold text-foreground">{taches.enRetard}</span> retard</span>
            <span>{alertes.importantes > 0 ? `${alertes.importantes} urgente${alertes.importantes > 1 ? "s" : ""}` : "0 urgente"}</span>
          </p>
        </div>
      </article>

      {!montreFinances && (
        <article className="dash-carte dash-carte-vive relative p-4 flex flex-col justify-between gap-3 min-w-0">
          <div className="flex items-start justify-between gap-2">
            <p className="m-0 text-[12.5px] leading-4 font-medium text-muted">
              <Link
                href={prochaine ? `/gestion/cycles/${prochaine.c.id}` : "/gestion"}
                className="cul-focus text-muted no-underline after:absolute after:inset-0 after:content-[''] after:rounded-[inherit]"
              >
                Prochaine échéance
              </Link>
            </p>
            <span className="relative z-10 flex items-center gap-1 shrink-0">
              <Origine origine="reference" compact detail="Calendrier des cycles en cours." />
              <ArrowRightUpIcon className="w-3.5 h-3.5 text-muted" aria-hidden="true" />
            </span>
          </div>
          <p className="m-0 font-title font-bold text-foreground tabular-nums tracking-normal text-[20px] leading-7">
            {prochaine ? (prochaine.e.jours <= 0 ? "Aujourd'hui" : `Dans ${prochaine.e.jours} j`) : "Aucune"}
          </p>
          <p className="m-0 text-[12px] leading-4 text-muted line-clamp-2">
            {prochaine ? `${prochaine.e.libelle} · ${prochaineAct ?? prochaine.c.nom}` : "Aucun cycle actif"}
          </p>
        </article>
      )}
    </div>
  );
}
