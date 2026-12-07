"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Checkbox, Input } from "antd";
import { DangerTriangleIcon, MagnifierIcon } from "@solar-icons/react/linear";
import { OngletsProjets } from "@/components/espaces/OngletsProjets";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { formatFcfa, formatNombre } from "@/lib/demo";
import {
  EXPLORATEUR,
  LIBELLE_RISQUE,
  LIBELLE_SECTEUR,
  MAX_COMPARAISON,
  basculerComparaison,
  ficheParCode,
  filtrerFilieres,
  libelleDelai,
  libelleRoi,
  lienSimuler,
  pointsAVerifier,
  secteursPresents,
  type FicheFiliere,
  type FiltreSecteur,
} from "@/lib/demo/explorateur";

const DETAIL_ESTIMATION = "Calculé par le moteur Cultiplan sur des données de départ non validées (brouillon).";

const LIBELLE_SOUS_SECTEUR: Record<string, string> = {
  maraichage: "Maraîchage",
  cultures_vivrieres: "Cultures vivrières",
  aviculture: "Aviculture",
  pisciculture: "Pisciculture",
  transformation_manioc: "Transformation du manioc",
  elevage_ruminants: "Élevage de ruminants",
};

function Estimation() {
  return <OrigineBadge origine="estimation" detail={DETAIL_ESTIMATION} />;
}

function AVerifier({ fiche }: { fiche: FicheFiliere }) {
  const points = pointsAVerifier(fiche);
  if (points.length === 0) return null;
  return (
    <div className="rounded-[var(--ork-use-radius-control)] border border-[var(--cul-feu-orange-fg)] bg-sunken/60 p-3 space-y-1">
      <p className="m-0 text-[14px] leading-5 font-semibold text-[var(--cul-feu-orange-fg)] flex items-center gap-1.5">
        <DangerTriangleIcon className="w-4 h-4 shrink-0" aria-hidden="true" />À vérifier
      </p>
      <ul className="m-0 pl-5 text-[14px] leading-5 text-foreground space-y-1">
        {points.map((p) => (
          <li key={p.code + p.message}>{p.message}</li>
        ))}
      </ul>
    </div>
  );
}

function Chiffre({ libelle, valeur, accent = false }: { libelle: string; valeur: string; accent?: boolean }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-[11.5px] leading-4 text-[var(--cul-ink-muted)]">{libelle}</dt>
      <dd className={`m-0 font-semibold text-[14px] leading-5 tabular-nums break-words ${accent ? "text-[var(--cul-emerald-fg)]" : "text-[var(--cul-ink-display)]"}`}>{valeur}</dd>
    </div>
  );
}

function CarteFiliere({ f, comparee, complet, onBasculer }: { f: FicheFiliere; comparee: boolean; complet: boolean; onBasculer: () => void }) {
  return (
    <Carte as="li" className="space-y-2.5 flex flex-col">
      <div>
        <p className="m-0 text-[11.5px] leading-4 font-semibold text-[var(--cul-blue-fg)]">
          {LIBELLE_SECTEUR[f.secteur]} · {LIBELLE_SOUS_SECTEUR[f.sous_secteur] ?? f.sous_secteur.replace(/_/g, " ")}
        </p>
        <h3 className="m-0 mt-0.5 font-title text-[16px] leading-5.5 font-bold text-foreground">{f.nom}</h3>
        <p className="m-0 text-[12px] leading-4 text-[var(--cul-ink-muted)]">
          {f.taille.valeur} {f.taille.unite} · {f.cycles_par_an} cycle{f.cycles_par_an > 1 ? "s" : ""}/an
        </p>
      </div>

      <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-2.5 pt-1 border-t border-border/60">
        <Chiffre libelle="Capital min." valeur={formatFcfa(f.capital_minimum_fcfa)} />
        <Chiffre libelle="Rentabilité" valeur={libelleRoi(f.roi_realiste)} accent />
        <Chiffre libelle="ROI" valeur={libelleDelai(f)} />
        <Chiffre libelle="Risque" valeur={LIBELLE_RISQUE[f.risque]} />
      </dl>
      <div className="flex flex-wrap items-center gap-1.5 text-[12px] leading-4 text-[var(--cul-ink-muted)]">
        <Estimation />
        <span>An 1 : <strong className="text-foreground tabular-nums">{formatNombre(f.resultat_an1.realiste)} FCFA</strong></span>
      </div>

      <AVerifier fiche={f} />

      <div className="mt-auto flex items-center justify-between gap-2 pt-2 border-t border-border/60">
        <Checkbox className="!inline-flex !items-center" checked={comparee} disabled={!comparee && complet} onChange={onBasculer} aria-label={`Comparer ${f.nom}`}>
          <span className="text-[12.5px] text-[var(--cul-ink-secondary)]">Comparer</span>
        </Checkbox>
        <Link href={lienSimuler(f.code)} className="cul-focus cul-btn-primary">
          Simuler ce projet
        </Link>
      </div>
    </Carte>
  );
}

const LIGNES: { cle: string; libelle: string; valeur: (f: FicheFiliere) => string }[] = [
  { cle: "capital", libelle: "Capital minimum", valeur: (f) => formatFcfa(f.capital_minimum_fcfa) },
  { cle: "roi", libelle: "Rentabilité réaliste", valeur: (f) => libelleRoi(f.roi_realiste) },
  { cle: "delai", libelle: "Retour sur investissement", valeur: libelleDelai },
  { cle: "pess", libelle: "Année 1, scénario pessimiste", valeur: (f) => formatFcfa(f.resultat_an1.pessimiste) },
  { cle: "real", libelle: "Année 1, scénario réaliste", valeur: (f) => formatFcfa(f.resultat_an1.realiste) },
  { cle: "opt", libelle: "Année 1, scénario optimiste", valeur: (f) => formatFcfa(f.resultat_an1.optimiste) },
  { cle: "risque", libelle: "Risque", valeur: (f) => LIBELLE_RISQUE[f.risque] },
];

function Comparaison({ fiches }: { fiches: FicheFiliere[] }) {
  return (
    <section aria-labelledby="titre-comparaison" className="space-y-3">
      <TitreSection titre="Comparaison" id="titre-comparaison" />
      <div className="overflow-x-auto border border-border rounded-[var(--ork-use-radius-card)] bg-surface" tabIndex={0} role="region" aria-label="Tableau de comparaison, défile à l'horizontale">
        <table className="cul-table-clean w-full text-left">
          <caption className="sr-only">Comparaison de {fiches.map((f) => f.nom).join(", ")}</caption>
          <thead>
            <tr>
              <th scope="col" className="min-w-[150px]">Chiffre</th>
              {fiches.map((f) => (
                <th key={f.code} scope="col" className="min-w-[140px]">
                  {f.nom}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {LIGNES.map((l) => (
              <tr key={l.cle}>
                <th scope="row" className="p-3 text-[14px] leading-5 text-muted font-medium border-b border-border align-top">{l.libelle}</th>
                {fiches.map((f) => (
                  <td key={f.code} className="p-3 border-b border-border align-top">
                    <span className="block font-mono-numbers font-semibold text-foreground text-[15px] leading-5">{l.valeur(f)}</span>
                    <span className="mt-1 inline-block"><Estimation /></span>
                  </td>
                ))}
              </tr>
            ))}
            <tr>
              <th scope="row" className="p-3 text-[14px] leading-5 text-muted font-medium align-top">À vérifier</th>
              {fiches.map((f) => {
                const n = pointsAVerifier(f).length;
                return (
                  <td key={f.code} className="p-3 align-top text-[14px] leading-5 text-foreground">
                    {n === 0 ? "Rien de signalé" : `${n} point${n > 1 ? "s" : ""} (voir la fiche)`}
                  </td>
                );
              })}
            </tr>
            <tr>
              <th scope="row" className="p-3 align-top" />
              {fiches.map((f) => (
                <td key={f.code} className="p-3 align-top">
                  <Link href={lienSimuler(f.code)} className="cul-focus cul-btn-primary">
                    Simuler ce projet
                  </Link>
                </td>
              ))}
            </tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}

export default function PageExplorateur() {
  const [secteur, setSecteur] = useState<FiltreSecteur>("tous");
  const [recherche, setRecherche] = useState("");
  const [selection, setSelection] = useState<string[]>([]);

  const q = recherche.trim().toLowerCase();
  const visibles = filtrerFilieres(EXPLORATEUR.fiches, secteur).filter((f) => {
    if (!q) return true;
    return (
      f.nom.toLowerCase().includes(q) ||
      f.sous_secteur.replace(/_/g, " ").toLowerCase().includes(q) ||
      LIBELLE_SECTEUR[f.secteur].toLowerCase().includes(q)
    );
  });
  const comparees = selection.map((c) => ficheParCode(c)).filter((f): f is FicheFiliere => Boolean(f));

  return (
    <OngletsProjets>
      <PageEspace large>
        <EnTeteEcran
          signature="Cultiplan"
          titre="Explorateur de filières"
          etat={`${visibles.length} filières · comparez jusqu'à ${MAX_COMPARAISON}`}
        />

        <Bandeau ton="orange">
          <span>
            {EXPLORATEUR.meta.avertissement} Estimation · Moteur {EXPLORATEUR.meta.moteur} ({EXPLORATEUR.meta.referentiel_version}).
          </span>
        </Bandeau>

        <div className="space-y-2.5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrer les filières par type">
              {[
                { label: "Toutes", value: "tous" as FiltreSecteur },
                ...secteursPresents(EXPLORATEUR.fiches).map((s) => ({ label: LIBELLE_SECTEUR[s], value: s as FiltreSecteur })),
              ].map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  aria-pressed={secteur === opt.value}
                  onClick={() => setSecteur(opt.value)}
                  className="cul-focus cul-pill-tab"
                >
                  {opt.label}
                </button>
              ))}
            </div>
            <div className="w-full md:w-[250px] shrink-0">
              <Input
                size="middle"
                allowClear
                value={recherche}
                onChange={(e) => setRecherche(e.target.value)}
                prefix={<MagnifierIcon className="w-3.5 h-3.5 text-[var(--cul-ink-muted)]" aria-hidden="true" />}
                placeholder="Chercher une filière…"
                aria-label="Chercher une filière"
              />
            </div>
          </div>
          <p className="m-0 text-[12px] leading-4 text-[var(--cul-ink-muted)]" role="status">
            {visibles.length} filière{visibles.length > 1 ? "s" : ""}
            {selection.length > 0 ? ` · ${selection.length} sélectionnée${selection.length > 1 ? "s" : ""}` : " · cochez-en 2 ou 3 pour comparer"}
          </p>
        </div>

        <ul className="m-0 p-0 list-none grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
          {visibles.map((f) => (
            <CarteFiliere
              key={f.code}
              f={f}
              comparee={selection.includes(f.code)}
              complet={selection.length >= MAX_COMPARAISON}
              onBasculer={() => setSelection((s) => basculerComparaison(s, f.code))}
            />
          ))}
        </ul>

        {comparees.length >= 2 ? (
          <Comparaison fiches={comparees} />
        ) : (
          selection.length === 1 && <p className="m-0 text-[15px] leading-6 text-muted">Coche une deuxième filière pour afficher la comparaison.</p>
        )}
      </PageEspace>
    </OngletsProjets>
  );
}
