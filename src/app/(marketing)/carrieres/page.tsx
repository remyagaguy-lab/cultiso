import Link from "next/link";
import { Points, Section } from "@/components/site/Blocs";
import { Champs, Fin, OuverturePage } from "@/components/site/Compositions";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("carrieres");
const candidater = <Link href="/contact" className="cs-btn cs-btn-cta sp-btn-grand">Proposer mon aide</Link>;

export default function CarrieresPage() {
  return (
    <>
      <OuverturePage cle="carrieres" forme="affiche" position="50% 50%">{candidater}</OuverturePage>
      <Section titre="Les profils que nous cherchons." texte="Il n'y a pas de poste ouvert à cette date. Nous gardons les candidatures et nous recontactons quand un besoin se précise.">
        <Champs colonnes={3} format="3x2" items={[
          { photo: "laboratoire-tomate", titre: "Experts agricoles", texte: "Agronomes, vétérinaires, zootechniciens, technologues : relire des plans et répondre aux questions du terrain.", position: "60% 40%" },
          { photo: "vendeuse-ignames", titre: "Relais de marché", texte: "Relever les prix dans ta ville, avec la bonne unité et la bonne date." },
          { photo: "carnet-champ", titre: "Produit et données", texte: "Développer le logiciel, les calculs et les données agricoles, avec le studio Orkedio à Lomé.", position: "70% 50%" },
        ]} />
      </Section>
      <Section ton="creux">
        <div className="sp-deux">
          <div className="sp-rangee-texte"><h2 className="sp-titre-3">Ce qu&apos;on regarde</h2><Points items={["Ce que tu as déjà fait, même petit", "Ta façon d'expliquer simplement", "Ton honnêteté quand tu ne sais pas"]} /></div>
          <div className="sp-rangee-texte"><h2 className="sp-titre-3">Ce qu&apos;il faut nous écrire</h2><Points items={["Ton métier et ta ville", "Une chose que tu améliorerais dans Cultiso", "Un lien ou un exemple de ton travail"]} /></div>
        </div>
      </Section>
      <Fin photo="champ-manioc" position="48% 30%" titre="Tu connais le terrain ? On a des choses à apprendre de toi.">{candidater}</Fin>
    </>
  );
}
