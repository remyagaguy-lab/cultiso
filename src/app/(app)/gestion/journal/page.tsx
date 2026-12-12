"use client";

import React, { useMemo, useState } from "react";
import { Button, Form, Input, InputNumber, Segmented, Select } from "antd";
import { JournalOperations } from "@/components/espaces/JournalOperations";
import { ChampsJsonbSection } from "@/components/espaces/ChampsJsonbSection";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { useDemo } from "@/components/app/DemoContext";
import { evaluerAutomatismesOperation, type ValeurChampJsonb } from "@/lib/entreprise/options";
import { ajouterSaisie, enregistrerExecutionAutomatisation } from "@/lib/local/etat";
import { useEnLigne, useModifierEtat } from "@/lib/local/hooks";
import { nouvelId } from "@/lib/local/file-synchro";
import { activitesVisibles, cyclesActuels, cyclesEnCours, type Membre, type Operation } from "@/lib/demo";

type TypeOp = "depense" | "recette" | "observation";

interface Saisie extends Operation {
  cycleNom: string;
}

function Journal({ membre }: { membre: Membre }) {
  const { etatLocal, optionsEntreprise, ecriture } = useDemo();
  const modifier = useModifierEtat();
  const enLigne = useEnLigne();
  // eslint-disable-next-line react-hooks/exhaustive-deps -- activités et cycles dépendent des saisies locales
  const ids = useMemo(() => new Set(activitesVisibles(membre).map((a) => a.id)), [membre, etatLocal]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const cycles = useMemo(() => cyclesEnCours().filter((c) => ids.has(c.activite_id)), [ids, etatLocal]);
  const [type, setType] = useState<TypeOp>("depense");
  const [cycleId, setCycleId] = useState<string | undefined>(cycles[0]?.id);
  const [ligne, setLigne] = useState<string | undefined>();
  const [libelle, setLibelle] = useState(
    () => (typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("libelle") ?? "" : ""),
  );
  const [montant, setMontant] = useState<number | null>(null);
  const [donneesChamps, setDonneesChamps] = useState<Record<string, ValeurChampJsonb>>({});
  const [erreur, setErreur] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  // Les suivis sur mesure n'ont pas encore de colonne en base : pour une entreprise de la base, on ne les propose pas.
  const champsOperation = optionsEntreprise.modules.champsSurMesure && !ecriture
    ? optionsEntreprise.champs.filter((ch) => ch.portee === "operation")
    : [];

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
    const donneesPropres =
      Object.keys(donneesChamps).length > 0 ? { ...donneesChamps } : undefined;
    const effets = evaluerAutomatismesOperation(optionsEntreprise, {
      libelle: libelle.trim(),
      type,
      montant: type === "observation" ? undefined : (montant ?? 0),
    });

    const apresSaisie = () => {
      setLibelle("");
      setMontant(null);
      setLigne(undefined);
      setDonneesChamps({});
    };

    if (ecriture) {
      const montantSaisie = type === "observation" ? undefined : (montant ?? 0);
      void (async () => {
        try {
          await ecriture.ajouterOperation({ activiteId: cycle.activite_id, cycleId: cycle.id, type, libelle: libelle.trim(), montant: montantSaisie, planLigneId: type === "depense" ? lignes.find((l) => l.cle === ligne)?.id : undefined });
          for (const eff of effets) {
            if (eff.action === "note_cycle") {
              await ecriture.ajouterOperation({
                activiteId: cycle.activite_id,
                cycleId: cycle.id,
                type: "observation",
                libelle: `${eff.parametre || "Contrôle automatique"} (${libelle.trim()})`,
              });
            }
            modifier((e) =>
              enregistrerExecutionAutomatisation(e, { id: nouvelId("auto-exec"), regleId: eff.regle.id, regleNom: eff.regle.nom, resume: eff.resume, cibleId: cycle.id, creeLe: maintenant }, optionsEntreprise),
            );
          }
          setMessage(`Saisie enregistrée${effets.length > 0 ? ` (${effets.length} automatisme déclenché)` : ""}.`);
          apresSaisie();
        } catch (erreurBase) {
          setMessage(null);
          setErreur(`Ta saisie n'a pas pu être enregistrée${erreurBase instanceof Error ? ` (${erreurBase.message})` : ""}. Réessaie dans un instant.`);
        }
      })();
      return;
    }

    const ok = modifier((e) => {
      let suivant = ajouterSaisie(e, {
        id: nouvelId("saisie"),
        cycleId: cycle.id,
        type,
        ligneCle: type === "depense" ? ligne : undefined,
        libelle: libelle.trim(),
        montant: type === "observation" ? undefined : (montant ?? 0),
        membreId: membre.id,
        creeLe: maintenant,
        donnees: donneesPropres,
      });
      for (const eff of effets) {
        suivant = enregistrerExecutionAutomatisation(
          suivant,
          {
            id: nouvelId("auto-exec"),
            regleId: eff.regle.id,
            regleNom: eff.regle.nom,
            resume: eff.resume,
            cibleId: cycle.id,
            creeLe: maintenant,
          },
          optionsEntreprise,
        );
        if (eff.action === "note_cycle") {
          suivant = ajouterSaisie(suivant, {
            id: nouvelId("saisie-auto"),
            cycleId: cycle.id,
            type: "observation",
            libelle: `${eff.parametre || "Contrôle automatique"} (${libelle.trim()})`,
            membreId: membre.id,
            creeLe: maintenant,
          });
        }
      }
      return suivant;
    });
    const suffixAuto = effets.length > 0 ? ` (${effets.length} automatisme déclenché)` : "";
    setMessage(
      ok
        ? enLigne
          ? `Saisie enregistrée sur cet appareil${suffixAuto}.`
          : `Saisie enregistrée hors-ligne${suffixAuto}. Elle partira dès que tu auras du réseau.`
        : "Ta saisie n'a pas pu être gardée sur cet appareil (stockage plein ou bloqué).",
    );
    apresSaisie();
  };

  return (
    <PageEspace large>
      <EnTeteEcran signature="Suivi quotidien" titre="Journal" etat="Dépenses, recettes et observations du terrain." />
      <div className="grid gap-5 grid-cols-1 @4xl:grid-cols-12 items-start">
        <div className="@4xl:col-span-5 @4xl:sticky @4xl:top-6 min-w-0">
          <Carte className="flex flex-col gap-4" aria-labelledby="titre-saisie">
        <h2 id="titre-saisie" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">Nouvelle saisie</h2>
        <Segmented<TypeOp>
          block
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
            <Input value={libelle} onChange={(e) => setLibelle(e.target.value)} placeholder={type === "observation" ? "Par exemple : 2 poussins morts ce matin" : "Par exemple : 2 sacs de NPK"} />
          </Form.Item>
          {type !== "observation" && (
            <Form.Item label="Montant (FCFA)">
              <InputNumber<number>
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
          {champsOperation.length > 0 && (
            <div className="mb-4 p-3 rounded-[var(--ork-use-radius-control)] bg-sunken/70 border border-border">
              <ChampsJsonbSection
                champs={champsOperation}
                valeurs={donneesChamps}
                onChange={(chId, val) => {
                  setDonneesChamps((prev) => {
                    const next = { ...prev };
                    if (val === null || val === "") delete next[chId];
                    else next[chId] = val;
                    return next;
                  });
                }}
              />
            </div>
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
          <Button type="primary" htmlType="submit" block>
            Enregistrer
          </Button>
        </Form>
        <p className="m-0 text-[13px] leading-5 text-muted">Dans cette démo, tes saisies restent sur cet appareil, même sans réseau. Elles modifient les chiffres de Kloto que tu vois, pas ceux des autres appareils.</p>
          </Carte>
        </div>

        <div className="@4xl:col-span-7 min-w-0">
          <JournalOperations operations={existantes} />
        </div>
      </div>
    </PageEspace>
  );
}

export default function PageJournal() {
  return <SiDemo>{(membre) => <Journal membre={membre} />}</SiDemo>;
}
