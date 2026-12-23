"use client";

import { useState } from "react";
import Link from "next/link";
import { MagnifierIcon } from "@solar-icons/react/linear";
import { formatNombre } from "@/components/ds/format";
import { RAYONS, type Rayon } from "@/contenu/catalogue";
import type { Cours } from "@/lib/marche/cours";
import { jour, unite } from "./jour";

export interface Article { slug: string; nom: string; rayon: Rayon; image: string; position?: string; dessin: boolean; annonce?: boolean; mots: string; cours: Pick<Cours, "milieu" | "min" | "max" | "unite" | "date"> & { villes: number; vieux: boolean } | null }
const net = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export function CarteProduit({ a }: { a: Article }) {
  return (
    <Link href={`/catalogue/${a.slug}`} className="ct-carte">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <span className="ct-image"><img src={a.image} alt="" loading="lazy" style={a.position ? { objectPosition: a.position } : undefined} />{a.dessin ? <em>Dessin</em> : null}</span>
      <b>{a.nom}</b>
      {a.cours ? (
        <>
          <span className="ct-prix"><strong>{formatNombre(a.cours.milieu)}</strong> FCFA{unite(a.cours.unite)}</span>
          <small>{a.annonce ? "Prix demandé par les vendeurs" : a.cours.villes < 2 ? "Un seul lieu relevé" : a.cours.min === a.cours.max ? `Même prix dans ${a.cours.villes} villes` : `De ${formatNombre(a.cours.min)} à ${formatNombre(a.cours.max)} dans ${a.cours.villes} villes`}<br />{a.cours.vieux ? "Prix ancien : " : ""}{jour(a.cours.date, true)}</small>
        </>
      ) : <small>Pas encore de prix relevé</small>}
    </Link>
  );
}

export function Catalogue({ articles }: { articles: Article[] }) {
  const [q, setQ] = useState("");
  const [rayon, setRayon] = useState<Rayon | null>(null);
  const mot = net(q.trim());
  const vus = articles.filter((a) => (!rayon || a.rayon === rayon) && (!mot || net(`${a.nom} ${a.rayon} ${a.mots}`).includes(mot)));
  return (
    <div className="ct">
      <div className="ct-outils">
        <label className="pm-cherche"><MagnifierIcon aria-hidden="true" /><span className="sr-only">Chercher un produit</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Que cherches-tu ? Haricot, œufs, gari..." /></label>
        <div className="ct-rayons" role="group" aria-label="Choisir un rayon">
          <button type="button" aria-pressed={!rayon} onClick={() => setRayon(null)}>Tout</button>
          {RAYONS.map((r) => <button key={r} type="button" aria-pressed={rayon === r} onClick={() => setRayon(rayon === r ? null : r)}>{r}</button>)}
        </div>
      </div>
      <p className="sr-only" role="status">{vus.length} produits</p>
      {vus.length ? RAYONS.filter((r) => vus.some((a) => a.rayon === r)).map((r) => (
        <section key={r} className="ct-rayon"><h2>{r}</h2><ul>{vus.filter((a) => a.rayon === r).map((a) => <li key={a.slug}><CarteProduit a={a} /></li>)}</ul></section>
      )) : <div className="pm-vide"><p>Ce produit n&apos;est pas encore au catalogue.</p><Link href="/contact?objet=chercher" className="cs-btn cs-btn-outline cs-btn-sm">Dis-nous ce que tu cherches</Link></div>}
    </div>
  );
}
