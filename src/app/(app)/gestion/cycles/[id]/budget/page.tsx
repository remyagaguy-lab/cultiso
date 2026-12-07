"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Table } from "antd";
import { SiDemo } from "@/components/espaces/SiDemo";
import { OrigineLigne } from "@/components/espaces/Cycles";
import { BarrePrevuReel, Bandeau, Carte, EnTeteEcran, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import {
  activite,
  budgetPrevu,
  consommePct,
  cycle as trouverCycle,
  depenseReelle,
  feuCycle,
  formatFcfa,
  planContreReel,
  type LigneContreReel,
} from "@/lib/demo";

export default function PagePlanContreReel() {
  const { id } = useParams<{ id: string }>();
  return (
    <SiDemo>
      {(membre) => {
        const c = trouverCycle(id);
        if (!c || !c.lignes_charges) {
          return (
            <PageEspace>
              <EtatVide pourquoi="Ce cycle n'a pas de budget de référence." action={{ libelle: "Voir mes cycles", href: "/gestion" }} />
            </PageEspace>
          );
        }
        const lignes = planContreReel(c);
        const pct = consommePct(c);
        const { feu } = feuCycle(c);
        const prevu = budgetPrevu(c);
        const reel = depenseReelle(c);
        const reste = prevu - reel;
        const act = activite(c.activite_id);
        const guide = act?.niveau_accompagnement === "guide";
        const lectureSeule = membre.finances === "lecture";

        return (
          <PageEspace large>
            <nav aria-label="Fil d'Ariane du budget" className="text-xs font-medium text-muted flex flex-wrap items-center gap-1.5">
              <Link href="/gestion" className="text-muted hover:text-foreground no-underline">
                Gestion
              </Link>
              <span aria-hidden="true">/</span>
              <Link href={`/gestion/cycles/${c.id}`} className="text-t-brand hover:underline no-underline font-semibold">
                {c.nom}
              </Link>
              <span aria-hidden="true">/</span>
              <span className="text-foreground">Plan contre réel</span>
            </nav>

            <EnTeteEcran
              signature={act?.nom}
              titre="Plan contre réel"
              etat={`${c.nom}. Tu as dépensé ${Math.round(pct)} % du budget prévu.`}
              action={lectureSeule ? undefined : { libelle: "Saisir une dépense", href: "/gestion/journal" }}
            />

            {c.estimation_non_validee && (
              <Bandeau>Activité libre : estimation non validée. Les chiffres viennent de tes propres saisies.</Bandeau>
            )}

            <Carte className="space-y-4">
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-3 sm:divide-x sm:divide-border">
                <div className="py-1 sm:pr-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="m-0 text-[12px] font-semibold text-muted">Prévu</p>
                    <OrigineBadge origine="calcule" simple={guide} detail="Somme des lignes du budget de référence du projet lancé." />
                  </div>
                  <p className="m-0 mt-1 font-title font-bold tabular-nums text-foreground text-[22px] leading-7">
                    {formatFcfa(prevu)}
                  </p>
                </div>
                <div className="py-1 sm:px-4 border-t border-border sm:border-t-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="m-0 text-[12px] font-semibold text-muted">Réalisé</p>
                    <OrigineBadge origine="saisie" simple={guide} detail="Dépenses saisies dans le journal, transferts internes compris." />
                  </div>
                  <p className="m-0 mt-1 font-title font-bold tabular-nums text-foreground text-[22px] leading-7">
                    {formatFcfa(reel)}
                  </p>
                </div>
                <div className="py-1 sm:pl-4 border-t border-border sm:border-t-0">
                  <div className="flex items-center justify-between gap-2">
                    <p className="m-0 text-[12px] font-semibold text-muted">Reste disponible</p>
                    <OrigineBadge origine="calcule" simple={guide} />
                  </div>
                  <p
                    className={`m-0 mt-1 font-title font-bold tabular-nums text-[22px] leading-7 ${
                      reste < 0 ? "text-t-action" : "text-t-brand"
                    }`}
                  >
                    {formatFcfa(reste)}
                  </p>
                </div>
              </div>
              <BarrePrevuReel pct={pct} libelle="Budget consommé" teinte={feu} />
            </Carte>

            <div
              role="region"
              aria-label="Détail du budget prévu contre réel"
              className="bg-surface border border-border rounded-[var(--ork-use-radius-card)] overflow-hidden"
            >
              <Table<LigneContreReel>
                size="middle"
                rowKey="cle"
                pagination={false}
                scroll={{ x: 720 }}
                dataSource={lignes}
                columns={[
                  { title: "Ligne du budget", dataIndex: "libelle" },
                  {
                    title: "Prévu",
                    dataIndex: "prevu",
                    align: "right",
                    render: (v: number) => <span className="font-mono-numbers">{formatFcfa(v)}</span>,
                  },
                  {
                    title: "Réalisé",
                    dataIndex: "reel",
                    align: "right",
                    render: (v: number) => <span className="font-mono-numbers">{formatFcfa(v)}</span>,
                  },
                  {
                    title: "Écart",
                    dataIndex: "ecart",
                    align: "right",
                    render: (v: number) => (
                      <span
                        className="font-mono-numbers"
                        style={{ color: v > 0 ? "var(--cul-feu-orange-fg)" : undefined, fontWeight: v > 0 ? 700 : 400 }}
                      >
                        {v > 0 ? "+" : ""}
                        {formatFcfa(v)}
                      </span>
                    ),
                  },
                  { title: "Origine", dataIndex: "origine", render: (v: string) => <OrigineLigne origine={v} /> },
                ]}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 text-[13.5px] leading-5 text-muted">
              <p className="m-0">
                Un écart en orange est une dépense au-dessus du prévu. Les lignes à 0 n&apos;ont pas encore été payées. Pour corriger le budget lui-même, ouvre le{" "}
                <Link href="/projets" className="text-t-brand font-semibold">projet</Link> d&apos;origine.
              </p>
              <Link
                href={`/gestion/cycles/${c.id}`}
                className="text-xs font-semibold text-t-brand no-underline hover:underline shrink-0"
              >
                ← Retour au cycle
              </Link>
            </div>
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
