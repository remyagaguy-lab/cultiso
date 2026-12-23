import { Section } from "@/components/site/Blocs";
import { ChercheFonctions } from "@/components/site/ChercheFonctions";
import { Fin, OuverturePage } from "@/components/site/Compositions";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("fonctionnalites");
export default function PageFonctionnalites() {
  return <><OuverturePage cle="fonctionnalites" forme="texte">{null}</OuverturePage><Section><ChercheFonctions /></Section><Fin photo="champ-melange" titre="Le plus simple, c'est d'essayer sur ton cas." /></>;
}
