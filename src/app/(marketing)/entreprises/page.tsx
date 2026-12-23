import Link from "next/link";
import { Morceau } from "@/components/site/Ecrans";
import { ListeLiens, Questions, Rangees, Section } from "@/components/site/Blocs";
import { Fin, OuverturePage } from "@/components/site/Compositions";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("entreprises");
const demo = <Link href="/demander-une-demo" className="cs-btn cs-btn-primary sp-btn-grand">Demander une démo</Link>;

export default function PageEntreprises() {
  return (
    <>
      <OuverturePage cle="entreprises" cote="droite" position="50% 40%" ecran={<Morceau cle="equipe" />}>{demo}</OuverturePage>
      <Section ton="creux">
        <Rangees items={[
          { titre: "Le bon accès pour chaque poste", texte: "Le responsable voit sa campagne. Le comptable voit les finances. L'équipe de terrain voit ses tâches. Toi, tu vois l'ensemble.", visuel: <Morceau cle="taches" /> },
          { titre: "Tu délègues, tu gardes la main", texte: "Une dépense notée par l'équipe attend l'accord de la personne qui en répond.", visuel: <Morceau cle="accord" /> },
          { titre: "Des partenaires bien informés", texte: "Tu peux ouvrir ton suivi à une banque ou à un projet. Tu choisis ce qu'il voit et tu retires l'accès quand tu veux.", visuel: <Morceau cle="planreel" />, points: ["Partage limité à ce que tu coches", "Chaque consultation est enregistrée"] },
        ]} />
      </Section>
      <Section titre="Ton organisation finance ou accompagne ?">
        <ListeLiens items={[
          { href: "/solutions/financeurs", titre: "Banques, microfinance et bailleurs", texte: "Lire un dossier, puis suivre son avancement." },
          { href: "/solutions/cooperatives", titre: "Coopératives et groupements", texte: "Des comptes clairs devant tous les membres." },
          { href: "/partenaires", titre: "Devenir partenaire", texte: "Travailler avec Cultiso sur ton territoire." },
        ]} />
      </Section>
      <Section ton="marque" titre="Tes données restent les tiennes.">
        <ul className="sp-regle">
          <li><h3>Séparées</h3><p>Chaque entreprise a son espace. Aucune autre entreprise n&apos;y a accès.</p></li>
          <li><h3>Jamais vendues</h3><p>Tes chiffres d&apos;exploitation ne sont ni vendus ni publiés.</p></li>
          <li><h3>Partagées si tu veux</h3><p>Un partage s&apos;ouvre, se limite et se retire. La décision est la tienne.</p></li>
        </ul>
      </Section>
      <Questions items={[
        { q: "Comment se passe la démo ?", r: "Tu laisses ton contact. Nous fixons une réunion et te montrons Cultiso sur une exploitation d'exemple, avec tes questions." },
        { q: "Combien de personnes peuvent travailler dessus ?", r: <>Cinq places de pilotage sont prévues dans l&apos;abonnement. L&apos;équipe de terrain est illimitée. <Link href="/tarifs">Voir les tarifs</Link>.</> },
      ]} />
      <Fin photo="usine-carnet" position="60% 40%" titre="Montre-nous comment tu travailles."><Link href="/demander-une-demo" className="cs-btn cs-btn-cta sp-btn-grand">Demander une démo</Link></Fin>
    </>
  );
}
