import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LienFleche, Points, Section } from "@/components/site/Blocs";
import { Fin } from "@/components/site/Compositions";
import { formatNombre } from "@/components/ds/format";
import { CarteProduit } from "@/components/marche-public/Catalogue";
import { Histoire, Tendance, Villes } from "@/components/marche-public/CoursEnDetail";
import { estVieux, jour, unite } from "@/components/marche-public/jour";
import { CATALOGUE, produitCatalogue } from "@/contenu/catalogue";
import { FILIERES } from "@/contenu/filieres";
import { articlesDuCatalogue } from "@/lib/marche/articles";
import { chargerMarche, imageProduit } from "@/lib/marche/lire-cours";
import { fr } from "@/lib/site/typo";

export const revalidate = 300;
export const generateStaticParams = () => CATALOGUE.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = produitCatalogue(slug);
  return p ? { title: `${p.nom} : prix par ville, bien choisir, garder | Cultiso`, description: `${p.texte} Prix relevés sur les marchés, avec leur date.`, alternates: { canonical: `/catalogue/${slug}` } } : {};
}

export default async function PageProduitMarche({ params }: Props) {
  const { slug } = await params;
  const p = produitCatalogue(slug);
  if (!p) notFound();
  const [{ lignes, panne }, articles] = await Promise.all([chargerMarche(), articlesDuCatalogue()]);
  const cours = lignes.find((l) => l.slug === slug)?.cours;
  const recent = lignes.reduce((d, l) => (l.cours.date > d ? l.cours.date : d), "");
  const fiche = FILIERES.find((f) => f.slug === p.fiche);
  const voisins = articles.filter((a) => a.rayon === p.rayon && a.slug !== slug).slice(0, 4);
  return (
    <>
      <div className="sp-int cp">
        <nav aria-label="Fil d'Ariane" className="cp-fil"><Link href="/catalogue">Le marché</Link><span aria-hidden="true">/</span><span>{p.rayon}</span></nav>
        <div className="cp-tete">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <figure><img src={imageProduit(p, 1200)} alt={p.photo ? p.nom : `Dessin : ${p.nom.toLowerCase()}`} fetchPriority="high" style={p.position ? { objectPosition: p.position } : undefined} />{p.photo ? null : <figcaption>Dessin. La photo viendra.</figcaption>}</figure>
          <div>
            <h1>{p.nom}</h1>
            <p className="sp-intro">{fr(p.texte)}</p>
            {cours ? (
              <div className="cp-prix">
                <p><strong>{formatNombre(cours.milieu)}</strong> FCFA{unite(cours.unite)}</p>
                {estVieux(cours.date, recent) ? <p className="cp-ancien">Ce prix est ancien. Vérifie-le sur place.</p> : <Tendance cours={cours} />}
                <p className="cp-date">{p.annonce ? "Prix demandé dans des annonces" : cours.villes.length > 1 ? `Prix du milieu de ${cours.villes.length} villes` : "Un seul lieu relevé"}, dernier relevé le {jour(cours.date)}.</p>
              </div>
            ) : <p className="pm-vide">{panne ? "Les prix ne s'affichent pas pour le moment." : "Pas encore de prix relevé pour ce produit."}</p>}
            <div className="sp-actions"><Link href={`/contact?objet=vendre&produit=${slug}`} className="cs-btn cs-btn-primary sp-btn-grand">J&apos;en vends</Link><Link href={`/contact?objet=chercher&produit=${slug}`} className="cs-btn cs-btn-outline sp-btn-grand">J&apos;en cherche</Link></div>
          </div>
        </div>
      </div>
      {cours ? <Section ton="creux" titre="Ville par ville."><div className="cp-deux pm"><Villes cours={cours} max={10} /><div><h3>Le prix dans le temps</h3><Histoire cours={cours} /></div></div></Section> : null}
      <Section titre="Avant de payer.">
        <div className="cp-deux"><Points items={p.choisir} /><div className="cp-garder"><h3>Le garder</h3><p>{fr(p.garder)}</p>{fiche ? <LienFleche href={`/filieres/${fiche.slug}`}>En produire : la fiche {fiche.nom.toLowerCase()}</LienFleche> : null}</div></div>
      </Section>
      {voisins.length ? <Section ton="creux"><div className="sp-tete-ligne"><h2>Dans le même rayon.</h2><LienFleche href="/catalogue">Tout le marché</LienFleche></div><ul className="ct-voisins">{voisins.map((a) => <li key={a.slug}><CarteProduit a={a} /></li>)}</ul></Section> : null}
      <Fin photo="commercant-legumes" position="35% 40%" titre="Acheter juste, vendre juste." />
    </>
  );
}
