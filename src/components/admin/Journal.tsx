"use client";

import { useCallback, useEffect, useState } from "react";
import { Alerte, Bouton } from "@/components/ds/Composants";
import { contenu } from "@/lib/site/base/client";
import { Attente, TetePage, Vide } from "./CadreAdmin";
import { base, direErreur, formaterMoment } from "./donnees";
import { Reserve } from "./Reserve";

export interface LigneJournal { id: string; le: string; par: string | null; action: string; objet: string; cible: string; detail: string }
const OBJETS: Record<string, string> = { articles: "le texte", categories: "la catégorie", pages: "la page", reglages: "le réglage", aide: "la question d'aide", medias: "le fichier", equipe: "l'accès de", messages: "le message de", demandes_demo: "la demande de démo de", entreprises: "l'entreprise", comptes: "le compte", drapeaux: "la fonction", parametres: "le réglage" };
const ACTIONS: Record<string, string> = { cree: "a ajouté", modifie: "a modifié", supprime: "a supprimé", statut: "a changé l'état :", credits: "a offert des crédits à", suspend: "a suspendu", retablit: "a rétabli", regle: "a réglé" };
const MOTS: Record<string, string> = { brouillon: "brouillon", publie: "en ligne", archive: "archivé", nouveau: "nouveau", nouvelle: "nouvelle", en_cours: "en cours", traite: "traité", planifiee: "planifiée", tenue: "tenue", annulee: "annulée", ouvert: "ouverte", ferme: "fermée" };
const FILTRES = [{ cle: "", label: "Tout" }, { cle: "contenu", label: "Contenus" }, { cle: "relations", label: "Demandes" }, { cle: "comptes", label: "Comptes" }, { cle: "reglages", label: "Réglages" }];
const GROUPES: Record<string, string[]> = { contenu: ["articles", "categories", "pages", "aide", "medias"], relations: ["messages", "demandes_demo"], comptes: ["comptes", "entreprises", "equipe"], reglages: ["reglages", "drapeaux", "parametres"] };

export function direLigne(l: LigneJournal, noms: Record<string, string>) {
  const detail = l.action === "statut" || l.action === "regle" ? l.detail.split(" -> ").map((x) => MOTS[x] ?? x).join(" puis ") : l.detail;
  return { qui: (l.par && noms[l.par]) || "Le système", quoi: `${ACTIONS[l.action] ?? l.action} ${OBJETS[l.objet] ?? l.objet} « ${l.cible} »`, detail };
}
/** Deux journaux, une seule liste : les contenus (base du site) et les comptes (Supabase, écrits par ses propres fonctions). */
export async function lireJournal(combien: number, objets?: string[]): Promise<{ data: LigneJournal[]; error: null } | { data: null; error: { code?: string; message: string } }> {
  let a = contenu("journal").select("*").order("le", { ascending: false }).limit(combien);
  let b = base().from("journal").select("*").order("le", { ascending: false }).limit(combien);
  if (objets) { a = a.in("objet", objets); b = b.in("objet", objets); }
  const [c, s] = await Promise.all([a, b]);
  if (c.error) return { data: null, error: c.error };
  if (s.error) return { data: null, error: s.error };
  const data = [...c.data.map((l) => ({ ...l, id: `site-${l.id}` })), ...s.data.map((l) => ({ ...l, id: `comptes-${l.id}` }))];
  return { data: data.sort((x, y) => Date.parse(y.le) - Date.parse(x.le)).slice(0, combien), error: null };
}
export async function lireNoms(): Promise<Record<string, string>> {
  const { data } = await base().from("equipe").select("user_id,nom");
  return Object.fromEntries((data ?? []).map((m) => [m.user_id, m.nom]));
}

export function Journal() { return <Reserve><Liste /></Reserve>; }
function Liste() {
  const [r, setR] = useState<LigneJournal[] | null>(null);
  const [noms, setNoms] = useState<Record<string, string>>({});
  const [filtre, setFiltre] = useState("");
  const [combien, setCombien] = useState(50);
  const [erreur, setErreur] = useState("");
  const charger = useCallback(async () => {
    const [{ data, error }, n] = await Promise.all([lireJournal(combien, filtre ? GROUPES[filtre] : undefined), lireNoms()]);
    if (error) return setErreur(direErreur(error));
    setErreur(""); setNoms(n); setR(data);
  }, [filtre, combien]);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);
  return (
    <>
      <TetePage titre="Journal" texte="Qui a fait quoi dans l'administration. Personne ne peut effacer une ligne." />
      <div className="ad-choix" role="group" aria-label="Filtre">{FILTRES.map((f) => <button key={f.cle} type="button" aria-pressed={filtre === f.cle} onClick={() => { setFiltre(f.cle); setCombien(50); }}>{f.label}</button>)}</div>
      {erreur ? <Alerte variant="error" title="Le journal ne s'affiche pas" action={<Bouton size="sm" variant="outline" onClick={charger}>Réessayer</Bouton>}>{erreur}</Alerte> : null}
      {!r && !erreur ? <Attente /> : null}
      {r && !r.length ? <Vide titre="Rien pour l'instant" texte="Chaque changement fait ici laissera une ligne." /> : null}
      <ul className="ad-lignes">{r?.map((l) => { const d = direLigne(l, noms); return <li key={l.id}><span><b>{d.qui}</b><small>{d.quoi}{d.detail ? ` (${d.detail})` : ""}</small></span><time className="ad-nb ad-aide" dateTime={l.le}>{formaterMoment(l.le)}</time></li>; })}</ul>
      {r && r.length >= combien ? <div><Bouton variant="outline" onClick={() => setCombien((n) => n + 50)}>Voir la suite</Bouton></div> : null}
    </>
  );
}
