"use client";

import React from "react";
import { Tooltip } from "antd";
import type { OrigineChiffre } from "@/lib/demo";

const LIBELLE: Record<OrigineChiffre, string> = {
  reference: "Valeur Cultiso",
  estimation: "Estimation",
  ajustee: "Ajustée au terrain",
  saisie: "Saisi par toi",
  proposee: "Proposé par Cultisia",
  calcule: "D'après tes saisies",
  mesure: "Mesuré",
};

const AIDE: Record<OrigineChiffre, string> = {
  reference: "Valeur du référentiel agricole de Cultiso.",
  estimation: "Estimation non validée par un expert.",
  ajustee: "Référence corrigée selon tes réponses sur le terrain.",
  saisie: "Valeur entrée par toi ou ton équipe.",
  proposee: "Suggestion de Cultisia, pas encore confirmée.",
  calcule: "Calculé à partir de ce que tu as saisi.",
  mesure: "Mesure d'un capteur, de la météo ou d'un satellite.",
};

/**
 * Origine d'un chiffre, version discrète : un point de teinte et le mot en gris, le détail au survol ou au toucher.
 * Le texte reste en jeton de texte ; seule la pastille porte la teinte (DESIGN-FRONT.md §6.5).
 */
export function Origine({
  origine,
  detail,
  className = "",
  compact = true,
  afficherLibelle = false,
  auteur,
}: {
  origine: OrigineChiffre;
  detail?: string;
  className?: string;
  compact?: boolean;
  afficherLibelle?: boolean;
  /** Prénom de la personne qui a saisi, quand ce n'est pas l'utilisateur connecté : « Saisi par Yao ». */
  auteur?: string;
}) {
  const mot = origine === "saisie" && auteur ? `Saisi par ${auteur}` : LIBELLE[origine];
  const aide = detail ? `${AIDE[origine]} ${detail}` : AIDE[origine];
  const silencieux = compact && !afficherLibelle;
  return (
    <Tooltip title={`${mot} — ${aide}`} placement="topRight" trigger={["hover", "focus", "click"]}>
      <span
        tabIndex={0}
        role="note"
        aria-label={`Origine : ${mot.toLowerCase()}. ${aide}`}
        className={`cul-focus inline-flex items-center gap-1.5 rounded-full text-[12px] leading-4 font-medium text-muted cursor-help select-none hover:bg-sunken/80 transition-colors ${silencieux ? "w-5 h-5 justify-center" : "px-1.5 py-0.5"} ${className}`}
      >
        <span
          aria-hidden="true"
          className={`cul-teinte-${origine} w-2 h-2 rounded-full shrink-0 opacity-75`}
          style={{ background: "var(--cul-teinte)" }}
        />
        {silencieux ? <span className="sr-only">{mot}</span> : <span>{mot}</span>}
      </span>
    </Tooltip>
  );
}
