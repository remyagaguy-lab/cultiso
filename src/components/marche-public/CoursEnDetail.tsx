"use client";

import { useState } from "react";
import { formatNombre } from "@/components/ds/format";
import type { Cours } from "@/lib/marche/cours";
import { jour } from "./jour";

const mois = (m: string) => new Date(`${m}-01T00:00:00Z`).toLocaleDateString("fr-FR", { month: "short", year: "numeric", timeZone: "UTC" });

/** Le prix de chaque ville, du plus haut au plus bas, sur la même échelle. */
export function Villes({ cours, max = 8 }: { cours: Cours; max?: number }) {
  const [tout, setTout] = useState(false);
  const montrees = tout ? cours.villes : cours.villes.slice(0, max);
  if (!cours.villes.length) return <p className="pm-vide">Ces relevés ne disent pas la ville. Demande toujours où le prix a été vu.</p>;
  return (
    <div className="pm-villes">
      <ol>
        {montrees.map((v) => (
          <li key={v.ville}>
            <span><b>{v.ville}</b><small>{jour(v.date, true)}</small></span>
            <span className="pm-barre" aria-hidden="true"><i style={{ width: `${(v.prix / cours.max) * 100}%` }} /></span>
            <span className="pm-prix">{formatNombre(v.prix)}{v.avant && v.avant.prix !== v.prix ? <small>{formatNombre(v.avant.prix)} avant</small> : null}</span>
          </li>
        ))}
      </ol>
      {cours.villes.length > max ? <button type="button" className="cs-btn cs-btn-text cs-btn-sm" aria-expanded={tout} onClick={() => setTout((x) => !x)}>{tout ? "Voir moins de villes" : `Voir les ${cours.villes.length} villes`}</button> : null}
    </div>
  );
}

/** L'histoire du prix, mois par mois. Le doigt ou la souris donne la valeur ; un tableau dit la même chose aux lecteurs d'écran. */
export function Histoire({ cours }: { cours: Cours }) {
  const pts = cours.histoire.slice(-30);
  const [vise, setVise] = useState<number | null>(null);
  if (pts.length < 3) return <p className="pm-vide">Pas encore assez de relevés pour montrer l&apos;évolution de ce prix.</p>;
  const L = 560, H = 220, g = 8, b = 30, h = 26;
  const rang = (m: string) => Number(m.slice(0, 4)) * 12 + Number(m.slice(5));
  const [d, f] = [rang(pts[0].mois), rang(pts[pts.length - 1].mois)];
  const haut = Math.max(...pts.map((p) => p.prix)) * 1.08, bas = 0;
  const x = (m: string) => g + ((rang(m) - d) / Math.max(1, f - d)) * (L - 2 * g);
  const y = (v: number) => h + (1 - (v - bas) / (haut - bas)) * (H - h - b);
  const trait = pts.map((p, i) => `${i ? "L" : "M"}${x(p.mois).toFixed(1)} ${y(p.prix).toFixed(1)}`).join("");
  const n = vise ?? pts.length - 1;
  const p = pts[n];
  const px = x(p.mois);
  return (
    <figure className="pm-histoire">
      <svg viewBox={`0 0 ${L} ${H}`} role="img" aria-label={`Prix de ${mois(pts[0].mois)} à ${mois(pts[pts.length - 1].mois)}`}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); const cx = ((e.clientX - r.left) / r.width) * L; setVise(pts.reduce((m, q, i) => (Math.abs(x(q.mois) - cx) < Math.abs(x(pts[m].mois) - cx) ? i : m), 0)); }} onPointerLeave={() => setVise(null)}>
        <path d={`${trait}L${x(pts[pts.length - 1].mois)} ${H - b}L${x(pts[0].mois)} ${H - b}Z`} className="pm-aire" />
        <path d={trait} className="pm-trait" />
        <line x1={px} x2={px} y1={h} y2={H - b} className="pm-repere" />
        <circle cx={px} cy={y(p.prix)} r="5.5" className="pm-point" />
        <text x={Math.min(L - 70, Math.max(70, px))} y={14} textAnchor="middle" className="pm-valeur">{formatNombre(p.prix)} en {mois(p.mois)}</text>
        <text x={g} y={H - 8} className="pm-axe">{mois(pts[0].mois)}</text><text x={L - g} y={H - 8} textAnchor="end" className="pm-axe">{mois(pts[pts.length - 1].mois)}</text>
      </svg>
      <table className="sr-only"><caption>Prix du milieu, mois par mois</caption><tbody>{pts.map((q) => <tr key={q.mois}><th scope="row">{mois(q.mois)}</th><td>{formatNombre(q.prix)} FCFA</td></tr>)}</tbody></table>
    </figure>
  );
}

export function Tendance({ cours }: { cours: Cours }) {
  const t = cours.tendance;
  if (!t) return <span className="pm-tend">Pas de comparaison</span>;
  const n = Math.round(t.pct);
  return <span className={`pm-tend${n > 0 ? " pm-hausse" : n < 0 ? " pm-baisse" : ""}`}><b>{n > 0 ? `En hausse de ${n} %` : n < 0 ? `En baisse de ${-n} %` : "Stable"}</b><small>sur {t.villes} ville{t.villes > 1 ? "s" : ""}</small></span>;
}
