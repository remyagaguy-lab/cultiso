"use client";

import { useCallback, useEffect, useState } from "react";
import { Alerte, Badge, Bouton } from "@/components/ds/Composants";
import type { Database } from "@/types/supabase";
import { Attente, TetePage, Vide } from "./CadreAdmin";
import { base, direErreur, formaterMoment } from "./donnees";
import { Reserve } from "./Reserve";

type Ligne = Database["site"]["Functions"]["admin_expertises"]["Returns"][number];
const STATUTS: Record<string, { label: string; ton: "or" | "info" | "vert" | "neutre" }> = {
  envoyee: { label: "Attend un expert", ton: "or" }, acceptee: { label: "Acceptée", ton: "info" }, en_cours: { label: "En cours", ton: "info" }, repondue: { label: "Répondue", ton: "vert" },
  cloturee: { label: "Terminée", ton: "neutre" }, refusee: { label: "Refusée", ton: "neutre" }, annulee: { label: "Annulée", ton: "neutre" },
};
const OUVERTS = ["envoyee", "acceptee", "en_cours"];
const jours = (iso: string) => Math.floor((Date.now() - Date.parse(iso)) / 86400000);

export function Expertises() { return <Reserve><Liste /></Reserve>; }
function Liste() {
  const [r, setR] = useState<Ligne[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [toutes, setToutes] = useState(false);
  const charger = useCallback(async () => {
    const { data, error } = await base().rpc("admin_expertises");
    if (error) return setErreur(direErreur(error));
    setErreur(""); setR(data);
  }, []);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);
  const vues = (r ?? []).filter((x) => toutes || OUVERTS.includes(x.statut));
  return (
    <>
      <TetePage titre="Avis d'experts" texte="Où en est chaque demande. La question et la réponse restent entre l'exploitant et son expert." />
      <div className="ad-choix" role="group" aria-label="Filtre"><button type="button" aria-pressed={!toutes} onClick={() => setToutes(false)}>À suivre</button><button type="button" aria-pressed={toutes} onClick={() => setToutes(true)}>Toutes</button></div>
      {erreur ? <Alerte variant="error" title="La liste ne s'affiche pas" action={<Bouton size="sm" variant="outline" onClick={charger}>Réessayer</Bouton>}>{erreur}</Alerte> : null}
      {!r && !erreur ? <Attente lignes={3} /> : null}
      {r && !vues.length ? <Vide titre="Rien à suivre" texte="Les demandes envoyées aux experts depuis l'application paraîtront ici." /> : null}
      {vues.length ? (
        <table className="ad-table">
          <thead><tr><th scope="col">Demande</th><th scope="col">Expert</th><th scope="col">Envoyée</th><th scope="col">Suivi</th></tr></thead>
          <tbody>{vues.map((x) => {
            const s = STATUTS[x.statut] ?? { label: x.statut, ton: "neutre" as const };
            const attente = x.envoyee_le && OUVERTS.includes(x.statut) ? jours(x.envoyee_le) : 0;
            return <tr key={x.id}><th scope="row"><b>{x.objet}</b><small>{x.entreprise}</small></th><td data-label="Expert">{x.conseiller ?? "Pas encore choisi"}</td><td data-label="Envoyée">{x.envoyee_le ? formaterMoment(x.envoyee_le) : "Non"}{attente >= 3 ? <small>Attend depuis {attente} jours</small> : null}</td><td data-label="Suivi"><Badge tone={s.ton}>{s.label}</Badge></td></tr>;
          })}</tbody>
        </table>
      ) : null}
    </>
  );
}
