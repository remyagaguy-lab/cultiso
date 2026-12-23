import { Section } from "@/components/site/Blocs";
import { CarteLecture, Fin, OuverturePage } from "@/components/site/Compositions";
import { ListeArticlesPublique } from "@/components/site/ListeArticlesPublique";
import { lireArticles, lireCategories } from "@/lib/site/articles";
import { metaPage } from "@/lib/site/pages";
import { enCarte } from "@/lib/site/types";

export const revalidate = 300;
export const generateMetadata = async () => ({ ...(await metaPage("blog")), alternates: { canonical: "/blog", types: { "application/rss+xml": "/rss.xml" } } });

export default async function PageBlog() {
  const [tous, categories] = await Promise.all([lireArticles(), lireCategories()]);
  const une = tous.find((a) => a.a_la_une);
  return (
    <>
      <OuverturePage cle="blog" forme="texte">{null}</OuverturePage>
      {une ? <Section><CarteLecture a={enCarte(une)} categories={categories} grande /></Section> : null}
      <Section ton="creux" titre="Tous les articles."><ListeArticlesPublique articles={tous.map(enCarte)} categories={categories.filter((c) => tous.some((a) => a.categorie === c.cle))} /></Section>
      <Fin photo="billons" position="50% 50%" titre="Un bon article donne envie d'essayer. Commence chez toi." />
    </>
  );
}
