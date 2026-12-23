import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LienFleche, Questions, Rangees, Section } from "@/components/site/Blocs";
import { Fin, OuverturePage } from "@/components/site/Compositions";
import { Morceau, type CleMorceau } from "@/components/site/Ecrans";
import { Vitrine } from "@/components/site/Vitrine";
import type { ClePhoto } from "@/contenu/photos";
import { PRODUITS } from "@/contenu/produits";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateStaticParams = () => PRODUITS.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };

/** Pour chaque espace : l'écran posé sur la photo d'ouverture, le cadrage, et la photo de fin. */
const SCENES: Record<string, { ecran: CleMorceau; position: string; fin: ClePhoto; finPosition: string }> = {
  accueil: { ecran: "taches", position: "50% 30%", fin: "equipe-labour", finPosition: "50% 50%" },
  gestion: { ecran: "stocks", position: "55% 50%", fin: "agricultrice-labour", finPosition: "70% 50%" },
  projets: { ecran: "scenarios", position: "78% 50%", fin: "portrait-houe", finPosition: "62% 40%" },
  marche: { ecran: "prix", position: "68% 50%", fin: "commercant-legumes", finPosition: "35% 40%" },
  experts: { ecran: "expert", position: "60% 40%", fin: "poules-batiment", finPosition: "50% 50%" },
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return PRODUITS.some((p) => p.slug === slug) ? metaPage(`produits/${slug}`) : {};
}

export default async function PageProduit({ params }: Props) {
  const { slug } = await params;
  const p = PRODUITS.find((x) => x.slug === slug);
  if (!p) notFound();
  const s = SCENES[slug] ?? SCENES.gestion;
  return (
    <>
      <OuverturePage cle={`produits/${slug}`} position={s.position} ecran={<Morceau cle={s.ecran} />} />
      <Section ton="creux"><Rangees items={p.rangees} /></Section>
      {p.ecran ? <Section ton="marque" titre={`${p.nom}, en vrai.`} texte="La ferme d'exemple au travail. Choisis un autre espace si tu veux comparer."><Vitrine depart={p.ecran} seul /></Section> : null}
      {p.plus ? <Section titre="Et aussi."><ul className="sp-plus">{p.plus.map((x) => <li key={x}>{x}</li>)}</ul><div className="sp-hero-lien"><LienFleche href="/fonctionnalites">Voir toutes les fonctionnalités</LienFleche></div></Section> : null}
      <Questions items={p.questions} />
      <Fin photo={s.fin} position={s.finPosition} titre={p.fin} />
    </>
  );
}
