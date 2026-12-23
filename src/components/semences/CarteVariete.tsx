"use client";

import React from "react";
import { aerer, lireApports, type Variete } from "@/referentiel/semences";
import { FeuPastille } from "@/components/espaces/Pastilles";
import { Carte } from "@/components/espaces/Structure";

function Ligne({ libelle, valeur, large = false }: { libelle: string; valeur: string | null; large?: boolean }) {
  if (!valeur) return null;
  return (
    <div className={large ? "sm:col-span-2" : ""}>
      <dt className="text-[12.5px] leading-4 text-muted">{libelle}</dt>
      <dd className="m-0 mt-0.5 text-[14px] leading-5 text-foreground">{valeur}</dd>
    </div>
  );
}

const enJours = (duree: string | null) => (duree === null ? null : /ans/.test(duree) ? duree : `${duree} jours`);

export function CarteVariete({ v }: { v: Variete }) {
  const apports = lireApports(v.engrais);
  return (
    <Carte as="li" className="flex flex-col gap-3">
      <div>
        <h3 className="m-0 font-title font-semibold text-foreground text-[16px] leading-6">{v.variete}</h3>
        <p className="m-0 text-[13px] leading-5 text-muted">{[v.culture, v.type_variete].filter(Boolean).join(" · ")}</p>
      </div>
      <dl className="m-0 grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2.5">
        <Ligne large libelle="Période de semis" valeur={aerer(v.periode_semis)} />
        <Ligne large libelle="Écartement" valeur={aerer(v.ecartement)} />
        <Ligne libelle="Durée du cycle" valeur={enJours(v.duree_cycle)} />
        <Ligne libelle="Semence par ha" valeur={v.semence_par_ha && `${v.semence_par_ha} ${(v.unite_semence ?? "").replace("/ha", "")}`.trim()} />
        <Ligne libelle="Pluie demandée" valeur={v.pluie_mm_an && `${v.pluie_mm_an} mm par an`} />
        <Ligne libelle="Maximum en essai" valeur={v.rendement_potentiel_t_ha && `${v.rendement_potentiel_t_ha.replace(/\./g, ",")} t/ha`} />
        <Ligne large libelle="Zones conseillées" valeur={v.zones.length ? v.zones.join(", ") : "non précisées"} />
      </dl>
      {apports.length > 0 && (
        <div className="mt-auto rounded-[var(--ork-use-radius-control)] bg-sunken/60 p-3 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="m-0 text-[14px] leading-5 font-semibold text-foreground">Engrais</h4>
            <FeuPastille feu="orange" libelle="En cours de validation" />
          </div>
          <ul className="m-0 p-0 list-none space-y-2">
            {apports.map((a) => (
              <li key={a.dose + a.moment}>
                <span className="block text-[14px] leading-5 font-semibold text-foreground">{a.dose}</span>
                {a.moment && <span className="block text-[13.5px] leading-5 text-muted">{a.moment}</span>}
              </li>
            ))}
          </ul>
          {v.a_verifier && <p className="m-0 text-[12.5px] leading-5 text-muted">À vérifier dans la brochure : {v.a_verifier}.</p>}
        </div>
      )}
    </Carte>
  );
}
