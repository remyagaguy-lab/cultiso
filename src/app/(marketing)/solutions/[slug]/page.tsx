import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LienFleche, Rangees, Section } from "@/components/site/Blocs";
import { BandePhoto, Champs, Fin, GrilleLecture, OuverturePage } from "@/components/site/Compositions";
import type { ClePhoto } from "@/contenu/photos";
import { FILIERES } from "@/contenu/filieres";
import { SOLUTIONS } from "@/contenu/solutions";
import { lireArticles, lireCategories } from "@/lib/site/articles";
import { metaPage } from "@/lib/site/pages";
import { enCarte } from "@/lib/site/types";
import { fr } from "@/lib/site/typo";

export const revalidate = 300;
export const generateStaticParams = () => SOLUTIONS.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };

const SCENES: Record<string, { position: string; fin: ClePhoto; finPosition: string; lire: string[] }> = {
  cultures: { position: "50% 40%", fin: "champ-mais", finPosition: "50% 50%", lire: ["cultures", "marches"] },
  elevage: { position: "50% 50%", fin: "oeufs-plateau", finPosition: "50% 50%", lire: ["elevage", "financement"] },
  pisciculture: { position: "60% 12%", fin: "parcelles-ciel", finPosition: "50% 50%", lire: ["elevage", "marches"] },
  transformation: { position: "60% 50%", fin: "usine-jus", finPosition: "50% 50%", lire: ["transformation", "marches"] },
  "porteurs-de-projet": { position: "60% 40%", fin: "carnet-champ", finPosition: "70% 50%", lire: ["financement", "cultures"] },
  exploitants: { position: "50% 30%", fin: "tracteur", finPosition: "50% 50%", lire: ["gestion", "marches"] },
  cooperatives: { position: "50% 50%", fin: "usine-jus", finPosition: "30% 40%", lire: ["gestion", "marches"] },
  financeurs: { position: "50% 50%", fin: "champ-rangs", finPosition: "50% 50%", lire: ["financement", "gestion"] },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return SOLUTIONS.some((s) => s.slug === slug) ? metaPage(`solutions/${slug}`) : {};
}

export default async function PageSolution({ params }: Props) {
  const { slug } = await params;
  const s = SOLUTIONS.find((x) => x.slug === slug);
  if (!s) notFound();
  const scene = SCENES[slug] ?? SCENES.cultures;
  const [articles, categories] = await Promise.all([lireArticles(), lireCategories()]);
  const lire = scene.lire.flatMap((c) => articles.filter((a) => a.categorie === c)).slice(0, 3);
  const fiches = FILIERES.filter((f) => f.solution === slug);
  return (
    <>
      <OuverturePage cle={`solutions/${slug}`} forme="affiche" position={scene.position}>{slug === "financeurs" ? <LienFleche href="/demander-une-demo">Demander une démo</LienFleche> : undefined}</OuverturePage>
      <Section><Rangees items={s.rangees} /></Section>
      <Section ton="creux" titre="Ce que tu peux demander à Cultisia.">
        <ul className="sp-demandes">{s.questionsCultisia.map((q) => <li key={q}>{fr(q)}</li>)}</ul>
        <div className="sp-hero-lien"><LienFleche href="/intelligence">Découvrir Cultisia</LienFleche></div>
      </Section>
      {fiches.length === 1 ? <BandePhoto photo={fiches[0].photo} titre={fiches[0].accroche} texte={fiches[0].texte}><Link href={`/filieres/${fiches[0].slug}`} className="cs-btn sp-btn-grand cs-btn-cta">Lire la fiche {fiches[0].nom.toLowerCase()}</Link></BandePhoto> : null}
      {fiches.length > 1 ? <Section titre="Avant de choisir, lis la fiche."><Champs items={fiches.map((f) => ({ photo: f.photo, titre: f.nom, texte: f.accroche, href: `/filieres/${f.slug}` }))} /></Section> : null}
      {lire.length ? <Section ton={fiches.length ? "creux" : "clair"}><div className="sp-tete-ligne"><h2>À lire sur le sujet.</h2><LienFleche href="/blog">Tous les articles</LienFleche></div><GrilleLecture articles={lire.map(enCarte)} categories={categories} /></Section> : null}
      <Fin photo={scene.fin} position={scene.finPosition} titre={s.fin} />
    </>
  );
}
