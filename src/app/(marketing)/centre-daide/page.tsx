import Link from "next/link";
import { Section } from "@/components/site/Blocs";
import { CentreAide } from "@/components/site/CentreAide";
import { Fin, OuverturePage } from "@/components/site/Compositions";
import { lireAide } from "@/lib/site/aide";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("centre-daide");
export default async function PageAide() {
  const { questions, rubriques } = await lireAide();
  return (
    <>
      <OuverturePage cle="centre-daide" forme="texte">{null}</OuverturePage>
      <Section><CentreAide questions={questions} rubriques={rubriques} /></Section>
      <Fin photo="commercant-legumes" position="40% 40%" titre="Tu n'as pas trouvé ? Demande à quelqu'un."><Link href="/contact" className="cs-btn cs-btn-cta sp-btn-grand">Nous écrire</Link></Fin>
    </>
  );
}
