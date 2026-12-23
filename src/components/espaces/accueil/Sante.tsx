"use client";

import React from "react";
import Link from "next/link";
import { Popover } from "antd";
import { ArrowRightIcon, LeafIcon } from "@solar-icons/react/linear";
import { activite, cyclesEnCours, type Feu } from "@/lib/demo";
import type { AlerteCalculee } from "@/lib/demo/alertes";
import { avancementTemps, formatPct, hectaresFaits, mortaliteDuCycle, nbIndicateursSelonNiveau, rendementTransformation, type CarteSante as DonneesCarte, type Mesure } from "@/lib/demo/metriques";
import type { DensiteCarte } from "@/lib/demo/vues";
import { FeuPastille } from "@/components/espaces/Pastilles";
import { Origine } from "./Origine";
import { CarteKpi, ICONE_ACTIVITE, TEINTE_ACTIVITE } from "@/components/espaces/dashboard/Cartes";
import { AnneauCentre, BarreRepere, JaugeSemi } from "@/components/espaces/dashboard/Jauges";
import { BoutonSaisie } from "./SaisieMesure";
import "./accueil.css";
import "@/components/espaces/dashboard/dashboard.css";

/** Les mots des feux sur l'Accueil : un pictogramme et un mot, jamais la couleur seule. */
export const MOT_FEU: Record<Feu, string> = { vert: "Bon", orange: "À surveiller", rouge: "Urgent" };

export function Feu_({ feu, className = "" }: { feu: Feu; className?: string }) {
  return <FeuPastille feu={feu} libelle={MOT_FEU[feu]} className={className} />;
}

/* ---------- Le « ? » : quatre réponses (METRIQUES §10) ---------- */

export function AideChiffre({ mesure }: { mesure: Pick<Mesure, "libelle" | "aide"> }) {
  const { aide } = mesure;
  const contenu = (
    <dl className="m-0 max-w-[280px] space-y-2.5 text-[14px] leading-5">
      {(
        [
          ["C'est quoi ?", aide.quoi],
          ["D'où vient le chiffre ?", aide.dou],
          ["Pourquoi c'est important ?", aide.pourquoi],
          ["Que faire ?", aide.faire],
        ] as const
      ).map(([q, r]) => (
        <div key={q}>
          <dt className="font-semibold text-foreground">{q}</dt>
          <dd className="m-0 text-muted">{r}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <Popover content={contenu} trigger={["click"]} placement="topRight" title={mesure.libelle}>
      <button
        type="button"
        aria-label={`Comprendre ce chiffre : ${mesure.libelle}`}
        className="group cul-focus relative z-10 shrink-0 min-w-(--cible-min) min-h-(--cible-min) -m-3 md:-m-1.5 flex items-center justify-center bg-transparent border-0 cursor-pointer rounded-full"
      >
        <span
          aria-hidden="true"
          className="w-5 h-5 rounded-full text-[11px] leading-none font-semibold text-muted/65 group-hover:text-t-brand group-hover:bg-sunken flex items-center justify-center transition-colors"
        >
          ?
        </span>
      </button>
    </Popover>
  );
}

/* ---------- Une mesure ---------- */

export function LigneMesure({ mesure, auteur, phare = false, className = "" }: { mesure: Mesure; auteur?: string; phare?: boolean; className?: string }) {
  const grosse = mesure.valeur.length > 18;
  if (!phare) {
    return (
      <li className={`min-w-0 flex flex-col gap-1 ${className}`}>
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1 flex flex-col gap-0.5">
            <div className="flex flex-wrap items-center gap-2">
              <p className="m-0 text-[13px] leading-5 font-medium text-foreground">{mesure.libelle}</p>
              {mesure.feu ? <Feu_ feu={mesure.feu} /> : null}
              {mesure.aSaisir ? <span className="text-[11.5px] leading-4 font-medium text-muted">· À saisir</span> : null}
            </div>
            {(mesure.detail || mesure.repere) && (
              <p className="m-0 text-[12px] leading-4 text-muted">
                {mesure.detail ?? mesure.repere}
              </p>
            )}
          </div>
          <div className="shrink-0 flex items-center gap-1.5">
            <Origine origine={mesure.origine} auteur={auteur} compact className="relative z-10" />
            <span className={`font-title font-semibold text-foreground tabular-nums tracking-normal text-right ${grosse ? "text-[14px] leading-5" : "text-[15px] leading-5"}`}>
              {mesure.valeur}
            </span>
            <AideChiffre mesure={mesure} />
          </div>
        </div>
        {mesure.saisie ? (
          <div className="flex items-center">
            <BoutonSaisie mesure={mesure} />
          </div>
        ) : null}
      </li>
    );
  }
  return (
    <div className={`min-w-0 flex flex-col gap-1 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <p className="m-0 text-[12.5px] leading-5 font-medium text-muted min-w-0">{mesure.libelle}</p>
        <div className="flex items-center gap-1 shrink-0">
          <Origine origine={mesure.origine} auteur={auteur} compact className="relative z-10" />
          <AideChiffre mesure={mesure} />
        </div>
      </div>
      <p className={`m-0 font-title font-bold text-foreground tabular-nums tracking-normal break-words ${grosse ? "text-[17px] leading-6" : "text-[24px] leading-8"}`}>{mesure.valeur}</p>
      {(mesure.detail || mesure.repere) && (
        <p className="m-0 text-[12.5px] leading-4 text-muted">{mesure.detail ?? mesure.repere}</p>
      )}
      {(mesure.feu || mesure.aSaisir || mesure.saisie) && (
        <p className="m-0 mt-1 flex flex-wrap items-center gap-2">
          {mesure.feu ? <Feu_ feu={mesure.feu} /> : null}
          {mesure.aSaisir ? <span className="text-[12px] leading-4 font-medium text-muted">À saisir</span> : null}
          {mesure.saisie ? <BoutonSaisie mesure={mesure} /> : null}
        </p>
      )}
    </div>
  );
}

/* ---------- Carte de santé d'une activité ---------- */

/** Le visuel qui a du sens pour le métier : mortalité contre limite (élevage), rendement (transformation), hectares (services), travail fait (cultures). */
function VisuelMetier({ carte, compact = false }: { carte: DonneesCarte; compact?: boolean }) {
  const a = activite(carte.activiteId);
  const c = cyclesEnCours().find((x) => x.id === carte.cycleId);
  if (!a || !c) return null;
  if (a.type_activite === "animal") {
    const m = mortaliteDuCycle(c);
    if (m) {
      return (
        <JaugeSemi
          valeur={m.pct}
          max={Math.max(m.limitePct * 2, m.pct * 1.25, 1)}
          repere={m.limitePct}
          feu={m.feu}
          centre={formatPct(m.pct)}
          largeur={compact ? 70 : 120}
          libelle={`Mortalité : ${formatPct(m.pct)}, limite du plan ${formatPct(m.limitePct)}. ${MOT_FEU[m.feu]}.`}
        />
      );
    }
  }
  if (a.type_activite === "transformation") {
    const r = rendementTransformation(c);
    if (r) return <AnneauCentre pct={r.pct} taille={compact ? 46 : 72} libelle={`Rendement : ${Math.round(r.pct)} % de la matière devient produit fini.`} />;
  }
  if (a.type_activite === "services") {
    const h = hectaresFaits(c);
    return <AnneauCentre pct={h.pct} taille={compact ? 46 : 72} libelle={`Hectares faits : ${Math.round(h.pct)} %.`} />;
  }
  const av = avancementTemps(c);
  return <AnneauCentre pct={av.faitPct} taille={compact ? 46 : 72} teinte={av.feu === "vert" ? "marque" : av.feu} libelle={`Travail fait : ${Math.round(av.faitPct)} % des tâches.`} />;
}

const PRIORITE_MESURE: Record<Feu, number> = { rouge: 0, orange: 1, vert: 2 };

export function CarteSanteActivite({ carte, densite = "niveau", auteur, condense = false }: { carte: DonneesCarte; densite?: DensiteCarte; auteur?: string; condense?: boolean }) {
  const n = densite === "supervision" ? 1 : densite === "complet" ? carte.mesures.length : nbIndicateursSelonNiveau(carte.niveau, carte.mesures.length);
  const toutes = carte.mesures.slice(0, n);
  const phare = toutes[0];
  const a = activite(carte.activiteId);
  const c = cyclesEnCours().find((x) => x.id === carte.cycleId);
  const av = c ? avancementTemps(c) : undefined;

  if (condense && densite !== "complet") {
    const indicateursSupplementaires = Math.max(0, carte.mesures.length - 1);
    return (
      <CarteKpi
        icone={ICONE_ACTIVITE[a?.type_activite ?? ""] ?? LeafIcon}
        classeIcone={TEINTE_ACTIVITE[a?.type_activite ?? ""] ?? ""}
        titre={carte.nom}
        sousTitre={carte.cycleNom}
        href={`/gestion/cycles/${carte.cycleId}`}
        etat={<Feu_ feu={carte.feu} />}
        compact
        className="h-full"
      >
        {phare ? (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-start justify-between gap-2 min-h-[30px]">
              <p className="m-0 min-w-0 flex-1 text-[11.5px] leading-4 font-medium text-[var(--cul-ink-muted)] line-clamp-2">{phare.libelle}</p>
              <span className="flex items-center gap-1 shrink-0">
                <Origine origine={phare.origine} auteur={auteur} compact className="relative z-10" />
                <AideChiffre mesure={phare} />
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 min-h-[48px]">
              <p className="m-0 min-w-0 flex-1 font-title font-bold text-[var(--cul-ink-display)] tabular-nums tracking-normal text-[17px] leading-5">
                {phare.valeur}
              </p>
              <VisuelMetier carte={carte} compact />
            </div>
          </div>
        ) : (
          <div className="flex items-center justify-end min-h-[76px]">
            <VisuelMetier carte={carte} compact />
          </div>
        )}

        <div className="flex flex-col gap-1 min-h-[28px]">
          {av ? (
            <>
              <BarreRepere
                pct={av.faitPct}
                repere={av.tempsPct}
                feu={av.feu}
                libelle={`Avancement : ${av.faites} tâches faites sur ${av.total}, ${Math.round(av.tempsPct)} % du temps passé. ${MOT_FEU[av.feu]}.`}
              />
              <p className="m-0 text-[11.5px] leading-4 text-[var(--cul-ink-muted)] tabular-nums">
                {av.faites}/{av.total} tâches · {Math.round(av.tempsPct)}&nbsp;% temps
              </p>
            </>
          ) : null}
        </div>

        <div className="mt-auto pt-2.5 border-t border-border/70 flex items-center justify-between gap-2">
          <span className="text-[11.5px] leading-4 font-medium text-[var(--cul-ink-muted)] whitespace-nowrap">
            {indicateursSupplementaires > 0 ? `+${indicateursSupplementaires} suivis` : "Détail"}
          </span>
          <span className="inline-flex items-center gap-1 text-[12px] font-semibold text-t-brand whitespace-nowrap">
            Gérer
            <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </span>
        </div>
      </CarteKpi>
    );
  }

  const resteTrie = toutes
    .slice(1)
    .map((m, idx) => ({ m, idx }))
    .sort((x, y) => (PRIORITE_MESURE[x.m.feu ?? "vert"] - PRIORITE_MESURE[y.m.feu ?? "vert"]) || x.idx - y.idx)
    .map((x) => x.m);
  const cacheesCount = carte.mesures.length - toutes.length;
  return (
    <CarteKpi
      icone={ICONE_ACTIVITE[a?.type_activite ?? ""] ?? LeafIcon}
      classeIcone={TEINTE_ACTIVITE[a?.type_activite ?? ""] ?? ""}
      titre={carte.nom}
      sousTitre={carte.cycleNom}
      href={`/gestion/cycles/${carte.cycleId}`}
      etat={<Feu_ feu={carte.feu} />}
    >
      <p className="m-0 text-[14px] leading-5 text-foreground">{carte.phrase}</p>
      <div className="flex items-center justify-between gap-4">
        {phare ? <LigneMesure mesure={phare} auteur={auteur} phare className="flex-1" /> : <span className="flex-1" />}
        <VisuelMetier carte={carte} />
      </div>
      {av && (
        <div className="flex flex-col gap-1.5">
          <BarreRepere
            pct={av.faitPct}
            repere={av.tempsPct}
            feu={av.feu}
            libelle={`Avancement : ${av.faites} tâches faites sur ${av.total}, ${Math.round(av.tempsPct)} % du temps passé. ${MOT_FEU[av.feu]}.`}
          />
          <p className="m-0 text-[12px] leading-4 text-muted">
            Travail fait : {av.faites} sur {av.total} · trait : {Math.round(av.tempsPct)}&nbsp;% du temps passé
          </p>
        </div>
      )}
      {resteTrie.length > 0 && (
        <ul className="m-0 p-0 pt-2 list-none divide-y divide-[var(--ork-use-border-default)] border-t border-border">
          {resteTrie.map((m) => (
            <LigneMesure key={m.id} mesure={m} auteur={auteur} className="py-2.5 first:pt-1 last:pb-0" />
          ))}
        </ul>
      )}
      {carte.precedent && (
        <p className="m-0 text-[13px] leading-5 text-muted rounded-[var(--ork-use-radius-control)] bg-sunken px-3 py-2">
          <span className="font-semibold text-foreground">{carte.precedent.libelle}</span> : le gain a été de {carte.precedent.ecartPct >= 0 ? "+" : "−"}
          {Math.abs(carte.precedent.ecartPct)}&nbsp;% par rapport au prévu.
        </p>
      )}
      <p className="m-0 pt-1 inline-flex items-center gap-1 text-[13px] font-semibold text-t-brand">
        {cacheesCount > 0 ? `Ouvrir le cycle (${cacheesCount} chiffre${cacheesCount > 1 ? "s" : ""} de plus)` : "Ouvrir le cycle"}
        <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
      </p>
    </CarteKpi>
  );
}

/* ---------- À décider maintenant ---------- */

export function ListeADecider({ lignes, compact = false }: { lignes: AlerteCalculee[]; compact?: boolean }) {
  if (lignes.length === 0) {
    return (
      <p className="m-0 flex items-center gap-3 py-3 text-[14px] leading-5 text-muted">
        <Feu_ feu="vert" />
        Rien à décider pour le moment.
      </p>
    );
  }
  return (
    <ol className="m-0 p-0 list-none divide-y divide-[var(--ork-use-border-default)]">
      {lignes.map((a, i) => (
        <li
          key={a.id}
          className={`@container flex flex-col ${
            compact
              ? "gap-2 py-2.5 first:pt-0 last:pb-0 @sm:flex-row @sm:items-center @sm:justify-between @sm:gap-3"
              : "gap-2.5 py-3.5 first:pt-0 last:pb-0 @sm:flex-row @sm:items-center @sm:justify-between @sm:gap-4"
          }`}
        >
          <div className="min-w-0 flex-1 flex flex-col items-start gap-1">
            {a.feu ? <Feu_ feu={a.feu} /> : null}
            <p className={`m-0 text-foreground tracking-normal break-words ${compact ? "text-[13px] leading-[18px] font-medium" : "text-[14.5px] leading-6"}`}>{a.message}</p>
          </div>
          <Link
            href={a.action.href}
            className={`cul-focus shrink-0 self-start @sm:self-center dash-action ${compact ? "!h-7 !min-h-7 !px-2.5 !text-[12px] !rounded-[8px]" : ""} ${i === 0 ? "" : "dash-action-contour"}`}
          >
            {a.action.libelle}
            <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </li>
      ))}
    </ol>
  );
}
