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
        const act = activite(c.activite_id);
        const guide = act?.niveau_accompagnement === "guide";
        const lectureSeule = membre.finances === "lecture";

        return (
          <PageEspace large>
            <EnTeteEcran
              signature={act?.nom}
              titre="Plan contre réel"
              etat={`${c.nom}. Tu as dépensé ${Math.round(pct)} % du budget prévu.`}
              action={lectureSeule ? undefined : { libelle: "Saisir une dépense", href: "/gestion/journal" }}
            />
            {c.estimation_non_validee && <Bandeau>Activité libre : estimation non validée. Les chiffres viennent de tes propres saisies.</Bandeau>}

            <Carte className="space-y-3">
              <div className="grid gap-4 grid-cols-1 sm:grid-cols-3">
                <div>
                  <p className="m-0 text-[14px] leading-5 text-muted">Prévu</p>
                  <p className="m-0 font-mono-numbers font-bold text-foreground text-[20px] leading-7">{formatFcfa(prevu)}</p>
                  <OrigineBadge origine="calcule" simple={guide} detail="Somme des lignes du budget de référence du projet lancé." />
                </div>
                <div>
                  <p className="m-0 text-[14px] leading-5 text-muted">Réalisé</p>
                  <p className="m-0 font-mono-numbers font-bold text-foreground text-[20px] leading-7">{formatFcfa(reel)}</p>
                  <OrigineBadge origine="saisie" simple={guide} detail="Dépenses saisies dans le journal, transferts internes compris." />
                </div>
                <div>
                  <p className="m-0 text-[14px] leading-5 text-muted">Reste</p>
                  <p className="m-0 font-mono-numbers font-bold text-foreground text-[20px] leading-7">{formatFcfa(prevu - reel)}</p>
                  <OrigineBadge origine="calcule" simple={guide} />
                </div>
              </div>
              <BarrePrevuReel pct={pct} libelle="Budget consommé" teinte={feu} />
            </Carte>

            <Table<LigneContreReel>
              size="middle"
              rowKey="cle"
              pagination={false}
              scroll={{ x: 720 }}
              dataSource={lignes}
              columns={[
                { title: "Ligne du budget", dataIndex: "libelle" },
                { title: "Prévu", dataIndex: "prevu", align: "right", render: (v: number) => <span className="font-mono-numbers">{formatFcfa(v)}</span> },
                { title: "Réalisé", dataIndex: "reel", align: "right", render: (v: number) => <span className="font-mono-numbers">{formatFcfa(v)}</span> },
                {
                  title: "Écart",
                  dataIndex: "ecart",
                  align: "right",
                  render: (v: number) => (
                    <span className="font-mono-numbers" style={{ color: v > 0 ? "var(--cul-feu-orange-fg)" : undefined, fontWeight: v > 0 ? 700 : 400 }}>
                      {v > 0 ? "+" : ""}
                      {formatFcfa(v)}
                    </span>
                  ),
                },
                { title: "Origine", dataIndex: "origine", render: (v: string) => <OrigineLigne origine={v} /> },
              ]}
            />
            <p className="m-0 text-[14px] leading-5 text-muted">
              Un écart en orange est une dépense au-dessus du prévu. Les lignes à 0 n&apos;ont pas encore été payées. Pour corriger le budget lui-même, ouvre le{" "}
              <Link href="/projets" className="text-t-brand font-semibold">projet</Link> d&apos;origine.
            </p>
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
