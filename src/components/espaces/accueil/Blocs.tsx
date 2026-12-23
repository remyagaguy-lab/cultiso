"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@solar-icons/react/linear";
import { activitesActuelles, activitesVisibles, cyclesEnCours, entrepriseActive, formatFcfa, formatNombre, membre, retardJours, type Membre } from "@/lib/demo";
import { alertesPour } from "@/lib/demo/alertes";
import { autresPersonnes } from "@/lib/demo/equipe";
import {
  argentPourFinir,
  avancementTemps,
  commandesALivrer,
  creditEnCours,
  depensesSansLigne,
  feuDepense,
  formatPct,
  joursDeSaisie,
  mesProduitsFaceReference,
  mesureEcheance,
  prochaineEcheance,
  retardsParMembre,
  type Mesure,
} from "@/lib/demo/metriques";
import { budgetPrevu, depenseReelle } from "@/lib/demo";
import { BarrePrevuReel } from "@/components/espaces/Structure";
import { AideChiffre, Feu_ } from "./Sante";
import { Origine } from "./Origine";
import { AvatarMembre } from "@/components/espaces/dashboard/Avatar";
import { Vide } from "./Panneau";
import "./accueil.css";
import { useRubriques } from "@/components/ui/Rubriques";
const NBSP = " ";
const pluriel = (n: number, mot: string): string => `${n} ${mot}${n > 1 ? "s" : ""}`;

function Lien({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="acc-ligne cul-focus flex items-center justify-between gap-3 min-h-(--cible-tactile) px-2 -mx-2 py-2 rounded-[var(--ork-use-radius-control)] no-underline text-foreground">
      <span className="min-w-0 flex-1">{children}</span>
      <ArrowRightIcon className="w-4 h-4 shrink-0 text-muted" aria-hidden="true" />
    </Link>
  );
}

/* ---------- Argent : une ligne de soutien (FIN-02 et FIN-01) ---------- */

export function BlocArgent({ detail = false }: { detail?: boolean }) {
  const a = argentPourFinir();
  const reste = Math.round(a.aDepenser / 1000) * 1000;
  const nb = cyclesEnCours().length;
  const aide: Mesure = {
    id: "FIN-02",
    libelle: "De quoi finir tes activités",
    valeur: formatFcfa(a.disponible),
    estimation: true,
    origine: "calcule",
    aide: {
      quoi: "Ce que tu as en caisse, mobile money et banque, face à ce qu'il te reste à dépenser pour finir tes activités en cours, échéance de crédit comprise.",
      dou: "Les soldes de tes comptes et ce qui reste du budget de chaque activité (prévu moins dépensé). Les ventes à venir ne sont pas comptées. Le seuil du feu est une estimation.",
      pourquoi: "Pour ne pas manquer d'argent avant la récolte ou la vente.",
      faire: "Si tu as moins d'argent que de dépenses à venir, décale un achat, avance une vente ou parle à ton financeur.",
    },
  };
  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="m-0 font-title font-bold text-[var(--cul-ink-display)] tabular-nums tracking-normal text-[21px] sm:text-[23px] leading-7 whitespace-nowrap">
              {formatNombre(a.disponible)}{" "}
              <span className="text-[12px] font-medium text-[var(--cul-ink-muted)]">FCFA</span>
            </p>
            <Feu_ feu={a.feu} />
          </div>
          <p className="m-0 mt-1 text-[12.5px] leading-4.5 text-[var(--cul-ink-muted)] tabular-nums">
            {String(Math.round(a.ratio * 10) / 10).replace(".", ",")}× les{" "}
            <span className="font-semibold text-[var(--cul-ink-secondary)]">{formatFcfa(reste)}</span> à dépenser ({nb} {nb === 1 ? "activité" : "activités"})
          </p>
        </div>
        <div className="flex items-center gap-1 shrink-0 pt-0.5">
          <Origine origine="calcule" compact detail="Soldes des comptes et reste du budget de chaque activité." />
          <AideChiffre mesure={aide} />
        </div>
      </div>
      {detail && (
        <ul className="m-0 pt-2 p-0 list-none border-t border-border divide-y divide-[var(--ork-use-border-default)]">
          {entrepriseActive().finances.comptes.map((c) => (
            <li key={c.id} className="flex items-baseline justify-between gap-3 py-2 text-[13px] leading-4.5">
              <span className="text-[var(--cul-ink-muted)]">{c.libelle}</span>
              <span className="font-semibold text-foreground tabular-nums whitespace-nowrap">
                {formatNombre(c.solde_fcfa)}{" "}
                <span className="text-[11px] font-normal text-[var(--cul-ink-muted)]">FCFA</span>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/* ---------- Prochaine vente ou récolte (PRO-02) ---------- */

export function BlocProchaine({ membre: m }: { membre: Membre }) {
  const ids = new Set(activitesVisibles(m).map((a) => a.id));
  const lignes = cyclesEnCours()
    .filter((c) => ids.has(c.activite_id))
    .map((c) => ({ c, e: mesureEcheance(c) }))
    .filter((x): x is { c: (typeof x)["c"]; e: Mesure } => x.e !== undefined)
    .sort((a, b) => a.c.fin_prevue_jour - b.c.fin_prevue_jour);
  if (lignes.length === 0) return <Vide texte="Aucune vente ni récolte prévue." />;
  return (
    <ol className="dash-fil m-0 p-0 list-none">
      {lignes.map(({ c, e }) => {
        const act = activitesActuelles().find((a) => a.id === c.activite_id);
        const jours = prochaineEcheance(c)?.jours ?? 0;
        return (
          <li key={c.id}>
            <Link href={`/gestion/cycles/${c.id}`} className="acc-ligne cul-focus relative flex items-center gap-3 min-h-(--cible-tactile) py-2.5 px-2 -mx-2 rounded-[12px] no-underline text-foreground">
              <span aria-hidden="true" className="shrink-0 min-w-[44px] h-7 px-2 rounded-full bg-sunken text-foreground text-[12px] font-semibold tabular-nums flex items-center justify-center">
                {jours}&nbsp;j
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14.5px] leading-5 font-semibold text-foreground truncate">{e.valeur}</span>
                <span className="block text-[12.5px] leading-4 text-muted truncate">
                  {act?.nom ?? c.nom}
                  {e.detail ? ` · ${e.detail}` : ""}
                </span>
              </span>
              <ArrowRightIcon className="w-4 h-4 shrink-0 text-muted" aria-hidden="true" />
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

/* ---------- Avancement de chaque cycle (gérant) ---------- */

export function BlocAvancement({ membre: m }: { membre: Membre }) {
  const ids = new Set(activitesVisibles(m).map((a) => a.id));
  const cycles = cyclesEnCours().filter((c) => ids.has(c.activite_id));
  if (cycles.length === 0) return <Vide texte="Aucune activité en cours." />;
  return (
    <ul className="m-0 p-0 list-none divide-y divide-[var(--ork-use-border-default)]">
      {cycles.map((c) => {
        const a = avancementTemps(c);
        const e = mesureEcheance(c);
        return (
          <li key={c.id}>
            <Lien href={`/gestion/cycles/${c.id}`}>
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                <span className="text-[15px] leading-5 font-medium">{activitesActuelles().find((x) => x.id === c.activite_id)?.nom}</span>
                <Feu_ feu={a.feu} />
              </span>
              <span className="block text-[13px] leading-5 text-muted">
                {a.faites} {a.faites > 1 ? "tâches" : "tâche"} sur {a.total} · {Math.round(a.tempsPct)}
                {NBSP}% du temps passé{e ? ` · ${e.valeur}` : ""}
              </span>
            </Lien>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- Stocks et achats à prévoir ---------- */

export function BlocStocks({ membre: m }: { membre: Membre }) {
  const lignes = alertesPour(m).filter((a) => a.source === "stock");
  if (lignes.length === 0) return <Vide texte="Tous tes stocks sont au-dessus du seuil." />;
  return (
    <ul className="m-0 p-0 list-none divide-y divide-[var(--ork-use-border-default)]">
      {lignes.map((a) => (
        <li key={a.id}>
          <Lien href={a.action.href}>
            <span className="block mb-1">{a.feu ? <Feu_ feu={a.feu} /> : null}</span>
            <span className="block text-[15px] leading-5">{a.message}</span>
          </Lien>
        </li>
      ))}
    </ul>
  );
}

/* ---------- À encaisser et à livrer (MAR-04, MAR-05) ---------- */

export function BlocEncaisser({ membre: m, livrees }: { membre: Membre; livrees: string[] }) {
  const ouvert = useRubriques();
  const creances = alertesPour(m).filter((a) => a.source === "finances");
  const livr = commandesALivrer(livrees);
  if (creances.length === 0 && livr.nombre === 0) return <Vide texte="Personne ne te doit rien et rien n'attend d'être livré." />;
  return (
    <ul className="m-0 p-0 list-none divide-y divide-[var(--ork-use-border-default)]">
      {creances.map((a) => (
        <li key={a.id}>
          <Lien href={a.action.href}>
            <span className="block mb-1">{a.feu ? <Feu_ feu={a.feu} /> : null}</span>
            <span className="block text-[15px] leading-5">{a.message}</span>
          </Lien>
        </li>
      ))}
      {livr.nombre > 0 && ouvert("/marche/boutique") && (
        <li>
          <Lien href="/marche/boutique">
            <span className="block text-[15px] leading-5">
              {pluriel(livr.nombre, "commande")} à livrer : {formatNombre(livr.kg)}
              {NBSP}kg, {formatFcfa(livr.montant)}.
            </span>
          </Lien>
        </li>
      )}
    </ul>
  );
}

/* ---------- Saisie de l'équipe et qui a du retard (supervision, seulement avec une équipe) ---------- */

export function BlocSaisieEquipe() {
  const equipe = autresPersonnes();
  if (equipe.length === 0) return null;
  const parActivite = cyclesEnCours()
    .map((c) => ({ c, nom: activitesActuelles().find((a) => a.id === c.activite_id), s: joursDeSaisie(c) }))
    .filter((x) => x.nom && x.nom.type_activite !== "services");
  const retards = retardsParMembre();
  const aRetard = Object.entries(retards).filter(([id]) => equipe.some((a) => a.membreId === id));
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h3 className="m-0 mb-1 text-[13px] leading-5 font-semibold text-muted">Tu notes régulièrement ? (7 derniers jours)</h3>
        <ul className="m-0 p-0 list-none divide-y divide-[var(--ork-use-border-default)]">
          {parActivite.map(({ c, nom, s }) => (
            <li key={c.id} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 py-2.5 min-h-(--cible-tactile)">
              <span className="text-[15px] leading-5 text-foreground">
                {nom?.nom} : {s.jours} jour{s.jours > 1 ? "s" : ""} sur {s.fenetre}
              </span>
              <Feu_ feu={s.feu} />
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="m-0 mb-1 text-[13px] leading-5 font-semibold text-muted">Qui a du retard</h3>
        {aRetard.length === 0 ? (
          <p className="m-0 text-[15px] leading-6 text-foreground">Personne n&apos;a de tâche en retard.</p>
        ) : (
          <ul className="m-0 p-0 list-none">
            {aRetard.map(([id, n]) => (
              <li key={id} className="flex items-center gap-2.5 min-h-(--cible-tactile) text-[15px] leading-6 text-foreground">
                <AvatarMembre membreId={id} taille={28} />
                {membre(id)?.nom.split(" ")[0] ?? id} : {pluriel(n, "tâche")} en retard
              </li>
            ))}
          </ul>
        )}
      </div>
      <p className="m-0">
        <Origine origine="calcule" detail="Opérations, observations et heures notées par l'équipe." />
      </p>
    </div>
  );
}

/* ---------- Comptable ---------- */

export function BlocSansJustificatif() {
  const n = depensesSansLigne();
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 font-title font-semibold text-foreground text-[22px] leading-8">{n === 0 ? "Aucune" : n}</p>
      <p className="m-0 text-[15px] leading-6 text-foreground">{n === 0 ? "Toutes les dépenses sont reliées à une ligne du budget." : `${pluriel(n, "dépense")} ne sont reliées à aucune ligne du budget.`}</p>
      <Link href="/gestion/journal" className="cul-focus inline-flex items-center min-h-(--cible-tactile) text-[14px] font-semibold text-t-brand no-underline">
        Ouvrir le journal
      </Link>
      <p className="m-0 text-[12px] leading-4 text-muted">Les justificatifs (photos de factures) arrivent plus tard : pour l&apos;instant, on compte les dépenses sans ligne de budget.</p>
    </div>
  );
}

export function BlocCredit() {
  const c = creditEnCours();
  if (!c) return <Vide texte="Aucun crédit en cours." />;
  return (
    <div className="flex flex-col gap-2">
      <p className="m-0 text-[15px] leading-6 text-foreground">
        Prochaine échéance {c.dansJours <= 0 ? "aujourd'hui" : `dans ${pluriel(c.dansJours, "jour")}`} : <span className="font-semibold">{formatFcfa(c.mensualite)}</span>.
      </p>
      <p className="m-0 flex flex-wrap items-center gap-2 text-[14px] leading-5 text-muted">
        <Feu_ feu={c.feu} /> Ton crédit prend {formatPct(c.endettementPct)} de ton revenu.
      </p>
      <Origine origine="calcule" detail="Calcul du moteur de crédit Cultiso." />
    </div>
  );
}

export function BlocDepenseCalendrier({ membre: m }: { membre: Membre }) {
  const ids = new Set(activitesVisibles(m).map((a) => a.id));
  const cycles = cyclesEnCours().filter((c) => ids.has(c.activite_id));
  return (
    <ul className="m-0 p-0 list-none flex flex-col gap-4">
      {cycles.map((c) => {
        const prevu = budgetPrevu(c);
        const reel = depenseReelle(c);
        const pct = prevu > 0 ? (reel / prevu) * 100 : 0;
        const temps = avancementTemps(c).tempsPct;
        const feu = feuDepense(pct, temps);
        return (
          <li key={c.id} className="flex flex-col gap-1.5">
            <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1">
              <span className="text-[15px] leading-5 font-medium text-foreground">{activitesActuelles().find((a) => a.id === c.activite_id)?.nom}</span>
              <Feu_ feu={feu} />
            </div>
            <BarreProgression pct={pct} feu={feu} libelle={`Argent dépensé, ${activitesActuelles().find((a) => a.id === c.activite_id)?.nom}`} />
            <p className="m-0 text-[13px] leading-5 text-muted">
              {formatFcfa(reel)} dépensés sur {formatFcfa(prevu)} prévus ({Math.round(pct)}
              {NBSP}%) · {Math.round(temps)}
              {NBSP}% du temps est passé.
            </p>
          </li>
        );
      })}
    </ul>
  );
}

function BarreProgression({ pct, feu, libelle }: { pct: number; feu: "vert" | "orange" | "rouge"; libelle: string }) {
  return <BarrePrevuReel pct={pct} libelle={libelle} teinte={feu} />;
}

/* ---------- Mes produits face à la référence ---------- */

export function BlocProduits() {
  const lignes = mesProduitsFaceReference();
  if (lignes.length === 0) return <Vide texte="Aucun produit à comparer." />;
  return (
    <div tabIndex={0} role="region" aria-label="Comparaison de tes prix avec la référence" className="cul-focus overflow-x-auto -mx-1 px-1 rounded-[12px]">
      <table className="cul-table-clean min-w-[540px]">
        <thead>
          <tr>
            <th scope="col">Produit</th>
            <th scope="col">Opération</th>
            <th scope="col" className="text-right">Ton prix</th>
            <th scope="col" className="text-right">Référence</th>
            <th scope="col" className="text-right">Écart</th>
            <th scope="col" className="text-right">Statut</th>
          </tr>
        </thead>
        <tbody>
          {lignes.map((l) => (
            <tr key={`${l.sens}-${l.produit}`}>
              <th scope="row" className="font-semibold text-foreground">
                <span>{l.produit}</span>
              </th>
              <td>
                <span
                  className={`cul-badge-statut ${
                    l.sens === "vente" ? "cul-badge-statut--emerald" : "cul-badge-statut--neutral"
                  }`}
                >
                  {l.sens === "vente" ? "Vendu" : "Payé"}
                </span>
              </td>
              <td className="font-semibold text-[var(--cul-ink-display)] tabular-nums tracking-normal text-right whitespace-nowrap">
                {formatNombre(l.prix)}{" "}
                <span className="font-normal text-[11.5px] text-[var(--cul-ink-muted)]">FCFA / kg</span>
              </td>
              <td className="text-[var(--cul-ink-muted)] tabular-nums tracking-normal text-right whitespace-nowrap">
                {formatNombre(l.reference)} FCFA
              </td>
              <td
                className="font-semibold tabular-nums text-right whitespace-nowrap"
                style={{
                  color:
                    l.feu === "rouge"
                      ? "var(--cul-danger-fg)"
                      : l.feu === "orange"
                        ? "var(--cul-amber-fg)"
                        : l.feu === "vert"
                          ? "var(--cul-emerald-fg)"
                          : "var(--cul-ink-secondary)",
                }}
              >
                {l.ecartPct >= 0 ? "+" : "−"}
                {Math.round(Math.abs(l.ecartPct))}
                {NBSP}%
              </td>
              <td className="text-right">
                {l.feu ? <Feu_ feu={l.feu} /> : <span className="text-[var(--cul-ink-muted)]">—</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Utile aux tests : compte les tâches en retard visibles pour la phrase d'état d'un gérant. */
export function nbRetards(m: Membre): number {
  return activitesVisibles(m).reduce((s, a) => {
    const c = cyclesEnCours().find((x) => x.activite_id === a.id);
    return s + (c?.taches ?? []).filter((t) => retardJours(t) > 0 && (m.role !== "ouvrier" || t.assigne_a === m.id)).length;
  }, 0);
}

