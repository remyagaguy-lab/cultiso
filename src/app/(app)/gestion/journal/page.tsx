"use client";

import React, { useMemo, useState } from "react";
import { Button, Form, Input, InputNumber, Segmented, Select } from "antd";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { useDemo } from "@/components/app/DemoContext";
import { ajouterSaisie } from "@/lib/local/etat";
import { useEnLigne, useModifierEtat } from "@/lib/local/hooks";
import { nouvelId } from "@/lib/local/file-synchro";
import { activitesVisibles, cyclesActuels, cyclesEnCours, formatFcfa, jourRelatif, membre as trouverMembre, type Membre, type Operation } from "@/lib/demo";

type TypeOp = "depense" | "recette" | "observation";

const LIBELLE_TYPE: Record<string, string> = {
  depense: "Dépense",
  recette: "Recette",
  observation: "Observation",
  transfert_interne: "Transfert interne",
};

interface Saisie extends Operation {
  cycleNom: string;
}

function Journal({ membre }: { membre: Membre }) {
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const enLigne = useEnLigne();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- activités et cycles dépendent des saisies locales
  const ids = useMemo(() => new Set(activitesVisibles(membre).map((a) => a.id)), [membre, etatLocal]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cycles = useMemo(() => cyclesEnCours().filter((c) => ids.has(c.activite_id)), [ids, etatLocal]);
  const [type, setType] = useState<TypeOp>("depense");
  const [cycleId, setCycleId] = useState<string | undefined>(cycles[0]?.id);
  const [ligne, setLigne] = useState<string | undefined>();
  const [libelle, setLibelle] = useState("");
  const [montant, setMontant] = useState<number | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const cycle = cycles.find((c) => c.id === cycleId);
  const lignes = cycle?.lignes_charges ?? [];

  const existantes: Saisie[] = useMemo(
    () =>
      cyclesActuels()
        .filter((c) => ids.has(c.activite_id))
        .flatMap((c) => (c.operations ?? []).map((o) => ({ ...o, cycleNom: c.nom })))
        .sort((a, b) => b.jour - a.jour),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- les saisies locales sont lues par cyclesActuels()
    [ids, etatLocal],
  );

  const valider = () => {
    if (!cycle) return setErreur("Choisis d'abord le cycle concerné.");
    if (!libelle.trim()) return setErreur("Écris en quelques mots ce que c'est.");
    if (type !== "observation" && (montant === null || montant <= 0)) return setErreur("Indique le montant en FCFA.");
    setErreur(null);
    const maintenant = new Date().toISOString();
    const ok = modifier((e) =>
      ajouterSaisie(e, {
        id: nouvelId("saisie"),
        cycleId: cycle.id,
        type,
        ligneCle: type === "depense" ? ligne : undefined,
        libelle: libelle.trim(),
        montant: type === "observation" ? undefined : (montant ?? 0),
        membreId: membre.id,
        creeLe: maintenant,
      }),
    );
    setMessage(
      ok
        ? enLigne
          ? "Saisie enregistrée sur cet appareil. Elle est envoyée dans la foulée (envoi simulé dans la démo)."
          : "Saisie enregistrée sur cet appareil. Elle partira dès que tu auras du réseau."
        : "Ta saisie n'a pas pu être gardée sur cet appareil (stockage plein ou bloqué). Elle reste visible jusqu'à la fermeture de la page.",
    );
    setLibelle("");
    setMontant(null);
    setLigne(undefined);
  };

  return (
    <PageEspace>
      <EnTeteEcran titre="Journal" etat="Note ce qui s'est passé : une dépense, une recette ou une observation." />
      <Carte className="space-y-4" aria-labelledby="titre-saisie">
        <h2 id="titre-saisie" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">Nouvelle saisie</h2>
        <Segmented<TypeOp>
          block
          size="large"
          value={type}
          onChange={setType}
          aria-label="Type de saisie"
          options={[
            { label: "Dépense", value: "depense" },
            { label: "Recette", value: "recette" },
            { label: "Observation", value: "observation" },
          ]}
        />
        <Form layout="vertical" onFinish={valider} requiredMark={false}>
          <Form.Item label="Cycle concerné">
            <Select
              size="large"
              value={cycleId}
              onChange={(v) => {
                setCycleId(v);
                setLigne(undefined);
              }}
              options={cycles.map((c) => ({ value: c.id, label: c.nom }))}
              aria-label="Cycle concerné"
            />
          </Form.Item>
          {type === "depense" && lignes.length > 0 && (
            <Form.Item label="Ligne du budget" extra="Relier la dépense à une ligne permet de comparer le prévu et le réel.">
              <Select
                size="large"
                allowClear
                placeholder="Choisis une ligne"
                value={ligne}
                onChange={setLigne}
                options={lignes.map((l) => ({ value: l.cle, label: l.libelle }))}
                aria-label="Ligne du budget"
              />
            </Form.Item>
          )}
          <Form.Item label={type === "observation" ? "Ce que tu as vu" : "En quelques mots"}>
            <Input size="large" value={libelle} onChange={(e) => setLibelle(e.target.value)} placeholder={type === "observation" ? "Par exemple : 2 poussins morts ce matin" : "Par exemple : 2 sacs de NPK"} />
          </Form.Item>
          {type !== "observation" && (
            <Form.Item label="Montant (FCFA)">
              <InputNumber<number>
                size="large"
                min={0}
                step={500}
                className="!w-full"
                value={montant}
                onChange={setMontant}
                inputMode="numeric"
                formatter={(v) => (v === undefined || v === null ? "" : String(v).replace(/\B(?=(\d{3})+(?!\d))/g, " "))}
                parser={(v) => Number((v ?? "").replace(/\s/g, ""))}
              />
            </Form.Item>
          )}
          {message && !erreur && (
            <div className="mb-3" role="status">
              <Bandeau ton="info">{message}</Bandeau>
            </div>
          )}
          {erreur && (
            <div className="mb-3">
              <Bandeau ton="orange">{erreur}</Bandeau>
            </div>
          )}
          <Button type="primary" size="large" htmlType="submit" block>
            Enregistrer
          </Button>
        </Form>
        <p className="m-0 text-[13px] leading-5 text-muted">Dans cette démo, tes saisies restent sur cet appareil, même sans réseau. Elles modifient les chiffres de Kloto que tu vois, pas ceux des autres appareils.</p>
      </Carte>

      <section aria-labelledby="titre-liste" className="space-y-3">
        <TitreSection titre="Dernières saisies" id="titre-liste" />
        <ul className="m-0 p-0 list-none bg-surface border border-border rounded-[var(--ork-use-radius-card)] overflow-hidden" aria-live="polite">
          {existantes.map((o) => (
            <li key={o.id} className="flex items-start justify-between gap-3 px-4 py-3 border-b border-border last:border-b-0">
              <div className="min-w-0">
                <p className="m-0 text-[15px] leading-6 text-foreground">{o.libelle}</p>
                <p className="m-0 text-[13px] leading-5 text-muted flex flex-wrap items-center gap-x-2">
                  {LIBELLE_TYPE[o.type]} · {o.cycleNom} · {jourRelatif(o.jour)} · {trouverMembre(o.membre_id ?? "")?.nom.split(" ")[0] ?? ""}
                  <OrigineBadge origine={o.type === "transfert_interne" ? "calcule" : "saisie"} simple />
                </p>
              </div>
              {o.montant !== undefined && (
                <span className="font-mono-numbers font-semibold text-foreground shrink-0 text-[15px]">
                  {o.type === "recette" ? "+" : o.type === "transfert_interne" ? "" : "-"}
                  {formatFcfa(o.montant)}
                </span>
              )}
            </li>
          ))}
        </ul>
      </section>
    </PageEspace>
  );
}

export default function PageJournal() {
  return <SiDemo>{(membre) => <Journal membre={membre} />}</SiDemo>;
}
