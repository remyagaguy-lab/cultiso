"use client";

/**
 * Lecture d'une parcelle : fiche (sol, climat, vigueur), météo à 7 jours, effet de l'eau sur le rendement.
 * Chaque phrase garde à côté son chiffre et sa source.
 */
import React, { useState } from "react";
import { Bar, BarChart, CartesianGrid, Line, LineChart, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { nomMois, nomMoisCourt, type Constat, type LectureMeteo, type LectureRendement, type ReferenceRendement } from "@/domaines/terrain/interpretation";
import type { FicheLue } from "@/domaines/terrain/service";
import { CULTURES_MODELISEES, type CultureModelisee, type Previsions, type RendementModele, type SourceDonnee } from "@/domaines/terrain/types";
import { Carte, TitreSection } from "@/components/espaces/Structure";

const TON: Record<Constat["ton"], string> = {
  bon: "text-t-brand",
  attention: "text-t-action",
  alerte: "text-t-action font-bold",
  neutre: "text-muted",
};

const fr = (v: number, d = 0) => v.toLocaleString("fr-FR", { minimumFractionDigits: d, maximumFractionDigits: d });
const dateCourte = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString("fr-FR", { day: "numeric", month: "short" });

export function ListeConstats({ constats }: { constats: Constat[] }) {
  if (constats.length === 0) return null;
  return (
    <ul className="m-0 p-0 list-none divide-y divide-border/60">
      {constats.map((c) => (
        <li key={c.cle} className="py-2.5 first:pt-0 last:pb-0">
          <div className="flex items-baseline justify-between gap-3">
            <span className={`text-[14px] leading-5 font-semibold ${TON[c.ton]}`}>{c.titre}</span>
            {c.valeur && <span className="shrink-0 text-[12.5px] font-mono-numbers text-muted">{c.valeur}</span>}
          </div>
          <p className="m-0 mt-0.5 text-[13.5px] leading-5 text-foreground">{c.phrase}</p>
        </li>
      ))}
    </ul>
  );
}

function Sources({ sources }: { sources: Array<SourceDonnee | null | undefined> }) {
  const uniques = Array.from(new Map(sources.filter((s): s is SourceDonnee => Boolean(s)).map((s) => [s.nom, s])).values());
  if (uniques.length === 0) return null;
  return (
    <p className="m-0 text-[12px] leading-5 text-muted">
      Sources :{" "}
      {uniques.map((s, i) => (
        <span key={s.nom}>
          {i > 0 && " · "}
          {s.lien ? (
            <a href={s.lien} target="_blank" rel="noopener noreferrer" className="cul-focus text-muted underline">
              {s.nom}
            </a>
          ) : (
            s.nom
          )}
          {s.resolution_m ? ` (${fr(s.resolution_m)} m)` : ""}
          {s.licence ? `, ${s.licence}` : ""}
        </span>
      ))}
    </p>
  );
}

/* ---------- Fiche de la parcelle ---------- */

export function FicheParcelle({ fiche, calculeeLe }: { fiche: FicheLue; calculeeLe?: string | null }) {
  const { sol, climat, vegetation } = fiche.lecture;
  const m = fiche.mesures;
  const pluie = m.climat?.normales.pluie_mm_par_mois.map((v, i) => ({ mois: nomMoisCourt(i + 1), pluie: v === null ? null : Math.round(v) })) ?? [];
  const vigueur = (m.vegetation?.points ?? []).map((p) => ({ date: p.date.slice(0, 10), ndvi: Math.round(p.ndvi.moyenne * 100) / 100 }));
  return (
    <div className="space-y-4">
      <Carte className="space-y-2">
        <TitreSection titre="En bref" />
        <p className="m-0 text-[14.5px] leading-6 text-foreground whitespace-pre-line">{fiche.resume}</p>
        <p className="m-0 text-[12px] text-muted">
          {m.surface_ha !== null ? `Surface mesurée : ${fr(m.surface_ha, 2)} ha · ` : ""}
          Calculée le {new Date(calculeeLe ?? m.calculee_le).toLocaleDateString("fr-FR")}
        </p>
        {m.erreurs.length > 0 && (
          <p role="status" className="m-0 text-[12.5px] leading-5 text-t-action">
            Fiche partielle : {m.erreurs.length === 1 ? "une source n'a pas répondu" : `${m.erreurs.length} sources n'ont pas répondu`}. Recalcule-la plus tard.
          </p>
        )}
      </Carte>

      <Carte className="space-y-3">
        <TitreSection titre="Le sol" />
        {sol.texture && (
          <div>
            <p className="m-0 text-[14px] font-semibold text-foreground">{sol.texture.libelle}</p>
            <div className="mt-2 flex h-2.5 rounded-full overflow-hidden" aria-label={`Sable ${sol.texture.sable} %, limon ${sol.texture.limon} %, argile ${sol.texture.argile} %`} role="img">
              <span style={{ width: `${sol.texture.sable}%` }} className="bg-[var(--data-serie-3)]" />
              <span style={{ width: `${sol.texture.limon}%` }} className="bg-[var(--data-serie-5)]" />
              <span style={{ width: `${sol.texture.argile}%` }} className="bg-[var(--data-serie-1)]" />
            </div>
            <p className="m-0 mt-1 text-[12px] text-muted">
              Sable {sol.texture.sable} % · limon {sol.texture.limon} % · argile {sol.texture.argile} % (0 à 20 cm)
            </p>
          </div>
        )}
        <ListeConstats constats={sol.constats} />
        {sol.conseils.length > 0 && (
          <ul className="m-0 pl-5 text-[13.5px] leading-5 text-foreground space-y-1">
            {sol.conseils.map((c) => (
              <li key={c}>{c}</li>
            ))}
          </ul>
        )}
        {!m.sol && <p className="m-0 text-[13px] text-muted">Pas de carte des sols pour cet endroit.</p>}
        <Sources sources={[m.sol?.source]} />
      </Carte>

      <Carte className="space-y-3">
        <TitreSection titre="Le climat" />
        {climat ? (
          <>
            <div className="h-40" role="img" aria-label={`Pluie moyenne par mois, ${fr(climat.pluieAnnuelleMm)} mm par an`}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={pluie} margin={{ top: 4, right: 4, left: -18, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke="var(--outline-variant)" />
                  <XAxis dataKey="mois" tick={{ fontSize: 10 }} interval={0} tickLine={false} />
                  <YAxis tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                  <ReferenceLine y={100} stroke="var(--error)" strokeDasharray="3 3" />
                  <Tooltip formatter={(v) => [`${v} mm`, "Pluie moyenne"]} />
                  <Bar dataKey="pluie" fill="var(--accent-leaf)" radius={[3, 3, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
            <p className="m-0 text-[12px] text-muted">Pluie moyenne de chaque mois ; la ligne marque 100 mm, repère d&apos;un mois bien arrosé.</p>
            {climat.saisons.length > 0 && (
              <p className="m-0 text-[13.5px] leading-5 text-foreground">
                {climat.saisons
                  .map((s) => `Saison des pluies de ${nomMois(s.debut)} à ${nomMois(s.fin)} (${fr(s.pluieMm)} mm)${s.creux ? `, avec un creux en ${nomMois(s.creux)}` : ""}`)
                  .join(" ; ")}
                .
              </p>
            )}
            <ListeConstats constats={climat.constats} />
          </>
        ) : (
          <p className="m-0 text-[13px] text-muted">Climat indisponible pour le moment.</p>
        )}
        <Sources sources={[m.climat?.normales.source, m.climat?.pluie_12_mois.source]} />
      </Carte>

      <Carte className="space-y-3">
        <TitreSection titre="La vigueur vue du ciel" />
        {vigueur.length > 1 ? (
          <div className="h-40" role="img" aria-label="Vigueur de la végétation image après image">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={vigueur} margin={{ top: 4, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid vertical={false} stroke="var(--outline-variant)" />
                <XAxis dataKey="date" tickFormatter={dateCourte} tick={{ fontSize: 10 }} tickLine={false} minTickGap={24} />
                <YAxis domain={[0, 1]} tick={{ fontSize: 10 }} tickLine={false} axisLine={false} />
                <ReferenceLine y={0.2} stroke="var(--data-serie-5)" strokeDasharray="3 3" />
                <Tooltip labelFormatter={(d) => dateCourte(String(d))} formatter={(v) => [String(v), "Vigueur (NDVI)"]} />
                <Line type="monotone" dataKey="ndvi" stroke="var(--primary)" strokeWidth={2} dot={{ r: 2.5 }} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        ) : (
          <p className="m-0 text-[13px] text-muted">Pas assez d&apos;images claires pour tracer une courbe.</p>
        )}
        <p className="m-0 text-[12px] text-muted">
          Indice de 0 à 1 : sous 0,2 le sol est presque nu ; au-dessus de 0,6 la culture couvre bien le sol. Une image n&apos;est gardée que si la parcelle y est dégagée de nuages.
        </p>
        <ListeConstats constats={vegetation.constats} />
        <Sources sources={[m.vegetation?.source]} />
      </Carte>
    </div>
  );
}

/* ---------- Météo à 7 jours ---------- */

export function MeteoSemaine({ previsions, lecture }: { previsions: Previsions; lecture: LectureMeteo | null }) {
  return (
    <Carte className="space-y-3">
      <TitreSection titre="Les 7 prochains jours" />
      <div className="overflow-x-auto -mx-1">
        <table className="w-full text-[13px] border-collapse min-w-[420px]">
          <caption className="sr-only">Prévisions météo jour par jour</caption>
          <thead>
            <tr className="text-left text-[11px] uppercase tracking-wider text-muted">
              <th scope="col" className="px-1 py-1.5 font-semibold">Jour</th>
              <th scope="col" className="px-1 py-1.5 font-semibold text-right">Pluie</th>
              <th scope="col" className="px-1 py-1.5 font-semibold text-right">Min / max</th>
              <th scope="col" className="px-1 py-1.5 font-semibold text-right" title="Eau que perd une culture bien arrosée (évapotranspiration de référence)">
                Besoin en eau
              </th>
            </tr>
          </thead>
          <tbody>
            {previsions.jours.map((j) => (
              <tr key={j.date} className="border-t border-border/60">
                <th scope="row" className="px-1 py-1.5 text-left font-medium text-foreground">
                  {new Date(`${j.date}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "short", day: "numeric" })}
                </th>
                <td className={`px-1 py-1.5 text-right font-mono-numbers ${(j.pluie_mm ?? 0) >= 10 ? "text-t-brand font-semibold" : "text-foreground"}`}>
                  {j.pluie_mm === null ? "?" : `${fr(j.pluie_mm, j.pluie_mm < 10 ? 1 : 0)} mm`}
                  {j.probabilite_pluie_pct !== null && <span className="text-muted font-normal"> ({j.probabilite_pluie_pct} %)</span>}
                </td>
                <td className="px-1 py-1.5 text-right font-mono-numbers text-foreground">
                  {j.temperature_min_c === null ? "?" : fr(j.temperature_min_c)} / {j.temperature_max_c === null ? "?" : fr(j.temperature_max_c)} °C
                </td>
                <td className="px-1 py-1.5 text-right font-mono-numbers text-muted">{j.eto_mm === null ? "?" : `${fr(j.eto_mm, 1)} mm`}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {lecture && <ListeConstats constats={lecture.conseils} />}
      <Sources sources={[previsions.source]} />
    </Carte>
  );
}

/* ---------- Effet de l'eau sur le rendement ---------- */

export const NOM_CULTURE: Record<CultureModelisee, string> = {
  mais: "Maïs",
  riz: "Riz",
  sorgho: "Sorgho",
  soja: "Soja",
  haricot: "Haricot",
  niebe: "Niébé",
  coton: "Coton",
  tomate: "Tomate",
  pomme_de_terre: "Pomme de terre",
  tournesol: "Tournesol",
  ble: "Blé",
  teff: "Teff",
  quinoa: "Quinoa",
  canne_a_sucre: "Canne à sucre",
};

export interface ResultatRendement {
  modele: RendementModele;
  reference: ReferenceRendement | null;
  lecture: LectureRendement;
}

export function SimulateurRendement({ calculer }: { calculer: (culture: CultureModelisee, moisSemis: number, irrigue: boolean) => Promise<ResultatRendement> }) {
  const [culture, setCulture] = useState<CultureModelisee>("mais");
  const [mois, setMois] = useState(4);
  const [irrigue, setIrrigue] = useState(false);
  const [etat, setEtat] = useState<{ chargement: boolean; erreur: string | null; resultat: ResultatRendement | null }>({ chargement: false, erreur: null, resultat: null });

  async function lancer(e: React.FormEvent) {
    e.preventDefault();
    setEtat({ chargement: true, erreur: null, resultat: null });
    try {
      setEtat({ chargement: false, erreur: null, resultat: await calculer(culture, mois, irrigue) });
    } catch (erreur) {
      setEtat({ chargement: false, erreur: erreur instanceof Error ? erreur.message : "Calcul impossible.", resultat: null });
    }
  }

  const r = etat.resultat;
  const annees = r?.modele.annees.map((a) => ({ annee: String(a.annee), eau: Math.round(a.indice_eau * 100) })) ?? [];
  const champ = "cul-focus w-full min-h-(--cible-tactile) px-3 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[14px] text-foreground";

  return (
    <Carte className="space-y-3">
      <TitreSection titre="Quand semer, faut-il arroser ?" />
      <p className="m-0 text-[13px] leading-5 text-muted">
        Cultiso rejoue les 15 dernières années de pluie de cet endroit avec le modèle de culture de la FAO, sur le sol de la parcelle.
      </p>
      <form onSubmit={lancer} className="grid grid-cols-1 @md:grid-cols-[1fr_1fr_auto] gap-3 items-end">
        <label className="block text-[12.5px] font-semibold text-foreground">
          Culture
          <select className={`${champ} mt-1`} value={culture} onChange={(e) => setCulture(e.target.value as CultureModelisee)}>
            {CULTURES_MODELISEES.map((c) => (
              <option key={c} value={c}>
                {NOM_CULTURE[c]}
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[12.5px] font-semibold text-foreground">
          Mois de semis
          <select className={`${champ} mt-1`} value={mois} onChange={(e) => setMois(Number(e.target.value))}>
            {Array.from({ length: 12 }, (_, i) => (
              <option key={i + 1} value={i + 1}>
                {nomMois(i + 1)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-2 min-h-(--cible-tactile) text-[13.5px] text-foreground">
          <input type="checkbox" checked={irrigue} onChange={(e) => setIrrigue(e.target.checked)} className="cul-focus w-5 h-5 accent-[var(--primary)]" />
          Avec arrosage
        </label>
        <button
          type="submit"
          disabled={etat.chargement}
          className="cul-focus @md:col-span-3 min-h-(--cible-tactile) px-4 rounded-[var(--ork-use-radius-control)] bg-primary text-on-primary text-[14px] font-semibold border-0 cursor-pointer disabled:opacity-60 active:scale-[0.98] transition-transform"
        >
          {etat.chargement ? "Simulation des 15 années…" : "Simuler"}
        </button>
      </form>
      {etat.chargement && <p className="m-0 text-[12.5px] text-muted animate-pulse" aria-live="polite">Compte une à deux minutes la première fois, quelques secondes ensuite.</p>}
      {etat.erreur && (
        <p role="alert" className="m-0 text-[13px] text-t-action">
          {etat.erreur}
        </p>
      )}
      {r && (
        <div className="space-y-3" aria-live="polite">
          {r.lecture.attendu ? (
            <div className="grid grid-cols-3 gap-2 text-center">
              {[
                { l: "Mauvaise année", v: r.lecture.attendu.p10 },
                { l: "Année moyenne", v: r.lecture.attendu.p50 },
                { l: "Bonne année", v: r.lecture.attendu.p90 },
              ].map((x) => (
                <div key={x.l} className="rounded-[var(--ork-use-radius-control)] bg-sunken border border-border p-2">
                  <div className="text-[11px] text-muted">{x.l}</div>
                  <div className="text-[17px] font-bold font-mono-numbers text-foreground">{fr(x.v)}</div>
                  <div className="text-[11px] text-muted">kg/ha</div>
                </div>
              ))}
            </div>
          ) : (
            <p className="m-0 text-[13px] text-muted">Pas encore de rendement de référence pour cette culture : seul l&apos;effet de l&apos;eau est montré.</p>
          )}
          <ListeConstats constats={r.lecture.constats} />
          {annees.length > 0 && (
            <div className="h-32" role="img" aria-label="Part du rendement permise par l'eau, année par année">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={annees} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
                  <XAxis dataKey="annee" tick={{ fontSize: 9 }} tickLine={false} interval={1} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 9 }} tickLine={false} axisLine={false} />
                  <ReferenceLine y={70} stroke="var(--error)" strokeDasharray="3 3" />
                  <Tooltip formatter={(v) => [`${v} %`, "Rendement permis par l'eau"]} />
                  <Bar dataKey="eau" fill="var(--accent-leaf)" radius={[2, 2, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
          <p className="m-0 text-[12px] leading-5 text-muted">
            Variétés standard du modèle, pas encore ajustées aux variétés locales : compare surtout les mois de semis entre eux. Le rendement de référence vient du
            référentiel Cultiso{r.reference ? ` (${r.reference.source})` : ""}.
          </p>
          <Sources sources={[r.modele.source, r.modele.meteo_source]} />
        </div>
      )}
    </Carte>
  );
}
