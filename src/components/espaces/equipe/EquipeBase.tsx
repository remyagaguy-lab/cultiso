"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Alert, Button, Checkbox, Input, Modal, Radio, Typography } from "antd";
import { useDemo } from "@/components/app/DemoContext";
import { Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import type { Membre, PosteId, StatutTravail } from "@/lib/demo";
import { AIDE_POSTE, LIBELLE_POSTE, POSTES_ACTIVABLES } from "@/lib/demo/equipe";
import { createClient } from "@/lib/supabase/client";
import { PartagesFinanceur } from "./PartagesFinanceur";
import {
  POSTE_ECRAN,
  annulerInvitation,
  desactiverPoste,
  inviter,
  lireEquipe,
  reglerGerantInvite,
  renvoyerInvitation,
  type PosteBase,
  type SuiviEquipe,
} from "@/modules/org/equipe";

const POSTE_BASE = Object.fromEntries(Object.entries(POSTE_ECRAN).map(([base, ecran]) => [ecran, base])) as Record<PosteId, PosteBase>;
const STATUTS: [StatutTravail, string][] = [
  ["salarie", "Salarié"],
  ["famille", "Famille"],
  ["saisonnier", "Saisonnier"],
  ["externe", "Prestataire externe (cabinet)"],
];
const SANS_ACTIVITE: PosteId[] = ["gerant", "administration"];

/** L'équipe d'une entreprise enregistrée : les postes réellement tenus, les invitations en attente, et rien d'inventé. */
export function EquipeBase({ membre }: { membre: Membre }) {
  const { entrepriseCourante, rafraichirEntreprise } = useDemo();
  const supabase = useMemo(() => createClient(), []);
  const entrepriseId = entrepriseCourante.entreprise.id;
  const activites = entrepriseCourante.activites;
  const attributions = entrepriseCourante.equipe?.attributions ?? [];
  const estProprio = membre.role === "proprietaire";

  const [suivi, setSuivi] = useState<SuiviEquipe | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [lien, setLien] = useState<string | null>(null);
  const [ouvert, setOuvert] = useState(false);
  const [poste, setPoste] = useState<PosteId>("operateur");
  const [cochees, setCochees] = useState<string[]>([]);
  const [contact, setContact] = useState("");
  const [statut, setStatut] = useState<StatutTravail>("salarie");

  const charger = useCallback(() => lireEquipe(supabase, entrepriseId), [supabase, entrepriseId]);
  useEffect(() => {
    let annule = false;
    charger()
      .then((s) => !annule && setSuivi(s))
      .catch((e: unknown) => console.error("Équipe illisible :", e));
    return () => {
      annule = true;
    };
  }, [charger]);

  const postesPermis: PosteId[] = estProprio ? POSTES_ACTIVABLES : membre.role === "gerant" && suivi?.gerantInviteOperateurs ? ["operateur"] : [];
  const nomsActivites = (ids: string[] | "toutes") =>
    ids === "toutes" ? "Toutes les activités" : ids.map((id) => activites.find((a) => a.id === id)?.nom).filter(Boolean).join(", ") || "Aucune activité";
  const nomDe = (a: { membreId: string | null; nom: string }) => (a.membreId === membre.id ? "Toi" : (a.membreId && suivi?.contacts[a.membreId]) || a.nom);

  const agir = async (geste: () => Promise<unknown>) => {
    setErreur(null);
    setEnCours(true);
    try {
      await geste();
      setSuivi(await charger());
      await rafraichirEntreprise();
      return true;
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "L'action n'a pas abouti.");
      return false;
    } finally {
      setEnCours(false);
    }
  };
  const adresse = (jeton: string) => `${window.location.origin}/invitation/${jeton}`;

  const envoyer = async () => {
    const ok = await agir(async () => {
      const jeton = await inviter(supabase, {
        entrepriseId,
        poste: POSTE_BASE[poste],
        contact,
        activites: SANS_ACTIVITE.includes(poste) ? [] : cochees,
        statutTravail: statut,
      });
      setLien(adresse(jeton));
    });
    if (ok) {
      setOuvert(false);
      setContact("");
      setCochees([]);
    }
  };

  return (
    <PageEspace large>
      <EnTeteEcran titre="Équipe" etat={`${new Set(attributions.map((a) => a.membreId)).size} personne(s) avec un accès.`} />

      {erreur && !ouvert && <Alert type="error" showIcon title={erreur} />}
      {lien && (
        <Carte role="status" className="space-y-2">
          <h2 className="m-0 text-[16px] leading-6 font-bold text-foreground">Lien d&apos;invitation</h2>
          <p className="m-0 text-[14px] leading-5 text-muted">
            Rien n&apos;est envoyé : copie ce lien et transmets-le toi-même. Il sert une fois, pendant 7 jours, au compte créé avec cette adresse.
          </p>
          <Typography.Text copyable={{ text: lien }} className="break-all">
            {lien}
          </Typography.Text>
        </Carte>
      )}

      <section aria-labelledby="titre-personnes" className="space-y-3">
        <TitreSection titre="Les personnes et leurs postes" id="titre-personnes" />
        <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2">
          {attributions.map((a) => (
            <Carte as="li" key={a.id} className="space-y-1">
              <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground break-words">{nomDe(a)}</h3>
              <p className="m-0 text-[14px] leading-5 text-foreground">{LIBELLE_POSTE[a.poste]}</p>
              <p className="m-0 text-[14px] leading-5 text-muted">{nomsActivites(a.activites)}</p>
              {estProprio && a.poste !== "dirigeant" && !a.id.startsWith("membre-") && (
                <Button
                  danger
                  disabled={enCours}
                  onClick={() =>
                    Modal.confirm({
                      title: "Désactiver ce poste ?",
                      content: "La personne perd l'accès lié à ce poste, et ses tâches en cours te reviennent. Ses saisies passées restent à son nom.",
                      okText: "Désactiver",
                      cancelText: "Annuler",
                      centered: true,
                      onOk: () => agir(() => desactiverPoste(supabase, a.id)),
                    })
                  }
                >
                  Désactiver
                </Button>
              )}
            </Carte>
          ))}
        </ul>
      </section>

      <PartagesFinanceur
        client={supabase}
        entrepriseId={entrepriseId}
        activites={activites.map((a) => ({ id: a.id, nom: a.nom }))}
        estProprio={estProprio}
        nomDe={(id) => attributions.find((a) => a.membreId === id)?.nom ?? suivi?.contacts[id] ?? "Membre"}
        surChangement={async () => {
          setSuivi(await charger());
        }}
      />

      {suivi && suivi.invitations.length > 0 && (
        <section aria-labelledby="titre-attente" className="space-y-3">
          <TitreSection titre="Invitations en attente" id="titre-attente" />
          <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2">
            {suivi.invitations.map((i) => (
              <Carte as="li" key={i.id} className="space-y-2">
                <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground break-words">{i.contact}</h3>
                <p className="m-0 text-[14px] leading-5 text-muted">
                  {LIBELLE_POSTE[POSTE_ECRAN[i.poste]]} · {nomsActivites(SANS_ACTIVITE.includes(POSTE_ECRAN[i.poste]) ? "toutes" : i.activites)}
                  {i.lienValide ? "" : " · lien expiré"}
                </p>
                <div className="flex flex-wrap gap-2">
                  <Button disabled={enCours} onClick={() => agir(async () => setLien(adresse(await renvoyerInvitation(supabase, i.id))))}>
                    Nouveau lien
                  </Button>
                  <Button danger disabled={enCours} onClick={() => agir(() => annulerInvitation(supabase, i.id))}>
                    Annuler
                  </Button>
                </div>
              </Carte>
            ))}
          </ul>
        </section>
      )}

      {postesPermis.length > 0 && (
        <div>
          <Button
            type="primary"
            size="large"
            onClick={() => {
              setPoste(postesPermis.includes("operateur") ? "operateur" : postesPermis[0]);
              setErreur(null);
              setOuvert(true);
            }}
          >
            Inviter quelqu&apos;un
          </Button>
        </div>
      )}

      {estProprio && suivi && (
        <Carte className="space-y-2">
          <h2 className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">Qui peut inviter</h2>
          <Checkbox
            checked={suivi.gerantInviteOperateurs}
            disabled={enCours}
            onChange={(e) => agir(() => reglerGerantInvite(supabase, entrepriseId, e.target.checked))}
          >
            Le gérant peut inviter des opérateurs
          </Checkbox>
        </Carte>
      )}

      <Modal open={ouvert} title="Inviter quelqu'un" onCancel={() => setOuvert(false)} footer={null} destroyOnHidden width={520}>
        <div className="space-y-4">
          <fieldset className="m-0 p-0 border-0">
            <legend className="mb-1 text-[14px] font-semibold text-foreground">Poste</legend>
            <Radio.Group vertical value={poste} onChange={(e) => setPoste(e.target.value)}>
              {postesPermis.map((p) => (
                <Radio key={p} value={p}>
                  {LIBELLE_POSTE[p]}
                </Radio>
              ))}
            </Radio.Group>
            <p className="m-0 mt-1 text-[13px] leading-5 text-muted">{AIDE_POSTE[poste]}</p>
          </fieldset>
          {!SANS_ACTIVITE.includes(poste) && (
            <fieldset className="m-0 p-0 border-0">
              <legend className="mb-1 text-[14px] font-semibold text-foreground">{poste === "responsable_activite" ? "Quelle activité ?" : "Quelles activités ?"}</legend>
              {activites.length === 0 ? (
                <p className="m-0 text-[13px] text-muted">Crée d&apos;abord une activité.</p>
              ) : (
                <Checkbox.Group value={cochees} onChange={(v) => setCochees(v as string[])} className="flex flex-col gap-1">
                  {activites.map((a) => (
                    <Checkbox key={a.id} value={a.id}>
                      {a.nom}
                    </Checkbox>
                  ))}
                </Checkbox.Group>
              )}
            </fieldset>
          )}
          <label className="block text-[14px] font-semibold text-foreground">
            Adresse e-mail de la personne
            <Input value={contact} onChange={(e) => setContact(e.target.value)} className="mt-1" type="email" autoComplete="off" />
          </label>
          <fieldset className="m-0 p-0 border-0">
            <legend className="mb-1 text-[14px] font-semibold text-foreground">Statut de travail</legend>
            <Radio.Group vertical value={statut} onChange={(e) => setStatut(e.target.value)}>
              {STATUTS.map(([v, l]) => (
                <Radio key={v} value={v}>
                  {l}
                </Radio>
              ))}
            </Radio.Group>
          </fieldset>
          {erreur && <Alert type="error" showIcon title={erreur} />}
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={() => setOuvert(false)}>Fermer</Button>
            <Button type="primary" loading={enCours} disabled={!/^\S+@\S+\.\S+$/.test(contact.trim())} onClick={envoyer}>
              Créer le lien
            </Button>
          </div>
        </div>
      </Modal>
    </PageEspace>
  );
}
