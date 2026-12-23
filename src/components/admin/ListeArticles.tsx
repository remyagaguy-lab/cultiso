"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { MagnifierIcon } from "@solar-icons/react/linear";
import { Alerte, Badge, Bouton } from "@/components/ds/Composants";
import { CATEGORIES_DEPART, versSlug, type Categorie, type LigneArticle } from "@/lib/site/types";
import { contenu } from "@/lib/site/base/client";
import { Attente, TetePage, Vide } from "./CadreAdmin";
import { direErreur, ETATS, etatDe, formaterMoment, type EtatArticle } from "./donnees";

type Ligne = Pick<LigneArticle, "id" | "slug" | "titre" | "type" | "categorie" | "statut" | "publie_le" | "modifie_le" | "auteur" | "a_la_une">;
const FILTRES: { cle: EtatArticle | "tous"; label: string }[] = [
  { cle: "tous", label: "Tous" }, { cle: "publie", label: "En ligne" }, { cle: "programme", label: "Programmés" }, { cle: "brouillon", label: "Brouillons" }, { cle: "archive", label: "Archivés" },
];

export function ListeArticles({ etatInitial }: { etatInitial?: string }) {
  const [lignes, setLignes] = useState<Ligne[] | null>(null);
  const [categories, setCategories] = useState<Categorie[]>(CATEGORIES_DEPART);
  const [erreur, setErreur] = useState("");
  const [etat, setEtat] = useState<EtatArticle | "tous">(FILTRES.find((f) => f.cle === etatInitial)?.cle ?? "tous");
  const [type, setType] = useState("");
  const [categorie, setCategorie] = useState("");
  const [saisie, setSaisie] = useState("");
  const cherche = useDeferredValue(saisie);

  const charger = useCallback(async () => {
    const [a, c] = await Promise.all([
      contenu("articles").select("id,slug,titre,type,categorie,statut,publie_le,modifie_le,auteur,a_la_une").order("modifie_le", { ascending: false }),
      contenu("categories").select("*").order("ordre"),
    ]);
    if (a.error) return setErreur(direErreur(a.error));
    setErreur("");
    setLignes(a.data);
    if (c.data?.length) setCategories(c.data);
  }, []);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);

  const visibles = useMemo(() => {
    const mots = versSlug(cherche).split("-").filter(Boolean);
    return (lignes ?? []).filter((a) => (etat === "tous" ? a.statut !== "archive" : etatDe(a) === etat) && (!type || a.type === type) && (!categorie || a.categorie === categorie) && mots.every((m) => versSlug(`${a.titre} ${a.auteur} ${a.slug}`).includes(m)));
  }, [lignes, etat, type, categorie, cherche]);
  const nomCategorie = (cle: string) => categories.find((c) => c.cle === cle)?.nom ?? cle;

  return (
    <>
      <TetePage titre="Articles et guides" texte="Tout ce qui paraît sur le blog, dans les guides et en page libre."><Link href="/admin/articles/nouveau" className="cs-btn cs-btn-primary">Écrire un article</Link></TetePage>
      <div className="ad-filtres">
        <div className="ad-choix" role="group" aria-label="État">{FILTRES.map((f) => <button key={f.cle} type="button" aria-pressed={etat === f.cle} onClick={() => setEtat(f.cle)}>{f.label}{lignes ? <small>{lignes.filter((a) => (f.cle === "tous" ? a.statut !== "archive" : etatDe(a) === f.cle)).length}</small> : null}</button>)}</div>
        <label className="ad-cherche"><MagnifierIcon aria-hidden="true" /><span className="sr-only">Chercher un texte</span><input type="search" value={saisie} onChange={(e) => setSaisie(e.target.value)} placeholder="Chercher un titre" /></label>
        <label><span className="sr-only">Type</span><select value={type} onChange={(e) => setType(e.target.value)}><option value="">Tous les textes</option><option value="article">Articles</option><option value="guide">Guides</option><option value="page">Pages libres</option></select></label>
        <label><span className="sr-only">Catégorie</span><select value={categorie} onChange={(e) => setCategorie(e.target.value)}><option value="">Toutes les catégories</option>{categories.map((c) => <option key={c.cle} value={c.cle}>{c.nom}</option>)}</select></label>
      </div>
      {erreur ? <Alerte variant="error" title="La liste ne s'affiche pas" action={<Bouton size="sm" variant="outline" onClick={charger}>Réessayer</Bouton>}>{erreur}</Alerte> : null}
      {!lignes && !erreur ? <Attente lignes={6} /> : null}
      {lignes && !lignes.length ? <Vide titre="Aucun texte dans la base" texte="Importe les textes livrés avec le site depuis le tableau de bord, ou écris le premier."><Link href="/admin" className="cs-btn cs-btn-outline">Aller au tableau de bord</Link></Vide> : null}
      {lignes?.length && !visibles.length ? <Vide titre="Rien ne correspond" texte="Change de filtre ou efface la recherche."><Bouton variant="outline" onClick={() => { setSaisie(""); setType(""); setCategorie(""); setEtat("tous"); }}>Tout afficher</Bouton></Vide> : null}
      {visibles.length ? (
        <table className="ad-table">
          <thead><tr><th scope="col">Titre</th><th scope="col">Catégorie</th><th scope="col">État</th><th scope="col">Parution</th></tr></thead>
          <tbody>{visibles.map((a) => {
            const e = ETATS[etatDe(a)];
            return (
              <tr key={a.id}>
                <th scope="row"><Link href={`/admin/articles/${a.id}`}>{a.titre}</Link><small>{a.type === "guide" ? "Guide" : a.type === "page" ? "Page libre" : "Article"}, {a.auteur}{a.a_la_une ? ", à la une" : ""}</small></th>
                <td data-label="Catégorie">{a.type === "page" ? "Hors blog" : nomCategorie(a.categorie)}</td>
                <td data-label="État"><Badge tone={e.ton}>{e.label}</Badge></td>
                <td data-label="Parution">{a.publie_le ? formaterMoment(a.publie_le) : "Pas de date"}</td>
              </tr>
            );
          })}</tbody>
        </table>
      ) : null}
    </>
  );
}
