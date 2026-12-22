"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Input, Table } from "antd";
import {
  ArrowRightIcon,
  ChartSquareIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  DangerTriangleIcon,
  LayersMinimalisticIcon,
  MagnifierIcon,
  WalletMoneyIcon,
} from "@solar-icons/react/linear";
import { MesPlans } from "@/components/cultiplan/MesPlans";
import { FilieresEnProjet } from "@/components/espaces/projets/FilieresEnProjet";
import { useDemo } from "@/components/app/DemoContext";
import { BarrePrevuReel, Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { FeuPastille, feuDeControle } from "@/components/espaces/Pastilles";
import { CALCULS, DEMO, controleConcerne, formatFcfa, lisible, ouEnEstLeProjet, type PlanDemo } from "@/lib/demo";

type FiltreProjet = "tous" | "lance" | "brouillon";
type VueProjet = "cartes" | "tableau";

function feuDuPlan(p: PlanDemo) {
  const controles = [...(CALCULS.plans[p.id]?.resultats.controles ?? []), ...(p.controles_supplementaires ?? [])];
  const pire = controles.some((c) => c.niveau === "bloquant") ? "bloquant" : controles.some((c) => c.niveau === "alerte") ? "alerte" : "ok";
  const sc = CALCULS.plans[p.id]?.resultats.scenarios.pessimiste;
  if (pire === "ok" && sc?.statut === "deficitaire") return "orange" as const;
  return feuDeControle(pire);
}

export default function PageProjets() {
  const { estDemo, etatLocal } = useDemo();
  const [filtre, setFiltre] = useState<FiltreProjet>("tous");
  const [vue, setVue] = useState<VueProjet>("cartes");
  const [recherche, setRecherche] = useState("");

  const lancesLocalement = useMemo(() => new Set(etatLocal.lancements.map((l) => l.planId)), [etatLocal.lancements]);

  const enrichis = useMemo(() => {
    return DEMO.plans.map((p) => {
      const statut: PlanDemo["statut"] = lancesLocalement.has(p.id) ? "lance" : p.statut;
      const lance = statut === "lance";
      const calc = CALCULS.plans[p.id];
      const reel = calc?.resultats.scenarios.realiste;
      const an1 = reel?.annees[0];
      const controlesDuPlan = [...(calc?.resultats.controles ?? []), ...(p.controles_supplementaires ?? [])].filter((c) =>
        controleConcerne(c.message, lance),
      );
      const bloquants = controlesDuPlan.filter((c) => c.niveau === "bloquant");
      const enCours = lance && p.cycle_ids ? ouEnEstLeProjet(p.cycle_ids) : undefined;
      return { p, statut, lance, an1, bloquants, enCours, feu: feuDuPlan(p) };
    });
  }, [lancesLocalement]);

  const filtres = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return enrichis.filter(({ p, statut }) => {
      if (filtre !== "tous" && statut !== filtre) return false;
      if (q && !p.nom.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [enrichis, filtre, recherche]);

  if (!estDemo) {
    return (
      <>
        <p className="m-0 mx-auto w-full max-w-4xl px-4 sm:px-8 pt-4 text-[15px] leading-6">
          <Link href="/projets/explorer" className="cul-focus text-t-brand font-semibold">
            Explorer les filières
          </Link>
          <span className="text-muted"> avant de simuler un projet.</span>
        </p>
        <MesPlans />
      </>
    );
  }

  const nbLances = enrichis.filter((x) => x.lance).length;
  const nbBrouillons = enrichis.length - nbLances;
  const caCumule = enrichis.reduce((s, x) => s + (x.an1?.chiffreAffaires ?? 0), 0);
  const resCumule = enrichis.reduce((s, x) => s + (x.an1?.resultat ?? 0), 0);
  const nbBloquants = enrichis.reduce((s, x) => s + x.bloquants.length, 0);

  return (
    <PageEspace large>
      <EnTeteEcran
        signature="Projets"
        titre="Mes projets"
        etat={
          nbBloquants > 0
            ? `${enrichis.length} projets · ${nbLances} lancés · ${nbBloquants} bloquants`
            : `${enrichis.length} projets · ${nbLances} lancés`
        }
        action={{ libelle: "Nouveau projet", href: "/projets/nouveau" }}
      />

      <FilieresEnProjet />

      {/* Ruban Bento 4 indicateurs colorés */}
      <section aria-label="Synthèse du portefeuille de projets" className="grid gap-3 grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-4">
        <Carte className="flex flex-col justify-between gap-1.5 min-h-[94px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">Portefeuille</span>
            <LayersMinimalisticIcon className="w-4 h-4 text-[var(--cul-blue-fg)] shrink-0" aria-hidden="true" />
          </div>
          <p className="m-0 tabular-nums font-bold text-[22px] leading-7 text-[var(--cul-ink-display)]">{enrichis.length}</p>
          <p className="m-0 text-[11.5px] text-[var(--cul-ink-muted)]">
            {nbLances} lancé{nbLances > 1 ? "s" : ""} · {nbBrouillons} brouillon{nbBrouillons > 1 ? "s" : ""}
          </p>
        </Carte>

        <Carte className="flex flex-col justify-between gap-1.5 min-h-[94px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">Résultat An 1</span>
            <WalletMoneyIcon className="w-4 h-4 text-[var(--cul-emerald-fg)] shrink-0" aria-hidden="true" />
          </div>
          <p className="m-0 tabular-nums font-bold text-[20px] leading-7 text-[var(--cul-ink-display)] whitespace-nowrap">
            {formatFcfa(resCumule).replace(/\s*FCFA$/, "")}{" "}
            <span className="text-[11.5px] font-medium text-[var(--cul-ink-muted)]">FCFA</span>
          </p>
          <p className="m-0 text-[11.5px] text-[var(--cul-ink-muted)]">Scénario réaliste</p>
        </Carte>

        <Carte className="flex flex-col justify-between gap-1.5 min-h-[94px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">Ventes prévues</span>
            <ChartSquareIcon className="w-4 h-4 text-[var(--cul-violet-fg)] shrink-0" aria-hidden="true" />
          </div>
          <p className="m-0 tabular-nums font-bold text-[20px] leading-7 text-[var(--cul-ink-display)] whitespace-nowrap">
            {formatFcfa(caCumule).replace(/\s*FCFA$/, "")}{" "}
            <span className="text-[11.5px] font-medium text-[var(--cul-ink-muted)]">FCFA</span>
          </p>
          <Link href="/projets/explorer" className="cul-focus text-[11.5px] font-semibold text-t-brand no-underline inline-flex items-center gap-1 self-start">
            Explorer les filières <ArrowRightIcon className="w-3 h-3" aria-hidden="true" />
          </Link>
        </Carte>

        <Carte className="flex flex-col justify-between gap-1.5 min-h-[94px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">Contrôles moteur</span>
            {nbBloquants > 0 ? (
              <DangerTriangleIcon className="w-4 h-4 text-[var(--cul-danger-fg)] shrink-0" aria-hidden="true" />
            ) : (
              <CheckCircleIcon className="w-4 h-4 text-[var(--cul-emerald-fg)] shrink-0" aria-hidden="true" />
            )}
          </div>
          <p className={`m-0 tabular-nums font-bold text-[22px] leading-7 ${nbBloquants > 0 ? "text-[var(--cul-danger-fg)]" : "text-[var(--cul-emerald-fg)]"}`}>
            {nbBloquants}
          </p>
          <p className={`m-0 text-[11.5px] ${nbBloquants > 0 ? "text-[var(--cul-danger-fg)] font-medium" : "text-[var(--cul-ink-muted)]"}`}>
            {nbBloquants > 0 ? "Point bloquant" : "Aucun bloquant"}
          </p>
        </Carte>
      </section>

      {/* Barre d'outils (Filtres + Recherche + Vue Cartes/Tableau) */}
      <div className="dash-carte flex flex-wrap items-center justify-between gap-2.5 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5 min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["tous", `Tous (${enrichis.length})`],
                ["lance", `Lancés (${nbLances})`],
                ["brouillon", `Brouillons (${nbBrouillons})`],
              ] as const
            ).map(([cle, lib]) => (
              <button
                key={cle}
                type="button"
                aria-pressed={filtre === cle}
                onClick={() => setFiltre(cle)}
                className="cul-focus cul-pill-tab"
              >
                {lib}
              </button>
            ))}
          </div>

          <div className="w-full sm:w-[210px]">
            <Input
              size="small"
              allowClear
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher…"
              prefix={<MagnifierIcon className="w-3.5 h-3.5 text-muted" aria-hidden="true" />}
              aria-label="Rechercher un projet"
            />
          </div>
        </div>

        <div className="inline-flex items-center gap-1 rounded-full bg-sunken p-0.5 shrink-0">
          <button
            type="button"
            aria-pressed={vue === "cartes"}
            onClick={() => setVue("cartes")}
            className="cul-focus cul-pill-tab !border-0"
          >
            <LayersMinimalisticIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Cartes
          </button>
          <button
            type="button"
            aria-pressed={vue === "tableau"}
            onClick={() => setVue("tableau")}
            className="cul-focus cul-pill-tab !border-0"
          >
            <ClipboardListIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Tableau
          </button>
        </div>
      </div>

      {/* Corps Cartes ou Tableau */}
      {filtres.length === 0 ? (
        <Carte className="text-center py-8">
          <p className="m-0 text-[13.5px] text-muted">Aucun projet trouvé.</p>
        </Carte>
      ) : vue === "cartes" ? (
        <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2">
          {filtres.map(({ p, lance, an1, bloquants, enCours, feu }) => {
            const pctDepense = enCours && enCours.prevuCharges > 0 ? (enCours.depense / enCours.prevuCharges) * 100 : 0;
            return (
              <Carte as="li" key={p.id} className="cul-carte-lien relative flex flex-col justify-between gap-2.5">
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`cul-badge-statut ${
                        lance ? "cul-badge-statut--emerald" : "cul-badge-statut--neutral"
                      }`}
                    >
                      {lance ? "Lancé" : "Brouillon"}
                    </span>
                    <FeuPastille feu={feu} className="shrink-0" />
                  </div>

                  <h2 className="m-0 font-title text-[15.5px] leading-5 font-semibold text-foreground line-clamp-2">
                    <Link href={`/projets/${p.id}`} className="cul-focus no-underline text-foreground after:absolute after:inset-0 after:content-['']">
                      {p.nom}
                    </Link>
                  </h2>

                  {an1 && (
                    <div className="grid grid-cols-2 gap-3 border-t border-b border-border py-2 divide-x divide-border">
                      <div className="pr-2">
                        <p className="m-0 text-[11px] font-medium text-[var(--cul-ink-muted)]">Résultat An 1</p>
                        <p className="m-0 mt-0.5 font-title tabular-nums font-bold text-[14.5px] text-[var(--cul-ink-display)]">
                          {formatFcfa(an1.resultat).replace(/\s*FCFA$/, "")}{" "}
                          <span className="text-[11px] font-normal text-[var(--cul-ink-muted)]">FCFA</span>
                        </p>
                      </div>
                      <div className="pl-3">
                        <p className="m-0 text-[11px] font-medium text-[var(--cul-ink-muted)]">Ventes prévues</p>
                        <p className="m-0 mt-0.5 font-title tabular-nums font-semibold text-[14.5px] text-foreground">
                          {formatFcfa(an1.chiffreAffaires).replace(/\s*FCFA$/, "")}{" "}
                          <span className="text-[11px] font-normal text-[var(--cul-ink-muted)]">FCFA</span>
                        </p>
                      </div>
                    </div>
                  )}

                  {enCours && (
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center justify-between text-[12px] text-foreground">
                        <span className="tabular-nums">
                          <strong className="font-semibold">{formatFcfa(enCours.depense).replace(/\s*FCFA$/, "")}</strong>{" "}
                          <span className="text-[var(--cul-ink-muted)]">/ {formatFcfa(enCours.prevuCharges)}</span>
                        </span>
                        <span className="tabular-nums text-[12px] font-semibold text-[var(--cul-ink-secondary)] whitespace-nowrap shrink-0">{Math.round(pctDepense)} %</span>
                      </div>
                      <BarrePrevuReel pct={pctDepense} libelle={`Budget de ${p.nom}`} teinte={pctDepense > 100 ? "rouge" : "vert"} />
                      <p className="m-0 text-[11.5px] text-[var(--cul-ink-muted)]">Encaissé : {formatFcfa(enCours.encaisse)}</p>
                    </div>
                  )}

                  {bloquants[0] && (
                    <p className="m-0 text-[12.5px] leading-4.5 text-[var(--cul-danger-fg)] font-medium line-clamp-2">
                      {lisible(bloquants[0].message)}
                    </p>
                  )}
                  {p.variante_de && (
                    <p className="m-0 text-[11.5px] leading-4 text-[var(--cul-violet-fg)] font-medium">Variante « Et si ? »</p>
                  )}
                </div>

                <div className="flex items-center justify-between gap-2 pt-2 border-t border-border/60 text-[12.5px] font-semibold text-t-brand">
                  <span>{lance ? "Suivre" : "Simuler"}</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </div>
              </Carte>
            );
          })}
        </ul>
      ) : (
        <Carte className="!p-0 overflow-hidden">
          <div tabIndex={0} role="region" aria-label="Tableau des projets" className="cul-antd-table-amber overflow-x-auto">
            <Table
              size="middle"
              pagination={false}
              rowKey={(r) => r.p.id}
              scroll={{ x: 680 }}
              dataSource={filtres}
              columns={[
                {
                  title: "Projet",
                  render: (_: unknown, r) => (
                    <Link href={`/projets/${r.p.id}`} className="font-semibold text-foreground hover:text-t-brand no-underline">
                      {r.p.nom}
                    </Link>
                  ),
                },
                {
                  title: "Statut",
                  render: (_: unknown, r) => (
                    <span className={`text-[12px] font-semibold px-2 py-0.5 rounded-full ${r.lance ? "bg-selected text-t-brand" : "bg-sunken text-muted"}`}>
                      {r.lance ? "Lancé" : "Brouillon"}
                    </span>
                  ),
                },
                {
                  title: "Verdict",
                  render: (_: unknown, r) => <FeuPastille feu={r.feu} />,
                },
                {
                  title: "Ventes An 1",
                  align: "right",
                  render: (_: unknown, r) => <span className="font-mono-numbers tabular-nums">{r.an1 ? formatFcfa(r.an1.chiffreAffaires) : "—"}</span>,
                },
                {
                  title: "Résultat An 1",
                  align: "right",
                  render: (_: unknown, r) => <span className="font-mono-numbers tabular-nums font-semibold">{r.an1 ? formatFcfa(r.an1.resultat) : "—"}</span>,
                },
                {
                  title: "Contrôles",
                  render: (_: unknown, r) =>
                    r.bloquants.length > 0 ? (
                      <span className="text-[12px] font-semibold text-[var(--cul-feu-rouge-fg)]">{r.bloquants.length} bloquant</span>
                    ) : (
                      <span className="text-[12px] text-muted">OK</span>
                    ),
                },
              ]}
            />
          </div>
        </Carte>
      )}
    </PageEspace>
  );
}
