import { Section } from "@/components/site/Blocs";
import { Fin, OuverturePage } from "@/components/site/Compositions";
import { VisiteGuidee } from "@/components/site/VisiteGuidee";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("visite-guidee");
export default function PageVisite() {
  return <><OuverturePage cle="visite-guidee" forme="texte">{null}</OuverturePage><Section><VisiteGuidee /></Section><Fin photo="agricultrice-labour" position="70% 50%" titre="Maintenant, mets ta ferme à la place d'Afi." /></>;
}
