"use client";

import { useState } from "react";
import Link from "next/link";
import { MagnifierIcon } from "@solar-icons/react/linear";
import { plier } from "@/lib/site/recherche";
import type { CarteArticle, Categorie } from "@/lib/site/types";
import { GrilleLecture } from "./Lectures";

/** Recherche et filtres du blog. Les catégories sont de vraies adresses : on peut les partager et Google les lit. */
export function ListeArticlesPublique({ articles, categories, active }: { articles: CarteArticle[]; categories: Categorie[]; active?: string }) {
  const [mot, setMot] = useState("");
  const [limite, setLimite] = useState(12);
  const mots = plier(mot).split(/\s+/).filter(Boolean);
  const vus = articles.filter((a) => mots.every((m) => plier(`${a.titre} ${a.resume}`).includes(m)));
  return (
    <>
      <div className="sp-outils">
        <nav className="sp-filtres" aria-label="Catégories"><Link href="/blog" aria-current={active ? undefined : "page"}>Tout</Link>{categories.map((c) => <Link key={c.cle} href={`/blog/categorie/${c.cle}`} aria-current={active === c.cle ? "page" : undefined}>{c.nom}</Link>)}</nav>
        <label className="sp-chercher"><span className="sr-only">Chercher un article</span><MagnifierIcon aria-hidden="true" /><input type="search" value={mot} onChange={(e) => setMot(e.target.value)} placeholder="Chercher un article" /></label>
      </div>
      <p className="sr-only" role="status">{vus.length} articles affichés</p>
      {vus.length ? <GrilleLecture articles={vus.slice(0, limite)} categories={categories} /> : <p className="sp-rien">{mot ? <>Aucun article sur « {mot} ». </> : "Pas encore d'article dans cette catégorie. "}<Link href="/contact">Propose-nous un sujet</Link>.</p>}
      {vus.length > limite ? <div className="sp-hero-lien"><button type="button" className="cs-btn cs-btn-outline" onClick={() => setLimite(limite + 12)}>Afficher la suite</button></div> : null}
    </>
  );
}
