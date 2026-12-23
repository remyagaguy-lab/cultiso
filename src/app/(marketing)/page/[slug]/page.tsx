import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { VueArticle } from "@/components/site/VueArticle";
import { lirePagesLibres } from "@/lib/site/articles";
import { lienArticle } from "@/lib/site/types";

/** Les pages libres, écrites dans l'administration : une campagne, un événement, un partenariat. */
export const revalidate = 300;
type Props = { params: Promise<{ slug: string }> };

async function trouver(slug: string) {
  const pages = await lirePagesLibres();
  return pages.find((p) => p.slug === slug) ?? pages.find((p) => p.anciens_slugs.includes(slug)) ?? null;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const p = await trouver((await params).slug);
  if (!p) return {};
  const title = p.seo_titre || p.titre;
  const description = p.seo_description || p.resume;
  const url = lienArticle(p.slug, "page");
  return { title: `${title} | Cultiso`, description, alternates: { canonical: url }, openGraph: { title, description, url, images: p.image_url ? [{ url: p.image_url, alt: p.image_alt }] : undefined } };
}

export default async function PageLibre({ params }: Props) {
  const { slug } = await params;
  const p = await trouver(slug);
  if (!p) notFound();
  if (p.slug !== slug) permanentRedirect(lienArticle(p.slug, "page"));
  return <VueArticle a={p} />;
}
