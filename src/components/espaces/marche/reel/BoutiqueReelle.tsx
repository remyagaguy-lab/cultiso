"use client";

import React, { useCallback, useState } from "react";
import { Button, DatePicker, Input, InputNumber, Modal, Select, Switch } from "antd";
import type { Dayjs } from "dayjs";
import { useDemo } from "@/components/app/DemoContext";
import { Formulaire, nombreDe } from "@/components/espaces/types/briques";
import { consommer } from "@/domaines/personne";
import { useRubriques } from "@/components/ui/Rubriques";
import { Bandeau, Carte, EnTeteEcran, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { formatFcfa } from "@/lib/demo";
import { relancerLivraison } from "@/domaines/livraison";
import {
  LIBELLE_STATUT_COMMANDE,
  accepterEcart,
  annulerCommande,
  changerStatutOffre,
  confirmerCommande,
  confirmerRecolte,
  decalerRecolte,
  enUnites,
  enregistrerBoutique,
  lireBoutique,
  lireCatalogue,
  lireLotsVendables,
  lireVentes,
  noterReglement,
  preparerCommande,
  totalCommande,
  uneUnite,
  type Boutique,
  type BoutiqueAEcrire,
  type Commande,
  type LotVendable,
  type OffreCatalogue,
} from "@/domaines/marche/commerce";
import { ChoixLieu } from "./ChoixLieu";
import { ModalePesee, ModalePublier } from "./ModalesOffre";
import { OngletsEcran } from "./OngletsEcran";
import { SuiviCourse } from "./SuiviCommande";
import { Chargement, dateCourte, nombre, useCompteMarche, useLecture, type CompteMarche } from "./outils";

interface Tableau {
  boutique: Boutique | null;
  offres: OffreCatalogue[];
  ventes: Commande[];
  lots: LotVendable[];
}
type Agir = (geste: () => Promise<unknown>) => Promise<boolean>;
interface PropsVente {
  compte: CompteMarche;
  entrepriseId: string;
  tableau: Tableau;
  agir: Agir;
  enCours: boolean;
  erreur: string | null;
}

/** La boutique d'une entreprise de la base : commandes reçues, offres tirées des lots réels, réglages. */
export function BoutiqueReelle() {
  const compte = useCompteMarche();
  const { client, entrepriseId } = compte;
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async (): Promise<Tableau | null> => {
      if (!entrepriseId) return null;
      const [boutique, offres, ventes, lots] = await Promise.all([lireBoutique(client, entrepriseId), lireCatalogue(client, { entrepriseId }), lireVentes(client, entrepriseId), lireLotsVendables(client, entrepriseId)]);
      return { boutique, offres, ventes, lots };
    }, [client, entrepriseId]),
    30000,
  );

  if (compte.pret && !entrepriseId)
    return (
      <PageEspace>
        <EtatVide pourquoi="Pour vendre, il te faut une entreprise et au moins une activité." action={{ libelle: "Créer mon entreprise", href: "/accueil/creation" }} />
      </PageEspace>
    );
  if (!donnees || !entrepriseId)
    return (
      <PageEspace large>
        <EnTeteEcran titre="Ma boutique" />
        {erreur ? <Bandeau ton="orange">{erreur}</Bandeau> : <Chargement />}
      </PageEspace>
    );

  const { boutique, offres, ventes } = donnees;
  const props: PropsVente = { compte, entrepriseId, tableau: donnees, agir, enCours, erreur };
  const aFaire = ventes.filter((v) => ["a_confirmer", "confirmee", "ecart"].includes(v.statut)).length;
  return (
    <PageEspace large>
      <EnTeteEcran
        titre={boutique?.nom ?? "Ma boutique"}
        etat={!boutique ? "Ouvre ta boutique pour publier tes offres." : !boutique.ouverte ? "Boutique fermée : personne ne voit tes offres." : boutique.verifiee_le ? "Boutique ouverte et vérifiée." : "En attente de vérification par Cultiso. Tes offres seront visibles ensuite."}
      />
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      {boutique ? (
        <OngletsEcran
          label="Ma boutique"
          items={[
            { id: "ventes", label: "Commandes", count: aFaire || undefined, content: <Ventes {...props} /> },
            { id: "offres", label: "Offres", count: offres.length || undefined, content: <Offres {...props} /> },
            { id: "reglages", label: "Réglages", content: <Reglages {...props} /> },
          ]}
        />
      ) : (
        <Reglages {...props} />
      )}
    </PageEspace>
  );
}

function Ventes({ compte, tableau, agir, enCours, erreur }: PropsVente) {
  const { client } = compte;
  const [aRegler, setARegler] = useState<Commande | null>(null);
  const [montant, setMontant] = useState<number | null>(null);
  const [aRefuser, setARefuser] = useState<Commande | null>(null);
  const [motif, setMotif] = useState("");
  if (tableau.ventes.length === 0) return <p className="m-0 py-4 text-[15px] text-muted">Aucune commande pour le moment.</p>;
  return (
    <>
      <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @4xl:grid-cols-2">
        {tableau.ventes.map((c) => {
          const total = totalCommande(c);
          const reste = total - c.regle;
          return (
            <Carte as="li" key={c.id} className="grid gap-2.5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="m-0 min-w-0 text-[15px] leading-6 font-bold text-foreground break-words">
                  {c.acheteur_nom} <span className="font-normal text-muted">· <span className="whitespace-nowrap">{c.reference}</span> · {dateCourte(c.cree_le)}</span>
                </h2>
                <span className="cul-pastille shrink-0">{LIBELLE_STATUT_COMMANDE[c.statut]}</span>
              </div>
              <ul className="m-0 p-0 list-none text-[14px] leading-5 text-foreground">
                {c.lignes.map((l) => (
                  <li key={l.id}>
                    {enUnites(l.quantite, l.unite)} · {l.titre}
                    {l.quantite_recue !== null && l.quantite_recue !== l.quantite ? <strong> · reçu {nombre(l.quantite_recue)}</strong> : null}
                  </li>
                ))}
              </ul>
              <p className="m-0 text-[14px] leading-5 text-foreground">
                <span className="font-mono-numbers font-bold">{formatFcfa(total)}</span>
                <span className="text-muted">
                  {c.remise === "retrait" ? " · vient chercher" : " · à livrer"}
                  {c.statut === "recue" ? (reste > 0 ? ` · reste ${formatFcfa(reste)} à recevoir` : " · réglé") : ""}
                </span>
              </p>
              {c.note && <p className="m-0 text-[14px] leading-5 text-muted">« {c.note} »</p>}
              {c.motif_annulation && <p className="m-0 text-[14px] leading-5 text-muted">Motif : {c.motif_annulation}</p>}
              {c.remise === "livraison" && (c.statut === "prete" || c.statut === "en_livraison") && <SuiviCourse compte={compte} commande={c} role="vendeur" />}
              <div className="flex flex-wrap gap-2">
                {c.statut === "a_confirmer" && (
                  <Button type="primary" disabled={enCours} onClick={() => void agir(() => confirmerCommande(client, c.id))}>
                    Accepter
                  </Button>
                )}
                {c.statut === "confirmee" && (
                  <Button type="primary" disabled={enCours} onClick={() => void agir(() => preparerCommande(client, c.id))}>
                    C&apos;est prêt
                  </Button>
                )}
                {c.statut === "prete" && c.remise === "livraison" && (
                  <Button disabled={enCours} onClick={() => void agir(() => relancerLivraison(client, c.id))}>
                    Relancer la livraison
                  </Button>
                )}
                {c.statut === "ecart" && (
                  <Button type="primary" disabled={enCours} onClick={() => void agir(() => accepterEcart(client, c.id))}>
                    Accepter cette pesée
                  </Button>
                )}
                {c.statut === "recue" && reste > 0 && (
                  <Button
                    type="primary"
                    disabled={enCours}
                    onClick={() => {
                      setMontant(reste);
                      setARegler(c);
                    }}
                  >
                    Noter l&apos;argent reçu
                  </Button>
                )}
                {["a_confirmer", "confirmee", "prete"].includes(c.statut) && (
                  <Button
                    danger
                    disabled={enCours}
                    onClick={() => {
                      setMotif("");
                      setARefuser(c);
                    }}
                  >
                    {c.statut === "a_confirmer" ? "Refuser" : "Annuler"}
                  </Button>
                )}
              </div>
            </Carte>
          );
        })}
      </ul>
      <Modal
        open={aRegler !== null}
        title="Argent reçu"
        okText="Enregistrer"
        cancelText="Fermer"
        confirmLoading={enCours}
        okButtonProps={{ disabled: !montant }}
        onCancel={() => setARegler(null)}
        onOk={async () => {
          if (aRegler && montant && (await agir(() => noterReglement(client, aRegler.id, montant)))) setARegler(null);
        }}
        destroyOnHidden
      >
        <label className="block text-[14px] font-semibold text-foreground">
          Montant reçu (FCFA)
          <InputNumber<number> className="mt-1 !w-full" min={1} value={montant} onChange={setMontant} inputMode="numeric" />
        </label>
        <p className="m-0 mt-2 text-[13px] leading-5 text-muted">Le montant entre dans tes finances.</p>
        {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      </Modal>
      <Modal
        open={aRefuser !== null}
        title={`Annuler ${aRefuser?.reference ?? ""} ?`}
        okText="Annuler la commande"
        cancelText="Garder"
        okButtonProps={{ danger: true, disabled: motif.trim().length < 3 }}
        confirmLoading={enCours}
        onCancel={() => setARefuser(null)}
        onOk={async () => {
          if (aRefuser && (await agir(() => annulerCommande(client, aRefuser.id, motif)))) setARefuser(null);
        }}
        destroyOnHidden
      >
        <Input value={motif} onChange={(e) => setMotif(e.target.value)} placeholder="Pourquoi ? Le client le lira." aria-label="Motif" maxLength={300} />
        {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      </Modal>
    </>
  );
}

function Offres({ compte, entrepriseId, tableau, agir, enCours, erreur }: PropsVente) {
  const { client } = compte;
  const { entrepriseCourante } = useDemo();
  const campagnes = entrepriseCourante.cycles
    .filter((c) => c.statut === "en_cours")
    .map((c) => ({ id: c.id, nom: `${entrepriseCourante.activites.find((a) => a.id === c.activite_id)?.nom ?? ""} ${c.nom}`.trim() }));
  const [modale, setModale] = useState<"publier" | "peser" | null>(null);
  const [aDecaler, setADecaler] = useState<OffreCatalogue | null>(null);
  const [date, setDate] = useState<Dayjs | null>(null);
  const [aConfirmer, setAConfirmer] = useState<OffreCatalogue | null>(null);
  const [lot, setLot] = useState<string | null>(null);
  const [quantite, setQuantite] = useState<number | null>(null);
  const [retour, setRetour] = useState<string | null>(null);
  const [maison, setMaison] = useState(false);
  const passages = useRubriques()("/moi/evoluer");
  const lotsDe = (o: OffreCatalogue | null) => tableau.lots.filter((l) => l.produit_id === o?.produit_id && l.cycle_id !== null);

  return (
    <div className="grid gap-3">
      <div className="flex flex-wrap gap-2">
        <Button type="primary" onClick={() => setModale("publier")}>
          Vendre un produit
        </Button>
        <Button onClick={() => setModale("peser")}>Peser une récolte ou un stock</Button>
        {passages && tableau.lots.length > 0 && <Button onClick={() => setMaison(true)}>Pris pour la maison</Button>}
      </div>
      {retour && (
        <div role="status">
          <Bandeau>{retour}</Bandeau>
        </div>
      )}
      {tableau.offres.length === 0 && <p className="m-0 py-4 text-[15px] text-muted">Aucune offre. Tu peux vendre un lot déjà pesé, ou une récolte encore en terre.</p>}
      <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3">
        {tableau.offres.map((o) => {
          const enTerre = o.nature === "recolte_prevue" && !o.recoltee;
          return (
            <Carte as="li" key={o.id} className="grid gap-1.5">
              <div className="flex items-start justify-between gap-2">
                <h2 className="m-0 min-w-0 text-[15px] leading-6 font-bold text-foreground break-words">{o.titre}</h2>
                <span className="cul-pastille shrink-0">{{ publiee: "En vente", pause: "En pause", epuisee: "Tout est réservé", retiree: "Retirée" }[o.statut]}</span>
              </div>
              <p className="m-0 text-[14px] leading-5 text-foreground">
                {formatFcfa(o.prix_unitaire)} / {uneUnite(o.unite)} · reste {enUnites(o.reste, o.unite)}
              </p>
              {o.disponible_le && <p className="m-0 text-[13px] leading-5 text-muted">{o.nature === "recolte_prevue" ? "Récolte prévue" : "Disponible"} : {dateCourte(o.disponible_le)}</p>}
              <div className="flex flex-wrap gap-2 pt-1">
                {enTerre && (
                  <>
                    <Button
                      disabled={enCours}
                      onClick={() => {
                        setLot(null);
                        setQuantite(null);
                        setAConfirmer(o);
                      }}
                    >
                      C&apos;est récolté
                    </Button>
                    <Button
                      disabled={enCours}
                      onClick={() => {
                        setDate(null);
                        setADecaler(o);
                      }}
                    >
                      Décaler
                    </Button>
                  </>
                )}
                {o.statut === "pause" ? (
                  <Button disabled={enCours} onClick={() => void agir(() => changerStatutOffre(client, o.id, "publiee"))}>
                    Remettre en vente
                  </Button>
                ) : (
                  <Button disabled={enCours} onClick={() => void agir(() => changerStatutOffre(client, o.id, "pause"))}>
                    Mettre en pause
                  </Button>
                )}
                <Button danger disabled={enCours} onClick={() => Modal.confirm({ title: "Retirer cette offre ?", content: "Les commandes déjà prises restent.", okText: "Retirer", cancelText: "Garder", centered: true, onOk: () => agir(() => changerStatutOffre(client, o.id, "retiree")) })}>
                  Retirer
                </Button>
              </div>
            </Carte>
          );
        })}
      </ul>

      {maison && (
        <Formulaire
          titre="Pris pour la maison"
          bouton="Enregistrer"
          intro="Ce que ta famille mange sort du stock, sans compter comme une vente."
          champs={[
            { nom: "lot", libelle: "Quel stock", genre: "choix", requis: true, options: tableau.lots.map((l) => ({ value: l.lot_id, label: `${l.produit} (${enUnites(l.reste, l.unite)})` })) },
            { nom: "quantite", libelle: "Quantité", genre: "nombre", requis: true, aide: "Dans la mesure affichée pour ce stock." },
          ]}
          fermer={() => setMaison(false)}
          erreur={erreur}
          enCours={enCours}
          envoyer={async (v, id) => {
            const pris = tableau.lots.find((l) => l.lot_id === v.lot);
            const combien = nombreDe(v, "quantite") ?? 0;
            const ok = pris !== undefined && (await agir(() => consommer(client, { id, entrepriseId, lotId: pris.lot_id, quantite: combien, unite: pris.unite })));
            if (ok) setRetour(`${enUnites(combien, pris.unite)} de ${pris.produit.toLowerCase()} pris pour la maison.`);
            return ok;
          }}
        />
      )}
      <ModalePublier key={`publier-${modale === "publier"}`} ouvert={modale === "publier"} fermer={() => setModale(null)} client={client} entrepriseId={entrepriseId} lots={tableau.lots} campagnes={campagnes} agir={agir} enCours={enCours} erreur={erreur} />
      <ModalePesee entre={setRetour} key={`peser-${modale === "peser"}`} ouvert={modale === "peser"} fermer={() => setModale(null)} client={client} entrepriseId={entrepriseId} campagnes={campagnes} agir={agir} enCours={enCours} erreur={erreur} />

      <Modal
        open={aDecaler !== null}
        title="Nouvelle date de récolte"
        okText="Prévenir les acheteurs"
        cancelText="Fermer"
        okButtonProps={{ disabled: !date }}
        confirmLoading={enCours}
        onCancel={() => setADecaler(null)}
        onOk={async () => {
          if (!aDecaler || !date) return;
          let touches = 0;
          if (await agir(async () => (touches = await decalerRecolte(client, aDecaler.id, date.format("YYYY-MM-DD"))))) {
            setADecaler(null);
            setRetour(touches ? `${touches} acheteur(s) seront prévenus. Ils peuvent annuler sans frais.` : "Date changée.");
          }
        }}
        destroyOnHidden
      >
        <DatePicker value={date} onChange={setDate} format="DD/MM/YYYY" className="w-full" aria-label="Nouvelle date" disabledDate={(d) => d.endOf("day").valueOf() < Date.now()} />
        {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      </Modal>

      <Modal
        open={aConfirmer !== null}
        title="Récolte faite"
        okText="Confirmer"
        cancelText="Fermer"
        okButtonProps={{ disabled: !lot || !quantite }}
        confirmLoading={enCours}
        onCancel={() => setAConfirmer(null)}
        onOk={async () => {
          if (!aConfirmer || !lot || !quantite) return;
          let part = 1;
          if (await agir(async () => (part = await confirmerRecolte(client, aConfirmer.id, lot, quantite)))) {
            setAConfirmer(null);
            setRetour(part < 1 ? `Récolte plus faible : chacun reçoit ${Math.round(part * 100)} % de sa commande. Ils sont prévenus.` : "Récolte confirmée. Tu peux préparer les commandes.");
          }
        }}
        destroyOnHidden
      >
        {lotsDe(aConfirmer).length === 0 ? (
          <p className="m-0 text-[14px] leading-5 text-foreground">Pèse d&apos;abord cette récolte avec « Peser une récolte ou un stock ».</p>
        ) : (
          <div className="grid gap-3">
            <Select className="w-full" value={lot ?? undefined} onChange={setLot} placeholder="Quel lot ?" aria-label="Lot récolté" options={lotsDe(aConfirmer).map((l) => ({ value: l.lot_id, label: `${l.produit} ${l.code} : ${enUnites(l.reste, l.unite)}` }))} />
            <label className="block text-[14px] font-semibold text-foreground">
              Quantité à vendre sur le Marché ({aConfirmer ? uneUnite(aConfirmer.unite) : ""})
              <InputNumber<number> className="mt-1 !w-full" min={0} value={quantite} onChange={setQuantite} inputMode="decimal" />
            </label>
          </div>
        )}
        {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      </Modal>
    </div>
  );
}

function Reglages({ compte, entrepriseId, tableau, agir, enCours }: PropsVente) {
  const { boutique } = tableau;
  const [f, setF] = useState<BoutiqueAEcrire>({
    nom: boutique?.nom ?? compte.entrepriseNom,
    presentation: boutique?.presentation ?? null,
    ville: boutique?.ville ?? null,
    lieu_retrait_id: boutique?.lieu_retrait_id ?? null,
    horaires: boutique?.horaires ?? null,
    ouverte: boutique?.ouverte ?? true,
  });
  const [fait, setFait] = useState(false);
  const texte = (cle: "nom" | "presentation" | "ville" | "horaires") => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF((v) => ({ ...v, [cle]: e.target.value || (cle === "nom" ? "" : null) }));
  const etiquette = "block text-[14px] font-semibold text-foreground";
  return (
    <Carte className="max-w-[640px] grid gap-4">
      <label className={etiquette}>
        Nom de la boutique
        <Input className="mt-1" value={f.nom} onChange={texte("nom")} maxLength={120} />
      </label>
      <label className={etiquette}>
        Ce que tu vends
        <Input.TextArea className="mt-1" value={f.presentation ?? ""} onChange={texte("presentation")} maxLength={1500} autoSize={{ minRows: 2, maxRows: 6 }} />
      </label>
      <label className={etiquette}>
        Ville ou village
        <Input className="mt-1" value={f.ville ?? ""} onChange={texte("ville")} maxLength={120} />
      </label>
      <ChoixLieu compte={compte} nature="retrait" valeur={f.lieu_retrait_id} onChange={(id) => setF((v) => ({ ...v, lieu_retrait_id: id }))} libelle="Où retirer les commandes" />
      <label className={etiquette}>
        Horaires
        <Input className="mt-1" value={f.horaires ?? ""} onChange={texte("horaires")} placeholder="Lundi à samedi, 7 h à 17 h" maxLength={240} />
      </label>
      <label className="flex items-center gap-2 text-[14px] font-semibold text-foreground">
        <Switch checked={f.ouverte} onChange={(v) => setF((x) => ({ ...x, ouverte: v }))} />
        Boutique ouverte
      </label>
      <p className="m-0 text-[13px] leading-5 text-muted">L&apos;adresse exacte du retrait n&apos;est montrée qu&apos;aux acheteurs dont tu as accepté la commande.</p>
      <div className="flex items-center gap-3">
        <Button type="primary" loading={enCours} disabled={f.nom.trim().length < 2} onClick={async () => setFait(await agir(() => enregistrerBoutique(compte.client, entrepriseId, f, boutique)))}>
          {boutique ? "Enregistrer" : "Ouvrir ma boutique"}
        </Button>
        {fait && !enCours && (
          <span role="status" className="text-[14px] text-muted">
            Enregistré.
          </span>
        )}
      </div>
    </Carte>
  );
}
