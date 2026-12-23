import Link from "next/link";
import { Section } from "@/components/site/Blocs";
import { Fin, OuverturePage } from "@/components/site/Compositions";
import { Catalogue } from "@/components/marche-public/Catalogue";
import { articlesDuCatalogue } from "@/lib/marche/articles";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("catalogue");

export default async function PageCatalogue() {
  const articles = await articlesDuCatalogue();
  return (
    <>
      <OuverturePage cle="catalogue" forme="texte">{null}</OuverturePage>
      <div className="sp-int ct-page"><Catalogue articles={articles} /></div>
      <Section ton="marque" titre="Tu as une récolte à vendre ? Tu cherches un lot ?" texte="Les annonces entre vendeurs et acheteurs ouvriront après une phase d'essai. Laisse ton besoin maintenant : une personne de l'équipe le lit et te répond.">
        <div className="sp-actions"><Link href="/contact?objet=vendre" className="cs-btn cs-btn-cta sp-btn-grand">J&apos;ai un produit à vendre</Link><Link href="/contact?objet=chercher" className="cs-btn sp-btn-grand sp-btn-clair">Je cherche un produit</Link></div>
      </Section>
      <Fin photo="marchande-commande" position="40% 40%" titre="Connais le prix avant de charger le camion." />
    </>
  );
}
