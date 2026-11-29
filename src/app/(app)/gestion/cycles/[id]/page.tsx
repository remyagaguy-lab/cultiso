"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Segmented, Table } from "antd";
import { SiDemo } from "@/components/espaces/SiDemo";
import { LigneTache } from "@/components/espaces/Cycles";
import { BarrePrevuReel, Carte, EnTeteEcran, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { FeuPastille, NiveauPastille, OrigineBadge } from "@/components/espaces/Pastilles";
import {
  PHASES,
  activite,
  avancement,
  bilanMarge,
  budgetPrevu,
  consommePct,
  cycle as trouverCycle,
  depenseReelle,
  feuCycle,
  formatFcfa,
  jourRelatif,
  phaseCourante,
  phaseDeTache,
  retardJours,
  sitePath,
  type Cycle,
  type Phase,
  type Tache,
} from "@/lib/demo";

type Vue = "feuille" | "calendrier" | "tableau";

function VueFeuille({ c }: { c: Cycle }) {
  const courante = phaseCourante(c);
  const taches = c.taches ?? [];
  return (
    <div className="space-y-6">
      {PHASES.map((phase: Phase) => {
        const dePhase = taches.filter((t) => phaseDeTache(t) === phase);
        if (dePhase.length === 0) return null;
        const faites = dePhase.filter((t) => t.etat === "terminee").length;
        return (
          <section key={phase} aria-labelledby={`phase-${phase}`}>
            <div className="flex items-baseline justify-between gap-3 mb-2">
              <h2 id={`phase-${phase}`} className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">
                {phase}
                {phase === courante && <span className="ml-2 text-[13px] font-semibold text-t-brand">phase en cours</span>}
              </h2>
              <span className="text-[14px] text-muted">{faites} sur {dePhase.length} faites</span>
            </div>
            <ul className="m-0 p-0 list-none bg-surface border border-border rounded-[var(--ork-use-radius-card)] overflow-hidden">
              {dePhase.map((t) => (
                <LigneTache key={t.id} tache={t} />
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

function VueCalendrier({ c }: { c: Cycle }) {
  const restantes = (c.taches ?? []).filter((t) => t.etat !== "terminee");
  const groupes: { titre: string; taches: Tache[] }[] = [
    { titre: "En retard", taches: restantes.filter((t) => retardJours(t) > 0) },
    { titre: "Aujourd'hui", taches: restantes.filter((t) => retardJours(t) === 0 && (t.recurrence || t.etat === "en_cours" || t.debut_jour === 0)) },
    { titre: "Les 7 prochains jours", taches: restantes.filter((t) => !t.recurrence && t.etat !== "en_cours" && t.debut_jour > 0 && t.debut_jour <= 7) },
    { titre: "Plus tard", taches: restantes.filter((t) => !t.recurrence && t.etat !== "en_cours" && t.debut_jour > 7) },
  ];
  return (
    <div className="space-y-6">
      {groupes
        .filter((g) => g.taches.length > 0)
        .map((g) => (
          <section key={g.titre}>
            <h2 className="m-0 mb-2 font-title font-bold text-foreground text-[18px] leading-[26px]">{g.titre}</h2>
            <ul className="m-0 p-0 list-none bg-surface border border-border rounded-[var(--ork-use-radius-card)] overflow-hidden">
              {g.taches
                .slice()
                .sort((a, b) => a.debut_jour - b.debut_jour)
                .map((t) => (
                  <LigneTache key={t.id} tache={t} />
                ))}
            </ul>
          </section>
        ))}
    </div>
  );
}

function VueTableau({ c }: { c: Cycle }) {
  return (
    <Table<Tache>
      size="middle"
      rowKey="id"
      pagination={false}
      scroll={{ x: 640 }}
      dataSource={c.taches ?? []}
      columns={[
        { title: "Tâche", dataIndex: "titre", render: (v: string, t) => <Link href={`/gestion/taches/${t.id}`}>{v}</Link> },
        { title: "Phase", render: (_: unknown, t) => phaseDeTache(t) },
        { title: "Début", render: (_: unknown, t) => (t.recurrence ? "Chaque jour" : jourRelatif(t.debut_jour)) },
        { title: "État", render: (_: unknown, t) => (retardJours(t) > 0 ? "En retard" : t.etat === "terminee" ? "Faite" : t.etat === "en_cours" ? "En cours" : "À faire") },
      ]}
    />
  );
}

function Bilan({ c }: { c: Cycle }) {
  const b = c.bilan;
  const m = bilanMarge(c);
  if (!b) return null;
  return (
    <div className="space-y-4">
      {m && (
        <Carte className="space-y-1">
          <p className="m-0 text-[14px] leading-5 text-muted">Marge réelle de ce cycle</p>
          <p className="m-0 font-mono-numbers font-bold text-foreground text-[26px] leading-8">{formatFcfa(m.reel)}</p>
          <p className="m-0 text-[15px] leading-6 text-foreground">
            Prévu : {formatFcfa(m.prevu)}. Écart : {formatFcfa(m.ecart)} ({m.ecartPct} %).
          </p>
          <OrigineBadge origine="calcule" detail="Survivants × poids × prix réel, moins les coûts réels saisis." />
        </Carte>
      )}
      <Carte>
        <TitreSection titre="Ce que le cycle a montré" />
        <ul className="m-0 pl-5 text-[16px] leading-6 text-foreground space-y-1">
          {b.constats.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
      </Carte>
      <Carte>
        <TitreSection titre="À corriger au prochain cycle" />
        <ul className="m-0 pl-5 text-[16px] leading-6 text-foreground space-y-1">
          {b.a_corriger.map((x) => (
            <li key={x}>{x}</li>
          ))}
        </ul>
        <p className="m-0 mt-3 text-[14px] leading-5 text-muted">
          Ces points passent dans le cycle suivant : par exemple, « Réserver les acheteurs » est déjà une tâche de la{" "}
          <Link href="/gestion/cycles/cy-poulet-2" className="text-t-brand font-semibold">bande 2</Link>.
        </p>
      </Carte>
    </div>
  );
}

export default function PageCycle() {
  const { id } = useParams<{ id: string }>();
  const [vue, setVue] = useState<Vue>("feuille");

  return (
    <SiDemo>
      {() => {
        const c = trouverCycle(id);
        if (!c) {
          return (
            <PageEspace>
              <EtatVide pourquoi="Ce cycle n'existe pas ou a été archivé." action={{ libelle: "Voir mes cycles", href: "/gestion" }} />
            </PageEspace>
          );
        }
        const act = activite(c.activite_id);
        const clos = c.statut === "cloture";
        const { faites, total } = avancement(c);
        const pct = consommePct(c);
        const { feu, raison } = feuCycle(c);

        return (
          <PageEspace large>
            <EnTeteEcran
              signature={`${act?.nom ?? ""} · ${act ? sitePath(act.site_id).slice(-1)[0] : ""}`}
              titre={c.nom}
              etat={
                clos
                  ? "Cycle terminé. Voici le bilan."
                  : `${faites} tâches faites sur ${total}. Phase en cours : ${phaseCourante(c)}. ${raison}`
              }
              action={clos ? undefined : { libelle: "Voir le plan contre réel", href: `/gestion/cycles/${c.id}/budget` }}
            />

            {clos ? (
              <Bilan c={c} />
            ) : (
              <>
                <Carte className="grid gap-4 grid-cols-1 md:grid-cols-3">
                  <div className="space-y-1">
                    <p className="m-0 text-[14px] leading-5 text-muted">État du cycle</p>
                    <FeuPastille feu={feu} />
                  </div>
                  <div className="space-y-1.5 md:col-span-1">
                    <p className="m-0 text-[14px] leading-5 text-muted">Budget consommé</p>
                    <p className="m-0 font-mono-numbers font-bold text-foreground text-[18px] leading-7">
                      {Math.round(pct)} % · {formatFcfa(depenseReelle(c))}
                    </p>
                    <BarrePrevuReel pct={pct} libelle={`Budget consommé de ${c.nom}`} teinte={feu} />
                    <p className="m-0 text-[13px] leading-5 text-muted">sur {formatFcfa(budgetPrevu(c))} prévus</p>
                  </div>
                  <div className="space-y-1">
                    <p className="m-0 text-[14px] leading-5 text-muted">Niveau d&apos;accompagnement</p>
                    {act && <NiveauPastille niveau={act.niveau_accompagnement} />}
                    {c.estimation_non_validee && (
                      <p className="m-0 text-[13px] leading-5 text-muted">Activité libre : estimation non validée.</p>
                    )}
                  </div>
                </Carte>

                <div className="flex justify-between items-center gap-3 flex-wrap">
                  <h2 className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">Feuille de route</h2>
                  <Segmented<Vue>
                    size="large"
                    value={vue}
                    onChange={setVue}
                    aria-label="Choisir la vue"
                    options={[
                      { label: "Par phases", value: "feuille" },
                      { label: "Calendrier", value: "calendrier" },
                      { label: "Tableau", value: "tableau" },
                    ]}
                  />
                </div>

                {vue === "feuille" && <VueFeuille c={c} />}
                {vue === "calendrier" && <VueCalendrier c={c} />}
                {vue === "tableau" && <VueTableau c={c} />}
              </>
            )}
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
