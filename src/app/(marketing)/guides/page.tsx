import { Section } from "@/components/site/Blocs";
import { Fin, GrilleLecture, OuverturePage } from "@/components/site/Compositions";
import { lireArticles, lireCategories } from "@/lib/site/articles";
import { metaPage } from "@/lib/site/pages";
import { enCarte } from "@/lib/site/types";

export const revalidate = 300;
export const generateMetadata = () => metaPage("guides");

export default async function GuidesPage() {
  const [tous, categories] = await Promise.all([lireArticles(), lireCategories()]);
  const guides = tous.filter((a) => a.type === "guide");
  return (
    <>
      <OuverturePage cle="guides" forme="texte">{null}</OuverturePage>
      <Section>{guides.length ? <GrilleLecture articles={guides.map(enCarte)} categories={categories} /> : <p className="sp-rien">Les guides arrivent. En attendant, lis le blog.</p>}</Section>
      <Fin photo="carnet-champ" position="70% 50%" titre="Le guide explique. Cultiso fait le calcul avec toi." />
    </>
  );
}
