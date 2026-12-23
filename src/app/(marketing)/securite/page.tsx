import Link from "next/link";
import { Questions, Rangees, Section } from "@/components/site/Blocs";
import { Fin, OuverturePage } from "@/components/site/Compositions";
import { Morceau } from "@/components/site/Ecrans";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("securite");

export default function PageSecurite() {
  return (
    <>
      <OuverturePage cle="securite" forme="bandeau">{null}</OuverturePage>
      <Section ton="marque" titre="Trois engagements, vérifiables.">
        <ul className="sp-regle">
          <li><h3>Chacun chez soi</h3><p>Chaque entreprise a son espace. La séparation est appliquée par la base de données elle-même, pas seulement par l&apos;écran.</p></li>
          <li><h3>Rien à vendre</h3><p>Tes chiffres ne sont ni vendus, ni publiés, ni montrés à une autre entreprise. Nous vivons de l&apos;abonnement.</p></li>
          <li><h3>Tu ouvres, tu refermes</h3><p>Un partage porte sur ce que tu as coché. Tu peux le retirer à tout moment, et chaque consultation est enregistrée.</p></li>
        </ul>
      </Section>
      <Section>
        <Rangees items={[
          { titre: "Le poste décide de ce qu'on voit", texte: "Une personne de terrain voit ses tâches. Un comptable voit les finances. Personne ne voit plus que ce dont il a besoin.", visuel: <Morceau cle="equipe" /> },
          { titre: "Cultisia respecte les mêmes portes", texte: "Si un poste n'a pas accès aux finances, l'intelligence artificielle ne les lui dit pas non plus.", visuel: <Morceau cle="lecture" /> },
        ]} />
      </Section>
      <Section ton="creux">
        <div className="sp-deux">
          <div className="sp-rangee-texte"><h2 className="sp-titre-3">De notre côté</h2><p>Les échanges avec le site sont chiffrés. Ton mot de passe n&apos;est jamais lisible, même par nous. Le formulaire d&apos;inscription est protégé contre les robots.</p></div>
          <div className="sp-rangee-texte"><h2 className="sp-titre-3">Du tien</h2><p>Choisis un mot de passe que tu n&apos;utilises nulle part ailleurs. Invite chaque personne avec son propre compte. Retire l&apos;accès de quelqu&apos;un le jour où il quitte l&apos;équipe.</p></div>
        </div>
      </Section>
      <Questions items={[
        { q: "L'équipe de Cultiso peut-elle voir mes chiffres ?", r: "Notre administration affiche ton compte et tes usages, par exemple la date de création ou le nombre d'activités. Elle n'affiche ni tes dépenses, ni tes ventes, ni tes marges." },
        { q: "Puis-je récupérer mes données ?", r: <>Oui. Un plan s&apos;exporte en PDF depuis Projets. Pour une copie plus complète, <Link href="/contact">écris-nous</Link>.</> },
        { q: "J'ai trouvé une faille. À qui le dire ?", r: <>Merci de nous <Link href="/contact">écrire</Link> avant d&apos;en parler ailleurs, avec les étapes pour la reproduire.</> },
      ]} />
      <Fin photo="champ-manioc" position="48% 30%" titre="Tes informations t'appartiennent. Range-les au bon endroit." />
    </>
  );
}
