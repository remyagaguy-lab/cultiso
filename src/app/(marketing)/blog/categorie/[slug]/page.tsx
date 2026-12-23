import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Section } from "@/components/site/Blocs";
import { Fin } from "@/components/site/Compositions";
import { ListeArticlesPublique } from "@/components/site/ListeArticlesPublique";
import { lireArticles, lireCategories } from "@/lib/site/articles";
import { enCarte } from "@/lib/site/types";
import { fr } from "@/lib/site/typo";

export const revalidate = 300;
export const generateStaticParams = async () => (await lireCategories()).map((c) => ({ slug: c.cle }));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const c = (await lireCategories()).find((x) => x.cle === slug);
  return c ? { title: `${c.nom} | Blog Cultiso`, description: c.description, alternates: { canonical: `/blog/categorie/${slug}` } } : {};
}

export default async function PageCategorie({ params }: Props) {
  const { slug } = await params;
  const [tous, categories] = await Promise.all([lireArticles(), lireCategories()]);
  const c = categories.find((x) => x.cle === slug);
  if (!c) notFound();
  return (
    <>
      <section className="sp-bandeau sp-bandeau-nu"><div className="sp-int"><div className="sp-bandeau-texte"><h1>{c.nom}</h1><p>{fr(c.description)}</p></div></div></section>
      <Section><ListeArticlesPublique articles={tous.filter((a) => a.categorie === slug).map(enCarte)} categories={categories.filter((x) => x.cle === slug || tous.some((a) => a.categorie === x.cle))} active={slug} /></Section>
      <Fin photo="champ-rangs" titre="Passe de la lecture au calcul." />
    </>
  );
}
