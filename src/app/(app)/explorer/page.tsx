"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button, Checkbox, Segmented } from "antd";
import { DangerTriangleIcon } from "@solar-icons/react/linear";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { formatFcfa } from "@/lib/demo";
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

function Chiffre({ libelle, valeur }: { libelle: string; valeur: string }) {
  return (
    <div className="space-y-0.5">
      <dt className="text-[13px] leading-4 text-muted">{libelle}</dt>
      <dd className="m-0 font-mono-numbers font-semibold text-foreground text-[15px] leading-6 break-words">{valeur}</dd>
    </div>
  );
}

function CarteFiliere({ f, comparee, complet, onBasculer }: { f: FicheFiliere; comparee: boolean; complet: boolean; onBasculer: () => void }) {
  return (
    <Carte as="li" className="space-y-3 flex flex-col">
      <div>
        <p className="m-0 text-[13px] leading-4 font-semibold text-muted">
          {LIBELLE_SECTEUR[f.secteur]} · {f.sous_secteur.replace(/_/g, " ")}
        </p>
        <h3 className="m-0 text-[18px] leading-[26px] font-bold text-foreground">{f.nom}</h3>
        <p className="m-0 text-[14px] leading-5 text-muted">
          Taille standard : {f.taille.valeur} {f.taille.unite} · {f.cycles_par_an} cycle{f.cycles_par_an > 1 ? "s" : ""} par an
        </p>
      </div>

      <dl className="m-0 grid grid-cols-2 gap-x-3 gap-y-3">
        <Chiffre libelle="Capital minimum" valeur={formatFcfa(f.capital_minimum_fcfa)} />
        <Chiffre libelle="Rentabilité réaliste" valeur={libelleRoi(f.roi_realiste)} />
        <Chiffre libelle="Retour sur investissement" valeur={libelleDelai(f)} />
        <Chiffre libelle="Risque" valeur={LIBELLE_RISQUE[f.risque]} />
      </dl>
      <div className="flex flex-wrap items-center gap-2">
        <Estimation />
        <span className="text-[13px] leading-5 text-muted">Résultat de l&apos;année 1 : {formatFcfa(f.resultat_an1.realiste)} (réaliste)</span>
      </div>

      <AVerifier fiche={f} />

      <div className="mt-auto flex flex-wrap items-center gap-3 pt-1">
        <Checkbox className="!inline-flex !items-center !min-h-11" checked={comparee} disabled={!comparee && complet} onChange={onBasculer} aria-label={`Comparer ${f.nom}`}>
          <span className="text-[15px]">Comparer</span>
        </Checkbox>
        <Link href={lienSimuler(f.code)} className="no-underline ml-auto">
          <Button type="primary" size="large">
            Simuler ce projet
          </Button>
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
        <table className="w-full border-collapse text-left">
          <caption className="sr-only">Comparaison de {fiches.map((f) => f.nom).join(", ")}</caption>
          <thead>
            <tr>
              <th scope="col" className="p-3 text-[13px] leading-4 text-muted font-semibold border-b border-border min-w-[150px]">Chiffre</th>
              {fiches.map((f) => (
                <th key={f.code} scope="col" className="p-3 text-[15px] leading-5 text-foreground font-bold border-b border-border min-w-[140px]">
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
                  <Link href={lienSimuler(f.code)} className="no-underline">
                    <Button type="primary" size="large">Simuler ce projet</Button>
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
  const [selection, setSelection] = useState<string[]>([]);

  const visibles = filtrerFilieres(EXPLORATEUR.fiches, secteur);
  const comparees = selection.map((c) => ficheParCode(c)).filter((f): f is FicheFiliere => Boolean(f));

  return (
    <PageEspace large>
      <EnTeteEcran
        signature="Projets · Cultiplan"
        titre="Explorateur de filières"
        etat="Compare des filières avant de choisir celle que tu simules."
      />

      <Bandeau ton="orange">
        <span>
          {EXPLORATEUR.meta.avertissement} Chaque chiffre porte le badge « Estimation ». Moteur {EXPLORATEUR.meta.moteur}, référentiel du {EXPLORATEUR.meta.referentiel_version}.
        </span>
      </Bandeau>

      <div className="space-y-3">
        <div className="overflow-x-auto pb-1">
          <Segmented<FiltreSecteur>
            size="large"
            value={secteur}
            onChange={setSecteur}
            aria-label="Filtrer les filières par type"
            options={[{ label: "Toutes", value: "tous" }, ...secteursPresents(EXPLORATEUR.fiches).map((s) => ({ label: LIBELLE_SECTEUR[s], value: s }))]}
          />
        </div>
        <p className="m-0 text-[14px] leading-5 text-muted" role="status">
          {visibles.length} filière{visibles.length > 1 ? "s" : ""}. Coche 2 ou {MAX_COMPARAISON} filières pour les comparer côte à côte
          {selection.length > 0 ? ` (${selection.length} cochée${selection.length > 1 ? "s" : ""}).` : "."}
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
  );
}
