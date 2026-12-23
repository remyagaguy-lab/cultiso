import Link from "next/link";
import { Section } from "@/components/site/Blocs";
import { Champs, Fin, OuverturePage } from "@/components/site/Compositions";
import { COMMUNAUTES_WHATSAPP_DEFAUT } from "@/lib/marche/whatsapp-kit";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("partenaires");
const bifera = COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera;
const ecrire = <Link href="/contact" className="cs-btn cs-btn-cta sp-btn-grand">Proposer un partenariat</Link>;

export default function PartenairesPage() {
  return (
    <>
      <OuverturePage cle="partenaires" forme="affiche" position="50% 50%">{ecrire}</OuverturePage>
      <Section titre="Ce que nous pouvons faire ensemble.">
        <Champs items={[
          { photo: "laboratoire-tomate", titre: "Recherche et conseil", texte: "Des références de rendement, de sol ou de fumure, relues par vous et signées de votre nom.", position: "60% 40%" },
          { photo: "equipe-labour", titre: "Organisations paysannes", texte: "Aider les membres, le magasin et le bureau à travailler ensemble. Et nous dire ce qui manque." },
          { photo: "parcelles-ciel", titre: "Finance", texte: "Recevoir des dossiers lisibles, avec l'origine de chaque montant, puis suivre ce que l'entrepreneur partage." },
          { photo: "commercant-legumes", titre: "Fournisseurs et transport", texte: "Préparer l'ouverture de l'achat, de la vente et de la livraison, prévue en 2027.", position: "40% 40%" },
        ]} />
      </Section>
      <Section ton="creux" titre={bifera.nom} texte={bifera.relation} />
      <Section titre="Comment ça se passe.">
        <ol className="sp-numeros">
          <li><span><b>Tu nous écris</b>Ce que fait ta structure, où, et ce que tu aimerais construire.</span></li>
          <li><span><b>Nous en parlons</b>Une réunion pour vérifier que l&apos;idée sert d&apos;abord les exploitants.</span></li>
          <li><span><b>Nous posons les règles par écrit</b>Qui fournit quoi, à qui appartiennent les données, comment chacun est cité.</span></li>
        </ol>
      </Section>
      <Fin photo="agricultrice-labour" position="70% 50%" titre="Une bonne référence évite des centaines d'erreurs.">{ecrire}</Fin>
    </>
  );
}
