"use client";

import React, { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { Button, InputNumber, Input, Modal, Select } from "antd";
import { Bandeau, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { Chargement, nombre, useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { usePanier } from "@/components/espaces/marche/reel/usePanier";
import { enUnites, lireCatalogue, lireProduits, lireUnites } from "@/domaines/marche/commerce";
import { choisirOffres } from "@/domaines/marche/listes";
import { poserArticle } from "@/domaines/marche/panier";
import { enregistrerListe, lireListes, supprimerListe, type ListeAchat } from "@/domaines/personne";
import { aujourdhui, Geste, jour, Liste, Rangee } from "./briques";
import { SansEntreprise } from "./SansEntreprise";

/** Les listes du restaurant, de l'hôtel, de la cantine : on refait la commande habituelle avec les offres du jour. */
export function ListesAchat() {
  const compte = useCompteMarche();
  const { client, userId, entrepriseId, entrepriseNom } = compte;
  const router = useRouter();
  const { changer } = usePanier(userId);
  const [edition, setEdition] = useState<ListeAchat | null>(null);
  const [manque, setManque] = useState<string[]>([]);
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      if (!entrepriseId) return null;
      const [listes, produits, unites] = await Promise.all([lireListes(client, entrepriseId), lireProduits(client), lireUnites(client)]);
      return { listes, produits, unites };
    }, [client, entrepriseId]),
  );
  if (compte.pret && !entrepriseId) return <SansEntreprise pourquoi="Les listes d'achat servent à un restaurant, un hôtel, une cantine ou un commerce." />;

  const preparer = (l: ListeAchat) =>
    agir(async () => {
      const { pris, absents } = choisirOffres(l.lignes, await lireCatalogue(client, {}));
      for (const p of pris) changer((panier, id) => poserArticle(panier, p.offre, p.quantite, id));
      setManque(absents);
      if (l.tous_les_jours && entrepriseId) {
        const d = new Date();
        d.setDate(d.getDate() + l.tous_les_jours);
        await enregistrerListe(client, entrepriseId, { ...l, prochaine_le: d.toISOString().slice(0, 10) });
      }
      if (absents.length === 0) router.push("/marche/catalogue?panier=1");
    });
  const pret = edition && edition.nom.trim().length >= 2 && edition.lignes.length > 0 && edition.lignes.every((l) => l.produit_id && l.quantite > 0 && l.unite);

  return (
    <PageEspace>
      <EnTeteEcran titre="Mes listes d'achat" etat={`Pour ${entrepriseNom}. Les prix sont ceux du jour.`} action={{ libelle: "Nouvelle liste", onClick: () => setEdition({ id: crypto.randomUUID(), nom: "", lignes: [{ produit_id: "", produit: "", quantite: 1, unite: "kg" }], tous_les_jours: null, prochaine_le: null }) }} />
      {erreur && !edition && <Bandeau ton="orange">{erreur}</Bandeau>}
      {manque.length > 0 && <Bandeau ton="orange">Aucune offre suffisante aujourd&apos;hui pour : {manque.join(", ")}. Le reste est dans ton panier.</Bandeau>}
      {!donnees && !erreur && <Chargement />}
      {donnees && (
        <Liste vide="Crée ta commande habituelle une fois, refais-la en un geste.">
          {donnees.listes.map((l) => (
            <Rangee key={l.id} titre={l.nom} detail={[l.lignes.map((x) => `${x.produit} ${enUnites(x.quantite, x.unite)}`).join(", "), l.prochaine_le ? `prochaine le ${jour(l.prochaine_le)}` : null].filter(Boolean).join(" · ")} etat={l.prochaine_le && l.prochaine_le <= aujourdhui() ? "À commander" : undefined} gestes={<><Geste fort attente={enCours} onClick={() => void preparer(l)}>Remplir mon panier</Geste><Geste onClick={() => setEdition(l)}>Modifier</Geste><Geste onClick={() => window.confirm(`Supprimer « ${l.nom} » ?`) && void agir(() => supprimerListe(client, l.id))}>Supprimer</Geste></>} />
          ))}
        </Liste>
      )}
      {edition && donnees && entrepriseId && (
        <Modal open title="Liste d'achat" okText="Enregistrer" cancelText="Fermer" width={600} okButtonProps={{ disabled: !pret }} confirmLoading={enCours} onCancel={() => setEdition(null)} onOk={async () => (await agir(() => enregistrerListe(client, entrepriseId, edition))) && setEdition(null)}>
          <div className="grid gap-3.5">
            <Input aria-label="Nom de la liste" placeholder="Nom : cuisine du midi, petit-déjeuner…" value={edition.nom} maxLength={120} onChange={(e) => setEdition({ ...edition, nom: e.target.value })} />
            {edition.lignes.map((l, i) => {
              const poser = (c: Partial<typeof l>) => setEdition({ ...edition, lignes: edition.lignes.map((x, k) => (k === i ? { ...x, ...c } : x)) });
              return (
                <div key={i} className="grid grid-cols-2 sm:grid-cols-[minmax(0,1fr)_90px_130px_auto] gap-2">
                  <Select className="col-span-2 sm:col-span-1" showSearch={{ optionFilterProp: "label" }} aria-label="Produit" placeholder="Produit" value={l.produit_id || undefined} options={donnees.produits.map((p) => ({ value: p.id, label: p.nom }))} onChange={(id) => { const p = donnees.produits.find((x) => x.id === id); poser({ produit_id: id, produit: p?.nom ?? "", unite: p?.unite_defaut ?? l.unite }); }} />
                  <InputNumber<number> aria-label="Quantité" className="!w-full" min={0.1} value={l.quantite} onChange={(q) => poser({ quantite: q ?? 0 })} />
                  <Select aria-label="Mesure" value={l.unite} options={donnees.unites.map((u) => ({ value: u.code, label: u.libelle }))} onChange={(unite) => poser({ unite })} />
                  <Button type="text" disabled={edition.lignes.length === 1} onClick={() => setEdition({ ...edition, lignes: edition.lignes.filter((_, k) => k !== i) })}>Retirer</Button>
                </div>
              );
            })}
            <Button disabled={edition.lignes.length >= 50} onClick={() => setEdition({ ...edition, lignes: [...edition.lignes, { produit_id: "", produit: "", quantite: 1, unite: "kg" }] })}>Ajouter un produit</Button>
            <label className="grid gap-1 text-[14px] font-semibold text-foreground">
              Me la rappeler
              <Select value={edition.tous_les_jours ?? 0} options={[{ value: 0, label: "Jamais" }, { value: 1, label: "Tous les jours" }, { value: 3, label: "Tous les 3 jours" }, { value: 7, label: "Chaque semaine" }, { value: 14, label: "Toutes les deux semaines" }, { value: 30, label: "Tous les 30 jours" }]} onChange={(n) => setEdition({ ...edition, tous_les_jours: n || null, prochaine_le: n ? (edition.prochaine_le ?? aujourdhui()) : null })} />
            </label>
            {edition.lignes.length > 1 && <p className="m-0 text-[13px] text-muted">{nombre(edition.lignes.length)} produits</p>}
            {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
          </div>
        </Modal>
      )}
    </PageEspace>
  );
}
