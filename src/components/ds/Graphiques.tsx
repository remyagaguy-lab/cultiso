import { formatNombre } from "./format";

// Graphiques du design system : prévu hachuré contre réel plein (la texture distingue, pas seulement la couleur),
// dernière valeur étiquetée, tableau équivalent masqué pour les lecteurs d'écran. Le dessin s'adapte à la largeur (viewBox).
const echelle = (brut: number) => {
  const e = 10 ** Math.floor(Math.log10(brut || 1));
  const m = brut / e;
  return (m <= 1 ? 1 : m <= 2 ? 2 : m <= 2.5 ? 2.5 : m <= 5 ? 5 : 10) * e;
};

function TableauMasque({ title, unit, series, rows }: { title?: string; unit?: string; series: string[]; rows: Array<Array<string | number>> }) {
  return (
    <table className="cs-masque">
      <caption>{title}</caption>
      <thead>
        <tr>
          <th />
          {series.map((s) => (
            <th key={s}>{s}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={String(r[0])}>
            {r.map((v, i) => (i ? <td key={i}>{`${typeof v === "number" ? formatNombre(v) : v}${unit ? ` ${unit}` : ""}`}</td> : <th key={i}>{v}</th>))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function GraphiqueBarres({ title, unit, data }: { title?: string; unit?: string; data: Array<{ label: string; value: number; prevu?: number }> }) {
  const W = 640, H = 240, g = 56, top = 12, b = 28;
  const deux = data.some((d) => d.prevu != null);
  const max = Math.max(...data.map((d) => Math.max(d.value, d.prevu ?? 0))) * 1.1;
  const pas = echelle(max / 5);
  const lim = Math.ceil(max / pas) * pas;
  const y = (v: number) => top + (H - top - b) * (1 - v / lim);
  const bande = (W - g) / data.length;
  const lb = Math.min(deux ? 22 : 36, bande * (deux ? 0.32 : 0.5));
  const graduations: number[] = [];
  for (let v = 0; v <= lim + 1e-9; v += pas) graduations.push(v);
  return (
    <figure className="cs-graph">
      {title ? <figcaption className="cs-graph-titre">{title}{unit ? <span>{` (${unit})`}</span> : null}</figcaption> : null}
      {deux ? (
        <div className="cs-graph-legende" aria-hidden="true">
          <span><i className="cs-gr-prevu" />Prévu</span>
          <span><i className="cs-gr-reel" />Réel</span>
        </div>
      ) : null}
      <div className="cs-graph-zone">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="cs-graph-svg" aria-hidden="true">
          <defs>
            <pattern id="cs-hachure" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
              <rect width="6" height="6" className="cs-gr-hachure-fond" />
              <line x1="0" y1="0" x2="0" y2="6" className="cs-gr-hachure" />
            </pattern>
          </defs>
          {graduations.map((v) => (
            <g key={v}>
              <line x1={g} x2={W} y1={y(v)} y2={y(v)} className={v ? "cs-gr-grille" : "cs-gr-axe"} />
              <text x={g - 8} y={y(v) + 4} textAnchor="end" className="cs-gr-val">{formatNombre(v)}</text>
            </g>
          ))}
          {data.map((d, i) => {
            const c = g + bande * i + bande / 2;
            return (
              <g key={d.label}>
                {deux && d.prevu != null ? <rect x={c - lb - 2} y={y(d.prevu)} width={lb} height={y(0) - y(d.prevu)} rx="3" className="cs-gr-prevu" /> : null}
                <rect x={deux ? c + 2 : c - lb / 2} y={y(d.value)} width={lb} height={y(0) - y(d.value)} rx="3" className="cs-gr-reel" />
                <text x={c} y={H - 8} textAnchor="middle" className="cs-gr-cat">{d.label}</text>
              </g>
            );
          })}
        </svg>
      </div>
      <TableauMasque title={title} unit={unit} series={deux ? ["Prévu", "Réel"] : ["Valeur"]} rows={data.map((d) => (deux ? [d.label, d.prevu ?? 0, d.value] : [d.label, d.value]))} />
    </figure>
  );
}

export function GraphiqueCourbe({ title, unit, data }: { title?: string; unit?: string; data: Array<{ label: string; value: number }> }) {
  const W = 640, H = 220, g = 56, b = 28, top = 26, droite = 12;
  const vals = data.map((d) => d.value);
  const mn = Math.min(...vals);
  const mx = Math.max(...vals);
  const pas = echelle((mx - mn || mx) / 4);
  const bas = Math.floor((mn * 0.95) / pas) * pas;
  const lim = Math.ceil((mx * 1.03) / pas) * pas;
  const x = (i: number) => g + ((W - g - droite) * i) / (data.length - 1);
  const y = (v: number) => top + (H - top - b) * (1 - (v - bas) / (lim - bas));
  const pts = data.map((d, i) => [x(i), y(d.value)] as const);
  const ligne = `M${pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("L")}`;
  const der = pts[pts.length - 1];
  const graduations: number[] = [];
  for (let v = bas; v <= lim + 1e-9; v += pas) graduations.push(v);
  const saut = Math.ceil(data.length / 8);
  return (
    <figure className="cs-graph">
      {title ? <figcaption className="cs-graph-titre">{title}{unit ? <span>{` (${unit})`}</span> : null}</figcaption> : null}
      <div className="cs-graph-zone">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" className="cs-graph-svg" aria-hidden="true">
          {graduations.map((v) => (
            <g key={v}>
              <line x1={g} x2={W - droite} y1={y(v)} y2={y(v)} className={v === bas ? "cs-gr-axe" : "cs-gr-grille"} />
              <text x={g - 8} y={y(v) + 4} textAnchor="end" className="cs-gr-val">{formatNombre(v)}</text>
            </g>
          ))}
          {data.map((d, i) => (i % saut === 0 || i === data.length - 1 ? <text key={d.label} x={x(i)} y={H - 8} textAnchor="middle" className="cs-gr-cat">{d.label}</text> : null))}
          <path d={`${ligne}L${der[0]} ${y(bas)}L${g} ${y(bas)}Z`} className="cs-gr-aire" />
          <path d={ligne} className="cs-gr-ligne" />
          <circle cx={der[0]} cy={der[1]} r="6" className="cs-gr-point" />
          <text x={der[0] - 10} y={der[1] - 12} textAnchor="end" className="cs-gr-dernier">{formatNombre(data[data.length - 1].value)}</text>
        </svg>
      </div>
      <TableauMasque title={title} unit={unit} series={["Valeur"]} rows={data.map((d) => [d.label, d.value])} />
    </figure>
  );
}
