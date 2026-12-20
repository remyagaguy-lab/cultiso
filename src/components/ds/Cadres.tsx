"use client";

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { formatNombre } from "./format";

// Formes tirées du logo : arcs de compas raccordés par des congés tangents, calculées à la taille réelle de l'élément
// (jamais étirées). Réécriture TypeScript des gabarits du design system (section « Grammaire des formes »).

type Pt = [number, number];
const arrondi = (v: number) => Math.round(v * 100) / 100;
const pt = (p: Pt) => `${arrondi(p[0])} ${arrondi(p[1])}`;
const angle = (c: Pt, p: Pt) => Math.atan2(p[1] - c[1], p[0] - c[0]);

function arc(c: Pt, R: number, p: Pt, q: Pt, sweep: 0 | 1): string {
  const a0 = angle(c, p);
  const a1 = angle(c, q);
  const T = Math.PI * 2;
  const da = sweep ? (((a1 - a0) % T) + T) % T : (((a0 - a1) % T) + T) % T;
  return `A${arrondi(R)} ${arrondi(R)} 0 ${da > Math.PI ? 1 : 0} ${sweep} ${pt(q)}`;
}

function interCercles(c1: Pt, r1: number, c2: Pt, r2: number): [Pt, Pt] {
  const dx = c2[0] - c1[0];
  const dy = c2[1] - c1[1];
  const d = Math.hypot(dx, dy);
  const a = (r1 * r1 - r2 * r2 + d * d) / (2 * d);
  const hh = Math.sqrt(Math.max(r1 * r1 - a * a, 0));
  const mx = c1[0] + (a * dx) / d;
  const my = c1[1] + (a * dy) / d;
  return [
    [mx + (hh * dy) / d, my - (hh * dx) / d],
    [mx - (hh * dy) / d, my + (hh * dx) / d],
  ];
}

function congeH(yl: number, S: Pt, rn: number, r: number, cote: number): [Pt, Pt] {
  const yc = yl + r;
  const xc = S[0] + cote * Math.sqrt((rn + r) * (rn + r) - (yc - S[1]) * (yc - S[1]));
  return [[xc, yl], [S[0] + ((xc - S[0]) * rn) / (rn + r), S[1] + ((yc - S[1]) * rn) / (rn + r)]];
}

function congeV(xl: number, S: Pt, rn: number, r: number, cote: number): [Pt, Pt] {
  const xc = xl - r;
  const yc = S[1] + cote * Math.sqrt((rn + r) * (rn + r) - (xc - S[0]) * (xc - S[0]));
  return [[xl, yc], [S[0] + ((xc - S[0]) * rn) / (rn + r), S[1] + ((yc - S[1]) * rn) / (rn + r)]];
}

const coinsBas = (w: number, h: number, rc: number) =>
  `L${w} ${arrondi(h - rc)}A${rc} ${rc} 0 0 1 ${arrondi(w - rc)} ${h}L${rc} ${h}A${rc} ${rc} 0 0 1 0 ${arrondi(h - rc)}`;

/** Horizon : le haut est un arc à la courbure des sillons (flèche 10,2 % de la largeur, au plus 20 % de la hauteur). */
export function formeHorizon(w: number, h: number, rc: number): string {
  const rf = rc;
  const s = Math.min(0.102 * w, 0.2 * h);
  const R = ((w / 2) * (w / 2)) / (2 * s) + s / 2;
  const yc = R - Math.sqrt((R - rf) * (R - rf) - (w / 2 - rf) * (w / 2 - rf));
  const T: Pt = [w / 2 + ((rf - w / 2) * R) / (R - rf), R + ((yc - R) * R) / (R - rf)];
  return `M0 ${arrondi(h - rc)}L0 ${arrondi(yc)}A${rf} ${rf} 0 0 1 ${pt(T)}A${arrondi(R)} ${arrondi(R)} 0 0 1 ${pt([w - T[0], T[1]])}A${rf} ${rf} 0 0 1 ${w} ${arrondi(yc)}${coinsBas(w, h, rc)}Z`;
}

/** Encoche soleil : le coin haut droit est creusé d'un arc qui tient le soleil (jour 0,62 r, congés r / 2). */
export function formeEncoche(w: number, h: number, rc: number, rs: number): string {
  const g = rs * 0.62;
  const rf = rs * 0.5;
  const S: Pt = [w - rs, rs];
  const rn = rs + g;
  const A = congeH(0, S, rn, rf, -1);
  const B = congeV(w, S, rn, rf, 1);
  return `M${rc} 0L${pt(A[0])}A${arrondi(rf)} ${arrondi(rf)} 0 0 1 ${pt(A[1])}A${arrondi(rn)} ${arrondi(rn)} 0 0 0 ${pt(B[1])}A${arrondi(rf)} ${arrondi(rf)} 0 0 1 ${pt(B[0])}${coinsBas(w, h, rc)}L0 ${rc}A${rc} ${rc} 0 0 1 ${rc} 0Z`;
}

/** Fente : deux volets séparés par la fente du logo (4°), réunis en un point à 86 % de la hauteur. */
export function formeFente(w: number, h: number, rc: number): [string, string] {
  const yP = 0.86 * h;
  const x0 = w / 2;
  const gw = yP * Math.tan(Math.PI / 90);
  return [
    `M0 ${rc}A${rc} ${rc} 0 0 1 ${rc} 0L${pt([x0 - gw, 0])}L${pt([x0, yP])}L${pt([x0, h])}L${rc} ${h}A${rc} ${rc} 0 0 1 0 ${arrondi(h - rc)}Z`,
    `M${pt([x0 + gw, 0])}L${arrondi(w - rc)} 0A${rc} ${rc} 0 0 1 ${w} ${rc}L${w} ${arrondi(h - rc)}A${rc} ${rc} 0 0 1 ${arrondi(w - rc)} ${h}L${pt([x0, h])}L${pt([x0, yP])}Z`,
  ];
}

/** Disque à encoche : l'encoche à 45° tient le soleil, centré sur 0,98 r ; jour 0,09 r. */
export function formeDisque(r: number, ks: number): { d: string; S: Pt; rs: number } {
  const C: Pt = [r, r];
  const rs = ks * r;
  const a = -Math.PI / 4;
  const S: Pt = [r + 0.98 * r * Math.cos(a), r + 0.98 * r * Math.sin(a)];
  const rn = rs + 0.09 * r;
  let [p1, p2] = interCercles(C, r, S, rn);
  const T = Math.PI * 2;
  if (((angle(C, p1) % T) + T) % T > ((angle(C, p2) % T) + T) % T) [p1, p2] = [p2, p1];
  return { d: `M${pt(p2)}${arc(C, r, p2, p1, 1)}${arc(S, rn, p1, p2, 0)}Z`, S, rs };
}

function useTaille() {
  const ref = useRef<HTMLDivElement>(null);
  const [taille, setTaille] = useState<[number, number] | null>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const mesure = () => {
      const b = el.getBoundingClientRect();
      const w = Math.round(b.width);
      const h = Math.round(b.height);
      setTaille((o) => (o && o[0] === w && o[1] === h ? o : [w, h]));
    };
    mesure();
    const ro = new ResizeObserver(mesure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, taille] as const;
}

const clip = (d: string | null) => (d ? { clipPath: `path('${d}')`, WebkitClipPath: `path('${d}')` } : undefined);

function Remplissage({ src, position, children }: { src?: string; position?: string; children?: ReactNode }) {
  // eslint-disable-next-line @next/next/no-img-element
  return src ? <img src={src} alt="" className="cs-cadre-img" style={position ? { objectPosition: position } : undefined} /> : <div className="cs-cadre-vide">{children}</div>;
}

interface CadreProps { src?: string; alt?: string; ratio?: string; position?: string; children?: ReactNode }

export function CadreHorizon({ src, alt, ratio = "16 / 9", position, children }: CadreProps) {
  const [ref, taille] = useTaille();
  return (
    <div ref={ref} className={`cs-cadre${taille ? "" : " cs-cadre-attente"}`} style={{ aspectRatio: ratio }} role={src ? "img" : undefined} aria-label={src ? alt : undefined}>
      <div className="cs-cadre-forme" style={taille ? clip(formeHorizon(taille[0], taille[1], 12)) : undefined}>
        <Remplissage src={src} position={position}>{children}</Remplissage>
      </div>
    </div>
  );
}

export function CadreEncoche({ src, alt, ratio = "4 / 3", position, children, soleil, soleilLabel }: CadreProps & { soleil?: ReactNode; soleilLabel?: string }) {
  const [ref, taille] = useTaille();
  const rs = taille ? Math.max(12, Math.min(18, Math.round(0.09 * Math.min(taille[0], taille[1])))) : 12;
  return (
    <div ref={ref} className={`cs-cadre${taille ? "" : " cs-cadre-attente"}`} style={{ aspectRatio: ratio }} role={src ? "img" : undefined} aria-label={src ? alt : undefined}>
      <div className="cs-cadre-forme" style={taille ? clip(formeEncoche(taille[0], taille[1], 12, rs)) : undefined}>
        <Remplissage src={src} position={position}>{children}</Remplissage>
      </div>
      {taille ? (
        <span className="cs-cadre-soleil cs-num" role={soleilLabel ? "status" : undefined} aria-label={soleilLabel} style={{ width: 2 * rs, height: 2 * rs, left: taille[0] - 2 * rs, top: 0, fontSize: rs < 14 ? 11 : 12 }}>
          {soleil}
        </span>
      ) : null}
    </div>
  );
}

export function CadreFente({ gauche, droite, ratio = "4 / 3" }: { gauche: { children?: ReactNode; label?: string; src?: string; alt?: string }; droite: { children?: ReactNode; label?: string; src?: string; alt?: string }; ratio?: string }) {
  const [ref, taille] = useTaille();
  const ds = taille ? formeFente(taille[0], taille[1], 12) : null;
  const volet = (v: typeof gauche, i: 0 | 1) => (
    <div key={i} className="cs-cadre-forme" role={v.src ? "img" : undefined} aria-label={v.src ? v.alt : undefined} style={ds ? clip(ds[i]) : { clipPath: i ? "inset(0 0 0 51%)" : "inset(0 51% 0 0)" }}>
      <Remplissage src={v.src}>{v.children}</Remplissage>
      {v.label ? <span className={`cs-fente-etiquette ${i ? "cs-fente-droite" : "cs-fente-gauche"}`}>{v.label}</span> : null}
    </div>
  );
  return (
    <div ref={ref} className="cs-cadre" style={{ aspectRatio: ratio }}>
      {volet(gauche, 0)}
      {volet(droite, 1)}
    </div>
  );
}

const PORTRAIT = { sm: [52, 0.22], md: [72, 0.18], lg: [96, 0.16] } as const;
export function PortraitVerifie({ name, size = "md", verifie = true }: { name: string; size?: keyof typeof PORTRAIT; verifie?: boolean }) {
  const [D, ks] = PORTRAIT[size];
  const f = verifie ? formeDisque(D / 2, ks) : null;
  const initiales = name.split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0].toUpperCase()).join("");
  return (
    <span className="cs-portrait" style={{ width: D, height: D }} role="img" aria-label={name + (verifie ? ", expert vérifié par Cultiso" : "")}>
      <span className="cs-portrait-forme" style={f ? clip(f.d) : { borderRadius: "50%" }}>
        <span className="cs-portrait-init" style={{ fontSize: Math.round(D * 0.34) }}>{initiales}</span>
      </span>
      {f ? <span className="cs-portrait-soleil" style={{ width: 2 * f.rs, height: 2 * f.rs, left: f.S[0] - f.rs, top: f.S[1] - f.rs }} /> : null}
    </span>
  );
}

/** Prix en FCFA d'une carte produit : exporté ici pour rester à côté des cadres qu'il accompagne. */
export function PrixProduit({ prix, unite = "FCFA / kg" }: { prix: number; unite?: string }) {
  return (
    <p className="cs-produit-prix cs-num">
      {formatNombre(prix)}
      <span>{`\u00a0${unite}`}</span>
    </p>
  );
}
