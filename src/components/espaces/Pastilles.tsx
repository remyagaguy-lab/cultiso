"use client";

import React from "react";
import { Popover, Tooltip } from "antd";
import { CheckCircleIcon, DangerTriangleIcon, CloseCircleIcon } from "@solar-icons/react/linear";
import type { Feu, NiveauAccompagnement, OrigineChiffre } from "@/lib/demo";

/* ---------- Feux vert, orange, rouge (DESIGN-FRONT.md §6.4) ---------- */

const FEU_MOT: Record<Feu, string> = { vert: "Tout va bien", orange: "À surveiller", rouge: "Bloquant" };

/** Pastille + pictogramme + mot : la couleur n'est jamais le seul signal. */
export function FeuPastille({ feu, libelle, className = "" }: { feu: Feu; libelle?: string; className?: string }) {
  const Icone = feu === "vert" ? CheckCircleIcon : feu === "orange" ? DangerTriangleIcon : CloseCircleIcon;
  return (
    <span className={`cul-pastille cul-teinte-${feu} ${className}`} data-feu={feu}>
      <Icone className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{libelle ?? FEU_MOT[feu]}</span>
    </span>
  );
}

/** Niveau d'un contrôle du moteur vers un feu. */
export function feuDeControle(niveau: string): Feu {
  if (niveau === "bloquant") return "rouge";
  if (niveau === "ok") return "vert";
  return "orange";
}

/* ---------- Badge d'origine d'un chiffre (DESIGN-FRONT.md §6.5) ---------- */

const ORIGINE: Record<OrigineChiffre, { libelle: string; aide: string }> = {
  reference: { libelle: "Valeur Cultiso", aide: "Valeur du référentiel agricole de Cultiso." },
  estimation: { libelle: "Estimation", aide: "Estimation non validée par un expert." },
  ajustee: { libelle: "Ajustée au terrain", aide: "Référence corrigée selon tes réponses sur le terrain." },
  saisie: { libelle: "Saisi par toi", aide: "Valeur entrée par toi ou ton équipe." },
  proposee: { libelle: "Proposée par Cultisia", aide: "Suggestion de Cultisia, pas encore confirmée." },
  calcule: { libelle: "D'après tes saisies", aide: "Calculé à partir de ce que tu as saisi." },
  mesure: { libelle: "Mesuré", aide: "Mesure d'un capteur, de la météo ou d'un satellite." },
};

/** Traduit l'origine d'une ligne de la démo (clés du référentiel) vers un badge. */
export function origineDepuis(brut: string | undefined): OrigineChiffre {
  switch (brut) {
    case "reference":
      return "reference";
    case "ajustee_terrain":
    case "ajoutee_terrain":
      return "ajustee";
    case "saisie_utilisateur":
    case "utilisateur":
      return "saisie";
    case "proposee":
      return "proposee";
    case "mesure":
      return "mesure";
    case "calcule":
      return "calcule";
    default:
      return "estimation";
  }
}

// En mode guidé, quatre badges seulement (Référence, Estimation, Saisi par toi, Proposée par Cultisia).
const SIMPLE: Record<OrigineChiffre, OrigineChiffre> = {
  reference: "reference",
  ajustee: "reference",
  estimation: "estimation",
  calcule: "estimation",
  saisie: "saisie",
  proposee: "proposee",
  mesure: "reference",
};

export function OrigineBadge({
  origine,
  simple = false,
  detail,
  className = "",
  auteur,
  afficherLibelle = false,
}: {
  origine: OrigineChiffre;
  simple?: boolean;
  /** Prénom de la personne qui a saisi, quand ce n'est pas l'utilisateur connecté. */
  auteur?: string;
  /** Complément affiché dans l'infobulle (source, date, qui l'a saisi). */
  detail?: string;
  className?: string;
  afficherLibelle?: boolean;
}) {
  const cle = simple ? SIMPLE[origine] : origine;
  const { aide } = ORIGINE[cle];
  const libelle = cle === "saisie" && auteur ? `Saisi par ${auteur}` : ORIGINE[cle].libelle;
  const titre = detail ? `${aide} ${detail}` : aide;
  if (afficherLibelle) {
    return (
      <span
        className={`cul-pastille cul-teinte-${cle} ${className}`}
        style={{ fontSize: "0.75rem", fontWeight: 500, minHeight: "1.25rem" }}
        title={titre}
        aria-label={`Origine : ${libelle.toLowerCase()}. ${titre}`}
        data-origine={cle}
      >
        {libelle}
      </span>
    );
  }
  return (
    <Tooltip title={`${libelle} — ${titre}`} placement="topRight" trigger={["hover", "focus", "click"]}>
      <span
        tabIndex={0}
        role="note"
        aria-label={`Origine : ${libelle.toLowerCase()}. ${titre}`}
        data-origine={cle}
        className={`cul-focus inline-flex items-center justify-center w-5 h-5 rounded-full cursor-help select-none hover:bg-sunken/80 transition-colors ${className}`}
      >
        <span
          aria-hidden="true"
          className={`cul-teinte-${cle} w-2 h-2 rounded-full shrink-0 opacity-75`}
          style={{ background: "var(--cul-teinte)" }}
        />
        <span className="sr-only">{libelle}</span>
      </span>
    </Tooltip>
  );
}

/* ---------- Niveau d'accompagnement ---------- */

const NIVEAU: Record<NiveauAccompagnement, { libelle: string; aide: string }> = {
  guide: { libelle: "Guidé", aide: "Une action à la fois, avec toutes les explications." },
  assiste: { libelle: "Assisté", aide: "Des rappels et des alertes, les fiches quand tu les demandes." },
  autonome: { libelle: "Autonome", aide: "Le tableau de bord et les alertes d'écart seulement." },
};

export function NiveauPastille({ niveau, className = "", explique = false }: { niveau: NiveauAccompagnement; className?: string; /** Au toucher, une phrase dit ce que le niveau change. */ explique?: boolean }) {
  const { libelle, aide } = NIVEAU[niveau];
  if (explique) {
    return (
      <Popover trigger={["click"]} placement="topRight" content={<span className="block max-w-[240px] text-[14px] leading-5">{aide}</span>} title={`Niveau d'aide : ${libelle}`}>
        <button type="button" aria-label={`Niveau d'aide : ${libelle}. Toucher pour comprendre`} className="cul-focus relative z-10 min-h-(--cible-tactile) px-1 -my-2 bg-transparent border-0 cursor-pointer">
          <span className={`cul-pastille cul-teinte-${niveau} ${className}`} data-niveau={niveau}>
            {libelle}
          </span>
        </button>
      </Popover>
    );
  }
  return (
    <span className={`cul-pastille cul-teinte-${niveau} ${className}`} title={aide} data-niveau={niveau}>
      {libelle}
    </span>
  );
}

export const AIDE_NIVEAU = NIVEAU;
