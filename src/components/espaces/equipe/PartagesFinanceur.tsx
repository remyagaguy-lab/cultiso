"use client";

/**
 * Les partages aux financeurs (rôle Observateur, Phase 2) : ouvrir un partage,
 * choisir ses portées et le retirer. Le financeur doit déjà avoir un compte Cultiso.
 * Les fonctions de la base (`partage.*`) font foi ; ici, on ne montre que ce qui existe.
 * Références : ARCHITECTURE-ESPACES.md §4.5, ROLES-ET-POSTES.md §6.1, migration socle_commun.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Checkbox, Input, Modal, Select, Typography } from "antd";
import { Carte, TitreSection } from "@/components/espaces/Structure";
import {
  LIBELLE_PORTEE,
  PORTEES_PARTAGE,
  inviterObservateur,
  listerAutorisations,
  retirerPartage,
  type AutorisationPartage,
  type PorteePartage,
} from "@/domaines/entreprise/partages";

export function PartagesFinanceur({
  client,
  entrepriseId,
  activites,
  estProprio,
  nomDe,
  surChangement,
}: {
  client: object;
  entrepriseId: string;
  activites: { id: string; nom: string }[];
  estProprio: boolean;
  /** Nom lisible d'un compte, à partir des membres connus de l'entreprise. */
  nomDe: (id: string) => string;
  surChangement: () => void | Promise<void>;
}) {
  const [autorisations, setAutorisations] = useState<AutorisationPartage[] | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [ouvert, setOuvert] = useState(false);
  const [email, setEmail] = useState("");
  const [portees, setPortees] = useState<PorteePartage[]>(["plan_reference", "plan_reel", "avancement"]);
  const [activiteId, setActiviteId] = useState<string | null>(null);
  const [lien, setLien] = useState<string | null>(null);

  const charger = useCallback(async () => {
    try {
      setAutorisations(await listerAutorisations(client, entrepriseId));
    } catch (e) {
      console.error("Partages illisibles :", e);
      setAutorisations([]);
    }
  }, [client, entrepriseId]);

  useEffect(() => {
    let annule = false;
    listerAutorisations(client, entrepriseId)
      .then((liste) => {
        if (!annule) setAutorisations(liste);
      })
      .catch((e: unknown) => {
        console.error("Partages illisibles :", e);
        if (!annule) setAutorisations([]);
      });
    return () => {
      annule = true;
    };
  }, [client, entrepriseId]);

  const actives = useMemo(() => (autorisations ?? []).filter((a) => a.retireLe === null), [autorisations]);

  const fermerModal = () => {
    setOuvert(false);
    setEmail("");
    setPortees(["plan_reference", "plan_reel", "avancement"]);
    setActiviteId(null);
    setLien(null);
  };

  const inviter = async () => {
    setErreur(null);
    setEnCours(true);
    try {
      const r = await inviterObservateur(client, { entrepriseId, email, portees, activiteId });
      setLien(`${window.location.origin}/invitation/${r.jeton}`);
      await charger();
      await surChangement();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Le partage n'a pas pu être ouvert.");
    } finally {
      setEnCours(false);
    }
  };

  const retirer = async (id: string) => {
    setErreur(null);
    setEnCours(true);
    try {
      await retirerPartage(client, id);
      await charger();
      await surChangement();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "Le retrait n'a pas abouti.");
    } finally {
      setEnCours(false);
    }
  };

  return (
    <section aria-labelledby="titre-partages" className="space-y-3">
      <TitreSection titre="Les partages aux financeurs" id="titre-partages" />

      {erreur && !ouvert && <Alert type="error" showIcon title={erreur} />}
      {lien && (
        <Carte role="status" className="space-y-2">
          <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">Lien de partage</h3>
          <p className="m-0 text-[14px] leading-5 text-muted">
            Rien n&apos;est envoyé : copie ce lien et transmets-le toi-même. Il sert une fois, pendant 7 jours, au compte créé avec cette adresse.
          </p>
          <Typography.Text copyable={{ text: lien }} className="break-all">
            {lien}
          </Typography.Text>
        </Carte>
      )}

      {autorisations && actives.length === 0 && (
        <p className="m-0 text-[14px] leading-5 text-muted">
          Aucun partage ouvert. Un banquier, un bailleur ou un associé peut suivre l&apos;avancement en lecture seule, sans jamais saisir quoi que ce
          soit.
        </p>
      )}

      {actives.length > 0 && (
        <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2">
          {actives.map((a) => (
            <Carte as="li" key={a.id} className="space-y-1">
              <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground break-words">{nomDe(a.beneficiaireId)}</h3>
              <p className="m-0 text-[14px] leading-5 text-muted">
                {a.activiteId ? (activites.find((x) => x.id === a.activiteId)?.nom ?? "Une filière") : "Toute l'entreprise"} · lecture seule
              </p>
              <p className="m-0 text-[14px] leading-5 text-foreground">{a.portees.map((p) => LIBELLE_PORTEE[p]).join(" · ")}</p>
              {estProprio && (
                <Button
                  danger
                  disabled={enCours}
                  onClick={() => retirer(a.id)}
                >
                  Retirer le partage
                </Button>
              )}
            </Carte>
          ))}
        </ul>
      )}

      {estProprio && (
        <Button type="primary" className="!rounded-full" onClick={() => setOuvert(true)}>
          Inviter un financeur
        </Button>
      )}

      <Modal open={ouvert} title="Inviter un financeur (lecture seule)" onCancel={fermerModal} footer={null} destroyOnHidden width={560}>
        <div className="space-y-4">
          <p className="m-0 text-[13px] leading-5 text-muted">
            La personne doit déjà avoir un compte Cultiso avec cette adresse. Elle verra seulement ce que tu coches, et chaque lecture est notée dans
            un journal que tu peux consulter.
          </p>
          <label className="block text-[14px] font-semibold text-foreground">
            Adresse e-mail du compte Cultiso
            <Input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1"
              type="email"
              autoComplete="off"
              placeholder="financeur@exemple.com"
            />
          </label>
          <fieldset className="m-0 p-0 border-0">
            <legend className="mb-1 text-[14px] font-semibold text-foreground">Ce qu&apos;elle peut voir</legend>
            <Checkbox.Group
              value={portees}
              onChange={(v) => setPortees(v as PorteePartage[])}
              className="flex flex-col gap-1"
              options={PORTEES_PARTAGE.map((p) => ({ value: p, label: LIBELLE_PORTEE[p] }))}
            />
          </fieldset>
          <label className="block text-[14px] font-semibold text-foreground">
            Périmètre
            <Select
              className="mt-1 w-full"
              value={activiteId ?? "tout"}
              onChange={(v) => setActiviteId(v === "tout" ? null : (v as string))}
              options={[
                { value: "tout", label: "Toute l'entreprise" },
                ...activites.map((a) => ({ value: a.id, label: `La filière ${a.nom}` })),
              ]}
            />
          </label>
          {erreur && <Alert type="error" showIcon title={erreur} />}
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={fermerModal}>Fermer</Button>
            <Button
              type="primary"
              loading={enCours}
              disabled={!/^\S+@\S+\.\S+$/.test(email.trim()) || portees.length === 0}
              onClick={inviter}
            >
              Ouvrir le partage
            </Button>
          </div>
        </div>
      </Modal>
    </section>
  );
}
