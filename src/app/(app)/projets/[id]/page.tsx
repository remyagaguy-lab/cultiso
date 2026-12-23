"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Table } from "antd";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartSquareIcon, ClipboardListIcon, LayersMinimalisticIcon, WalletMoneyIcon } from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { Bandeau, Carte, EnTeteEcran, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { FeuPastille, OrigineBadge, feuDeControle, origineDepuis } from "@/components/espaces/Pastilles";
import { AssistantLancer } from "@/components/espaces/AssistantLancer";
import { ProjetReel } from "@/components/espaces/ProjetReel";
import { CALCULS, DEMO, controleConcerne, formatFcfa, formatNombre, lisible, type ControleMoteur, type Feu } from "@/lib/demo";

const NOM_SCENARIO: Record<string, string> = { pessimiste: "Prudent", realiste: "Réaliste", optimiste: "Optimiste" };
const VERDICT: Record<string, { feu: Feu; mot: string }> = {
  rentable: { feu: "vert", mot: "Rentable" },
  limite: { feu: "orange", mot: "Limite" },
  deficitaire: { feu: "rouge", mot: "Déficitaire" },
};

type OngletFiche = "apercu" | "scenarios" | "budget";

function Fiche({ id }: { id: string }) {
  const { membreActif, etatLocal } = useDemo();
  const [assistant, setAssistant] = useState(false);
  const [onglet, setOnglet] = useState<OngletFiche>("apercu");
  const plan = DEMO.plans.find((p) => p.id === id);
  const calc = CALCULS.plans[id];

  if (!plan || !calc) {
    return (
      <PageEspace>
        <EtatVide pourquoi="Ce projet n'existe pas dans la démo." action={{ libelle: "Voir mes projets", href: "/projets" }} />
      </PageEspace>
    );
  }

  const lancementLocal = etatLocal.lancements.find((l) => l.planId === plan.id);
  const lance = plan.statut === "lance" || Boolean(lancementLocal);
  const controles: ControleMoteur[] = [...calc.resultats.controles, ...(plan.controles_supplementaires ?? [])].filter(
    (c) => c.niveau !== "ok" && controleConcerne(c.message, lance),
  );
  const bloquants = controles.filter((c) => c.niveau === "bloquant");
  const reel = calc.resultats.scenarios.realiste;
  const verdict = VERDICT[reel.statut] ?? VERDICT.limite;
  const tresorerie = calc.resultats.tresorerieMensuelleAn1Realiste.map((m) => ({ mois: `M${m.mois}`, cumul: m.cumul }));
  const bas = reel.pointBasTresorerie;
  const cycle = lancementLocal?.cycle.id ?? plan.cycle_ids?.[0];

  const onglets: { cle: OngletFiche; libelle: string; icone: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }> }[] = [
    { cle: "apercu", libelle: `Vue d'ensemble & contrôles (${controles.length})`, icone: LayersMinimalisticIcon },
    { cle: "scenarios", libelle: "Scénarios & trésorerie", icone: ChartSquareIcon },
    { cle: "budget", libelle: "Budget d'un cycle", icone: ClipboardListIcon },
  ];

  return (
    <PageEspace large>
      <nav aria-label="Fil d'Ariane du projet" className="flex items-center gap-1.5 text-[13px] leading-5 text-muted">
        <Link href="/projets" className="cul-focus text-muted hover:text-foreground no-underline font-medium">
          Projets
        </Link>
        <span aria-hidden="true">/</span>
        <span className="font-semibold text-foreground">{plan.nom}</span>
      </nav>

      <EnTeteEcran
        signature={lance ? "Projet lancé" : "Brouillon"}
        titre={plan.nom}
        etat={
          bloquants.length > 0
            ? `${bloquants.length} point${bloquants.length > 1 ? "s" : ""} bloquant${bloquants.length > 1 ? "s" : ""} à régler avant de lancer.`
            : lance
              ? "Ce projet est lancé : son budget sert de référence au suivi."
              : "Aucun point bloquant."
        }
        action={
          cycle
            ? { libelle: "Voir le cycle", href: `/gestion/cycles/${cycle}` }
            : !lance && !assistant
              ? { libelle: "Lancer ce projet", onClick: () => setAssistant(true) }
              : undefined
        }
      />

      {assistant && !lance && <AssistantLancer plan={plan} calc={calc} membre={membreActif} onFermer={() => setAssistant(false)} />}

      {/* Ruban KPI 4 indicateurs du projet */}
      <section aria-label="Chiffres clés du projet" className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-4">
        <Carte className="flex flex-col justify-between gap-2 min-h-[108px]">
          <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Verdict (réaliste)</span>
          <div>
            <FeuPastille feu={verdict.feu} libelle={verdict.mot} />
          </div>
          <OrigineBadge origine="calcule" detail={`Moteur Projets, ${plan.generation?.cycles_par_an ?? 1} cycle(s) par an.`} />
        </Carte>

        <Carte className="flex flex-col justify-between gap-2 min-h-[108px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Ce qu&apos;il rapporte (An 1)</span>
            <WalletMoneyIcon className="w-4 h-4 text-t-brand shrink-0" aria-hidden="true" />
          </div>
          <p className="m-0 font-mono-numbers tabular-nums font-bold text-[22px] leading-7 text-foreground">
            {formatFcfa(reel.annees[0].resultat)}
          </p>
          <span className="text-[12px] text-muted font-mono-numbers tabular-nums">
            Ventes prévues : {formatFcfa(reel.annees[0].chiffreAffaires)}
          </span>
        </Carte>

        <Carte className="flex flex-col justify-between gap-2 min-h-[108px]">
          <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Point bas trésorerie</span>
          <p className={`m-0 font-mono-numbers tabular-nums font-bold text-[22px] leading-7 ${bas && bas.montant < 0 ? "text-[var(--cul-feu-rouge-fg)]" : "text-foreground"}`}>
            {bas ? formatFcfa(bas.montant) : "—"}
          </p>
          <span className="text-[12px] text-muted">{bas ? `Atteint au mois ${bas.mois}` : "Indisponible"}</span>
        </Carte>

        <Carte className="flex flex-col justify-between gap-2 min-h-[108px]">
          <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Charges d&apos;un cycle</span>
          <p className="m-0 font-mono-numbers tabular-nums font-bold text-[22px] leading-7 text-foreground">
            {formatFcfa(calc.charges_exploitation_par_cycle)}
          </p>
          <span className="text-[12px] text-muted">{calc.lignes_charges.length} postes budgétaires</span>
        </Carte>
      </section>

      {/* Barre d'onglets persistante façon ClickUp */}
      <div role="tablist" aria-label="Sections du projet" className="flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-border pb-0.5">
        {onglets.map((o) => {
          const Icone = o.icone;
          const actif = onglet === o.cle;
          return (
            <button
              key={o.cle}
              type="button"
              role="tab"
              aria-selected={actif}
              onClick={() => setOnglet(o.cle)}
              className={`cul-focus relative shrink-0 min-h-(--cible-tactile) px-3 rounded-t-[var(--ork-use-radius-control)] border-0 inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap cursor-pointer transition-colors ${
                actif
                  ? "bg-selected/50 text-t-brand font-semibold after:content-[''] after:absolute after:inset-x-2 after:bottom-0 after:h-[2.5px] after:bg-primary"
                  : "bg-transparent text-muted font-medium hover:text-foreground hover:bg-sunken/60"
              }`}
            >
              <Icone className="w-4 h-4 shrink-0" aria-hidden />
              <span>{o.libelle}</span>
            </button>
          );
        })}
      </div>

      {onglet === "apercu" && (
        <div className="flex flex-col gap-5">
          {controles.length > 0 && (
            <section aria-labelledby="titre-controles" className="flex flex-col gap-3">
              <TitreSection titre="Ce que le moteur a repéré" id="titre-controles" />
              <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 lg:grid-cols-2">
                {controles.map((c) => (
                  <Carte as="li" key={c.code} className="flex items-start gap-3">
                    <FeuPastille
                      feu={feuDeControle(c.niveau)}
                      libelle={c.niveau === "bloquant" ? "Bloquant" : c.niveau === "alerte" ? "À surveiller" : "À savoir"}
                      className="mt-0.5 shrink-0"
                    />
                    <p className="m-0 text-[15px] leading-6 text-foreground">{lisible(c.message)}</p>
                  </Carte>
                ))}
              </ul>
            </section>
          )}

          <div className="grid gap-5 grid-cols-1 lg:grid-cols-12 items-start">
            <section aria-labelledby="titre-scenarios-resume" className="lg:col-span-6 flex flex-col gap-3">
              <TitreSection titre="Trois scénarios" id="titre-scenarios-resume" />
              <Carte className="!p-0 overflow-hidden">
                <div tabIndex={0} role="region" aria-label="Comparaison des scénarios" className="overflow-x-auto">
                  <Table
                    size="middle"
                    pagination={false}
                    rowKey="nom"
                    scroll={{ x: 520 }}
                    dataSource={Object.entries(calc.resultats.scenarios).map(([nom, sc]) => ({ nom, sc }))}
                    columns={[
                      { title: "Scénario", dataIndex: "nom", render: (v: string) => NOM_SCENARIO[v] ?? v },
                      {
                        title: "Verdict",
                        render: (_: unknown, r) => {
                          const v = VERDICT[r.sc.statut] ?? VERDICT.limite;
                          return <FeuPastille feu={v.feu} libelle={v.mot} />;
                        },
                      },
                      {
                        title: "Chiffre d'affaires",
                        align: "right",
                        render: (_: unknown, r) => <span className="font-mono-numbers tabular-nums">{formatFcfa(r.sc.annees[0].chiffreAffaires)}</span>,
                      },
                      {
                        title: "Résultat",
                        align: "right",
                        render: (_: unknown, r) => <span className="font-mono-numbers tabular-nums font-semibold">{formatFcfa(r.sc.annees[0].resultat)}</span>,
                      },
                    ]}
                  />
                </div>
              </Carte>
            </section>

            <section aria-labelledby="titre-treso-resume" className="lg:col-span-6 flex flex-col gap-3">
              <TitreSection titre="Ta caisse mois par mois" id="titre-treso-resume" />
              <Carte className="flex flex-col gap-3">
                <p className="m-0 text-[15px] leading-6 text-foreground">
                  {bas
                    ? bas.montant >= 0
                      ? `Ta caisse reste positive. Au plus bas : ${formatFcfa(bas.montant)} au mois ${bas.mois}.`
                      : `Ta caisse passe sous zéro. Au plus bas : ${formatFcfa(bas.montant)} au mois ${bas.mois}.`
                    : "Résumé indisponible pour ce scénario."}
                </p>
                <div className="h-[210px]" role="img" aria-label="Courbe de la caisse cumulée sur la première année">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={tresorerie} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--ork-use-border-default)" />
                      <XAxis dataKey="mois" tick={{ fill: "var(--ork-use-text-subtle)", fontSize: 12 }} />
                      <YAxis width={64} tick={{ fill: "var(--ork-use-text-subtle)", fontSize: 12 }} tickFormatter={(v: number) => `${Math.round(v / 1000)} k`} />
                      <Tooltip formatter={(v) => formatFcfa(Number(v))} />
                      <Area type="monotone" dataKey="cumul" name="Caisse" stroke="var(--cul-feu-vert-fg)" fill="var(--cul-feu-vert-fg)" fillOpacity={0.15} />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
                <OrigineBadge origine="calcule" simple />
              </Carte>
            </section>
          </div>
        </div>
      )}

      {onglet === "scenarios" && (
        <div className="flex flex-col gap-5">
          <section aria-labelledby="titre-scenarios" className="flex flex-col gap-3">
            <TitreSection titre="Comparaison des trois scénarios" id="titre-scenarios" />
            <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 md:grid-cols-3">
              {Object.entries(calc.resultats.scenarios).map(([nom, sc]) => {
                const v = VERDICT[sc.statut] ?? VERDICT.limite;
                return (
                  <Carte as="li" key={nom} className="flex flex-col justify-between gap-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="m-0 font-title text-[16px] font-bold text-foreground">{NOM_SCENARIO[nom] ?? nom}</h3>
                      <FeuPastille feu={v.feu} libelle={v.mot} />
                    </div>
                    <div className="flex flex-col gap-1">
                      <p className="m-0 text-[12px] text-muted">Résultat An 1</p>
                      <p className="m-0 font-mono-numbers tabular-nums font-bold text-[22px] text-foreground">{formatFcfa(sc.annees[0].resultat)}</p>
                    </div>
                    <div className="text-[13px] text-muted flex flex-col gap-1 pt-2 border-t border-border/60 font-mono-numbers tabular-nums">
                      <span>CA An 1 : {formatFcfa(sc.annees[0].chiffreAffaires)}</span>
                      <span>Point bas caisse : {sc.pointBasTresorerie ? formatFcfa(sc.pointBasTresorerie.montant) : "—"}</span>
                    </div>
                  </Carte>
                );
              })}
            </ul>
          </section>

          <section aria-labelledby="titre-treso" className="flex flex-col gap-3">
            <TitreSection titre="Ta caisse mois par mois (scénario réaliste)" id="titre-treso" />
            <Carte className="flex flex-col gap-3">
              <div className="h-[260px]" role="img" aria-label="Courbe de la caisse cumulée sur la première année">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={tresorerie} margin={{ top: 8, right: 8, bottom: 0, left: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="var(--ork-use-border-default)" />
                    <XAxis dataKey="mois" tick={{ fill: "var(--ork-use-text-subtle)", fontSize: 12 }} />
                    <YAxis width={64} tick={{ fill: "var(--ork-use-text-subtle)", fontSize: 12 }} tickFormatter={(v: number) => `${Math.round(v / 1000)} k`} />
                    <Tooltip formatter={(v) => formatFcfa(Number(v))} />
                    <Area type="monotone" dataKey="cumul" name="Caisse" stroke="var(--cul-feu-vert-fg)" fill="var(--cul-feu-vert-fg)" fillOpacity={0.15} />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
              <OrigineBadge origine="calcule" simple />
            </Carte>
          </section>
        </div>
      )}

      {onglet === "budget" && (
        <section aria-labelledby="titre-budget" className="flex flex-col gap-3">
          <TitreSection titre="Budget d'un cycle" id="titre-budget" />
          <Carte className="!p-0 overflow-hidden">
            <div tabIndex={0} role="region" aria-label="Détail du budget d'un cycle" className="overflow-x-auto">
              <Table
                size="middle"
                pagination={false}
                rowKey="id"
                scroll={{ x: 640 }}
                dataSource={calc.lignes_charges}
                columns={[
                  { title: "Ligne", dataIndex: "libelle" },
                  { title: "Quantité", align: "right", render: (_: unknown, l) => `${formatNombre(l.quantite)} ${l.unite}` },
                  { title: "Prix unitaire", align: "right", render: (_: unknown, l) => <span className="font-mono-numbers tabular-nums">{formatFcfa(l.prixUnitaire)}</span> },
                  { title: "Montant", align: "right", render: (_: unknown, l) => <span className="font-mono-numbers tabular-nums font-semibold">{formatFcfa(l.quantite * l.prixUnitaire)}</span> },
                  { title: "Origine", render: (_: unknown, l) => <OrigineBadge origine={origineDepuis(l.origine === "utilisateur" ? "utilisateur" : l.origine)} /> },
                ]}
                summary={() => (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={3}>Total des charges d&apos;exploitation d&apos;un cycle</Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right"><span className="font-mono-numbers tabular-nums font-bold">{formatFcfa(calc.charges_exploitation_par_cycle)}</span></Table.Summary.Cell>
                    <Table.Summary.Cell index={2} />
                  </Table.Summary.Row>
                )}
              />
            </div>
          </Carte>
          <Bandeau>Les prix de référence sont des brouillons : ils s&apos;affichent « Estimation » tant qu&apos;un expert ne les a pas validés.</Bandeau>
        </section>
      )}
    </PageEspace>
  );
}

export default function PageProjet() {
  const { id } = useParams<{ id: string }>();
  const { estDemo } = useDemo();
  const estPlanDemo = estDemo && DEMO.plans.some((p) => p.id === id);

  if (!estPlanDemo) return <ProjetReel planId={id} />;
  return <Fiche id={id} />;
}
