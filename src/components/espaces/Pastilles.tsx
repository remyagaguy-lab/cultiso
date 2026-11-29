"use client";

import React from "react";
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
  reference: { libelle: "Référence", aide: "Valeur du référentiel agricole de Cultiso." },
  estimation: { libelle: "Estimation", aide: "Estimation non validée par un expert." },
  ajustee: { libelle: "Ajustée au terrain", aide: "Référence corrigée selon tes réponses sur le terrain." },
  saisie: { libelle: "Saisie par toi", aide: "Valeur entrée par toi ou ton équipe." },
  proposee: { libelle: "Proposée par Cultisia", aide: "Suggestion de Cultisia, pas encore confirmée." },
  calcule: { libelle: "Calculé", aide: "Résultat calculé à partir des chiffres ci-dessus." },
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

// En mode guidé, quatre badges seulement (Référence, Estimation, Saisie par toi, Proposée par Cultisia).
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
}: {
  origine: OrigineChiffre;
  simple?: boolean;
  /** Complément affiché dans l'infobulle (source, date, qui l'a saisi). */
  detail?: string;
  className?: string;
}) {
  const cle = simple ? SIMPLE[origine] : origine;
  const { libelle, aide } = ORIGINE[cle];
  const titre = detail ? `${aide} ${detail}` : aide;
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

/* ---------- Niveau d'accompagnement ---------- */

const NIVEAU: Record<NiveauAccompagnement, { libelle: string; aide: string }> = {
  guide: { libelle: "Guidé", aide: "Une action à la fois, avec toutes les explications." },
  assiste: { libelle: "Assisté", aide: "Des rappels et des alertes, les fiches quand tu les demandes." },
  autonome: { libelle: "Autonome", aide: "Le tableau de bord et les alertes d'écart seulement." },
};

export function NiveauPastille({ niveau, className = "" }: { niveau: NiveauAccompagnement; className?: string }) {
  const { libelle, aide } = NIVEAU[niveau];
  return (
    <span className={`cul-pastille cul-teinte-${niveau} ${className}`} title={aide} data-niveau={niveau}>
      {libelle}
    </span>
  );
}

export const AIDE_NIVEAU = NIVEAU;
