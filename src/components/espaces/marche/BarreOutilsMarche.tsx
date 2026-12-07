"use client";

import React from "react";
import { Input, Select } from "antd";
import {
  ChartSquareIcon,
  ChecklistMinimalisticIcon,
  CloseIcon,
  LayersMinimalisticIcon,
  MagnifierIcon,
  RestartIcon,
} from "@solar-icons/react/linear";

export interface OptionFacette<T extends string = string> {
  cle: T;
  libelle: string;
  compteur: number;
}

export interface FiltreActifChip {
  cle: string;
  libelle: string;
  onRetirer: () => void;
}

export type ModeAffichageMarche = "grille" | "tableau";

interface BarreOutilsMarcheProps<T extends string> {
  recherche: string;
  onRecherche: (val: string) => void;
  placeholderRecherche: string;
  ariaLabelRecherche: string;
  facettes: readonly OptionFacette<T>[];
  facetteActive: T;
  onFacette: (val: T) => void;
  selectSecondaire?: {
    valeur: string;
    onChange: (val: string) => void;
    options: { value: string; label: string }[];
    ariaLabel: string;
  };
  tri?: {
    valeur: string;
    onChange: (val: string) => void;
    options: { value: string; label: string }[];
    ariaLabel: string;
  };
  modeVue?: ModeAffichageMarche;
  onModeVue?: (mode: ModeAffichageMarche) => void;
  afficherKpis?: boolean;
  onToggleKpis?: () => void;
  filtresActifs?: readonly FiltreActifChip[];
  onReinitialiser?: () => void;
}

/**
 * Barre de commande B2B unifiée (recherche, facettes à compteurs temps réel, tri, bascule Grille/Tableau et pilules actives).
 */
export function BarreOutilsMarche<T extends string>({
  recherche,
  onRecherche,
  placeholderRecherche,
  ariaLabelRecherche,
  facettes,
  facetteActive,
  onFacette,
  selectSecondaire,
  tri,
  modeVue,
  onModeVue,
  afficherKpis,
  onToggleKpis,
  filtresActifs = [],
  onReinitialiser,
}: BarreOutilsMarcheProps<T>) {
  return (
    <div className="dash-carte p-3 sm:p-4 flex flex-col gap-3 min-w-0">
      {/* Ligne 1 : Recherche + sélecteurs + bascules (wrap fluide sans débordement horizontal) */}
      <div className="flex flex-wrap items-center gap-2.5 min-w-0">
        <div className="flex-1 basis-[210px] min-w-0">
          <Input
            size="large"
            allowClear
            value={recherche}
            onChange={(e) => onRecherche(e.target.value)}
            placeholder={placeholderRecherche}
            prefix={<MagnifierIcon className="w-4 h-4 text-muted" aria-hidden="true" />}
            aria-label={ariaLabelRecherche}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
          {selectSecondaire && (
            <Select
              size="large"
              value={selectSecondaire.valeur}
              onChange={selectSecondaire.onChange}
              options={selectSecondaire.options}
              aria-label={selectSecondaire.ariaLabel}
              className="min-w-[140px] max-w-full"
            />
          )}

          {tri && (
            <Select
              size="large"
              value={tri.valeur}
              onChange={tri.onChange}
              options={tri.options}
              aria-label={tri.ariaLabel}
              className="min-w-[140px] max-w-full"
            />
          )}

          {modeVue && onModeVue && (
            <div
              role="group"
              aria-label="Mode d'affichage"
              className="inline-flex items-center gap-1 rounded-full bg-sunken p-1 shrink-0"
            >
              <button
                type="button"
                aria-pressed={modeVue === "grille"}
                onClick={() => onModeVue("grille")}
                className="cul-focus cul-pill-tab !min-h-8 !px-3 !text-[12.5px]"
              >
                <LayersMinimalisticIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Grille</span>
              </button>
              <button
                type="button"
                aria-pressed={modeVue === "tableau"}
                onClick={() => onModeVue("tableau")}
                className="cul-focus cul-pill-tab !min-h-8 !px-3 !text-[12.5px]"
              >
                <ChecklistMinimalisticIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Tableau</span>
              </button>
            </div>
          )}

          {onToggleKpis && afficherKpis !== undefined && (
            <button
              type="button"
              aria-pressed={afficherKpis}
              onClick={onToggleKpis}
              className={`cul-focus inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full border text-[12.5px] font-semibold cursor-pointer transition-colors shrink-0 ${
                afficherKpis
                  ? "border-border bg-surface text-foreground hover:bg-sunken"
                  : "border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)] text-[var(--cul-pill-active-fg)]"
              }`}
              title={afficherKpis ? "Masquer les indicateurs clés" : "Afficher les indicateurs clés"}
            >
              <ChartSquareIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{afficherKpis ? "Chiffres" : "Afficher chiffres"}</span>
            </button>
          )}
        </div>
      </div>

      {/* Ligne 2 : Pilules de facettes avec compteurs temps réel */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrer par catégorie ou statut">
          {facettes.map((f) => {
            const actif = facetteActive === f.cle;
            return (
              <button
                key={f.cle}
                type="button"
                aria-pressed={actif}
                onClick={() => onFacette(f.cle)}
                className="cul-focus cul-pill-tab !min-h-9 !px-3.5 !text-[12.5px]"
              >
                <span>{f.libelle}</span>
                <span
                  className={`tabular-nums text-[11px] px-1.5 py-0.5 rounded-full ${
                    actif
                      ? "bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)] font-semibold"
                      : "bg-surface text-muted"
                  }`}
                >
                  {f.compteur}
                </span>
              </button>
            );
          })}
        </div>

        {filtresActifs.length > 0 && onReinitialiser && (
          <button
            type="button"
            onClick={onReinitialiser}
            className="cul-focus inline-flex items-center gap-1 min-h-9 px-2.5 rounded-[var(--ork-use-radius-control)] border-0 bg-transparent text-[12.5px] font-semibold text-t-brand hover:bg-sunken cursor-pointer transition-colors"
          >
            <RestartIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>Réinitialiser</span>
          </button>
        )}
      </div>

      {/* Ligne 3 conditionnelle : Pilules de filtres actifs */}
      {filtresActifs.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5" aria-label="Filtres actifs">
          <span className="text-[11.5px] font-medium text-muted mr-1">Actifs :</span>
          {filtresActifs.map((chip) => (
            <button
              key={chip.cle}
              type="button"
              onClick={chip.onRetirer}
              className="cul-focus marche-pill-filtre"
              aria-label={`Retirer le filtre ${chip.libelle}`}
            >
              <span>{chip.libelle}</span>
              <CloseIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
