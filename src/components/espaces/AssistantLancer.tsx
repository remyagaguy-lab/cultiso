"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button, Table } from "antd";
import { Bandeau, Carte } from "./Structure";
import { FeuPastille, OrigineBadge, feuDeControle, origineDepuis } from "./Pastilles";
import { activitesActuelles, sitesActuels, formatFcfa, formatNombre, lisible, LIBELLE_TYPE, type Membre, type PlanCalcule, type PlanDemo } from "@/lib/demo";
import { construireLancement, TITRE_BLOC_CALENDRIER, verifierLancement } from "@/lib/demo/lancement";
import { ajouterLancement } from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";
import { useModifierEtat } from "@/lib/local/hooks";

type Etape = 1 | 2 | 3;
const TITRES: Record<Etape, string> = { 1: "Vérifier le projet", 2: "Voir ce qui sera créé", 3: "Projet lancé" };

/**
 * Assistant « Lancer » en trois étapes (DESIGN-FRONT : on ne lance pas sans avoir vu).
 * Dans la démo, le lancement est gardé sur l'appareil : aucune écriture en base.
 */
export function AssistantLancer({
  plan,
  calc,
  membre,
  onFermer,
}: {
  plan: PlanDemo;
  calc: PlanCalcule | undefined;
  membre: Membre;
  onFermer: () => void;
}) {
  const [etape, setEtape] = useState<Etape>(1);
  const [probleme, setProbleme] = useState<string | null>(null);
  const [lance, setLance] = useState<{ cycleId: string; activiteNom: string } | null>(null);
  const titreRef = useRef<HTMLHeadingElement>(null);
  const modifier = useModifierEtat();

  const verification = useMemo(() => verifierLancement(plan, calc), [plan, calc]);
  const apercu = useMemo(
    () => (calc ? construireLancement({ plan, calc, activites: activitesActuelles(), sites: sitesActuels(), membreId: membre.id }) : null),
    [plan, calc, membre.id],
  );

  // À chaque étape, le focus va au titre : le lecteur d'écran annonce où il est, le clavier reste dans l'assistant.
  useEffect(() => {
    titreRef.current?.focus();
  }, [etape]);

  const confirmer = () => {
    if (!apercu || !verification.peutLancer) return;
    const ok = modifier((e) =>
      ajouterLancement(e, {
        id: nouvelId("lancement"),
        planId: plan.id,
        creeLe: new Date().toISOString(),
        activite: apercu.activite,
        cycle: apercu.cycle,
      }),
    );
    setProbleme(ok ? null : "Le lancement n'a pas pu être gardé sur cet appareil (stockage plein ou bloqué). Libère de la place puis recommence.");
    if (!ok) return;
    setLance({ cycleId: apercu.cycle.id, activiteNom: apercu.activite.nom });
    setEtape(3);
  };

  return (
    <Carte className="space-y-4 border-[var(--ork-use-border-selected)]" aria-labelledby="titre-assistant">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="m-0 text-[13px] leading-4 font-semibold uppercase tracking-wider text-muted">Lancer ce projet · étape {etape} sur 3</p>
          <h2 id="titre-assistant" ref={titreRef} tabIndex={-1} className="m-0 font-title font-bold text-foreground text-[20px] leading-7 focus:outline-none">
            {TITRES[etape]}
          </h2>
        </div>
        {etape !== 3 && (
          <Button onClick={onFermer}>
            Annuler
          </Button>
        )}
      </div>

      {etape === 1 && (
        <div className="space-y-4">
          <p className="m-0 text-[16px] leading-6 text-foreground">Le moteur de calcul a vérifié ton projet. Voici ce qu&apos;il a repéré.</p>
          {verification.controles.length === 0 ? (
            <Bandeau>Le moteur n&apos;a rien repéré de bloquant ni de particulier.</Bandeau>
          ) : (
            <ul className="m-0 p-0 list-none space-y-3">
              {verification.controles.map((c) => (
                <li key={c.code} className="flex items-start gap-3">
                  <FeuPastille feu={feuDeControle(c.niveau)} libelle={c.niveau === "bloquant" ? "Bloquant" : c.niveau === "alerte" ? "À surveiller" : "À savoir"} className="mt-0.5 shrink-0" />
                  <div className="min-w-0 space-y-1">
                    <p className="m-0 text-[16px] leading-6 text-foreground">{lisible(c.message)}</p>
                    {c.correctif && (
                      <p className="m-0 text-[15px] leading-6 text-muted">
                        <span className="font-semibold text-foreground">Pour corriger : </span>
                        {c.correctif}
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {!verification.peutLancer && (
            <Bandeau ton="rouge">
              <span id="raison-blocage">
                {verification.raison} Tant qu&apos;un point est bloquant, le lancement est impossible.{" "}
                <Link href="/projets/nouveau" className="font-semibold text-inherit underline">Ouvrir Projets</Link>
              </span>
            </Bandeau>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="primary" disabled={!verification.peutLancer} aria-describedby={verification.peutLancer ? undefined : "raison-blocage"} onClick={() => setEtape(2)}>
              Continuer
            </Button>
          </div>
        </div>
      )}

      {etape === 2 && apercu && (
        <div className="space-y-4">
          <p className="m-0 text-[16px] leading-6 text-foreground">Voici ce que le lancement va créer dans ta gestion. Rien n&apos;est créé avant que tu confirmes.</p>
          <dl className="m-0 grid gap-4 grid-cols-1 sm:grid-cols-2">
            <div>
              <dt className="text-[13px] leading-4 text-muted">Activité</dt>
              <dd className="m-0 text-[16px] leading-6 font-semibold text-foreground">
                {apercu.activite.nom} <span className="font-normal text-muted">({apercu.activiteExistante ? "activité existante" : "nouvelle activité"})</span>
              </dd>
              <dd className="m-0 text-[14px] leading-5 text-muted">
                {LIBELLE_TYPE[apercu.activite.type_activite]} · {apercu.siteNom} · {formatNombre(apercu.activite.taille.valeur)} {apercu.activite.taille.unite}
              </dd>
            </div>
            <div>
              <dt className="text-[13px] leading-4 text-muted">Cycle</dt>
              <dd className="m-0 text-[16px] leading-6 font-semibold text-foreground">{apercu.cycle.nom}</dd>
              <dd className="m-0 text-[14px] leading-5 text-muted">Commence aujourd&apos;hui, dure environ {apercu.cycle.fin_prevue_jour - apercu.cycle.debut_jour} jours.</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-[13px] leading-4 text-muted">Tâches</dt>
              {apercu.taches.mode === "calendrier_a_generer" ? (
                <dd className="m-0 text-[16px] leading-6 text-foreground">
                  Un seul bloc : « {TITRE_BLOC_CALENDRIER} ». Aucune étape type n&apos;est encore validée pour cette activité, donc Cultiso n&apos;en invente pas.
                </dd>
              ) : (
                <dd className="m-0 text-[16px] leading-6 text-foreground">{apercu.taches.nombre} étapes types validées, à faire dans l&apos;ordre.</dd>
              )}
            </div>
          </dl>

          <div className="space-y-2">
            <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">Budget de référence du cycle</h3>
            <Table
              size="middle"
              pagination={false}
              rowKey="cle"
              scroll={{ x: 560 }}
              dataSource={apercu.budget.lignes}
              columns={[
                { title: "Ligne", dataIndex: "libelle" },
                { title: "Quantité", align: "right", render: (_: unknown, l) => `${formatNombre(l.quantite)} ${l.unite}` },
                { title: "Montant", align: "right", render: (_: unknown, l) => <span className="font-mono-numbers font-semibold">{formatFcfa(l.quantite * l.prix_unitaire)}</span> },
                { title: "Origine", render: (_: unknown, l) => <OrigineBadge origine={origineDepuis(l.origine)} /> },
              ]}
              summary={() => (
                <Table.Summary.Row>
                  <Table.Summary.Cell index={0} colSpan={2}>Total du cycle</Table.Summary.Cell>
                  <Table.Summary.Cell index={1} align="right"><span className="font-mono-numbers font-bold">{formatFcfa(apercu.budget.total)}</span></Table.Summary.Cell>
                  <Table.Summary.Cell index={2} />
                </Table.Summary.Row>
              )}
            />
            <p className="m-0 text-[14px] leading-5 text-muted">Ces montants viennent du moteur de calcul. Les références sont des brouillons : elles restent « Estimation » tant qu&apos;un expert ne les a pas validées.</p>
          </div>

          <Bandeau>Dans la démo, le lancement reste sur cet appareil et n&apos;écrit rien en base. Il apparaît dans ta gestion, où tu peux le suivre.</Bandeau>
          {probleme && <Bandeau ton="orange">{probleme}</Bandeau>}
          <div className="flex flex-wrap gap-2">
            <Button size="large" onClick={() => setEtape(1)}>Retour</Button>
            <Button type="primary" size="large" onClick={confirmer}>Confirmer et lancer</Button>
          </div>
        </div>
      )}

      {etape === 3 && lance && (
        <div className="space-y-4" role="status">
          <p className="m-0 text-[16px] leading-6 text-foreground">
            C&apos;est lancé. Le cycle « {apercu?.cycle.nom} » de l&apos;activité {lance.activiteNom} est dans ta gestion, avec son budget de référence.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href={`/gestion/cycles/${lance.cycleId}`} className="no-underline">
              <Button type="primary" size="large">Voir le cycle</Button>
            </Link>
            <Link href="/gestion" className="no-underline">
              <Button size="large">Aller dans Gestion</Button>
            </Link>
          </div>
        </div>
      )}
    </Carte>
  );
}
