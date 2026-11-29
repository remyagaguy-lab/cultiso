"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Table } from "antd";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { useDemo } from "@/components/app/DemoContext";
import { Bandeau, Carte, EnTeteEcran, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { FeuPastille, OrigineBadge, feuDeControle, origineDepuis } from "@/components/espaces/Pastilles";
import { AssistantLancer } from "@/components/espaces/AssistantLancer";
import { ProjetReel } from "@/components/espaces/ProjetReel";
import { CALCULS, DEMO, formatFcfa, formatNombre, type ControleMoteur, type Feu } from "@/lib/demo";

const NOM_SCENARIO: Record<string, string> = { pessimiste: "Prudent", realiste: "Réaliste", optimiste: "Optimiste" };
const VERDICT: Record<string, { feu: Feu; mot: string }> = {
  rentable: { feu: "vert", mot: "Rentable" },
  limite: { feu: "orange", mot: "Limite" },
  deficitaire: { feu: "rouge", mot: "Déficitaire" },
};

function Fiche({ id }: { id: string }) {
  const { membreActif, etatLocal } = useDemo();
  const [assistant, setAssistant] = useState(false);
  const plan = DEMO.plans.find((p) => p.id === id);
  const calc = CALCULS.plans[id];
  if (!plan || !calc) {
    return (
      <PageEspace>
        <EtatVide pourquoi="Ce projet n'existe pas dans la démo." action={{ libelle: "Voir mes projets", href: "/projets" }} />
      </PageEspace>
    );
  }

  const controles: ControleMoteur[] = [...calc.resultats.controles, ...(plan.controles_supplementaires ?? [])].filter((c) => c.niveau !== "ok");
  const bloquants = controles.filter((c) => c.niveau === "bloquant");
  const reel = calc.resultats.scenarios.realiste;
  const verdict = VERDICT[reel.statut] ?? VERDICT.limite;
  const tresorerie = calc.resultats.tresorerieMensuelleAn1Realiste.map((m) => ({ mois: `M${m.mois}`, cumul: m.cumul }));
  const bas = reel.pointBasTresorerie;
  const lancementLocal = etatLocal.lancements.find((l) => l.planId === plan.id);
  const lance = plan.statut === "lance" || Boolean(lancementLocal);
  const cycle = lancementLocal?.cycle.id ?? plan.cycle_ids?.[0];

  return (
    <PageEspace large>
      <nav aria-label="Fil d'Ariane du projet" className="text-[14px] leading-5 text-muted">
        <Link href="/projets" className="text-muted">Projets</Link> › {plan.nom}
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

      <Carte className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
          <p className="m-0 text-[14px] leading-5 text-muted">Verdict (scénario réaliste)</p>
          <FeuPastille feu={verdict.feu} libelle={verdict.mot} />
        </div>
        <div className="space-y-1 text-right">
          <p className="m-0 text-[14px] leading-5 text-muted">Résultat de l&apos;année 1</p>
          <p className="m-0 font-mono-numbers font-bold text-foreground text-[22px] leading-8">{formatFcfa(reel.annees[0].resultat)}</p>
        </div>
        <OrigineBadge origine="calcule" detail={`Moteur Cultiplan, ${plan.generation?.cycles_par_an ?? 1} cycle(s) par an. Prix et budgets : références en brouillon, pas encore validés.`} />
      </Carte>

      {controles.length > 0 && (
        <section aria-labelledby="titre-controles" className="space-y-3">
          <TitreSection titre="Ce que le moteur a repéré" id="titre-controles" />
          <ul className="m-0 p-0 list-none space-y-3">
            {controles.map((c) => (
              <Carte as="li" key={c.code} className="flex items-start gap-3">
                <FeuPastille feu={feuDeControle(c.niveau)} libelle={c.niveau === "bloquant" ? "Bloquant" : c.niveau === "alerte" ? "À surveiller" : "À savoir"} className="mt-0.5 shrink-0" />
                <p className="m-0 text-[16px] leading-6 text-foreground">{c.message}</p>
              </Carte>
            ))}
          </ul>
        </section>
      )}

      <section aria-labelledby="titre-scenarios" className="space-y-3">
        <TitreSection titre="Trois scénarios" id="titre-scenarios" />
        <Table
          size="middle"
          pagination={false}
          rowKey="nom"
          scroll={{ x: 640 }}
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
            { title: "Chiffre d'affaires", align: "right", render: (_: unknown, r) => <span className="font-mono-numbers">{formatFcfa(r.sc.annees[0].chiffreAffaires)}</span> },
            { title: "Résultat année 1", align: "right", render: (_: unknown, r) => <span className="font-mono-numbers font-semibold">{formatFcfa(r.sc.annees[0].resultat)}</span> },
          ]}
        />
      </section>

      <section aria-labelledby="titre-treso" className="space-y-3">
        <TitreSection titre="Ta caisse mois par mois" id="titre-treso" />
        <Carte className="space-y-3">
          <p className="m-0 text-[16px] leading-6 text-foreground">
            {bas
              ? bas.montant >= 0
                ? `Ta caisse reste positive. Au plus bas : ${formatFcfa(bas.montant)} au mois ${bas.mois}.`
                : `Ta caisse passe sous zéro. Au plus bas : ${formatFcfa(bas.montant)} au mois ${bas.mois}.`
              : "Résumé indisponible pour ce scénario."}
          </p>
          <div className="h-[220px]" role="img" aria-label="Courbe de la caisse cumulée sur l'année 1">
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

      <section aria-labelledby="titre-budget" className="space-y-3">
        <TitreSection titre="Budget d'un cycle" id="titre-budget" />
        <Table
          size="middle"
          pagination={false}
          rowKey="id"
          scroll={{ x: 640 }}
          dataSource={calc.lignes_charges}
          columns={[
            { title: "Ligne", dataIndex: "libelle" },
            { title: "Quantité", align: "right", render: (_: unknown, l) => `${formatNombre(l.quantite)} ${l.unite}` },
            { title: "Prix unitaire", align: "right", render: (_: unknown, l) => <span className="font-mono-numbers">{formatFcfa(l.prixUnitaire)}</span> },
            { title: "Montant", align: "right", render: (_: unknown, l) => <span className="font-mono-numbers font-semibold">{formatFcfa(l.quantite * l.prixUnitaire)}</span> },
            { title: "Origine", render: (_: unknown, l) => <OrigineBadge origine={origineDepuis(l.origine === "utilisateur" ? "utilisateur" : l.origine)} /> },
          ]}
          summary={() => (
            <Table.Summary.Row>
              <Table.Summary.Cell index={0} colSpan={3}>Total des charges d&apos;exploitation d&apos;un cycle</Table.Summary.Cell>
              <Table.Summary.Cell index={1} align="right"><span className="font-mono-numbers font-bold">{formatFcfa(calc.charges_exploitation_par_cycle)}</span></Table.Summary.Cell>
              <Table.Summary.Cell index={2} />
            </Table.Summary.Row>
          )}
        />
        <Bandeau>Les prix de référence sont des brouillons : ils s&apos;affichent « Estimation » tant qu&apos;un expert ne les a pas validés.</Bandeau>
      </section>
    </PageEspace>
  );
}

export default function PageProjet() {
  const { id } = useParams<{ id: string }>();
  const { estDemo } = useDemo();
  const estPlanDemo = estDemo && DEMO.plans.some((p) => p.id === id);

  // Un plan réel n'est plus redirigé : une page relie vers ses sous-pages Cultiplan.
  if (!estPlanDemo) return <ProjetReel planId={id} />;
  return <Fiche id={id} />;
}
