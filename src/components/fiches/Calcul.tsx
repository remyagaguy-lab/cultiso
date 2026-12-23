"use client";

import { useState } from "react";
import { formatNombre } from "@/components/ds/format";

/** Le calcul que tout le monde devrait faire : ce qui sort, ce qui rentre, et le prix sous lequel on perd. Rien n'est envoyé. */
export function Calcul({ depenses, quantite, prix, unite, lecon }: { depenses?: number; quantite?: number; prix?: number; unite: string; lecon?: string }) {
  const [v, setV] = useState({ d: depenses ? String(depenses) : "", q: quantite ? String(quantite) : "", p: prix ? String(prix) : "" });
  const [d, q, p] = [Number(v.d) || 0, Number(v.q) || 0, Number(v.p) || 0];
  const pret = d > 0 && q > 0 && p > 0;
  const normal = q * p - d;
  const mauvais = (q * 2 / 3) * p - d;
  const dire = (n: number) => `${n < 0 ? "Tu perds " : "Il reste "}${formatNombre(Math.abs(Math.round(n)))} FCFA`;
  const champ = (cle: "d" | "q" | "p", label: string) => <label>{label}<input inputMode="numeric" value={v[cle]} onChange={(e) => setV({ ...v, [cle]: e.target.value.replace(/\D/g, "").slice(0, 10) })} /></label>;
  return (
    <div className="fi-calcul">
      <div>{champ("d", "Ce que tu dépenses (FCFA)")}{champ("q", `Ce que tu vends (${unite})`)}{champ("p", `Prix de vente (FCFA, ${unite})`)}</div>
      <div role="status">
        {pret ? (
          <dl>
            <div className={normal < 0 ? "fi-perte" : "fi-gain"}><dt>Si tout se passe comme prévu</dt><dd>{dire(normal)}</dd></div>
            <div className={mauvais < 0 ? "fi-perte" : "fi-gain"}><dt>Avec un tiers de quantité en moins</dt><dd>{dire(mauvais)}</dd></div>
            <div><dt>Prix minimum pour ne rien perdre</dt><dd>{formatNombre(Math.ceil(d / q))} FCFA ({unite})</dd></div>
          </dl>
        ) : <p>Remplis les trois cases avec tes devis et tes prix. Le résultat s&apos;affiche ici.</p>}
        {lecon ? <p>{lecon}</p> : null}
      </div>
    </div>
  );
}
