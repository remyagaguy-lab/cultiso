"use client";

import React from "react";
import type { Feu } from "@/lib/demo";
import "./dashboard.css";

const TEINTE: Record<Feu | "marque", string> = {
  vert: "var(--cul-feu-vert-fg)",
  orange: "var(--cul-feu-orange-fg)",
  rouge: "var(--cul-feu-rouge-fg)",
  marque: "var(--ork-use-text-brand)",
};

const borne = (n: number): number => Math.max(0, Math.min(100, n));

/** Anneau avec chiffre au centre. Décoratif : `libelle` dit la même chose aux lecteurs d'écran. */
export function AnneauCentre({ pct, libelle, centre, taille = 72, teinte = "marque" }: { pct: number; libelle: string; centre?: string; taille?: number; teinte?: Feu | "marque" }) {
  const ep = Math.max(7, Math.round(taille / 8));
  const r = (taille - ep) / 2;
  const c = 2 * Math.PI * r;
  const couleur = TEINTE[teinte];
  return (
    <div role="img" aria-label={libelle} className="relative shrink-0" style={{ width: taille, height: taille }}>
      <svg width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`} focusable="false" aria-hidden="true" className="-rotate-90">
        <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke={`color-mix(in srgb, ${couleur} 14%, var(--ork-use-surface-raised))`} strokeWidth={ep} />
        <circle
          cx={taille / 2}
          cy={taille / 2}
          r={r}
          fill="none"
          stroke={couleur}
          strokeWidth={ep}
          strokeLinecap="round"
          strokeDasharray={`${(borne(pct) / 100) * c} ${c}`}
          style={{ transition: "stroke-dasharray 240ms ease-out" }}
        />
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex items-center justify-center font-title font-bold text-foreground tabular-nums" style={{ fontSize: Math.round(taille * 0.24) }}>
        {centre ?? `${Math.round(pct)} %`}
      </span>
    </div>
  );
}

/** Anneau découpé en parts égales, une par élément, chacune de la teinte de son feu. Le chiffre central dit le total. */
export function AnneauParts({ feux, libelle, centre, sousCentre, taille = 128 }: { feux: Feu[]; libelle: string; centre: string; sousCentre?: string; taille?: number }) {
  const n = Math.max(1, feux.length);
  const ep = 11;
  const r = (taille - ep - 8) / 2;
  const c = 2 * Math.PI * r;
  const pas = c / n;
  // strokeLinecap="butt" : aucun débordement d'embout arrondi, séparation nette garantie entre les parts.
  const trou = n > 1 ? 8 : 0;
  const longueur = Math.max(2, pas - trou);
  return (
    <div role="img" aria-label={libelle} className="relative shrink-0" style={{ width: taille, height: taille }}>
      <svg width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`} focusable="false" aria-hidden="true" className="-rotate-90 block">
        <circle
          cx={taille / 2}
          cy={taille / 2}
          r={r}
          fill="none"
          stroke="color-mix(in srgb, var(--ork-use-text-default) 8%, transparent)"
          strokeWidth={ep}
        />
        {feux.map((f, i) => (
          <circle
            key={i}
            cx={taille / 2}
            cy={taille / 2}
            r={r}
            fill="none"
            stroke={TEINTE[f]}
            strokeWidth={ep}
            strokeLinecap="butt"
            strokeDasharray={`${longueur} ${c}`}
            strokeDashoffset={-(i * pas + trou / 2)}
          />
        ))}
      </svg>
      <span aria-hidden="true" className="absolute inset-0 flex flex-col items-center justify-center text-foreground">
        <span className="font-title font-bold tabular-nums leading-none text-[var(--cul-ink-display)]" style={{ fontSize: Math.round(taille * 0.22) }}>{centre}</span>
        {sousCentre && <span className="mt-1 text-[10.5px] leading-3.5 font-medium text-[var(--cul-ink-muted)]">{sousCentre}</span>}
      </span>
    </div>
  );
}

/** Jauge semi-circulaire : la valeur contre un repère (limite). Le repère est un trait sombre, jamais la couleur seule. */
export function JaugeSemi({
  valeur,
  max,
  repere,
  centre,
  libelle,
  feu = "vert",
  largeur = 120,
}: {
  valeur: number;
  max: number;
  repere?: number;
  centre: string;
  libelle: string;
  feu?: Feu;
  largeur?: number;
}) {
  const ep = 12;
  const r = (largeur - ep) / 2;
  const h = r + ep;
  const longueur = Math.PI * r;
  const part = borne((valeur / max) * 100) / 100;
  const pRepere = repere === undefined ? 0 : borne((repere / max) * 100) / 100;
  const angle = (p: number) => Math.PI * (1 - p);
  const pt = (p: number, rayon: number) => `${largeur / 2 + rayon * Math.cos(angle(p))},${r + ep / 2 - rayon * Math.sin(angle(p))}`;
  const arc = `M${ep / 2},${r + ep / 2} A${r},${r} 0 0 1 ${largeur - ep / 2},${r + ep / 2}`;
  const couleur = TEINTE[feu];
  return (
    <div role="img" aria-label={libelle} className="relative shrink-0" style={{ width: largeur, height: h + 4 }}>
      <svg width={largeur} height={h + 4} viewBox={`0 0 ${largeur} ${h + 4}`} focusable="false" aria-hidden="true" className="overflow-visible">
        <path d={arc} fill="none" stroke={`color-mix(in srgb, ${couleur} 16%, var(--ork-use-surface-raised))`} strokeWidth={ep} strokeLinecap="round" />
        <path d={arc} fill="none" stroke={couleur} strokeWidth={ep} strokeLinecap="round" strokeDasharray={`${Math.max(0.5, part * longueur)} ${longueur}`} style={{ transition: "stroke-dasharray 240ms ease-out" }} />
        {repere !== undefined && <polyline points={`${pt(pRepere, r - ep / 2 - 3)} ${pt(pRepere, r + ep / 2 + 3)}`} fill="none" stroke="var(--ork-use-text-default)" strokeWidth={3} strokeLinecap="round" />}
      </svg>
      <span
        aria-hidden="true"
        className="absolute inset-x-0 bottom-0 text-center font-title font-bold text-foreground tabular-nums leading-5"
        style={{ fontSize: largeur < 100 ? 13 : 17 }}
      >
        {centre}
      </span>
    </div>
  );
}

/** Barre prévu contre réel : piste hachurée (le restant), remplissage plein arrondi, trait de repère (temps écoulé, limite, besoin). */
export function BarreRepere({ pct, repere, feu = "vert", libelle, marque = false }: { pct: number; repere?: number; feu?: Feu; libelle: string; marque?: boolean }) {
  const classe = marque ? "" : `dash-teinte-${feu}`;
  return (
    <div role="img" aria-label={libelle} className={`dash-barre dash-hachure ${classe}`}>
      <span className="dash-barre-plein" style={{ width: `${borne(pct)}%` }} />
      {repere !== undefined && <span className="dash-barre-repere" style={{ left: `${borne(repere)}%` }} />}
    </div>
  );
}

/** Colonnes arrondies : une par période ou par cycle, prévu hachuré et réel plein, trait de repère en option. */
export function BarresPrevuReel({
  colonnes,
  hauteur = 96,
}: {
  colonnes: { cle: string; etiquette: string; prevu: number; reel: number; feu?: Feu }[];
  hauteur?: number;
}) {
  const max = Math.max(...colonnes.map((c) => Math.max(c.prevu, c.reel)), 1);
  return (
    <ul className="m-0 p-0 list-none flex items-end gap-2" style={{ height: hauteur + 24 }}>
      {colonnes.map((c) => (
        <li key={c.cle} className="flex-1 min-w-0 flex flex-col items-center justify-end gap-1.5 h-full">
          <div className="relative w-full max-w-9 dash-hachure rounded-full overflow-hidden" style={{ height: Math.max(8, (c.prevu / max) * hauteur) }}>
            <span className="absolute inset-x-0 bottom-0 rounded-full" style={{ height: `${borne(c.prevu > 0 ? (c.reel / c.prevu) * 100 : 0)}%`, background: TEINTE[c.feu ?? "marque"] }} />
          </div>
          <span className="text-[12px] leading-4 text-muted truncate max-w-full">{c.etiquette}</span>
        </li>
      ))}
    </ul>
  );
}
