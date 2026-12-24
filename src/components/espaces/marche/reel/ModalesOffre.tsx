"use client";

import React, { useCallback, useState } from "react";
import { Button, Checkbox, DatePicker, Input, InputNumber, Modal, Radio, Select } from "antd";
import type { Dayjs } from "dayjs";
import { Bandeau } from "@/components/espaces/Structure";
import { direOrigine, enUnites, entrerLot, lireProduits, lireUnites, publierOffre, situerLot, type LotVendable, type Palier } from "@/domaines/marche/commerce";
import { dateCourte, phraseErreur, positionAppareil, useLecture } from "./outils";

interface PropsModale {
  ouvert: boolean;
  fermer: () => void;
  client: object;
  entrepriseId: string;
  campagnes: { id: string; nom: string }[];
  agir: (geste: () => Promise<unknown>) => Promise<boolean>;
  enCours: boolean;
  erreur: string | null;
}
const etiquette = "block text-[14px] font-semibold text-foreground";

const useListes = (client: object, ouvert: boolean) =>
  useLecture(
    useCallback(async () => {
      if (!ouvert) return null;
      const [produits, unites] = await Promise.all([lireProduits(client), lireUnites(client)]);
      return { produits, unites };
    }, [client, ouvert]),
  );

const nouvelId = () => (typeof crypto !== "undefined" && "randomUUID" in crypto ? crypto.randomUUID() : "");

/** Publier une offre : depuis un lot pesé, ou depuis une campagne en cours. Aucun stock n'est ressaisi. */
export function ModalePublier({ ouvert, fermer, client, entrepriseId, campagnes, lots, agir, enCours, erreur }: PropsModale & { lots: LotVendable[] }) {
  const { donnees: listes } = useListes(client, ouvert);
  const [source, setSource] = useState<"lot" | "recolte">(lots.length > 0 || campagnes.length === 0 ? "lot" : "recolte");
  const [lotId, setLotId] = useState<string>();
  const [cycleId, setCycleId] = useState<string>();
  const [produitId, setProduitId] = useState<string>();
  const [titre, setTitre] = useState("");
  const [description, setDescription] = useState("");
  const [unite, setUnite] = useState<string>();
  const [prix, setPrix] = useState<number | null>(null);
  const [quantite, setQuantite] = useState<number | null>(null);
  const [minimum, setMinimum] = useState<number | null>(1);
  const [date, setDate] = useState<Dayjs | null>(null);
  const [remise, setRemise] = useState<("retrait" | "livraison")[]>(["retrait"]);
  const [soin, setSoin] = useState<("froid" | "vivant")[]>([]);
  const [paliers, setPaliers] = useState<Palier[]>([]);
  const [id] = useState(nouvelId);

  const lot = lots.find((l) => l.lot_id === lotId);
  const unites = (listes?.unites ?? []).filter((u) => source === "recolte" || !lot || u.unite_base === lot.unite);
  const complet =
    titre.trim().length >= 2 && !!unite && !!prix && !!quantite && remise.length > 0 && paliers.every((p) => p.a_partir_de > 0 && p.prix > 0) && (source === "lot" ? !!lotId : !!cycleId && !!produitId && !!date);

  const publier = async () => {
    if (!unite || !prix || !quantite) return;
    const ok = await agir(() =>
      publierOffre(client, entrepriseId, {
        ...(source === "lot" ? { lot_id: lotId } : { cycle_id: cycleId, produit_id: produitId, disponible_le: date?.format("YYYY-MM-DD") }),
        id: id || undefined,
        titre: titre.trim(),
        description: description.trim() || undefined,
        unite,
        prix_unitaire: prix,
        paliers,
        quantite,
        minimum: minimum ?? 1,
        froid: soin.includes("froid"),
        vivant: soin.includes("vivant"),
        retrait: remise.includes("retrait"),
        livraison: remise.includes("livraison"),
      }),
    );
    if (ok) fermer();
  };

  return (
    <Modal open={ouvert} title="Vendre un produit" onCancel={fermer} okText="Publier" cancelText="Fermer" okButtonProps={{ disabled: !complet }} confirmLoading={enCours} onOk={() => void publier()} width={560}>
      <div className="grid gap-4">
        <Radio.Group value={source} onChange={(e) => setSource(e.target.value)} className="flex flex-col gap-1">
          <Radio value="lot">Un produit déjà récolté ou en stock</Radio>
          <Radio value="recolte" disabled={campagnes.length === 0}>
            Une récolte à venir
          </Radio>
        </Radio.Group>
        {source === "lot" ? (
          lots.length === 0 ? (
            <Bandeau>Pèse d&apos;abord ta récolte ou ton stock : tu ne peux vendre que ce qui existe.</Bandeau>
          ) : (
            <label className={etiquette}>
              Lot
              <Select
                className="mt-1 w-full"
                value={lotId}
                onChange={(id) => {
                  const l = lots.find((x) => x.lot_id === id);
                  setLotId(id);
                  setUnite(l?.unite);
                  if (l && !titre) setTitre(l.produit);
                }}
                placeholder="Choisis un lot"
                options={lots.map((l) => ({ value: l.lot_id, label: `${l.produit} ${l.code} : reste ${enUnites(l.reste, l.unite)}` }))}
              />
              {lot?.vente_possible_le && <span className="mt-1 block text-[13px] font-normal text-muted">Vente possible à partir du {dateCourte(lot.vente_possible_le)} (délai après traitement).</span>}
            </label>
          )
        ) : (
          <>
            <label className={etiquette}>
              Campagne
              <Select className="mt-1 w-full" value={cycleId} onChange={setCycleId} placeholder="Choisis la campagne" options={campagnes.map((c) => ({ value: c.id, label: c.nom }))} />
            </label>
            <label className={etiquette}>
              Produit
              <Select
                className="mt-1 w-full"
                showSearch
                optionFilterProp="label"
                value={produitId}
                onChange={(id) => {
                  const p = listes?.produits.find((x) => x.id === id);
                  setProduitId(id);
                  if (p) setUnite(p.unite_defaut);
                  if (p && !titre) setTitre(p.nom);
                }}
                placeholder="Choisis un produit"
                options={(listes?.produits ?? []).map((p) => ({ value: p.id, label: p.nom }))}
              />
            </label>
            <label className={etiquette}>
              Récolte prévue le
              <DatePicker className="mt-1 w-full" value={date} onChange={setDate} format="DD/MM/YYYY" disabledDate={(d) => d.endOf("day").valueOf() < Date.now()} />
            </label>
          </>
        )}
        <label className={etiquette}>
          Titre
          <Input className="mt-1" value={titre} onChange={(e) => setTitre(e.target.value)} maxLength={160} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={etiquette}>
            Quantité à vendre
            <InputNumber<number> className="mt-1 !w-full" min={0} value={quantite} onChange={setQuantite} inputMode="decimal" />
          </label>
          <label className={etiquette}>
            Unité
            <Select className="mt-1 w-full" value={unite} onChange={setUnite} placeholder="Unité" options={unites.map((u) => ({ value: u.code, label: u.libelle }))} />
          </label>
          <label className={etiquette}>
            Prix par unité (FCFA)
            <InputNumber<number> className="mt-1 !w-full" min={0} value={prix} onChange={setPrix} inputMode="numeric" />
          </label>
          <label className={etiquette}>
            Commande minimum
            <InputNumber<number> className="mt-1 !w-full" min={0} value={minimum} onChange={setMinimum} inputMode="decimal" />
          </label>
        </div>
        <div className="grid gap-2">
          {paliers.map((p, i) => (
            <div key={i} className="flex items-center gap-2 text-[14px] text-foreground">
              Dès
              <InputNumber<number> className="!w-[96px]" min={0} value={p.a_partir_de || null} aria-label="À partir de cette quantité" onChange={(v) => setPaliers((l) => l.map((x, k) => (k === i ? { ...x, a_partir_de: v ?? 0 } : x)))} />
              à
              <InputNumber<number> className="!w-[110px]" min={0} value={p.prix || null} aria-label="Prix par unité en FCFA" onChange={(v) => setPaliers((l) => l.map((x, k) => (k === i ? { ...x, prix: v ?? 0 } : x)))} />
              FCFA
              <Button type="text" onClick={() => setPaliers((l) => l.filter((_, k) => k !== i))}>
                Retirer
              </Button>
            </div>
          ))}
          {paliers.length < 3 && (
            <Button type="link" className="!px-0 justify-self-start" onClick={() => setPaliers((l) => [...l, { a_partir_de: 0, prix: 0 }])}>
              Ajouter un prix de gros
            </Button>
          )}
        </div>
        <Checkbox.Group value={remise} onChange={(v) => setRemise(v as ("retrait" | "livraison")[])} options={[{ value: "retrait", label: "À retirer chez moi" }, { value: "livraison", label: "Livraison possible" }]} />
        <Checkbox.Group value={soin} onChange={(v) => setSoin(v as ("froid" | "vivant")[])} options={[{ value: "froid", label: "Doit rester au froid" }, { value: "vivant", label: "Animaux vivants" }]} />
        <Input.TextArea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Variété, calibre, emballage" aria-label="Description" maxLength={2000} autoSize={{ minRows: 2, maxRows: 6 }} />
        {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      </div>
    </Modal>
  );
}

/** Peser une récolte, ou déclarer un stock déjà là : c'est ce geste qui crée le lot vendable. */
export function ModalePesee({ entre, ouvert, fermer, client, entrepriseId, campagnes, agir, enCours, erreur }: PropsModale & { entre: (phrase: string) => void }) {
  const { donnees: listes } = useListes(client, ouvert);
  // Gardé tant que la fenêtre est ouverte : renvoyer après une coupure ne crée pas deux lots.
  const [id] = useState(nouvelId);
  // Avec une campagne en cours, la personne dit d'où vient le produit : le bilan de la campagne en dépend.
  const [cycleId, setCycleId] = useState<string | undefined>(campagnes.length > 0 ? undefined : "");
  const [produitId, setProduitId] = useState<string>();
  const [unite, setUnite] = useState<string>();
  const [quantite, setQuantite] = useState<number | null>(null);
  const [surPlace, setSurPlace] = useState(false);

  /** L'endroit s'ajoute au lot ; s'il manque, la pesée reste bonne et la phrase le dit. */
  const origine = async (): Promise<string> => {
    const ici = await positionAppareil();
    if (!ici) return "Ta position n'est pas disponible : l'origine n'est pas constatée.";
    try {
      return direOrigine(await situerLot(client, id, ici));
    } catch (e) {
      return phraseErreur(e);
    }
  };
  return (
    <Modal
      open={ouvert}
      title="Peser une récolte ou un stock"
      onCancel={fermer}
      okText="Entrer en stock"
      cancelText="Fermer"
      okButtonProps={{ disabled: cycleId === undefined || !produitId || !unite || !quantite }}
      confirmLoading={enCours}
      onOk={async () => {
        if (produitId && unite && quantite && (await agir(() => entrerLot(client, { id, entrepriseId, produitId, quantite, unite, cycleId: cycleId || undefined })))) {
          const phrase = `En stock : ${enUnites(quantite, unite)} de ${listes?.produits.find((p) => p.id === produitId)?.nom ?? "produit"}. Tu peux le mettre en vente.`;
          fermer();
          entre(cycleId && surPlace ? `${phrase} ${await origine()}` : phrase);
        }
      }}
    >
      <div className="grid gap-4">
        <label className={etiquette}>
          D&apos;où vient ce produit ?
          <Select className="mt-1 w-full" value={cycleId} onChange={setCycleId} placeholder="Choisis" options={[...campagnes.map((c) => ({ value: c.id, label: c.nom })), { value: "", label: "Stock déjà là" }]} />
        </label>
        <label className={etiquette}>
          Produit
          <Select
            className="mt-1 w-full"
            showSearch
            optionFilterProp="label"
            value={produitId}
            onChange={(v) => {
              setProduitId(v);
              setUnite(listes?.produits.find((p) => p.id === v)?.unite_defaut);
            }}
            placeholder="Choisis un produit"
            options={(listes?.produits ?? []).map((p) => ({ value: p.id, label: p.nom }))}
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className={etiquette}>
            Quantité
            <InputNumber<number> className="mt-1 !w-full" min={0} value={quantite} onChange={setQuantite} inputMode="decimal" />
          </label>
          <label className={etiquette}>
            Unité
            <Select className="mt-1 w-full" value={unite} onChange={setUnite} placeholder="Unité" options={(listes?.unites ?? []).map((u) => ({ value: u.code, label: u.libelle }))} />
          </label>
        </div>
        {cycleId && (
          <Checkbox checked={surPlace} onChange={(e) => setSurPlace(e.target.checked)}>
            Je suis sur la parcelle : noter l&apos;endroit de la récolte
          </Checkbox>
        )}
        {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      </div>
    </Modal>
  );
}
