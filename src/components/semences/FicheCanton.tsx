"use client";

import React from "react";
import type { Constat } from "@/domaines/terrain/interpretation";
import { lireSolCanton, type Canton } from "@/referentiel/semences";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { Carte } from "@/components/espaces/Structure";

const TON: Record<Constat["ton"], string> = { bon: "text-t-brand", attention: "text-t-action", alerte: "text-t-action font-bold", neutre: "text-muted" };
const nombre = (v: number) => new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 0 }).format(v);

/** Le sol moyen d'un canton, en phrases simples, avec le chiffre à côté. */
export function FicheCanton({ canton }: { canton: Canton }) {
  const { constats } = lireSolCanton(canton);
  const faits = [
    canton.population_2022 !== null && `${nombre(canton.population_2022)} habitants en 2022`,
    `${nombre(canton.superficie_ha)} ha`,
    canton.part_cultivee_pct !== null && `${nombre(canton.part_cultivee_pct)} % de terres cultivées`,
  ].filter(Boolean);
  return (
    <Carte aria-labelledby="titre-canton" className="flex flex-col gap-3">
      <div className="min-w-0">
        <div>
          <div className="flex items-center gap-1.5">
            <h2 id="titre-canton" className="m-0 font-title font-semibold text-foreground text-[16px] leading-6">{canton.nom}</h2>
            <OrigineBadge origine="estimation" detail="Moyenne du canton tirée de cartes de sols modélisées, pas d'une analyse de ton champ." />
          </div>
          <p className="m-0 text-[13px] leading-5 text-muted">{canton.prefecture}, {canton.region} · {faits.join(" · ")}</p>
          <p className="m-0 mt-1 text-[13.5px] leading-5 text-foreground">Zone de production : {canton.zone_production}{canton.zone_secondaire ? ` (une partie en « ${canton.zone_secondaire} »)` : ""}</p>
        </div>
      </div>
      <ul className="m-0 p-0 list-none grid gap-x-6 gap-y-3 grid-cols-1 md:grid-cols-2">
        {constats.map((c) => (
          <li key={c.cle}>
            <div className="flex items-baseline justify-between gap-3">
              <span className={`text-[14px] leading-5 font-semibold ${TON[c.ton]}`}>{c.titre}</span>
              {c.valeur && <span className="text-right text-[12.5px] font-mono-numbers text-muted">{c.valeur}</span>}
            </div>
            <p className="m-0 mt-0.5 text-[13.5px] leading-5 text-foreground">{c.phrase}</p>
          </li>
        ))}
      </ul>
      {canton.carbone_incertain && <p className="m-0 text-[13px] leading-5 text-muted">Matière organique incertaine ici : les deux cartes de sols donnent des valeurs très différentes.</p>}
      <p className="m-0 text-[12px] leading-5 text-muted">
        C&apos;est la moyenne du canton : ton champ peut être différent, seule une analyse de sol le dira. Sources : iSDAsoil et ISRIC SoilGrids (CC BY 4.0), Géodata Togo, INSEED (RGPH-5).
      </p>
    </Carte>
  );
}
