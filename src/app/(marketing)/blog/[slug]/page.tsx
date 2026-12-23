import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { LienFleche, Section } from "@/components/site/Blocs";
import { GrilleLecture } from "@/components/site/Lectures";
import { SITE, VueArticle } from "@/components/site/VueArticle";
import { lecturesLiees, lireArticles, lireCategories, trouverArticle } from "@/lib/site/articles";
import { enCarte, lienArticle } from "@/lib/site/types";

export const revalidate = 300;
export const generateStaticParams = async () => (await lireArticles()).map((a) => ({ slug: a.slug }));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await trouverArticle((await params).slug);
  if (!r || !("article" in r)) return {};
  const a = r.article;
  const title = a.seo_titre || a.titre;
  const description = a.seo_description || a.resume;
  const images = a.image_url ? [{ url: a.image_url, alt: a.image_alt }] : undefined;
  return { title: `${title} | Cultiso`, description, alternates: { canonical: lienArticle(a.slug) }, openGraph: { type: "article", title, description, url: lienArticle(a.slug), publishedTime: a.publie_le, modifiedTime: a.modifie_le, authors: [a.auteur], images }, twitter: { card: "summary_large_image", title, description } };
}

export default async function PageArticle({ params }: Props) {
  const r = await trouverArticle((await params).slug);
  if (!r) notFound();
  if ("versSlug" in r) permanentRedirect(lienArticle(r.versSlug));
  const { article: a, tous } = r;
  const categories = await lireCategories();
  const categorie = categories.find((c) => c.cle === a.categorie);
  const adresse = `${SITE}${lienArticle(a.slug)}`;
  const donnees = { "@context": "https://schema.org", "@type": "Article", headline: a.titre, description: a.resume, datePublished: a.publie_le, dateModified: a.modifie_le, inLanguage: "fr", mainEntityOfPage: adresse, image: a.image_url ? new URL(a.image_url, SITE).href : undefined, author: { "@type": "Organization", name: a.auteur }, publisher: { "@type": "Organization", name: "Cultiso", url: SITE } };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(donnees).replace(/</g, "\\u003c") }} />
      <VueArticle a={a} categorie={categorie} />
      <Section ton="creux"><div className="sp-tete-ligne"><h2>Pour continuer.</h2><LienFleche href="/blog">Tous les articles</LienFleche></div><GrilleLecture articles={lecturesLiees(a, tous).map(enCarte)} categories={categories} /></Section>
    </>
  );
}
