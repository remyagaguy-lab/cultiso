"use client";

import React, { useMemo, useState } from "react";
import { Segmented } from "antd";
import { Area, AreaChart, CartesianGrid, ReferenceDot, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { jourRelatif } from "@/lib/demo";
import { fcfa, montantCompact, serieTresorerie } from "@/lib/demo/accueil";

const BRAND = "var(--ork-use-text-brand)";
const TEXTE = "var(--ork-use-text-subtle)";
const GRILLE = "var(--ork-use-border-default)";

type Periode = 14 | 40;

function InfoBulle({ active, payload }: { active?: boolean; payload?: { payload: { jour: number; valeur: number } }[] }) {
  if (!active || !payload?.length) return null;
  const { jour, valeur } = payload[0].payload;
  return (
    <div className="rounded-[var(--ork-use-radius-control)] border border-border bg-surface px-3 py-2 shadow-overlay">
      <p className="m-0 text-[12px] leading-4 text-muted capitalize">{jourRelatif(jour)}</p>
      <p className="m-0 text-[14px] leading-5 font-semibold text-foreground tabular-nums">{fcfa(valeur)}</p>
    </div>
  );
}

function Repere({ label, valeur, detail }: { label: string; valeur: string; detail?: string }) {
  return (
    <div className="min-w-0">
      <p className="m-0 text-[12px] leading-4 text-muted">{label}</p>
      <p className="m-0 text-[16px] leading-6 font-semibold text-foreground">{valeur}</p>
      {detail && <p className="m-0 text-[12px] leading-4 text-muted">{detail}</p>}
    </div>
  );
}

/** Courbe de la trésorerie sur 14 ou 40 jours : une série, trait de 2 px, lavis léger, repères chiffrés au-dessus plutôt que des étiquettes sur le tracé. */
export function GraphTresorerie() {
  const [periode, setPeriode] = useState<Periode>(40);
  const serie = useMemo(() => serieTresorerie(periode), [periode]);
  const dernier = serie[serie.length - 1];
  const plusBas = serie.reduce((m, p) => (p.valeur <= m.valeur ? p : m), serie[0]);
  const plusHaut = serie.reduce((m, p) => (p.valeur > m.valeur ? p : m), serie[0]);
  const debut = serie[0];
  const variation = dernier.valeur - debut.valeur;
  const pas = periode === 14 ? 7 : 10;
  const ticks = serie.map((p) => p.jour).filter((j) => j % pas === 0);

  const resume = `Trésorerie sur ${periode} jours : ${fcfa(dernier.valeur)} aujourd'hui, plus bas à ${fcfa(plusBas.valeur)} ${jourRelatif(plusBas.jour)}, plus haut à ${fcfa(plusHaut.valeur)} ${jourRelatif(plusHaut.jour)}.`;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
        <div className="flex flex-wrap gap-x-8 gap-y-2">
          <Repere label="Aujourd'hui" valeur={fcfa(dernier.valeur)} />
          <Repere label="Plus bas" valeur={fcfa(plusBas.valeur)} detail={jourRelatif(plusBas.jour).replace(/^./, (c) => c.toUpperCase())} />
          <Repere label={`Variation sur ${periode} j`} valeur={`${variation >= 0 ? "+" : "−"}${montantCompact(Math.abs(variation))}`} />
        </div>
        <Segmented<Periode>
          size="middle"
          value={periode}
          onChange={setPeriode}
          aria-label="Période du graphique"
          options={[
            { label: "14 j", value: 14 },
            { label: "40 j", value: 40 },
          ]}
        />
      </div>

      <div role="img" aria-label={resume} className="h-[200px] sm:h-[250px] -ml-1.5">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={serie} margin={{ top: 8, right: 12, bottom: 0, left: 0 }}>
            <CartesianGrid vertical={false} stroke={GRILLE} strokeWidth={1} />
            <XAxis
              dataKey="jour"
              type="number"
              domain={[serie[0].jour, 0]}
              ticks={ticks}
              tickFormatter={(j: number) => (j === 0 ? "Auj." : `${j} j`)}
              tick={{ fill: TEXTE, fontSize: 12 }}
              axisLine={{ stroke: GRILLE }}
              tickLine={false}
              tickMargin={8}
            />
            <YAxis width={52} tickFormatter={(v: number) => montantCompact(v)} tick={{ fill: TEXTE, fontSize: 12 }} axisLine={false} tickLine={false} tickCount={4} domain={["auto", "auto"]} />
            <Tooltip content={<InfoBulle />} cursor={{ stroke: TEXTE, strokeWidth: 1 }} />
            <Area
              type="monotone"
              dataKey="valeur"
              stroke={BRAND}
              strokeWidth={2}
              strokeLinecap="round"
              fill={BRAND}
              fillOpacity={0.1}
              dot={false}
              activeDot={{ r: 4, fill: BRAND, stroke: "var(--ork-use-surface-raised)", strokeWidth: 2 }}
              isAnimationActive={false}
            />
            <ReferenceDot x={dernier.jour} y={dernier.valeur} r={4} fill={BRAND} stroke="var(--ork-use-surface-raised)" strokeWidth={2} />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <table className="sr-only">
        <caption>Trésorerie jour par jour</caption>
        <thead>
          <tr>
            <th scope="col">Jour</th>
            <th scope="col">Solde</th>
          </tr>
        </thead>
        <tbody>
          {serie.map((p) => (
            <tr key={p.jour}>
              <th scope="row">{jourRelatif(p.jour)}</th>
              <td>{fcfa(p.valeur)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
