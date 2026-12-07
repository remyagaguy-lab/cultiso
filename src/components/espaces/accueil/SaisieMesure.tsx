"use client";

import React, { createContext, useContext, useState } from "react";
import { Button, Input, Modal } from "antd";
import type { Mesure } from "@/lib/demo/metriques";
import { ajouterMesure } from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";
import { useModifierEtat } from "@/lib/local/hooks";

/** La personne qui regarde l'Accueil : c'est elle qui signe la saisie. */
export const MembreCourant = createContext<string>("m-akouvi");

/** Bouton « Saisir » d'une mesure qui attend un chiffre (pesée, aliment donné, récolte pesée) : un champ, un bouton. */
export function BoutonSaisie({ mesure }: { mesure: Mesure }) {
  const cible = mesure.saisie;
  const membreId = useContext(MembreCourant);
  const modifier = useModifierEtat();
  const [ouvert, setOuvert] = useState(false);
  const [texte, setTexte] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  if (!cible) return null;

  const valider = () => {
    const n = Number(texte.replace(",", ".").replace(/\s/g, ""));
    if (!Number.isFinite(n) || n <= 0) {
      setErreur("Écris un nombre plus grand que zéro, par exemple 1,8.");
      return;
    }
    const ok = modifier((e) => ajouterMesure(e, { id: nouvelId("me"), cycleId: cible.cycleId, type: cible.type, valeur: n, jour: 0, membreId, creeLe: new Date().toISOString() }));
    if (!ok) {
      setErreur("Ton appareil est plein : la saisie n'a pas été gardée.");
      return;
    }
    setTexte("");
    setErreur(null);
    setOuvert(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOuvert(true)}
        className="cul-focus relative z-10 inline-flex items-center justify-center min-h-7 h-7 px-2.5 rounded-[8px] border border-[var(--ork-use-border-input)] bg-transparent text-[12px] font-semibold text-t-brand cursor-pointer hover:bg-sunken"
      >
        Saisir
        <span className="sr-only"> : {mesure.libelle}</span>
      </button>
      <Modal open={ouvert} title={mesure.libelle} onCancel={() => setOuvert(false)} footer={null} destroyOnHidden centered>
        <div className="space-y-3">
          <label className="block text-[14px] leading-5 font-semibold text-foreground">
            {cible.invite}
            <Input value={texte} onChange={(ev) => setTexte(ev.target.value)} inputMode="decimal" suffix={cible.unite} className="mt-1" autoComplete="off" onPressEnter={valider} />
          </label>
          {erreur && (
            <p role="alert" className="m-0 text-[14px] leading-5 font-semibold" style={{ color: "var(--cul-feu-rouge-fg)" }}>
              {erreur}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-2">
            <Button onClick={() => setOuvert(false)}>
              Annuler
            </Button>
            <Button type="primary" onClick={valider}>
              Enregistrer
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
