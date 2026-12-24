"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Button, Input, InputNumber, Modal, Select } from "antd";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { formatFcfa } from "@/lib/demo";
import {
  LIBELLE_MOTIF,
  LIBELLE_STATUT_COURSE,
  changerService,
  lienItineraire,
  lireMesCourses,
  lireMesInscriptions,
  prouver,
  repondre,
  signaler,
  signalerChemin,
  type FeuilleDeRoute,
  type Livreur,
  type MotifIncident,
  type Service,
} from "@/domaines/livraison";
import type { AdressePrecise } from "@/domaines/marche/commerce";
import { Chargement, SansCompte, nombre, positionAppareil, useCompteMarche, useLecture } from "./outils";

const adresse = (a: AdressePrecise) => [a.nom, a.repere, a.quartier, a.ville, a.code_court].filter(Boolean).join(", ") || "Lieu non précisé";

/** L'écran du livreur : prendre son service, répondre à une course, prouver l'enlèvement et la remise. */
export function LivreurReel() {
  const { client, userId, pret } = useCompteMarche();
  const { donnees, erreur, enCours, agir, relire } = useLecture(
    useCallback(async () => {
      if (!userId) return { inscriptions: [] as Livreur[], proposees: [], enCours: [], faites: [] };
      const inscriptions = await lireMesInscriptions(client, userId);
      return { inscriptions, ...(await lireMesCourses(client, inscriptions.map((l) => l.id))) };
    }, [client, userId]),
    10000,
  );
  const [preuve, setPreuve] = useState<{ course: FeuilleDeRoute; moment: "enlevement" | "remise" } | null>(null);
  const [incident, setIncident] = useState<FeuilleDeRoute | null>(null);
  const [retour, setRetour] = useState<string | null>(null);

  // La position ne part que pendant le service ; la base l'efface à la fin.
  const enService = donnees?.inscriptions.find((l) => l.service === "en_service");
  const idService = enService?.id;
  useEffect(() => {
    if (!idService) return;
    const envoyer = () =>
      void positionAppareil().then((p) => {
        if (p) changerService(client, idService, "en_service", p).catch(() => undefined);
      });
    envoyer();
    const minuterie = setInterval(envoyer, 60000);
    return () => clearInterval(minuterie);
  }, [client, idService]);

  if (pret && !userId) return <SansCompte />;

  const service = (l: Livreur, s: Service) =>
    agir(async () => {
      const p = s === "en_service" ? await positionAppareil() : null;
      await changerService(client, l.id, s, p ?? undefined);
      setRetour(s === "en_service" && !p ? "Ta position n'est pas disponible : active-la pour recevoir des courses." : null);
    });

  return (
    <PageEspace>
      <EnTeteEcran titre="Mes courses" etat={enService ? "En service" : "Hors service"} />
      {erreur && !preuve && !incident && <Bandeau ton="orange">{erreur}</Bandeau>}
      {retour && (
        <div role="status">
          <Bandeau>{retour}</Bandeau>
        </div>
      )}
      {!donnees && !erreur && <Chargement />}
      {donnees?.inscriptions.length === 0 && (
        <Carte className="grid gap-2">
          <p className="m-0 text-[15px] leading-6 text-foreground">Tu n&apos;es inscrit dans aucune société de livraison. Demande à ta société de t&apos;ajouter.</p>
          <Link href="/livreur/societe" className="font-semibold text-t-brand">
            Je dirige une société de livraison
          </Link>
        </Carte>
      )}
      {donnees?.inscriptions.map((l) => {
        const attente = l.suspendu_le ? "Ton inscription est suspendue. Vois avec ta société." : !l.verifie_cultiso_le || !l.verifie_societe_le ? "Ton inscription est en cours de vérification." : null;
        return attente ? (
          <Bandeau key={l.id}>{attente}</Bandeau>
        ) : (
          <div key={l.id} className="flex flex-wrap gap-2">
            {l.service !== "en_service" ? (
              <Button type="primary" loading={enCours} onClick={() => void service(l, "en_service")}>
                Prendre mon service
              </Button>
            ) : (
              <>
                <Button disabled={enCours} onClick={() => void service(l, "pause")}>
                  Pause
                </Button>
                <Button disabled={enCours} onClick={() => void service(l, "hors_service")}>
                  Finir ma journée
                </Button>
                <CheminCoupe signalerIci={(motif) => agir(async () => {
                  const p = await positionAppareil();
                  if (!p) return setRetour("Ta position n'est pas disponible.");
                  await signalerChemin(client, p, motif);
                  setRetour("Merci. Les livreurs proches sont prévenus.");
                })} />
              </>
            )}
          </div>
        );
      })}

      {donnees?.proposees.map((c) => (
        <Carte key={c.id} className="grid gap-2.5" aria-labelledby={`p-${c.id}`}>
          <h2 id={`p-${c.id}`} className="m-0 text-[18px] leading-[26px] font-bold text-foreground">
            Nouvelle course : {nombre(c.distance_km)} km
          </h2>
          <p className="m-0 text-[15px] leading-6 text-foreground">
            De {adresse(c.enlevement)} à {adresse(c.remise)}
            {c.poids_kg ? ` · ${nombre(c.poids_kg)} kg` : ""}
            {c.froid ? " · au froid" : ""}
            {c.vivant ? " · animaux vivants" : ""}
          </p>
          <Compte jusqua={c.expire_le} fini={relire} />
          <div className="flex gap-2">
            <Button type="primary" disabled={enCours} onClick={() => void agir(async () => setRetour((await repondre(client, c.id, true)) === "trop_tard" ? "Trop tard : la course est passée à un autre." : null))}>
              Accepter
            </Button>
            <Button disabled={enCours} onClick={() => void agir(() => repondre(client, c.id, false))}>
              Refuser
            </Button>
          </div>
        </Carte>
      ))}

      {donnees?.enCours.map((c) => {
        const vers = c.statut === "acceptee" ? c.enlevement : c.remise;
        const lien = lienItineraire(vers);
        return (
          <Carte key={c.id} className="grid gap-2.5">
            <h2 className="m-0 text-[18px] leading-[26px] font-bold text-foreground">{LIBELLE_STATUT_COURSE[c.statut]}</h2>
            <p className="m-0 text-[15px] leading-6 text-foreground">{adresse(vers)}</p>
            {c.statut === "enlevee" && c.a_encaisser > 0 && (
              <p className="m-0 text-[15px] leading-6 text-foreground">
                À encaisser : <strong className="font-mono-numbers">{formatFcfa(c.a_encaisser)}</strong>
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {lien && (
                <Button href={lien} target="_blank" rel="noopener noreferrer">
                  Itinéraire
                </Button>
              )}
              <Button type="primary" disabled={enCours} onClick={() => setPreuve({ course: c, moment: c.statut === "acceptee" ? "enlevement" : "remise" })}>
                {c.statut === "acceptee" ? "J'ai pris le produit" : "J'ai remis le produit"}
              </Button>
              <Button danger disabled={enCours} onClick={() => setIncident(c)}>
                Un problème
              </Button>
            </div>
          </Carte>
        );
      })}

      {donnees && enService && donnees.proposees.length === 0 && donnees.enCours.length === 0 && <p className="m-0 text-[15px] text-muted">Aucune course pour le moment. Garde cette page ouverte.</p>}
      {donnees && donnees.faites.length > 0 && (
        <section aria-labelledby="titre-faites">
          <TitreSection titre="Courses faites" id="titre-faites" />
          <ul className="m-0 p-0 list-none divide-y divide-border">
            {donnees.faites.map((c) => (
              <li key={c.id} className="py-2 flex justify-between gap-3 text-[14px] text-foreground">
                <span>
                  {new Date(c.cree_le).toLocaleDateString("fr-FR")} · {nombre(c.distance_km)} km
                </span>
                {c.encaisse > 0 && <span className="text-muted">encaissé {formatFcfa(c.encaisse)}</span>}
              </li>
            ))}
          </ul>
        </section>
      )}

      {preuve && (
        <ModalePreuve
          key={preuve.course.id + preuve.moment}
          course={preuve.course}
          moment={preuve.moment}
          enCours={enCours}
          fermer={() => setPreuve(null)}
          valider={async (code, poids, encaisse) => {
            let refus: string | null = null;
            const terrain = new Date().toISOString();
            const ok = await agir(async () => {
              const p = await positionAppareil();
              const r = await prouver(client, preuve.course.id, preuve.moment, code, { terrain_le: terrain, poids_kg: poids ?? undefined, encaisse: encaisse ?? undefined, lat: p?.lat, lng: p?.lng });
              if (!r.ok) refus = r.restant > 0 ? `Ce code n'est pas le bon. Il reste ${r.restant} essai${r.restant > 1 ? "s" : ""}.` : "Trop d'essais. Appelle ta société.";
            });
            if (ok && !refus) setPreuve(null);
            return refus ?? (ok ? null : "L'envoi n'a pas abouti. Réessaie quand le réseau revient.");
          }}
        />
      )}
      {incident && (
        <ModaleIncident
          enCours={enCours}
          fermer={() => setIncident(null)}
          envoyer={async (motif, echec, note) => {
            if (await agir(() => signaler(client, incident.id, motif, echec, note))) setIncident(null);
          }}
        />
      )}
    </PageEspace>
  );
}

function Compte({ jusqua, fini }: { jusqua: string | null; fini: () => void }) {
  const [reste, setReste] = useState<number | null>(null);
  useEffect(() => {
    if (!jusqua) return;
    const calculer = () => {
      const s = Math.max(0, Math.round((new Date(jusqua).getTime() - Date.now()) / 1000));
      setReste(s);
      if (s === 0) {
        clearInterval(minuterie);
        fini();
      }
    };
    const minuterie = setInterval(calculer, 1000);
    return () => clearInterval(minuterie);
  }, [jusqua, fini]);
  return reste === null ? null : <p className="m-0 text-[14px] text-muted">Encore {reste} s pour répondre</p>;
}

function CheminCoupe({ signalerIci }: { signalerIci: (motif: "pont" | "inondation" | "boue" | "arbre" | "travaux" | "autre") => Promise<unknown> }) {
  return (
    <Select
      value={null}
      placeholder="Chemin coupé ici"
      aria-label="Signaler un chemin coupé à ma position"
      className="min-w-[180px]"
      onChange={(m) => m && void signalerIci(m)}
      options={[
        { value: "pont", label: "Pont cassé" },
        { value: "inondation", label: "Inondation" },
        { value: "boue", label: "Boue" },
        { value: "arbre", label: "Arbre tombé" },
        { value: "travaux", label: "Travaux" },
        { value: "autre", label: "Autre" },
      ]}
    />
  );
}

function ModalePreuve({
  course,
  moment,
  enCours,
  fermer,
  valider,
}: {
  course: FeuilleDeRoute;
  moment: "enlevement" | "remise";
  enCours: boolean;
  fermer: () => void;
  valider: (code: string, poids: number | null, encaisse: number | null) => Promise<string | null>;
}) {
  const [code, setCode] = useState("");
  const [poids, setPoids] = useState<number | null>(null);
  const [encaisse, setEncaisse] = useState<number | null>(null);
  const [refus, setRefus] = useState<string | null>(null);
  const argent = moment === "remise" && course.a_encaisser > 0;
  return (
    <Modal
      open
      title={moment === "enlevement" ? "Prise du produit" : "Remise au client"}
      okText="Valider"
      cancelText="Fermer"
      okButtonProps={{ disabled: code.length !== 4 || (argent && encaisse === null) }}
      confirmLoading={enCours}
      onCancel={fermer}
      onOk={async () => {
        setRefus(await valider(code, poids, encaisse));
        setCode("");
      }}
    >
      <div className="grid gap-4">
        <div>
          <p className="m-0 mb-2 text-[14px] font-semibold text-foreground">{moment === "enlevement" ? "Code donné par le vendeur" : "Code donné par le client"}</p>
          <Input.OTP length={4} value={code} onChange={setCode} inputMode="numeric" autoFocus />
        </div>
        {moment === "enlevement" && (
          <label className="block text-[14px] font-semibold text-foreground">
            Poids chargé en kg, si tu as pesé
            <InputNumber<number> className="mt-1 !w-full" min={0} value={poids} onChange={setPoids} inputMode="decimal" />
          </label>
        )}
        {argent && (
          <label className="block text-[14px] font-semibold text-foreground">
            Argent reçu (attendu : {formatFcfa(course.a_encaisser)})
            <InputNumber<number> className="mt-1 !w-full" min={0} value={encaisse} onChange={setEncaisse} inputMode="numeric" />
          </label>
        )}
        {refus && <Bandeau ton="orange">{refus}</Bandeau>}
      </div>
    </Modal>
  );
}

function ModaleIncident({ enCours, fermer, envoyer }: { enCours: boolean; fermer: () => void; envoyer: (motif: MotifIncident, echec: boolean, note: string) => Promise<void> }) {
  const [motif, setMotif] = useState<MotifIncident | null>(null);
  const [note, setNote] = useState("");
  return (
    <Modal
      open
      title="Que se passe-t-il ?"
      onCancel={fermer}
      footer={[
        <Button key="continue" disabled={!motif} loading={enCours} onClick={() => motif && void envoyer(motif, false, note)}>
          Je continue la course
        </Button>,
        <Button key="echec" danger disabled={!motif} loading={enCours} onClick={() => motif && void envoyer(motif, true, note)}>
          Je ne peux pas livrer
        </Button>,
      ]}
    >
      <div className="grid gap-3">
        <Select className="w-full" value={motif} onChange={setMotif} placeholder="Choisis" aria-label="Type de problème" options={Object.entries(LIBELLE_MOTIF).map(([value, label]) => ({ value, label }))} />
        <Input.TextArea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Explique en un mot" aria-label="Détail" maxLength={500} autoSize={{ minRows: 2 }} />
      </div>
    </Modal>
  );
}
