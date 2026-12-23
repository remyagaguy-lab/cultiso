import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BoutonAppel, LienFleche, Section } from "@/components/site/Blocs";
import { Fin, GrilleLecture } from "@/components/site/Compositions";
import { Photo } from "@/components/site/Photo";
import { FILIERES } from "@/contenu/filieres";
import { lireArticles, lireCategories } from "@/lib/site/articles";
import { enCarte } from "@/lib/site/types";
import { fr } from "@/lib/site/typo";

export const revalidate = 300;
export const generateStaticParams = () => FILIERES.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const f = FILIERES.find((x) => x.slug === slug);
  return f ? { title: `${f.nom} : ce qu'il faut savoir avant de se lancer | Cultiso`, description: `${f.accroche} Durée du cycle, premières dépenses, risques et questions à poser.`, alternates: { canonical: `/filieres/${slug}` } } : {};
}

export default async function PageFiliere({ params }: Props) {
  const { slug } = await params;
  const f = FILIERES.find((x) => x.slug === slug);
  if (!f) notFound();
  const [articles, categories] = await Promise.all([lireArticles(), lireCategories()]);
  const lire = articles.filter((a) => f.articles.includes(a.slug));
  const voisines = FILIERES.filter((x) => x.slug !== slug && x.famille === f.famille).slice(0, 4);
  return (
    <>
      <section className="sp-affiche">
        <div className="sp-affiche-texte"><h1>{f.nom}</h1><p>{fr(f.accroche)}</p><BoutonAppel dore note /></div>
        <Photo photo={f.photo} position={f.position} prioritaire tailles="(max-width: 899px) 100vw, 58vw" />
      </section>
      <Section>
        <div className="sp-fiche">
          <div className="sp-rangee-texte"><h2 className="sp-titre-2">En deux mots.</h2><p className="sp-intro">{fr(f.texte)}</p></div>
          <dl className="sp-fiche-reperes">
            {[["Durée du cycle", f.cycle], ["Premières dépenses", f.premiereDepense], ["Le moment qui compte", f.momentCle], ["La vente", f.vente]].map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{fr(d)}</dd></div>)}
          </dl>
        </div>
      </Section>
      <Section ton="creux" titre="Ce qui peut mal tourner.">
        <ul className="sp-regle">{f.risques.map((r) => <li key={r.titre}><h3>{fr(r.titre)}</h3><p>{fr(r.texte)}</p></li>)}</ul>
      </Section>
      <Section titre="Trois questions avant de dépenser." texte="Si tu ne peux pas répondre à l'une d'elles, commence par là.">
        <ol className="sp-numeros">{f.questions.map((q) => <li key={q}><b>{fr(q)}</b></li>)}</ol>
        <div className="sp-hero-lien"><LienFleche href={`/solutions/${f.solution}`}>Comment Cultiso t&apos;accompagne</LienFleche></div>
      </Section>
      {lire.length ? <Section ton="creux" titre="Les chiffres, en détail."><GrilleLecture articles={lire.map(enCarte)} categories={categories} /></Section> : null}
      {voisines.length ? <Section titre="Compare avec une autre."><ul className="sp-plus">{voisines.map((v) => <li key={v.slug}><LienFleche href={`/filieres/${v.slug}`}>{v.nom}</LienFleche></li>)}</ul></Section> : null}
      <Section ton="creux"><p className="sp-exemple">Repères généraux, à adapter à ton lieu et à ta saison. Pour une dose, un traitement ou un vaccin, demande <Link href="/produits/experts" className="sp-lien">l&apos;avis d&apos;un expert</Link>.</p></Section>
      <Fin photo="carnet-champ" position="70% 50%" titre="Calcule avec ta surface et tes prix." />
    </>
  );
}
