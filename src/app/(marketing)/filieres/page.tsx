import { Section } from "@/components/site/Blocs";
import { Champs, Fin, OuverturePage } from "@/components/site/Compositions";
import { FILIERES } from "@/contenu/filieres";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("filieres");
export default function PageFilieres() {
  return (
    <>
      <OuverturePage cle="filieres" forme="texte">{null}</OuverturePage>
      {(["Cultures", "Élevage et poisson", "Transformation"] as const).map((g, i) => (
        <Section key={g} titre={g} ton={i === 1 ? "creux" : "clair"}>
          <Champs items={FILIERES.filter((f) => f.famille === g).map((f) => ({ photo: f.photo, position: f.position, titre: f.nom, texte: f.accroche, href: `/filieres/${f.slug}` }))} />
        </Section>
      ))}
      <Fin photo="portrait-houe" position="62% 40%" titre="Une fiche donne des repères. Ta simulation donne ta réponse." />
    </>
  );
}
