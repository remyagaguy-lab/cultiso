"use client";

/**
 * Découper un terrain en parcelles : des parts égales ou des surfaces choisies, et la place de chaque piquet au ruban.
 */
import React, { useMemo, useState } from "react";
import { Carte, TitreSection } from "@/components/espaces/Structure";
import { decouper, type Piquet } from "@/domaines/terrain/decoupage";
import { cotesM } from "@/domaines/terrain/mesure";
import { metresParDegre } from "@/domaines/terrain/geometrie";
import type { GeometrieParcelle } from "@/domaines/terrain/types";

const principal = "cul-focus min-h-(--cible-tactile) px-4 rounded-[var(--ork-use-radius-control)] bg-primary text-on-primary text-[14px] font-semibold border-0 cursor-pointer disabled:opacity-60";
const bouton = "cul-focus min-h-(--cible-tactile) px-3.5 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[13.5px] font-semibold text-foreground cursor-pointer hover:bg-sunken";
const champ = "cul-focus min-h-(--cible-tactile) w-full px-3 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[14px] text-foreground";
const n = (v: number, d = 2) => v.toLocaleString("fr-FR", { maximumFractionDigits: d });

interface Props {
  nom: string;
  geometrie: GeometrieParcelle;
  /** Absent : sans compte, le plan se lit mais les parcelles ne se créent pas. */
  onCreer?: (id: string, parcelles: { nom: string; geometrie: GeometrieParcelle }[]) => Promise<void>;
  onFermer: () => void;
}

export function DecoupageTerrain({ nom, geometrie, onCreer, onFermer }: Props) {
  const [egales, setEgales] = useState(true);
  const [nombre, setNombre] = useState("4");
  const [surfaces, setSurfaces] = useState("");
  const [cote, setCote] = useState(0);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [id] = useState(() => crypto.randomUUID());

  const points = useMemo(() => {
    const anneau = geometrie.type === "Polygon" ? geometrie.coordinates[0] : geometrie.coordinates[0][0];
    return anneau.slice(0, -1).map(([lng, lat]) => ({ lng, lat, precision: 0 }));
  }, [geometrie]);

  const { plan, refus } = useMemo(() => {
    try {
      if (egales) {
        const k = Number(nombre);
        if (!Number.isInteger(k) || k < 2 || k > 50) throw new Error("Choisis entre 2 et 50 parcelles.");
        return { plan: decouper(points, { egales: k }, cote), refus: null };
      }
      const lues = surfaces.split(/[;\n]/).map((s) => s.trim()).filter(Boolean).map((s) => {
        const v = Number(s.replace(/\s/g, "").replace(",", "."));
        if (!Number.isFinite(v)) throw new Error(`« ${s} » n'est pas une surface.`);
        return v;
      });
      if (lues.length === 0) return { plan: null, refus: "Écris la surface d'une ou plusieurs parcelles. Ce qui reste du terrain formera la dernière." };
      return { plan: decouper(points, { surfaces: lues }, cote), refus: null };
    } catch (e) {
      return { plan: null, refus: (e as Error).message };
    }
  }, [points, egales, nombre, surfaces, cote]);

  const piquet = (p: Piquet) => `à ${n(p.depuisM)} m du coin ${p.cote + 1} vers le coin ${((p.cote + 1) % points.length) + 1}`;

  async function creer() {
    if (!plan || !onCreer) return;
    setEnvoi(true);
    setErreur(null);
    try {
      await onCreer(id, plan.parts.map((p, i) => {
        const a = p.points.map(({ lng, lat }) => [Math.round(lng * 1e8) / 1e8, Math.round(lat * 1e8) / 1e8]);
        return { nom: `${nom} ${i + 1}`.slice(-120), geometrie: { type: "Polygon", coordinates: [[...a, a[0]]] } as GeometrieParcelle };
      }));
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Le découpage n'a pas pu être enregistré.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Carte className="grid gap-4">
      <TitreSection titre="Découper en parcelles" />
      <div role="radiogroup" aria-label="Façon de découper" className="grid grid-cols-2 gap-1.5">
        {[true, false].map((v) => (
          <button key={String(v)} type="button" role="radio" aria-checked={egales === v} onClick={() => setEgales(v)}
            className={`cul-focus min-h-(--cible-tactile) px-3 rounded-[var(--ork-use-radius-control)] border-0 text-[14px] font-semibold text-foreground cursor-pointer ${egales === v ? "bg-selected" : "bg-transparent hover:bg-sunken"}`}>
            {v ? "Parts égales" : "Surfaces choisies"}
          </button>
        ))}
      </div>
      <div className="grid gap-3 @md:grid-cols-2">
        {egales ? (
          <label className="grid gap-1 text-[13px] text-foreground">Nombre de parcelles
            <input inputMode="numeric" className={champ} value={nombre} onChange={(e) => setNombre(e.target.value.replace(/\D/g, "").slice(0, 2))} />
          </label>
        ) : (
          <label className="grid gap-1 text-[13px] text-foreground">Surfaces en m², séparées par « ; »
            <input className={champ} placeholder="500 ; 500 ; 1000" value={surfaces} onChange={(e) => setSurfaces(e.target.value.slice(0, 400))} />
          </label>
        )}
        <label className="grid gap-1 text-[13px] text-foreground">Côté du chemin (chaque parcelle le touchera)
          <select className={champ} value={cote} onChange={(e) => setCote(Number(e.target.value))}>
            {cotesM(points).map((c, i) => <option key={i} value={i}>Du coin {i + 1} au coin {((i + 1) % points.length) + 1} ({n(c.longueur, 0)} m)</option>)}
          </select>
        </label>
      </div>
      <Plan points={points} coupes={plan?.coupes ?? []} />
      {refus && <p role="status" className={`m-0 text-[13px] ${!egales && !surfaces.trim() ? "text-muted" : "text-t-action"}`}>{refus}</p>}
      {plan && (
        <>
          <ul className="m-0 p-0 list-none grid grid-cols-2 @md:grid-cols-3 gap-x-4 gap-y-1 text-[13.5px] text-foreground">
            {plan.parts.map((p, i) => <li key={i}>Parcelle {i + 1} : <strong>{n(p.surfaceM2, 0)} m²</strong></li>)}
          </ul>
          <div className="grid gap-1">
            <h3 className="m-0 text-[14px] font-semibold text-foreground">Où planter les piquets, au ruban</h3>
            <ul className="m-0 p-0 list-none grid gap-1 text-[13px] leading-5 text-foreground">
              {plan.coupes.map(([a, b], i) => <li key={i}>Entre {i + 1} et {i + 2} : {piquet(a)} ; {piquet(b)}.</li>)}
            </ul>
            <p className="m-0 text-[13px] leading-5 text-muted">Ces surfaces gardent la marge de ton contour. Pars toujours d&apos;un vrai coin du terrain, jamais du piquet précédent.</p>
          </div>
        </>
      )}
      {erreur && <p role="alert" className="m-0 text-[13px] text-t-action">{erreur}</p>}
      <div className="flex flex-wrap gap-2">
        {onCreer && <button type="button" className={principal} disabled={envoi || !plan || plan.parts.length < 2} onClick={creer}>{envoi ? "Enregistrement…" : "Créer ces parcelles"}</button>}
        <button type="button" className={bouton} onClick={onFermer}>Fermer</button>
      </div>
    </Carte>
  );
}

/** Le terrain vu d'en haut, coins numérotés, coupes en pointillés. */
function Plan({ points, coupes }: { points: { lng: number; lat: number }[]; coupes: [Piquet, Piquet][] }) {
  const o = points[0];
  const m = metresParDegre(points.reduce((s, p) => s + p.lat, 0) / points.length);
  const xy = points.map((p) => [(p.lng - o.lng) * m.x, -(p.lat - o.lat) * m.y]);
  const [xs, ys] = [xy.map((p) => p[0]), xy.map((p) => p[1])];
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const [largeur, hauteur] = [360, 220];
  const e = Math.min((largeur - 48) / Math.max(x1 - x0, 1), (hauteur - 48) / Math.max(y1 - y0, 1));
  const a = (x: number, y: number) => [largeur / 2 + (x - (x0 + x1) / 2) * e, hauteur / 2 + (y - (y0 + y1) / 2) * e];
  return (
    <svg viewBox={`0 0 ${largeur} ${hauteur}`} role="img" aria-label="Plan du découpage, coins numérotés" className="block w-full max-w-lg">
      <polygon points={xy.map(([x, y]) => a(x, y).join(",")).join(" ")} className="fill-selected stroke-primary" strokeWidth={2} strokeLinejoin="round" />
      {coupes.map(([p, q], i) => {
        const [[px, py], [qx, qy]] = [a(p.x, -p.y), a(q.x, -q.y)];
        return (
          <g key={i} className="stroke-foreground fill-foreground">
            <line x1={px} y1={py} x2={qx} y2={qy} strokeWidth={1.5} strokeDasharray="5 4" />
            <circle cx={px} cy={py} r={3} stroke="none" />
            <circle cx={qx} cy={qy} r={3} stroke="none" />
          </g>
        );
      })}
      {xy.map(([x, y], i) => {
        const [px, py] = a(x, y);
        const d = Math.hypot(px - largeur / 2, py - hauteur / 2) || 1;
        return <text key={i} x={px + ((px - largeur / 2) / d) * 13} y={py + ((py - hauteur / 2) / d) * 13} textAnchor="middle" dominantBaseline="central" className="fill-foreground text-[12px] font-semibold">{i + 1}</text>;
      })}
    </svg>
  );
}
