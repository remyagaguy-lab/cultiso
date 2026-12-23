"use client";

import { useState } from "react";
import { formatNombre } from "@/components/ds/format";

const VIDE = { q: "", p: "", loyer: "" };
/**
 * Le compte de l'activité, avec les chiffres du lecteur et seulement les siens : aucune case n'est remplie d'avance.
 * Le terrain se demande : on peut déjà en avoir un. Rien n'est envoyé.
 */
export function Calcul({ postes, unite, terrain }: { postes: string[]; unite: string; terrain: boolean }) {
  const [montants, setMontants] = useState<string[]>(() => postes.map(() => ""));
  const [v, setV] = useState(VIDE);
  const [loue, setLoue] = useState(false);
  const chiffres = (s: string) => s.replace(/\D/g, "").slice(0, 10);
  const d = montants.reduce((t, m) => t + (Number(m) || 0), terrain && loue ? Number(v.loyer) || 0 : 0);
  const [q, p] = [Number(v.q) || 0, Number(v.p) || 0];
  const manque = montants.filter((m) => m === "").length + (terrain && loue && v.loyer === "" ? 1 : 0);
  const dire = (n: number) => (Math.round(n) === 0 ? "Tu ne gagnes et ne perds rien" : `${n < 0 ? "Tu perds " : "Il reste "}${formatNombre(Math.abs(Math.round(n)))} FCFA`);
  const normal = q * p - d;
  const mauvais = (q * 2 / 3) * p - d;
  const champ = (cle: keyof typeof VIDE, label: string) => <label>{label}<input inputMode="numeric" value={v[cle]} onChange={(e) => setV({ ...v, [cle]: chiffres(e.target.value) })} /></label>;
  return (
    <div className="fi-compter">
      <div className="fi-postes">
        {terrain ? (
          <fieldset>
            <legend>Le terrain</legend>
            <label><input type="radio" name="terrain" checked={!loue} onChange={() => setLoue(false)} />J&apos;en ai déjà un</label>
            <label><input type="radio" name="terrain" checked={loue} onChange={() => setLoue(true)} />Je dois le louer</label>
          </fieldset>
        ) : null}
        {terrain && loue ? <label className="fi-poste"><span>Le loyer demandé par le propriétaire</span><input inputMode="numeric" placeholder="FCFA" value={v.loyer} onChange={(e) => setV({ ...v, loyer: chiffres(e.target.value) })} /></label> : null}
        {postes.map((n, i) => <label key={n} className="fi-poste"><span>{n}</span><input inputMode="numeric" placeholder="FCFA" value={montants[i]} onChange={(e) => setMontants(montants.map((m, j) => (j === i ? chiffres(e.target.value) : m)))} /></label>)}
        <p className="fi-total"><span>À dépenser</span><strong>{formatNombre(d)} FCFA</strong></p>
      </div>
      <div className="fi-calcul">
        <div>{champ("q", `Ce que tu penses vendre (${unite})`)}{champ("p", `Ton prix de vente (FCFA, ${unite})`)}</div>
        <div role="status">
          {d > 0 && q > 0 && p > 0 ? (
            <>
              <dl>
                <div className={normal < 0 ? "fi-perte" : "fi-gain"}><dt>Si tout se passe comme prévu</dt><dd>{dire(normal)}</dd></div>
                <div className={mauvais < 0 ? "fi-perte" : "fi-gain"}><dt>Avec un tiers de quantité en moins</dt><dd>{dire(mauvais)}</dd></div>
                <div><dt>Prix minimum pour ne rien perdre</dt><dd>{formatNombre(Math.ceil(d / q))} FCFA ({unite})</dd></div>
              </dl>
              {manque ? <p>{manque === 1 ? "Une dépense est encore vide" : `${manque} dépenses sont encore vides`}. Mets 0 si tu ne la paies pas.</p> : null}
            </>
          ) : <p>Remplis tes dépenses, ta quantité et ton prix. Le résultat s&apos;affiche ici.</p>}
        </div>
      </div>
    </div>
  );
}
