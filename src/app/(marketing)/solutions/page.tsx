import { ListeLiens, Section } from "@/components/site/Blocs";
import { Champs, Fin, OuverturePage } from "@/components/site/Compositions";
import { SOLUTIONS } from "@/contenu/solutions";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("solutions");

export default function PageSolutions() {
  return (
    <>
      <OuverturePage cle="solutions" forme="affiche" position="30% 40%" />
      <Section titre="Selon ce que tu produis.">
        <Champs items={[
          { photo: "maraicher", titre: "Cultures", texte: "De la pépinière à la récolte, parcelle par parcelle.", href: "/solutions/cultures", position: "50% 50%" },
          { photo: "poules-batiment", titre: "Élevage", texte: "Chaque bande, son aliment, ses soins, son résultat.", href: "/solutions/elevage" },
          { photo: "pecheur", titre: "Pisciculture", texte: "Tes étangs, ton aliment, ta date de pêche.", href: "/solutions/pisciculture", position: "60% 12%" },
          { photo: "usine-carnet", titre: "Transformation", texte: "La matière achetée, le produit obtenu, le vrai coût.", href: "/solutions/transformation", position: "60% 50%" },
        ]} />
      </Section>
      <Section ton="creux" titre="Selon ta place dans l'activité."><ListeLiens items={[...SOLUTIONS.filter((s) => s.groupe === "situation").map((s) => ({ href: `/solutions/${s.slug}`, titre: s.nom, texte: s.resume })), { href: "/travailler-en-equipe", titre: "Plusieurs sites, plusieurs équipes", texte: "Un accès par poste, et la vue d'ensemble pour toi." }]} /></Section>
      <Section titre="Pas encore décidé ?" texte="Dix fiches courtes, une par activité : la durée, les premières dépenses, ce qui peut mal tourner et les questions à poser avant."><ListeLiens items={[{ href: "/filieres", titre: "Voir les fiches par activité", texte: "Tomate, maïs, soja, riz, manioc, igname, oignon, poulet, tilapia, gari." }]} /></Section>
      <Fin photo="champ-melange" titre="Commence par ta propre surface." />
    </>
  );
}
