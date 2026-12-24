"use client";

import React, { useCallback, useState } from "react";
import { Button, Input, InputNumber, Modal, Rate } from "antd";
import { Bandeau, Carte, EnTeteEcran, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { formatFcfa } from "@/lib/demo";
import { LIBELLE_STATUT_COMMANDE, annulerCommande, donnerAvis, enUnites, gestesAcheteur, lireAchats, receptionner, totalCommande, type Commande } from "@/domaines/marche/commerce";
import { AdresseRetrait, SuiviCourse } from "./SuiviCommande";
import { Chargement, SansCompte, dateCourte, nombre, useCompteMarche, useLecture } from "./outils";

/** Ce que j'ai commandé, pour moi et pour l'entreprise active : suivre, recevoir, peser, annuler. */
export function AchatsReel() {
  const compte = useCompteMarche();
  const { client, userId, entrepriseId, pret } = compte;
  const { donnees: commandes, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      if (!userId) return [];
      const [miennes, entreprise] = await Promise.all([lireAchats(client, { userId, entrepriseId: null }), entrepriseId ? lireAchats(client, { userId, entrepriseId }) : []]);
      return [...miennes, ...entreprise].sort((a, b) => b.cree_le.localeCompare(a.cree_le));
    }, [client, userId, entrepriseId]),
    30000,
  );
  const [aRecevoir, setARecevoir] = useState<Commande | null>(null);
  const [pesees, setPesees] = useState<Record<string, number>>({});
  const [aNoter, setANoter] = useState<Commande | null>(null);
  const [note, setNote] = useState(0);
  const [commentaire, setCommentaire] = useState("");
  const [retour, setRetour] = useState<string | null>(null);

  if (pret && !userId) return <SansCompte />;

  const recevoir = async () => {
    if (!aRecevoir) return;
    const ok = await agir(async () => {
      const r = await receptionner(client, aRecevoir.id, pesees);
      setRetour(r === "recue" ? "C'est noté. Si l'achat est pour ton entreprise, ton stock est à jour." : "L'écart est signalé au vendeur. Il doit répondre.");
    });
    if (ok) setARecevoir(null);
  };

  return (
    <PageEspace large>
      <EnTeteEcran titre="Mes achats" etat={commandes ? `${commandes.length} commande${commandes.length > 1 ? "s" : ""}` : undefined} action={{ libelle: "Place de marché", href: "/marche/catalogue" }} />
      {erreur && !aRecevoir && !aNoter && <Bandeau ton="orange">{erreur}</Bandeau>}
      {retour && (
        <div role="status">
          <Bandeau>{retour}</Bandeau>
        </div>
      )}
      {!commandes && !erreur && <Chargement />}
      {commandes?.length === 0 && <EtatVide pourquoi="Tu n'as encore rien commandé." action={{ libelle: "Voir les offres", href: "/marche/catalogue" }} />}
      <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @4xl:grid-cols-2">
        {(commandes ?? []).map((c) => {
          const gestes = gestesAcheteur(c);
          return (
            <Carte as="li" key={c.id} className="grid gap-2.5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="m-0 text-[15px] leading-6 font-bold text-foreground">
                  {c.reference} <span className="font-normal text-muted">· {dateCourte(c.cree_le)}</span>
                </h2>
                <span className="cul-pastille shrink-0">{LIBELLE_STATUT_COMMANDE[c.statut]}</span>
              </div>
              <ul className="m-0 p-0 list-none text-[14px] leading-5 text-foreground">
                {c.lignes.map((l) => (
                  <li key={l.id}>
                    {enUnites(l.quantite_recue ?? l.quantite, l.unite)} · {l.titre}
                    {l.quantite < l.quantite_commandee ? <span className="text-muted"> (commandé : {nombre(l.quantite_commandee)})</span> : null}
                  </li>
                ))}
              </ul>
              <p className="m-0 text-[14px] leading-5 text-foreground">
                <span className="font-mono-numbers font-bold">{formatFcfa(totalCommande(c) + c.frais_livraison)}</span>
                {c.frais_livraison > 0 ? <span className="text-muted"> dont livraison {formatFcfa(c.frais_livraison)}</span> : null}
              </p>
              {c.annulation_libre && c.statut === "confirmee" && <Bandeau ton="orange">La récolte a changé. Tu peux garder ta commande ou l&apos;annuler sans frais.</Bandeau>}
              {c.remise === "retrait" && (c.statut === "confirmee" || c.statut === "prete") && <AdresseRetrait compte={compte} commandeId={c.id} />}
              {c.remise === "livraison" && (c.statut === "prete" || c.statut === "en_livraison") && <SuiviCourse compte={compte} commande={c} role="acheteur" />}
              {c.motif_annulation && <p className="m-0 text-[14px] leading-5 text-muted">Motif : {c.motif_annulation}</p>}
              <div className="flex flex-wrap gap-2">
                {gestes.receptionner && (
                  <Button
                    type="primary"
                    disabled={enCours}
                    onClick={() => {
                      setPesees(Object.fromEntries(c.lignes.map((l) => [l.id, l.quantite])));
                      setARecevoir(c);
                    }}
                  >
                    J&apos;ai reçu
                  </Button>
                )}
                {gestes.annuler && (
                  <Button
                    danger
                    disabled={enCours}
                    onClick={() => Modal.confirm({ title: `Annuler ${c.reference} ?`, okText: "Annuler la commande", cancelText: "Garder", centered: true, onOk: () => agir(() => annulerCommande(client, c.id, "")) })}
                  >
                    Annuler
                  </Button>
                )}
                {c.statut === "recue" && (
                  <Button
                    onClick={() => {
                      setNote(0);
                      setCommentaire("");
                      setANoter(c);
                    }}
                  >
                    Donner un avis
                  </Button>
                )}
              </div>
            </Carte>
          );
        })}
      </ul>

      <Modal open={aRecevoir !== null} title="Qu'as-tu reçu ?" onCancel={() => setARecevoir(null)} okText="Confirmer" cancelText="Fermer" confirmLoading={enCours} onOk={() => void recevoir()} destroyOnHidden>
        <div className="grid gap-3">
          <p className="m-0 text-[14px] leading-5 text-muted">Pèse ou compte, puis corrige si besoin. Tu paies ce que tu as vraiment reçu.</p>
          {aRecevoir?.lignes.map((l) => (
            <label key={l.id} className="block text-[14px] font-semibold text-foreground">
              {l.titre}, prévu {enUnites(l.quantite, l.unite)}
              <InputNumber<number> className="mt-1 !w-full" min={0} value={pesees[l.id]} onChange={(v) => setPesees((p) => ({ ...p, [l.id]: v ?? 0 }))} inputMode="decimal" />
            </label>
          ))}
          {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
        </div>
      </Modal>

      <Modal
        open={aNoter !== null}
        title="Ton avis sur le vendeur"
        onCancel={() => setANoter(null)}
        okText="Envoyer"
        cancelText="Fermer"
        okButtonProps={{ disabled: note === 0 }}
        confirmLoading={enCours}
        onOk={async () => {
          if (!aNoter || !userId) return;
          if (await agir(() => donnerAvis(client, { commandeId: aNoter.id, vendeurId: aNoter.vendeur_id, auteurId: userId, note, commentaire }))) {
            setANoter(null);
            setRetour("Merci, ton avis est enregistré.");
          }
        }}
        destroyOnHidden
      >
        <div className="grid gap-3">
          <Rate value={note} onChange={setNote} />
          <Input.TextArea value={commentaire} onChange={(e) => setCommentaire(e.target.value)} placeholder="Ce qui s'est bien ou mal passé" aria-label="Commentaire" maxLength={800} autoSize={{ minRows: 2 }} />
          {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
        </div>
      </Modal>
    </PageEspace>
  );
}
