"use client";

import React from "react";
import { Input, InputNumber, Select, Switch } from "antd";
import type { ChampSurMesure, ValeurChampJsonb } from "@/lib/entreprise/options";

interface ChampsJsonbSectionProps {
  champs: ChampSurMesure[];
  valeurs: Record<string, ValeurChampJsonb>;
  onChange: (champId: string, valeur: ValeurChampJsonb | null) => void;
  titre?: string;
}

/**
 * Affiche les suivis sur mesure (JSONB) actifs pour une entité (tâche, saisie du Journal ou cycle).
 */
export function ChampsJsonbSection({
  champs,
  valeurs,
  onChange,
  titre = "Suivis sur mesure",
}: ChampsJsonbSectionProps) {
  if (champs.length === 0) return null;

  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">{titre}</span>
        <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-sunken border border-border text-muted">
          JSONB
        </span>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {champs.map((ch) => {
          const val = valeurs[ch.id];
          const inputId = `jsonb-${ch.id}`;

          if (ch.type === "booleen") {
            return (
              <div
                key={ch.id}
                className="p-2.5 rounded-[var(--ork-use-radius-control)] border border-border bg-sunken flex items-center justify-between gap-3"
              >
                <label htmlFor={inputId} className="text-[13px] font-medium text-foreground">
                  {ch.nom}
                </label>
                <Switch
                  id={inputId}
                  checked={Boolean(val)}
                  onChange={(v) => onChange(ch.id, v)}
                />
              </div>
            );
          }

          if (ch.type === "liste") {
            return (
              <div key={ch.id}>
                <label htmlFor={inputId} className="block text-[12.5px] font-semibold text-muted mb-1">
                  {ch.nom}
                </label>
                <Select
                  id={inputId}
                  allowClear
                  className="w-full"
                  placeholder="Choisir..."
                  value={typeof val === "string" ? val : undefined}
                  onChange={(v) => onChange(ch.id, v ?? null)}
                  options={(ch.optionsListe ?? []).map((o) => ({ value: o, label: o }))}
                />
              </div>
            );
          }

          if (ch.type === "nombre" || ch.type === "montant_fcfa") {
            return (
              <div key={ch.id}>
                <label htmlFor={inputId} className="block text-[12.5px] font-semibold text-muted mb-1">
                  {ch.nom} {ch.type === "montant_fcfa" ? "(FCFA)" : ch.unite ? `(${ch.unite})` : ""}
                </label>
                <InputNumber
                  id={inputId}
                  className="w-full"
                  value={typeof val === "number" ? val : null}
                  onChange={(v) => onChange(ch.id, v === null || v === undefined ? null : Number(v))}
                />
              </div>
            );
          }

          if (ch.type === "date") {
            return (
              <div key={ch.id}>
                <label htmlFor={inputId} className="block text-[12.5px] font-semibold text-muted mb-1">
                  {ch.nom}
                </label>
                <Input
                  id={inputId}
                  type="date"
                  value={typeof val === "string" ? val : ""}
                  onChange={(e) => onChange(ch.id, e.target.value || null)}
                />
              </div>
            );
          }

          return (
            <div key={ch.id}>
              <label htmlFor={inputId} className="block text-[12.5px] font-semibold text-muted mb-1">
                {ch.nom}
              </label>
              <Input
                id={inputId}
                placeholder={ch.type === "lot" ? "Ex. LOT-2026-04" : "Saisir..."}
                value={typeof val === "string" ? val : val !== undefined ? String(val) : ""}
                onChange={(e) => onChange(ch.id, e.target.value || null)}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
