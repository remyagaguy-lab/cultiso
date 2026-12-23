import { BoutonAppel, Questions, Rangees, Section } from "@/components/site/Blocs";
import { Fin, OuverturePage } from "@/components/site/Compositions";
import { Morceau } from "@/components/site/Ecrans";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("application-mobile");

export default function PageMobile() {
  return (
    <>
      <OuverturePage cle="application-mobile" position="40% 50%" ecran={<Morceau cle="taches" />} />
      <Section ton="creux" titre="Mets-le sur ton écran d'accueil." texte="Une icône à côté de tes autres applications, sans passer par un magasin et sans remplir la mémoire du téléphone.">
        <div className="sp-deux">
          <div className="sp-rangee-texte"><h3>Sur Android, avec Chrome</h3><ol className="sp-numeros"><li><span>Ouvre www.cultiso.com et connecte-toi.</span></li><li><span>Touche les trois points, en haut à droite.</span></li><li><span>Choisis « Ajouter à l&apos;écran d&apos;accueil ».</span></li></ol></div>
          <div className="sp-rangee-texte"><h3>Sur iPhone, avec Safari</h3><ol className="sp-numeros"><li><span>Ouvre www.cultiso.com et connecte-toi.</span></li><li><span>Touche le bouton de partage.</span></li><li><span>Choisis « Sur l&apos;écran d&apos;accueil ».</span></li></ol></div>
        </div>
      </Section>
      <Section>
        <Rangees items={[
          { titre: "Tu dictes, les mains occupées", texte: "Une dépense, une observation, une question : la voix va plus vite que le clavier au milieu d'une parcelle.", visuel: <Morceau cle="saisie" /> },
          { titre: "Ton équipe n'a besoin que d'un lien", texte: "Tu invites Yao, il ouvre le lien et voit ses tâches du jour. Rien d'autre à apprendre.", visuel: <Morceau cle="equipe" /> },
        ]} />
      </Section>
      <Questions items={[
        { q: "L'application Android est-elle disponible ?", r: "Pas encore. Nous la construisons. Elle sera annoncée ici et sur notre chaîne WhatsApp." },
        { q: "Est-ce que ça marche sans connexion ?", r: "Pas aujourd'hui : il faut du réseau pour ouvrir et enregistrer. Le travail hors connexion est l'une des raisons d'être de la future application." },
        { q: "Mon téléphone est ancien. Est-ce un problème ?", r: "Un navigateur à jour suffit. Si une page s'affiche mal, écris-nous le modèle de ton téléphone." },
      ]} />
      <Fin photo="sarclage-houe" position="55% 50%" titre="Ouvre-le maintenant, sur ce téléphone."><BoutonAppel dore note /></Fin>
    </>
  );
}
