"use client";

import { useState } from "react";
import { App, Button, InputNumber } from "antd";
import { useDemo } from "@/components/app/DemoContext";

/** Le montant d'un compte avant toute saisie : les dépenses et recettes du journal s'y ajoutent. */
export function SoldeDepart({ compteId, libelle }: { compteId: string; libelle: string }) {
  const { ecriture } = useDemo();
  const { message } = App.useApp();
  const [ouvert, setOuvert] = useState(false);
  const [montant, setMontant] = useState<number | null>(null);
  const [enCours, setEnCours] = useState(false);

  if (!ecriture) return null;

  const enregistrer = async () => {
    if (montant === null) return;
    setEnCours(true);
    try {
      await ecriture.definirSoldeDepart(compteId, montant);
      setOuvert(false);
      setMontant(null);
    } catch (e) {
      console.error("Solde de départ :", e);
      message.error("Le solde n'a pas pu être enregistré. Vérifie ta connexion puis réessaie.");
    } finally {
      setEnCours(false);
    }
  };

  if (!ouvert) {
    return (
      <Button type="link" size="small" className="self-start p-0" onClick={() => setOuvert(true)}>
        Saisir le solde de départ
      </Button>
    );
  }
  return (
    <form
      className="flex flex-wrap items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        void enregistrer();
      }}
    >
      <InputNumber<number>
        autoFocus
        min={0}
        precision={0}
        value={montant}
        onChange={setMontant}
        suffix="FCFA"
        aria-label={`Solde de départ, ${libelle}`}
        style={{ width: "100%" }}
      />
      <Button type="primary" htmlType="submit" loading={enCours} disabled={montant === null}>
        Enregistrer
      </Button>
      <Button onClick={() => setOuvert(false)}>Annuler</Button>
    </form>
  );
}
