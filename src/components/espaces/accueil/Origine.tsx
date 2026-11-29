"use client";

import React from "react";
import { Tooltip } from "antd";
import type { OrigineChiffre } from "@/lib/demo";

const LIBELLE: Record<OrigineChiffre, string> = {
  reference: "Référence",
  estimation: "Estimation",
  ajustee: "Ajustée au terrain",
  saisie: "Saisi par toi",
  proposee: "Proposé par Cultisia",
  calcule: "Calculé",
  mesure: "Mesuré",
};

const AIDE: Record<OrigineChiffre, string> = {
  reference: "Valeur du référentiel agricole de Cultiso.",
  estimation: "Estimation non validée par un expert.",
  ajustee: "Référence corrigée selon tes réponses sur le terrain.",
  saisie: "Valeur entrée par toi ou ton équipe.",
  proposee: "Suggestion de Cultisia, pas encore confirmée.",
  calcule: "Résultat calculé à partir de chiffres saisis ou validés.",
  mesure: "Mesure d'un capteur, de la météo ou d'un satellite.",
};

/**
 * Origine d'un chiffre, version discrète : un point de teinte et le mot en gris, le détail au survol ou au toucher.
 * Le texte reste en jeton de texte ; seule la pastille porte la teinte (DESIGN-FRONT.md §6.5).
 */
export function Origine({ origine, detail, className = "", compact = false }: { origine: OrigineChiffre; detail?: string; className?: string; compact?: boolean }) {
  const aide = detail ? `${AIDE[origine]} ${detail}` : AIDE[origine];
  return (
    <Tooltip title={aide} placement="topRight" trigger={["hover", "focus", "click"]}>
      <span
        tabIndex={0}
        role="note"
        aria-label={`Origine : ${LIBELLE[origine].toLowerCase()}. ${aide}`}
        className={`cul-focus inline-flex items-center gap-1.5 rounded text-[12px] leading-4 font-medium text-muted cursor-help select-none ${compact ? "p-2 -m-2" : ""} ${className}`}
      >
        <span aria-hidden="true" className={`cul-teinte-${origine} ${compact ? "w-2 h-2" : "w-1.5 h-1.5"} rounded-full shrink-0`} style={{ background: "var(--cul-teinte)" }} />
        {compact ? <span className="sr-only">{LIBELLE[origine]}</span> : LIBELLE[origine]}
      </span>
    </Tooltip>
  );
}
