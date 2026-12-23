"use client";

import { useCallback, useEffect, useState } from "react";
import { Alerte, Bouton } from "@/components/ds/Composants";
import { SUJETS_CONTACT } from "@/lib/site/types";
import { contenu } from "@/lib/site/base/client";
import { Attente, TetePage, useAdmin, Vide } from "./CadreAdmin";
import { baseCompte, direErreur, formaterMoment } from "./donnees";

/** Une seule liste pour les demandes de démo et les messages de contact : même travail, mêmes gestes. */
interface Recu { id: string; nom: string; contact: string; sujet: string; message: string; statut: string; note_interne: string; cree_le: string }
type Sorte = "demandes" | "messages";
const SORTES: Record<Sorte, { titre: string; texte: string; vide: string; statuts: { cle: string; label: string }[] }> = {
  demandes: { titre: "Demandes de démo", texte: "Reçues par la page « Demander une démo ». Rien n'est envoyé tout seul : c'est toi qui rappelles.", vide: "Les demandes faites sur le site arriveront ici.", statuts: [{ cle: "nouvelle", label: "Nouvelles" }, { cle: "planifiee", label: "Planifiées" }, { cle: "tenue", label: "Tenues" }, { cle: "annulee", label: "Annulées" }] },
  messages: { titre: "Messages", texte: "Reçus par la page Contact.", vide: "Les messages écrits sur la page Contact arriveront ici.", statuts: [{ cle: "nouveau", label: "Nouveaux" }, { cle: "en_cours", label: "En cours" }, { cle: "traite", label: "Traités" }] },
};
const PAS = 50;

/** Un numéro ouvre WhatsApp, une adresse ouvre la messagerie. */
export function lienContact(contact: string): string | null {
  const c = contact.trim();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c)) return `mailto:${c}`;
  const chiffres = c.replace(/[^\d+]/g, "").replace(/^00/, "+");
  if (/^\+\d{8,15}$/.test(chiffres)) return `https://wa.me/${chiffres.slice(1)}`;
  if (/^228\d{8}$/.test(chiffres)) return `https://wa.me/${chiffres}`;
  return /^\d{8}$/.test(chiffres) ? `https://wa.me/228${chiffres}` : null;
}

async function lire(sorte: Sorte, statut: string, combien: number): Promise<{ lignes: Recu[]; total: number } | { erreur: string }> {
  if (sorte === "demandes") {
    let q = baseCompte().from("demandes_demo").select("id,nom,contact,entreprise,message,statut,note_interne,cree_le", { count: "exact" }).order("cree_le", { ascending: false }).range(0, combien - 1);
    if (statut) q = q.eq("statut", statut);
    const { data, error, count } = await q;
    return error ? { erreur: direErreur(error) } : { total: count ?? 0, lignes: data.map((d) => ({ ...d, sujet: d.entreprise ?? "", message: d.message ?? "" })) };
  }
  let q = contenu("messages").select("id,nom,contact,sujet,message,statut,note_interne,cree_le", { count: "exact" }).order("cree_le", { ascending: false }).range(0, combien - 1);
  if (statut) q = q.eq("statut", statut);
  const { data, error, count } = await q;
  return error ? { erreur: direErreur(error) } : { total: count ?? 0, lignes: data.map((d) => ({ ...d, sujet: SUJETS_CONTACT.find((s) => s.cle === d.sujet)?.label ?? d.sujet })) };
}

export function Receptions({ sorte }: { sorte: Sorte }) {
  const s = SORTES[sorte];
  const { annoncer } = useAdmin();
  const [statut, setStatut] = useState(s.statuts[0].cle);
  const [combien, setCombien] = useState(PAS);
  const [r, setR] = useState<{ lignes: Recu[]; total: number } | null>(null);
  const [erreur, setErreur] = useState("");

  const charger = useCallback(async () => {
    const x = await lire(sorte, statut, combien);
    if ("erreur" in x) return setErreur(x.erreur);
    setErreur("");
    setR(x);
  }, [sorte, statut, combien]);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);

  async function suivre(id: string, champs: { statut?: string; note_interne?: string }) {
    const { data, error } = sorte === "demandes"
      ? await baseCompte().from("demandes_demo").update(champs).eq("id", id).select("id")
      : await contenu("messages").update(champs).eq("id", id).select("id");
    if (error || !data.length) return annoncer(error ? direErreur(error) : "Le changement n'a pas été enregistré.", "error");
    annoncer(champs.statut ? "Suivi mis à jour." : "Note enregistrée.");
    void charger();
  }

  return (
    <>
      <TetePage titre={s.titre} texte={s.texte} />
      <div className="ad-choix" role="group" aria-label="Suivi">{[...s.statuts, { cle: "", label: "Toutes" }].map((x) => <button key={x.cle} type="button" aria-pressed={statut === x.cle} onClick={() => { setR(null); setStatut(x.cle); setCombien(PAS); }}>{x.cle === "" && sorte === "messages" ? "Tous" : x.label}</button>)}</div>
      {erreur ? <Alerte variant="error" title="La liste ne s'affiche pas" action={<Bouton size="sm" variant="outline" onClick={charger}>Réessayer</Bouton>}>{erreur}</Alerte> : null}
      {!r && !erreur ? <Attente lignes={3} /> : null}
      {r && !r.lignes.length ? <Vide titre={statut === s.statuts[0].cle ? "Rien à traiter" : "Rien ici"} texte={s.vide} /> : null}
      <ul className="ad-recus">{r?.lignes.map((x) => {
        const lien = lienContact(x.contact);
        return (
          <li key={x.id}>
            <div className="ad-recu-tete"><h2>{x.nom}</h2>{x.sujet ? <span>{x.sujet}</span> : null}<time dateTime={x.cree_le}>{formaterMoment(x.cree_le)}</time></div>
            {x.message ? <p className="ad-recu-texte">{x.message}</p> : null}
            <p>{lien ? <a href={lien} target="_blank" rel="noopener noreferrer">{x.contact}</a> : <b>{x.contact}</b>}</p>
            <form className="ad-recu-suivi" onSubmit={(e) => { e.preventDefault(); void suivre(x.id, { note_interne: String(new FormData(e.currentTarget).get("note") ?? "").trim() }); }}>
              <label className="ad-liste">Suivi<select value={x.statut} onChange={(e) => void suivre(x.id, { statut: e.target.value })}>{s.statuts.map((o) => <option key={o.cle} value={o.cle}>{o.label.replace(/s$/, "").replace(/x$/, "")}</option>)}</select></label>
              <label className="ad-liste ad-note">Note pour l&apos;équipe<input name="note" defaultValue={x.note_interne} maxLength={2000} placeholder="Rappel prévu mardi" /></label>
              <Bouton size="sm" variant="outline" type="submit">Garder la note</Bouton>
            </form>
          </li>
        );
      })}</ul>
      {r && r.total > r.lignes.length ? <Bouton variant="outline" onClick={() => setCombien((n) => n + PAS)}>Voir la suite</Bouton> : null}
    </>
  );
}
