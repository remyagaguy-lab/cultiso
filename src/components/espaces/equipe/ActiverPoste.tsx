"use client";

import React, { useState } from "react";
import { Button, Checkbox, Input, Modal, Radio } from "antd";
import { entrepriseActive, type Activite, type EquipeEtat, type PosteId, type StatutTravail } from "@/lib/demo";
import {
  AIDE_POSTE,
  LIBELLE_POSTE,
  PLACES_INCLUSES,
  ajouterPlace,
  inviter,
  libellePoste,
  placesTotal,
  placesUtilisees,
  verifierInvitation,
  type DemandeInvitation,
} from "@/lib/demo/equipe";
import { nouvelId } from "@/lib/local/file-synchro";

const STATUTS: { v: StatutTravail; l: string }[] = [
  { v: "salarie", l: "Salarié" },
  { v: "famille", l: "Famille" },
  { v: "saisonnier", l: "Saisonnier" },
  { v: "externe", l: "Prestataire externe (cabinet)" },
];

const NOUVELLE = "__nouvelle__";

/**
 * « Qui tiendra ce poste ? » : activer un poste, c'est inviter la personne qui le tiendra (R1 à R7).
 * Jamais d'activation sans invité nommé ; le poste reste « en attente » tant que l'invitation n'est pas acceptée.
 * Avant l'envoi, l'écran dit si l'invitation occupe une place de pilotage et demande confirmation (aucune place payante en silence).
 */
export function ActiverPoste({
  poste,
  activites,
  equipe,
  comptes,
  activiteImposee,
  onFermer,
  onChanger,
}: {
  poste: PosteId;
  activites: Activite[];
  equipe: EquipeEtat;
  /** Comptes existants que l'on peut inviter sur ce poste. */
  comptes: { id: string; nom: string }[];
  /** Activité déjà choisie (responsable d'une activité précise). */
  activiteImposee?: string;
  onFermer: () => void;
  onChanger: (e: EquipeEtat) => void;
}) {
  const [choix, setChoix] = useState<string>(comptes[0]?.id ?? NOUVELLE);
  const [nom, setNom] = useState("");
  const [contact, setContact] = useState("");
  const [cochees, setCochees] = useState<string[]>(activiteImposee ? [activiteImposee] : []);
  const [statut, setStatut] = useState<StatutTravail>(poste === "administration" ? "salarie" : poste === "operateur" ? "saisonnier" : "salarie");
  const [etape, setEtape] = useState<"choix" | "confirmer">("choix");
  const [erreur, setErreur] = useState<string | null>(null);

  const typeActivite = activites.find((a) => a.id === (activiteImposee ?? cochees[0]))?.type_activite;
  const titre = poste === "responsable_activite" && activiteImposee ? `Qui conduira ${activites.find((a) => a.id === activiteImposee)?.nom.toLowerCase()} ?` : `Qui tiendra le poste « ${libellePoste(poste, typeActivite)} » ?`;
  const existant = comptes.find((c) => c.id === choix);
  const demande: DemandeInvitation = {
    poste,
    membreId: choix === NOUVELLE ? null : choix,
    nom: choix === NOUVELLE ? nom.trim() : (existant?.nom ?? ""),
    contact: choix === NOUVELLE ? contact.trim() : undefined,
    activites: poste === "gerant" || poste === "administration" ? "toutes" : cochees,
    statutTravail: statut,
  };
  const verdict = verifierInvitation(equipe, demande);
  const utilisees = placesUtilisees(equipe);
  const total = placesTotal(equipe);

  const envoyer = (e: EquipeEtat, brouillon = false) => {
    onChanger(inviter(e, demande, nouvelId("at"), new Date().toISOString(), brouillon));
    onFermer();
  };

  const continuer = () => {
    if (!verdict.ok) {
      setErreur(verdict.raison);
      return;
    }
    setErreur(null);
    setEtape("confirmer");
  };

  const choisitActivites = poste === "responsable_activite" || poste === "operateur" || poste === "commercial" || poste === "stock";

  return (
    <Modal open title={titre} onCancel={onFermer} footer={null} destroyOnHidden width={520}>
      <div className="space-y-4">
        <p className="m-0 text-[14px] leading-5 text-muted">{AIDE_POSTE[poste]}</p>
        {etape === "choix" ? (
          <>
            <fieldset className="m-0 p-0 border-0 space-y-2">
              <legend className="mb-1 text-[14px] leading-5 font-semibold text-foreground">Choisis une personne</legend>
              <Radio.Group value={choix} onChange={(e) => setChoix(e.target.value)} className="flex flex-col gap-1">
                {comptes.map((c) => (
                  <Radio key={c.id} value={c.id} className="min-h-(--cible-tactile) flex items-center">
                    {c.nom} <span className="text-muted">(compte existant)</span>
                  </Radio>
                ))}
                <Radio value={NOUVELLE} className="min-h-(--cible-tactile) flex items-center">
                  Inviter quelqu&apos;un de nouveau
                </Radio>
              </Radio.Group>
            </fieldset>
            {choix === NOUVELLE && (
              <div className="space-y-3">
                <label className="block text-[14px] leading-5 font-semibold text-foreground">
                  Nom
                  <Input value={nom} onChange={(e) => setNom(e.target.value)} className="mt-1" autoComplete="off" />
                </label>
                <label className="block text-[14px] leading-5 font-semibold text-foreground">
                  Téléphone ou e-mail
                  <Input value={contact} onChange={(e) => setContact(e.target.value)} className="mt-1" inputMode="email" autoComplete="off" />
                </label>
                <p className="m-0 text-[13px] leading-5 text-muted">Le lien d&apos;invitation part par ce contact. Il reste valable tant que tu ne l&apos;annules pas.</p>
              </div>
            )}
            {choisitActivites && !activiteImposee && (
              <fieldset className="m-0 p-0 border-0">
                <legend className="mb-1 text-[14px] leading-5 font-semibold text-foreground">{poste === "responsable_activite" ? "Quelle activité ?" : "Quelles activités ?"}</legend>
                <Checkbox.Group value={cochees} onChange={(v) => setCochees(v as string[])} className="flex flex-col gap-1">
                  {activites.map((a) => (
                    <Checkbox key={a.id} value={a.id} className="min-h-(--cible-tactile) flex items-center">
                      {a.nom}
                    </Checkbox>
                  ))}
                </Checkbox.Group>
              </fieldset>
            )}
            <fieldset className="m-0 p-0 border-0">
              <legend className="mb-1 text-[14px] leading-5 font-semibold text-foreground">Statut de travail</legend>
              <Radio.Group value={statut} onChange={(e) => setStatut(e.target.value)} className="flex flex-col gap-1">
                {STATUTS.map((s) => (
                  <Radio key={s.v} value={s.v} className="min-h-(--cible-tactile) flex items-center">
                    {s.l}
                  </Radio>
                ))}
              </Radio.Group>
            </fieldset>
            {erreur && (
              <p role="alert" className="m-0 text-[14px] leading-5 font-semibold" style={{ color: "var(--cul-feu-rouge-fg)" }}>
                {erreur}
              </p>
            )}
            <div className="flex flex-wrap justify-end gap-2">
              <Button onClick={onFermer}>
                Annuler
              </Button>
              <Button type="primary" onClick={continuer}>
                Continuer
              </Button>
            </div>
          </>
        ) : verdict.ok && verdict.limiteAtteinte ? (
          <>
            <p className="m-0 text-[15px] leading-6 text-foreground" role="alert">
              Tu as utilisé tes {total} places de pilotage. Ajouter une personne qui pilote demande une place de plus. Le prix d&apos;une place en plus n&apos;est pas encore fixé : rien n&apos;est facturé aujourd&apos;hui.
            </p>
            <p className="m-0 text-[13px] leading-5 text-muted">
              Tu peux aussi garder l&apos;invitation en brouillon, ou donner à cette personne un poste de terrain (gratuit, sans accès à l&apos;argent).
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap justify-end gap-2">
              <Button onClick={() => setEtape("choix")}>
                Retour
              </Button>
              <Button onClick={() => envoyer(equipe, true)}>
                Garder en brouillon
              </Button>
              <Button type="primary" onClick={() => envoyer(ajouterPlace(equipe))}>
                Ajouter une place et envoyer
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="m-0 text-[15px] leading-6 text-foreground">
              {verdict.ok && verdict.occupePlace ? (
                <>
                  Cette invitation occupe <span className="font-semibold">1 place de pilotage</span>. Après l&apos;envoi : {verdict.placesApres} sur {total} utilisées ({PLACES_INCLUSES} incluses).
                </>
              ) : (
                <>
                  Cette invitation est <span className="font-semibold">gratuite</span> : un poste de terrain ou externe ne prend aucune place. Places de pilotage : {utilisees} sur {total}.
                </>
              )}
            </p>
            <p className="m-0 text-[13px] leading-5 text-muted">
              {demande.nom} n&apos;aura accès à rien tant que l&apos;invitation n&apos;est pas acceptée. Le poste de {LIBELLE_POSTE[poste].toLowerCase()} reste à toi jusque-là.
            </p>
            <div className="flex flex-wrap justify-end gap-2">
              <Button onClick={() => setEtape("choix")}>
                Retour
              </Button>
              <Button type="primary" onClick={() => envoyer(equipe)}>
                Confirmer et envoyer l&apos;invitation
              </Button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}

export const COMPTES_CONNUS = (): { id: string; nom: string }[] => entrepriseActive().membres.filter((m) => m.role !== "conseiller" && m.role !== "proprietaire").map((m) => ({ id: m.id, nom: m.nom }));
