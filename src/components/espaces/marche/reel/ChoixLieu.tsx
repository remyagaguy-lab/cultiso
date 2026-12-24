"use client";

import React, { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { Button, Input, Select } from "antd";
import { Bandeau } from "@/components/espaces/Structure";
import { enregistrerLieu, lireLieux } from "@/domaines/marche/commerce";
import { positionAppareil, useLecture, type CompteMarche } from "./outils";

const CarteTerrain = dynamic(() => import("@/components/terrain/CarteTerrain").then((m) => m.CarteTerrain), { ssr: false });
const RIEN = () => undefined;

/**
 * Choisir un lieu enregistré, ou en créer un : un point (position du téléphone ou doigt sur la carte),
 * puis un repère dit comme on le dirait au livreur. L'adresse écrite n'est jamais exigée.
 */
export function ChoixLieu({
  compte,
  nature,
  valeur,
  onChange,
  libelle,
}: {
  compte: CompteMarche;
  nature: "adresse" | "retrait";
  valeur: string | null;
  onChange: (id: string | null) => void;
  libelle: string;
}) {
  const { client, userId, entrepriseId } = compte;
  const { donnees: lieux, erreur, enCours, agir } = useLecture(
    useCallback(() => (userId ? lireLieux(client, { userId, entrepriseId }) : Promise.resolve([])), [client, userId, entrepriseId]),
  );
  const [nouveau, setNouveau] = useState(false);
  const [point, setPoint] = useState<{ lat: number; lng: number; precision?: number } | null>(null);
  const [carte, setCarte] = useState(false);
  const [refus, setRefus] = useState<string | null>(null);
  const [f, setF] = useState({ nom: "", ville: "", quartier: "", repere: "" });
  const champ = (cle: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF((v) => ({ ...v, [cle]: e.target.value }));

  const situer = async () => {
    setRefus(null);
    const p = await positionAppareil();
    if (p) setPoint(p);
    else {
      setRefus("Ta position n'est pas disponible. Pose le point sur la carte.");
      setCarte(true);
    }
  };
  const enregistrer = async () => {
    if (!point) return;
    let id = "";
    const ok = await agir(async () => {
      id = await enregistrerLieu(client, { ...f, ...point, nature, entrepriseId });
    });
    if (ok) {
      onChange(id);
      setNouveau(false);
      setPoint(null);
      setCarte(false);
      setF({ nom: "", ville: "", quartier: "", repere: "" });
    }
  };

  return (
    <div className="grid gap-2">
      <label className="block text-[14px] font-semibold text-foreground">
        {libelle}
        <Select
          className="mt-1 w-full"
          value={valeur ?? undefined}
          onChange={(v) => onChange(v ?? null)}
          allowClear
          placeholder={lieux?.length ? "Choisis un lieu" : "Aucun lieu enregistré"}
          options={(lieux ?? []).map((l) => ({ value: l.id, label: [l.nom, l.quartier, l.ville].filter(Boolean).join(", ") }))}
        />
      </label>
      {!nouveau ? (
        <Button type="link" className="!px-0 justify-self-start" onClick={() => setNouveau(true)}>
          Ajouter un lieu
        </Button>
      ) : (
        <div className="grid gap-2 border-t border-border pt-3">
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => void situer()}>Je suis sur place</Button>
            <Button onClick={() => setCarte((c) => !c)}>{carte ? "Fermer la carte" : "Poser sur la carte"}</Button>
          </div>
          {carte && (
            <div className="h-[320px]">
              <CarteTerrain parcelles={[]} selection={null} onSelection={RIEN} mode="pointer" onBrouillon={RIEN} onPoint={(lng, lat) => setPoint({ lat, lng })} superposition={null} proposition={null} repere={point} zoomPourPointer={14} />
            </div>
          )}
          <p className="m-0 text-[13px] leading-5 text-muted" aria-live="polite">
            {point ? `Point posé : ${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}${point.precision ? ` (à ${point.precision} m près)` : ""}` : carte ? "Touche la carte pour t'approcher, puis touche l'endroit exact." : "Aucun point posé."}
          </p>
          {refus && <Bandeau ton="orange">{refus}</Bandeau>}
          <Input value={f.nom} onChange={champ("nom")} placeholder="Nom du lieu (Maison, Cuisine, Dépôt)" aria-label="Nom du lieu" maxLength={120} />
          <div className="grid grid-cols-2 gap-2">
            <Input value={f.ville} onChange={champ("ville")} placeholder="Ville ou village" aria-label="Ville ou village" maxLength={120} />
            <Input value={f.quartier} onChange={champ("quartier")} placeholder="Quartier" aria-label="Quartier" maxLength={120} />
          </div>
          <Input value={f.repere} onChange={champ("repere")} placeholder="Repère : portail bleu, après la pharmacie" aria-label="Repère" maxLength={300} />
          {/* Avant d'accepter une course, le livreur ne voit que la ville et le quartier. */}
          <div className="flex gap-2">
            <Button type="primary" disabled={!point || !f.nom.trim() || !f.ville.trim()} loading={enCours} onClick={() => void enregistrer()}>
              Enregistrer ce lieu
            </Button>
            <Button onClick={() => setNouveau(false)}>Annuler</Button>
          </div>
        </div>
      )}
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
    </div>
  );
}
