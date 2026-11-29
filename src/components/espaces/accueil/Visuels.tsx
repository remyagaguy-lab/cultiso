"use client";

import React from "react";

const BRAND = "var(--ork-use-text-brand)";

/**
 * Mini-courbe pleine largeur : trait de 2 px (épaisseur constante), lavis à 10 %, point final de 8 px cerclé de la surface.
 * Décorative : le chiffre voisin porte le sens.
 */
export function Sparkline({ valeurs, hauteur = 40, teinte = BRAND }: { valeurs: number[]; hauteur?: number; teinte?: string }) {
  if (valeurs.length < 2) return null;
  const L = 100;
  const H = 40;
  const marge = 4;
  const min = Math.min(...valeurs);
  const max = Math.max(...valeurs);
  const ecart = max - min || 1;
  const x = (i: number) => (i / (valeurs.length - 1)) * L;
  const y = (v: number) => H - marge - ((v - min) / ecart) * (H - marge * 2);
  const points = valeurs.map((v, i) => `${x(i).toFixed(2)},${y(v).toFixed(2)}`);
  const ligne = `M${points.join(" L")}`;
  const aire = `${ligne} L${L},${H} L0,${H} Z`;
  const dernier = valeurs[valeurs.length - 1];
  return (
    <div className="relative w-full" style={{ height: hauteur }} aria-hidden="true">
      <svg viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" className="absolute inset-0 w-full h-full overflow-visible" focusable="false">
        <path d={aire} fill={teinte} fillOpacity={0.1} />
        <path d={ligne} fill="none" stroke={teinte} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span
        className="absolute w-2 h-2 rounded-full -translate-x-1/2 -translate-y-1/2"
        style={{ left: "100%", top: `${(y(dernier) / H) * 100}%`, background: teinte, boxShadow: "0 0 0 2px var(--ork-use-surface-raised)" }}
      />
    </div>
  );
}

/** Colonnes sur une ligne de base, la plus haute en teinte pleine, les autres en lavis (emphase). Pleine largeur. */
export function MiniBarres({ valeurs, hauteur = 40 }: { valeurs: number[]; hauteur?: number }) {
  const max = Math.max(...valeurs.map((v) => Math.abs(v)), 1);
  const iMax = valeurs.indexOf(Math.max(...valeurs));
  return (
    <div aria-hidden="true" className="flex items-end gap-1.5 w-full" style={{ height: hauteur }}>
      {valeurs.map((v, i) => (
        <span
          key={i}
          className="flex-1 min-w-0 max-w-6"
          style={{
            height: Math.max(4, (Math.abs(v) / max) * hauteur),
            borderRadius: "4px 4px 0 0",
            background: i === iMax ? BRAND : "color-mix(in srgb, var(--ork-use-text-brand) 28%, var(--ork-use-surface-raised))",
          }}
        />
      ))}
    </div>
  );
}

/** Anneau d'avancement fin (4 px). */
export function Anneau({ pct, taille = 44, teinte = BRAND }: { pct: number; taille?: number; teinte?: string }) {
  const r = (taille - 6) / 2;
  const c = 2 * Math.PI * r;
  const borne = Math.max(0, Math.min(100, pct));
  return (
    <svg width={taille} height={taille} viewBox={`0 0 ${taille} ${taille}`} aria-hidden="true" focusable="false" className="shrink-0 -rotate-90">
      <circle cx={taille / 2} cy={taille / 2} r={r} fill="none" stroke={`color-mix(in srgb, ${teinte} 14%, var(--ork-use-surface-raised))`} strokeWidth={5} />
      <circle
        cx={taille / 2}
        cy={taille / 2}
        r={r}
        fill="none"
        stroke={teinte}
        strokeWidth={5}
        strokeLinecap="round"
        strokeDasharray={`${(borne / 100) * c} ${c}`}
        style={{ transition: "stroke-dasharray 240ms ease-out" }}
      />
    </svg>
  );
}

/** Points d'état : un point plein par élément, par exemple alertes importantes et informations. */
export function Points({ pleins, vides, teinte = "var(--cul-feu-orange-fg)" }: { pleins: number; vides: number; teinte?: string }) {
  const total = Math.min(pleins + vides, 12);
  return (
    <span aria-hidden="true" className="inline-flex items-center gap-1 shrink-0">
      {Array.from({ length: total }, (_, i) => (
        <span
          key={i}
          className="w-2.5 h-2.5 rounded-full"
          style={i < pleins ? { background: teinte } : { background: "color-mix(in srgb, var(--ork-use-text-subtle) 30%, var(--ork-use-surface-raised))" }}
        />
      ))}
    </span>
  );
}

/** Barre de progression fine (8 px) : piste claire de la teinte, remplissage plein. */
export function BarreProgression({ pct, teinte = BRAND }: { pct: number; teinte?: string }) {
  const borne = Math.max(0, Math.min(100, pct));
  return (
    <div aria-hidden="true" className="w-full h-2 rounded-full overflow-hidden" style={{ background: `color-mix(in srgb, ${teinte} 14%, var(--ork-use-surface-raised))` }}>
      <div className="h-full rounded-full" style={{ width: `${borne}%`, background: teinte, transition: "width 240ms ease-out" }} />
    </div>
  );
}

/** Barre segmentée fine : un tout réparti en parts, séparées de 2 px de la couleur de surface. */
export function BarreSegmentee({ parts }: { parts: { valeur: number; teinte: string }[] }) {
  const total = parts.reduce((s, p) => s + p.valeur, 0);
  if (total <= 0) return <BarreProgression pct={0} />;
  return (
    <div aria-hidden="true" className="flex w-full h-2 gap-0.5">
      {parts
        .filter((p) => p.valeur > 0)
        .map((p, i) => (
          <span key={i} className="h-full rounded-full" style={{ width: `${(p.valeur / total) * 100}%`, background: p.teinte }} />
        ))}
    </div>
  );
}
