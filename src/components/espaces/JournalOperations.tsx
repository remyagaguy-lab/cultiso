"use client";

import React, { useMemo, useState } from "react";
import { Input } from "antd";
import { MagnifierIcon } from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { OrigineBadge } from "./Pastilles";
import { Carte, TitreSection } from "./Structure";
import { formatFcfa, jourRelatif, membre as trouverMembre, type Operation } from "@/lib/demo";

export interface OperationJournal extends Operation {
  cycleNom: string;
}

const LIBELLE_OP: Record<string, string> = {
  depense: "Dépense",
  recette: "Recette",
  transfert_interne: "Transfert interne",
  observation: "Observation",
};

type FiltreOp = "tous" | "depense" | "recette" | "observation";

export function JournalOperations({ operations }: { operations: OperationJournal[] }) {
  const { optionsEntreprise } = useDemo();
  const [filtre, setFiltre] = useState<FiltreOp>("tous");
  const [recherche, setRecherche] = useState("");
  const [cycleFiltre, setCycleFiltre] = useState<string>("tous");

  const cycles = useMemo(() => {
    const noms = new Set<string>();
    for (const o of operations) {
      if (o.cycleNom) noms.add(o.cycleNom);
    }
    return [...noms];
  }, [operations]);

  const filtrees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return operations.filter((o) => {
      if (filtre === "depense" && o.type !== "depense" && o.type !== "transfert_interne") return false;
      if (filtre === "recette" && o.type !== "recette") return false;
      if (filtre === "observation" && o.type !== "observation") return false;
      if (cycleFiltre !== "tous" && o.cycleNom !== cycleFiltre) return false;
      if (q && !o.libelle.toLowerCase().includes(q) && !o.cycleNom.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [operations, filtre, cycleFiltre, recherche]);

  const totaux = useMemo(() => {
    let depenses = 0;
    let recettes = 0;
    for (const o of filtrees) {
      if (o.type === "recette") recettes += o.montant ?? 0;
      else if (o.type === "depense" || o.type === "transfert_interne") depenses += o.montant ?? 0;
    }
    return { depenses, recettes };
  }, [filtrees]);

  return (
    <section aria-labelledby="titre-liste" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <TitreSection titre={`Historique des saisies (${filtrees.length})`} id="titre-liste" />
        <div className="flex flex-wrap items-center gap-3 text-[13px] font-mono-numbers tabular-nums">
          <span className="text-[var(--cul-feu-rouge-fg)] font-semibold">-{formatFcfa(totaux.depenses)}</span>
          <span className="text-[var(--cul-feu-vert-fg)] font-semibold">+{formatFcfa(totaux.recettes)}</span>
        </div>
      </div>

      {/* Barre de filtres façon ClickUp */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-[var(--ork-use-radius-control)] border border-border bg-surface px-3 py-2">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              ["tous", "Toutes"],
              ["depense", "Dépenses"],
              ["recette", "Recettes"],
              ["observation", "Observations"],
            ] as const
          ).map(([cle, lib]) => (
            <button
              key={cle}
              type="button"
              aria-pressed={filtre === cle}
              onClick={() => setFiltre(cle)}
              className={`cul-focus min-h-8 px-2.5 rounded-[var(--ork-use-radius-control)] border text-[12px] font-semibold cursor-pointer transition-colors ${
                filtre === cle
                  ? "border-primary bg-selected text-t-brand"
                  : "border-border bg-transparent text-muted hover:text-foreground hover:bg-sunken"
              }`}
            >
              {lib}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {cycles.length > 1 && (
            <select
              aria-label="Filtrer par cycle"
              value={cycleFiltre}
              onChange={(e) => setCycleFiltre(e.target.value)}
              className="cul-focus min-h-8 px-2.5 rounded-[var(--ork-use-radius-control)] border border-border bg-background text-[12px] text-foreground"
            >
              <option value="tous">Tous les cycles</option>
              {cycles.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          )}
          <div className="w-[180px]">
            <Input
              size="middle"
              allowClear
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Filtrer…"
              prefix={<MagnifierIcon className="w-3.5 h-3.5 text-muted" aria-hidden="true" />}
              aria-label="Rechercher dans le journal"
            />
          </div>
        </div>
      </div>

      <Carte className="!p-0 overflow-hidden">
        {filtrees.length > 0 ? (
          <ul className="m-0 p-0 list-none divide-y divide-border" aria-live="polite">
            {filtrees.map((o) => {
              const estRecette = o.type === "recette";
              const estObs = o.type === "observation";
              const pastille = estRecette
                ? "bg-[var(--cul-feu-vert-bg)] text-[var(--cul-feu-vert-fg)]"
                : estObs
                  ? "bg-sunken text-muted"
                  : "bg-[var(--cul-feu-orange-bg)] text-[var(--cul-feu-orange-fg)]";

              return (
                <li key={o.id} className="flex items-start justify-between gap-3 px-4 py-3 hover:bg-sunken/40 transition-colors">
                  <div className="min-w-0 flex-1 flex flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${pastille}`}>
                        {LIBELLE_OP[o.type] ?? o.type}
                      </span>
                      <p className="m-0 text-[15px] leading-5 font-medium text-foreground">{o.libelle}</p>
                    </div>
                    <p className="m-0 text-[12px] leading-5 text-muted flex flex-wrap items-center gap-x-2 gap-y-1">
                      <span className="font-medium text-foreground/80">{o.cycleNom}</span>
                      <span>·</span>
                      <span>{jourRelatif(o.jour)}</span>
                      {trouverMembre(o.membre_id ?? "") && (
                        <>
                          <span>·</span>
                          <span>{trouverMembre(o.membre_id ?? "")?.nom.split(" ")[0]}</span>
                        </>
                      )}
                      <OrigineBadge origine={o.type === "transfert_interne" ? "calcule" : "saisie"} simple />
                    </p>
                    {o.donnees && Object.keys(o.donnees).length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pt-0.5">
                        {Object.entries(o.donnees).map(([chId, val]) => {
                          const champ = optionsEntreprise.champs.find((ch) => ch.id === chId);
                          const libelle = champ?.nom ?? chId;
                          const affiche = typeof val === "boolean" ? (val ? "Oui" : "Non") : String(val);
                          return (
                            <span
                              key={chId}
                              className="text-[11px] font-medium px-2 py-0.5 rounded bg-sunken border border-border text-muted"
                            >
                              {libelle} : <strong className="text-foreground">{affiche}{champ?.unite ? ` ${champ.unite}` : ""}</strong>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                  {o.montant !== undefined && (
                    <span
                      className={`font-mono-numbers tabular-nums font-bold shrink-0 text-[15px] ${
                        estRecette ? "text-[var(--cul-feu-vert-fg)]" : "text-foreground"
                      }`}
                    >
                      {estRecette ? "+" : o.type === "transfert_interne" ? "" : "-"}
                      {formatFcfa(o.montant)}
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="p-6 text-center">
            <p className="m-0 text-[14px] text-muted">Aucune saisie ne correspond à ces filtres.</p>
          </div>
        )}
      </Carte>
    </section>
  );
}
