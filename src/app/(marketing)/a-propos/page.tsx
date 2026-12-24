import { LienFleche, RegleCultisia, Section } from "@/components/site/Blocs";
import { BandePhoto, Fin, OuverturePage } from "@/components/site/Compositions";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("a-propos");

export default function AProposPage() {
  return (
    <>
      <OuverturePage cle="a-propos" forme="bandeau" position="50% 45%">{null}</OuverturePage>
      <Section>
        <div className="sp-deux">
          <div className="sp-rangee-texte"><h2 className="sp-titre-3">Ce que nous voyons</h2><p>Beaucoup de projets agricoles démarrent sur un conseil entendu, un prix de l&apos;an passé, une moyenne trouvée quelque part. Le courage est là. Les chiffres, rarement. Et c&apos;est la famille qui paie l&apos;écart.</p></div>
          <div className="sp-rangee-texte"><h2 className="sp-titre-3">Ce que nous faisons</h2><p>Nous mettons au même endroit le calcul avant de commencer, le suivi pendant la campagne et le prix au moment de vendre. À côté de chaque montant, nous écrivons d&apos;où il vient.</p></div>
        </div>
      </Section>
      <BandePhoto photo="commercant-legumes" position="35% 40%" titre="Notre but tient en une phrase." texte="Qu'aucun projet agricole ne se décide plus à l'aveugle. Au Togo d'abord, puis partout où l'on cultive avec les mêmes questions." />
      <Section titre="Quatre règles que nous nous imposons.">
        <ol className="sp-numeros">
          <li><span><b>Une case vide vaut mieux qu&apos;un chiffre inventé.</b>Quand nous ne savons pas, nous l&apos;écrivons.</span></li>
          <li><span><b>Le mauvais cas s&apos;affiche en premier.</b>C&apos;est lui qui protège une famille, pas la bonne année.</span></li>
          <li><span><b>Un mot simple bat un mot savant.</b>Si une page demande un dictionnaire, elle est à refaire.</span></li>
          <li><span><b>Tes données restent les tiennes.</b>Nous vivons de l&apos;abonnement, pas de tes chiffres.</span></li>
        </ol>
      </Section>
      <Section ton="creux" titre="Et l'intelligence artificielle ?" texte="Nous l'utilisons beaucoup, avec une frontière nette entre ce qu'elle dit et ce que le logiciel calcule."><RegleCultisia /></Section>
      <Section titre="Une marque Orkedio." texte="Cultiso est conçu à Lomé, au Togo, par Orkedio, un studio qui crée des produits numériques pour l'Afrique.">
        <div className="sp-actions"><LienFleche href="/partenaires">Travailler avec nous</LienFleche><LienFleche href="/carrieres">Rejoindre l&apos;équipe</LienFleche><LienFleche href="/contact">Nous écrire</LienFleche></div>
      </Section>
      <Fin photo="usine-carnet" position="60% 40%" titre="Le plus parlant, c'est encore d'essayer." />
    </>
  );
}
