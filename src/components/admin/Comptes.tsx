"use client";

import { useCallback, useDeferredValue, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { MagnifierIcon } from "@solar-icons/react/linear";
import { Alerte, Badge, Bouton } from "@/components/ds/Composants";
import type { Database } from "@/types/supabase";
import { Attente, TetePage, useAdmin, Vide } from "./CadreAdmin";
import { base, direErreur, formaterMoment } from "./donnees";
import { Pagination, Reserve } from "./Reserve";

type Ligne = Database["site"]["Functions"]["admin_comptes"]["Returns"][number];
interface Fiche {
  id: string; email: string | null; nom: string | null; pays: string | null; region: string | null; ville: string | null; intentions: string[]; cree_le: string; vu_le: string | null; configuration_le: string | null; suspendu: boolean; equipe: string | null;
  entreprises: { id: string; nom: string; statut: string; role: string; membres: number; activites: number; projets: number; credits: number; abonnement: { formule: string; statut: string } | null }[];
}
const FILTRES = [{ cle: "tous", label: "Tous" }, { cle: "nouveaux", label: "Nouveaux (7 jours)" }, { cle: "sans_entreprise", label: "Sans entreprise" }, { cle: "conseillers", label: "Conseillers" }, { cle: "suspendus", label: "Suspendus" }];
export const STATUTS_ENTREPRISE: Record<string, string> = { en_projet: "En projet", active: "Active", demo: "Démo", archivee: "Archivée" };
const ROLES: Record<string, string> = { proprietaire: "propriétaire", gerant: "gérant", conseiller: "conseiller" };
const TAILLE = 25;

export function Comptes({ recherche = "" }: { recherche?: string }) { return <Reserve><ListeComptes recherche={recherche} /></Reserve>; }

function ListeComptes({ recherche }: { recherche: string }) {
  const { userId, annoncer, confirmer } = useAdmin();
  const [mot, setMot] = useState(recherche);
  const cherche = useDeferredValue(mot);
  const [filtre, setFiltre] = useState("tous");
  const [page, setPage] = useState(0);
  const [r, setR] = useState<Ligne[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [fiche, setFiche] = useState<Fiche | null>(null);
  const boite = useRef<HTMLDialogElement>(null);
  const tour = useRef(0);
  useEffect(() => { if (fiche) boite.current?.showModal(); else boite.current?.close(); }, [fiche]);

  const charger = useCallback(async () => {
    const n = ++tour.current; // une réponse lente ne remplace jamais une plus récente
    const { data, error } = await base().rpc("admin_comptes", { p_recherche: cherche, p_filtre: filtre, p_limite: TAILLE, p_decalage: page * TAILLE });
    if (n !== tour.current) return;
    if (error) return setErreur(direErreur(error));
    setErreur(""); setR(data);
  }, [cherche, filtre, page]);
  useEffect(() => { const t = setTimeout(charger, 250); return () => clearTimeout(t); }, [charger]);

  async function ouvrir(id: string) {
    const { data, error } = await base().rpc("admin_compte", { p_id: id });
    if (error || !data) return annoncer(error ? direErreur(error) : "Compte introuvable.", "error");
    setFiche(data as unknown as Fiche);
  }
  async function suspendre(f: Fiche) {
    setFiche(null);
    const qui = f.nom || f.email || "ce compte";
    if (!(await confirmer(f.suspendu
      ? { titre: `Rétablir ${qui} ?`, texte: "La personne pourra de nouveau se connecter.", bouton: "Rétablir" }
      : { titre: `Suspendre ${qui} ?`, texte: "La personne ne pourra plus se connecter. Si elle est déjà connectée, l'accès se ferme au plus tard dans l'heure. Ses données restent intactes.", bouton: "Suspendre", danger: true }))) return;
    const { error } = await base().rpc("admin_suspendre", { p_id: f.id, p_suspendre: !f.suspendu });
    if (error) return annoncer(direErreur(error), "error");
    annoncer(f.suspendu ? "Compte rétabli." : "Compte suspendu."); void charger();
  }
  return (
    <>
      <TetePage titre="Comptes" texte="Qui est inscrit, depuis quand, et avec quelle entreprise. Les dépenses, les ventes et les échanges avec Cultisia ne sont jamais visibles ici." />
      <div className="ad-filtres">
        <div className="ad-choix" role="group" aria-label="Filtre">{FILTRES.map((f) => <button key={f.cle} type="button" aria-pressed={filtre === f.cle} onClick={() => { setFiltre(f.cle); setPage(0); }}>{f.label}</button>)}</div>
        <label className="ad-cherche"><MagnifierIcon aria-hidden="true" /><span className="sr-only">Chercher un compte</span><input type="search" placeholder="Nom ou adresse" value={mot} onChange={(e) => { setMot(e.target.value); setPage(0); }} /></label>
      </div>
      {erreur ? <Alerte variant="error" title="La liste ne s'affiche pas" action={<Bouton size="sm" variant="outline" onClick={charger}>Réessayer</Bouton>}>{erreur}</Alerte> : null}
      {!r && !erreur ? <Attente /> : null}
      {r && !r.length ? <Vide titre="Aucun compte ne correspond" texte="Change de filtre ou cherche un autre nom." /> : null}
      {r?.length ? <>
        <table className="ad-table">
          <thead><tr><th scope="col">Personne</th><th scope="col">Lieu</th><th scope="col">Inscription</th><th scope="col">Dernière visite</th><th scope="col">Entreprises</th></tr></thead>
          <tbody>{r.map((c) => (
            <tr key={c.id}>
              <th scope="row"><button type="button" className="ad-ouvrir" onClick={() => ouvrir(c.id)}>{c.nom || c.email || "Sans nom"}</button><small>{c.nom ? c.email : "Profil non rempli"}</small></th>
              <td data-label="Lieu">{[c.region, c.pays].filter(Boolean).join(", ") || "Non précisé"}</td>
              <td data-label="Inscription">{formaterMoment(c.cree_le)}</td>
              <td data-label="Dernière visite">{c.suspendu ? <Badge tone="erreur">Suspendu</Badge> : c.vu_le ? formaterMoment(c.vu_le) : "Jamais"}</td>
              <td data-label="Entreprises">{c.entreprises}{c.conseiller ? ", conseiller" : ""}</td>
            </tr>
          ))}</tbody>
        </table>
        <Pagination page={page} taille={TAILLE} total={r[0].total} aller={setPage} />
      </> : null}
      <dialog ref={boite} className="ad-boite ad-boite-large" aria-labelledby="ad-compte" onClose={() => setFiche(null)}>
        {fiche ? <>
          <h2 id="ad-compte">{fiche.nom || "Sans nom"}</h2>
          <dl className="ad-fiche">
            <dt>Adresse</dt><dd>{fiche.email ?? "Aucune"}</dd>
            <dt>Lieu</dt><dd>{[fiche.ville, fiche.region, fiche.pays].filter(Boolean).join(", ") || "Non précisé"}</dd>
            <dt>Inscription</dt><dd>{formaterMoment(fiche.cree_le)}</dd>
            <dt>Dernière visite</dt><dd>{fiche.vu_le ? formaterMoment(fiche.vu_le) : "Jamais"}</dd>
            <dt>Premiers réglages</dt><dd>{fiche.configuration_le ? "Terminés" : "Pas terminés"}</dd>
            {fiche.equipe ? <><dt>Équipe du site</dt><dd>{fiche.equipe === "super_admin" ? "Super admin" : fiche.equipe === "admin" ? "Admin" : "Rédaction"}</dd></> : null}
          </dl>
          <h3>Entreprises</h3>
          {fiche.entreprises.length ? <ul className="ad-lignes">{fiche.entreprises.map((e) => <li key={e.id}><span><b>{e.nom}</b><small>{ROLES[e.role] ?? e.role}. {e.membres} membre{e.membres > 1 ? "s" : ""}, {e.activites} activité{e.activites > 1 ? "s" : ""}, {e.projets} projet{e.projets > 1 ? "s" : ""}, {e.credits.toLocaleString("fr-FR")} crédits</small></span><Badge tone={e.statut === "active" ? "vert" : "neutre"}>{STATUTS_ENTREPRISE[e.statut] ?? e.statut}</Badge><Link href={`/admin/entreprises?q=${encodeURIComponent(e.nom)}`} className="ad-nb">Ouvrir</Link></li>)}</ul> : <p className="ad-aide">Aucune entreprise pour l&apos;instant.</p>}
          <div className="ad-rang ad-fin">
            {fiche.id === userId ? null : <Bouton variant="text" onClick={() => suspendre(fiche)}>{fiche.suspendu ? "Rétablir le compte" : "Suspendre le compte"}</Bouton>}
            {fiche.email ? <a className="cs-btn cs-btn-outline" href={`mailto:${fiche.email}`}>Écrire</a> : null}
            <Bouton onClick={() => setFiche(null)}>Fermer</Bouton>
          </div>
        </> : null}
      </dialog>
    </>
  );
}
