"use client";

import { useCallback, useDeferredValue, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MagnifierIcon } from "@solar-icons/react/linear";
import { Alerte, Badge, Bouton, ChampTexte } from "@/components/ds/Composants";
import type { Database } from "@/types/supabase";
import { Attente, TetePage, useAdmin, Vide } from "./CadreAdmin";
import { STATUTS_ENTREPRISE } from "./Comptes";
import { base, direErreur, formaterMoment } from "./donnees";
import { Pagination, Reserve } from "./Reserve";

type Ligne = Database["site"]["Functions"]["admin_entreprises"]["Returns"][number];
const FILTRES = [{ cle: "toutes", label: "Toutes" }, { cle: "active", label: "Actives" }, { cle: "en_projet", label: "En projet" }, { cle: "demo", label: "Démo" }, { cle: "archivee", label: "Archivées" }];
const TAILLE = 25;

export function Entreprises({ recherche = "" }: { recherche?: string }) { return <Reserve><Liste recherche={recherche} /></Reserve>; }

function Liste({ recherche }: { recherche: string }) {
  const { annoncer } = useAdmin();
  const [mot, setMot] = useState(recherche);
  const cherche = useDeferredValue(mot);
  const [statut, setStatut] = useState("toutes");
  const [page, setPage] = useState(0);
  const [r, setR] = useState<Ligne[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [cible, setCible] = useState<Ligne | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const boite = useRef<HTMLDialogElement>(null);
  const tour = useRef(0);
  useEffect(() => { if (cible) boite.current?.showModal(); else boite.current?.close(); }, [cible]);
  const charger = useCallback(async () => {
    const n = ++tour.current;
    const { data, error } = await base().rpc("admin_entreprises", { p_recherche: cherche, p_statut: statut, p_limite: TAILLE, p_decalage: page * TAILLE });
    if (n !== tour.current) return;
    if (error) return setErreur(direErreur(error));
    setErreur(""); setR(data);
  }, [cherche, statut, page]);
  useEffect(() => { const t = setTimeout(charger, 250); return () => clearTimeout(t); }, [charger]);

  async function offrir(d: FormData) {
    if (!cible) return;
    setEnvoi(true);
    const { data, error } = await base().rpc("admin_crediter", { p_entreprise: cible.id, p_montant: Number(d.get("montant")), p_raison: String(d.get("raison")) });
    setEnvoi(false);
    if (error) return annoncer(direErreur(error), "error");
    annoncer(`C'est fait. ${cible.nom} a maintenant ${data.toLocaleString("fr-FR")} crédits.`); setCible(null); void charger();
  }
  return (
    <>
      <TetePage titre="Entreprises" texte="Les exploitations et leurs crédits. Aucun montant de dépense, de vente ou de marge n'est visible ici." />
      <div className="ad-filtres">
        <div className="ad-choix" role="group" aria-label="Statut">{FILTRES.map((f) => <button key={f.cle} type="button" aria-pressed={statut === f.cle} onClick={() => { setStatut(f.cle); setPage(0); }}>{f.label}</button>)}</div>
        <label className="ad-cherche"><MagnifierIcon aria-hidden="true" /><span className="sr-only">Chercher une entreprise</span><input type="search" placeholder="Entreprise ou propriétaire" value={mot} onChange={(e) => { setMot(e.target.value); setPage(0); }} /></label>
      </div>
      {erreur ? <Alerte variant="error" title="La liste ne s'affiche pas" action={<Bouton size="sm" variant="outline" onClick={charger}>Réessayer</Bouton>}>{erreur}</Alerte> : null}
      {!r && !erreur ? <Attente /> : null}
      {r && !r.length ? <Vide titre="Aucune entreprise ne correspond" texte="Change de filtre ou cherche un autre nom." /> : null}
      {r?.length ? <>
        <table className="ad-table">
          <thead><tr><th scope="col">Entreprise</th><th scope="col">Statut</th><th scope="col">Usage</th><th scope="col">Crédits</th><th scope="col"><span className="sr-only">Action</span></th></tr></thead>
          <tbody>{r.map((e) => (
            <tr key={e.id}>
              <th scope="row"><b>{e.nom}</b><small>{e.proprietaire ? <Link href={`/admin/comptes?q=${encodeURIComponent(e.proprietaire)}`}>{e.proprietaire}</Link> : "Sans propriétaire"}, depuis le {formaterMoment(e.cree_le)}</small></th>
              <td data-label="Statut"><Badge tone={e.statut === "active" ? "vert" : "neutre"}>{STATUTS_ENTREPRISE[e.statut] ?? e.statut}</Badge></td>
              <td data-label="Usage"><span>{e.membres} membre{e.membres > 1 ? "s" : ""}, {e.activites} activité{e.activites > 1 ? "s" : ""}<small>{e.projets} projet{e.projets > 1 ? "s" : ""}{e.abonnement ? `, formule ${e.abonnement}` : ""}</small></span></td>
              <td data-label="Crédits">{e.credits.toLocaleString("fr-FR")}</td>
              <td data-label=""><Bouton size="sm" variant="outline" onClick={() => setCible(e)}>Offrir des crédits</Bouton></td>
            </tr>
          ))}</tbody>
        </table>
        <Pagination page={page} taille={TAILLE} total={r[0].total} aller={setPage} />
      </> : null}
      <dialog ref={boite} className="ad-boite" aria-labelledby="ad-credits" onClose={() => setCible(null)}>
        {cible ? <form key={cible.id} className="ad-bloc" onSubmit={(e) => { e.preventDefault(); void offrir(new FormData(e.currentTarget)); }}>
          <h2 id="ad-credits">Offrir des crédits à {cible.nom}</h2>
          <p className="ad-aide">Solde actuel : {cible.credits.toLocaleString("fr-FR")}. Un crédit offert ne se reprend pas depuis cette page. Le geste reste écrit dans le journal.</p>
          <ChampTexte id="c-montant" name="montant" type="number" label="Nombre de crédits" min={1} max={1000000} required />
          <ChampTexte id="c-raison" name="raison" label="Raison" placeholder="Panne du 12 janvier" minLength={3} maxLength={150} required />
          <div className="ad-rang ad-fin"><Bouton variant="outline" onClick={() => setCible(null)}>Annuler</Bouton><Bouton type="submit" loading={envoi}>Offrir les crédits</Bouton></div>
        </form> : null}
      </dialog>
    </>
  );
}
