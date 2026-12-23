"use client";

import React from "react";
import Link from "next/link";
import { CheckCircleIcon, DangerTriangleIcon, CloseCircleIcon } from "@solar-icons/react/linear";
import { jourRelatif, type Feu } from "@/lib/demo";
import {
  fcfa,
  montantCompact,
  type Frise as DonneesFrise,
  type LigneCycleBudget,
  type MargeCycle,
  type PartCharge,
} from "@/lib/demo/accueil";
import "./accueil.css";
import "@/components/espaces/dashboard/dashboard.css";

const MOT_FEU: Record<Feu, string> = { vert: "Dans les temps", orange: "À surveiller", rouge: "Dépassé" };
const ICONE_FEU = { vert: CheckCircleIcon, orange: DangerTriangleIcon, rouge: CloseCircleIcon } as const;

function classeTeinte(feu: Feu): string {
  return feu === "orange" ? "acc-teinte-orange" : feu === "rouge" ? "acc-teinte-rouge" : "";
}

/* ---------- Prévu contre réel : liste de jauges alignées ---------- */

/**
 * Une jauge par cycle : le remplissage dit la part du budget dépensée, le trait noir la part du calendrier écoulée.
 * Teinte de la marque quand tout va bien ; orange ou rouge avec pictogramme et mot sinon.
 */
export function PrevuReel({ lignes }: { lignes: LigneCycleBudget[] }) {
  return (
    <ul className="m-0 p-0 list-none space-y-5">
      {lignes.map((l) => {
        const Icone = ICONE_FEU[l.feu];
        return (
          <li key={l.id}>
            <div className="flex items-baseline justify-between gap-3">
              <p className="m-0 min-w-0 text-[14px] leading-5 font-semibold text-foreground truncate">
                <Link href={`/gestion/cycles/${l.id}/budget`} className="cul-focus inline-flex items-center min-h-(--cible-tactile) -my-3 text-foreground no-underline hover:underline">
                  {l.activite}
                </Link>
              </p>
              <p className="m-0 shrink-0 text-[13px] leading-5 text-muted tabular-nums">
                <span className="font-semibold text-foreground">{Math.round(l.pct)} %</span> · {montantCompact(l.reel)} sur {montantCompact(l.prevu)}
              </p>
            </div>
            <div
              role="img"
              aria-label={`${l.activite} : ${Math.round(l.pct)} % du budget dépensé, ${fcfa(l.reel)} sur ${fcfa(l.prevu)}. ${Math.round(l.temps)} % du calendrier écoulé. ${MOT_FEU[l.feu]}.`}
              className={`acc-piste mt-2 ${classeTeinte(l.feu)}`}
            >
              <span className="acc-remplissage" style={{ width: `${Math.min(100, l.pct)}%` }} />
              <span className="acc-repere" style={{ left: `calc(${Math.min(100, l.temps)}% - 1px)` }} />
            </div>
            {l.feu !== "vert" && (
              <p className="m-0 mt-1.5 inline-flex items-center gap-1 text-[12px] leading-4 font-semibold" style={{ color: `var(--cul-feu-${l.feu}-fg)` }}>
                <Icone className="w-3.5 h-3.5" aria-hidden="true" />
                {MOT_FEU[l.feu]}
              </p>
            )}
          </li>
        );
      })}
      <li className="list-none">
        <p className="m-0 inline-flex items-center gap-2 text-[12px] leading-4 text-muted">
          <span aria-hidden="true" className="inline-block w-0.5 h-3 rounded-sm" style={{ background: "var(--ork-use-text-default)" }} />
          Part du calendrier écoulée
        </p>
      </li>
    </ul>
  );
}

/* ---------- Répartition des charges : barres classées, une seule teinte ---------- */

export function Charges({ parts }: { parts: PartCharge[] }) {
  const max = Math.max(...parts.map((p) => p.montant), 1);
  return (
    <ul className="m-0 p-0 list-none space-y-3.5">
      {parts.map((p, i) => (
        <li key={p.cle} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 items-baseline">
          <p className="m-0 text-[14px] leading-5 text-foreground truncate">{p.libelle}</p>
          <p className="m-0 text-[13px] leading-5 text-muted tabular-nums text-right">
            <span className="font-semibold text-foreground">{montantCompact(p.montant)}</span> · {Math.round(p.part * 100)} %
          </p>
          <div
            role="img"
            aria-label={`${p.libelle} : ${fcfa(p.montant)}, ${Math.round(p.part * 100)} % des charges prévues`}
            className="col-span-2 h-2.5 rounded-full overflow-hidden"
            style={{ background: "color-mix(in srgb, var(--ork-use-text-brand) 10%, var(--ork-use-surface-raised))" }}
          >
            <div
              className="h-full rounded-full"
              style={{
                width: `${(p.montant / max) * 100}%`,
                background: i === 0 ? "var(--ork-use-text-brand)" : "color-mix(in srgb, var(--ork-use-text-brand) 45%, var(--ork-use-surface-raised))",
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Marges prévues : barres classées ---------- */

export function Marges({ marges }: { marges: MargeCycle[] }) {
  const max = Math.max(...marges.map((m) => m.marge), 1);
  return (
    <ul className="m-0 p-0 list-none space-y-3.5">
      {marges.map((m) => (
        <li key={m.id} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 gap-y-1.5 items-baseline">
          <p className="m-0 text-[14px] leading-5 text-foreground truncate">{m.activite}</p>
          <p className="m-0 text-[14px] leading-5 font-semibold text-foreground tabular-nums text-right">{fcfa(m.marge)}</p>
          <div
            role="img"
            aria-label={`${m.activite} : marge prévue de ${fcfa(m.marge)}`}
            className="col-span-2 h-2.5 rounded-full overflow-hidden"
            style={{ background: "color-mix(in srgb, var(--ork-use-text-brand) 10%, var(--ork-use-surface-raised))" }}
          >
            <div className="h-full rounded-full" style={{ width: `${Math.max(2, (m.marge / max) * 100)}%`, background: "var(--ork-use-text-brand)" }} />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Frise des cycles ---------- */

/**
 * Calendrier des cycles : une barre par cycle sur une fenêtre commune. La partie écoulée est pleine, la suite en lavis ;
 * un trait vertical repère aujourd'hui. Une liste cachée donne les mêmes dates aux lecteurs d'écran.
 */
export function Frise({ frise }: { frise: DonneesFrise }) {
  const etendue = Math.max(1, frise.fin - frise.debut);
  const pct = (j: number) => Math.max(0, Math.min(100, ((j - frise.debut) / etendue) * 100));
  const graduations = [-30, -15, 0, 15, 30].filter((j) => j > frise.debut + 3 && j < frise.fin - 3);

  return (
    <div>
      <div className="relative">
        {/* Graduations et repère d'aujourd'hui (alignés sur la colonne des barres dès sm) */}
        <div aria-hidden="true" className="hidden sm:block absolute inset-y-0 right-0 left-[152px]">
          {graduations.map((j) => (
            <span key={j} className="absolute top-0 bottom-6" style={{ left: `${pct(j)}%`, borderLeft: `${j === 0 ? 2 : 1}px solid ${j === 0 ? "var(--ork-use-text-brand)" : "var(--ork-use-border-default)"}` }} />
          ))}
        </div>

        <ul className="relative m-0 p-0 list-none flex flex-col gap-3 pb-7">
          {frise.barres.map((b) => {
            const ecoule = Math.min(b.fin, 0);
            const teinteStatut = b.feu === "vert" ? "var(--ork-use-text-brand)" : `var(--cul-feu-${b.feu}-fg)`;
            return (
              <li key={b.id} className="grid sm:grid-cols-[140px_minmax(0,1fr)] gap-x-3 gap-y-1 items-center">
                <p className="m-0 text-[13px] leading-5 font-semibold text-foreground truncate">
                  <Link href={`/gestion/cycles/${b.id}`} className="cul-focus inline-flex items-center py-1 text-foreground no-underline hover:underline">
                    {b.activite}
                  </Link>
                </p>
                <div className="relative h-5" role="img" aria-label={`${b.activite} : du ${jourRelatif(b.debut)} au ${jourRelatif(b.fin)}`}>
                  <span
                    className="absolute top-1/2 -translate-y-1/2 h-4 rounded-full dash-hachure"
                    style={{ left: `${pct(b.debut)}%`, width: `${pct(b.fin) - pct(b.debut)}%`, ["--dash-hachure" as string]: teinteStatut }}
                  />
                  <span
                    className="absolute top-1/2 -translate-y-1/2 h-4 rounded-full"
                    style={{ left: `${pct(b.debut)}%`, width: `${Math.max(0, pct(ecoule) - pct(b.debut))}%`, background: teinteStatut }}
                  />
                </div>
              </li>
            );
          })}
        </ul>

        {/* Axe : aujourd'hui toujours nommé */}
        <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 sm:left-[152px] h-5">
          {graduations.map((j) => (
            <span
              key={j}
              className="absolute -translate-x-1/2 text-[12px] leading-4 whitespace-nowrap"
              style={{ left: `${pct(j)}%`, color: j === 0 ? "var(--ork-use-text-brand)" : "var(--ork-use-text-subtle)", fontWeight: j === 0 ? 700 : 400 }}
            >
              {j === 0 ? "Auj." : j < 0 ? `${j} j` : `+${j} j`}
            </span>
          ))}
        </div>
      </div>

      <ul className="sr-only">
        {frise.barres.map((b) => (
          <li key={b.id}>
            {b.activite}, {b.cycle} : du {jourRelatif(b.debut)} au {jourRelatif(b.fin)}.
          </li>
        ))}
      </ul>
    </div>
  );
}
