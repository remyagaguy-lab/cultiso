import Link from "next/link";
import { LienFleche, ListeLiens, Section } from "@/components/site/Blocs";
import { BandePhoto, CarteLecture, Fin, GrilleLecture, OuverturePage } from "@/components/site/Compositions";
import { lireArticles, lireCategories } from "@/lib/site/articles";
import { metaPage } from "@/lib/site/pages";
import { enCarte } from "@/lib/site/types";

export const revalidate = 300;
export const generateMetadata = () => metaPage("apprendre");

export default async function PageApprendre() {
  const [tous, categories] = await Promise.all([lireArticles(), lireCategories()]);
  const cartes = tous.map(enCarte);
  const une = cartes.find((_, i) => tous[i].a_la_une);
  const guides = cartes.filter((a) => a.type === "guide").slice(0, 3);
  return (
    <>
      <OuverturePage cle="apprendre" forme="bandeau" position="50% 45%">{null}</OuverturePage>
      {une ? <Section titre="L'article à lire cette semaine."><CarteLecture a={une} categories={categories} grande /></Section> : null}
      {guides.length ? <Section ton="creux"><div className="sp-tete-ligne"><h2>Des méthodes à appliquer.</h2><LienFleche href="/guides">Tous les guides</LienFleche></div><GrilleLecture articles={guides} categories={categories} /></Section> : null}
      <BandePhoto photo="vendeuse-ignames" position="60% 50%" titre="Quel prix, dans quelle ville ?" texte="Les relevés des marchés se consultent sans compte, par produit et par lieu."><Link href="/cours-des-prix" className="cs-btn cs-btn-cta sp-btn-grand">Voir les cours des prix</Link></BandePhoto>
      <Section titre="Et aussi.">
        <ListeLiens items={[
          { href: "/filieres", titre: "Fiches par activité", texte: "Dix activités : la durée, les risques, les questions à poser avant." },
          { href: "/visite-guidee", titre: "Visite guidée", texte: "Suivre une ferme d'exemple, de l'idée à la vente." },
          { href: "/centre-daide", titre: "Centre d'aide", texte: "Les réponses sur l'utilisation de Cultiso." },
        ]} />
      </Section>
      <Fin photo="carnet-champ" position="70% 50%" titre="Tu as lu. Maintenant, calcule." />
    </>
  );
}
