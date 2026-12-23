import { Rangees, Section, LienFleche } from "@/components/site/Blocs";
import { Champs, Fin, OuverturePage } from "@/components/site/Compositions";
import { Morceau } from "@/components/site/Ecrans";
import { Vitrine } from "@/components/site/Vitrine";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("produits");

export default function PageProduits() {
  return (
    <>
      <OuverturePage cle="produits" position="50% 35%" ecran={<Morceau cle="lecture" />} />
      <Section ton="marque" titre="Fais le tour." texte="Les cinq espaces travaillent ensemble. Les chiffres sont ceux d'une ferme d'exemple."><Vitrine depart="gestion" /></Section>
      <Section titre="Chaque espace répond à une question.">
        <Champs colonnes={3} format="3x2" items={[
          { photo: "carnet-champ", titre: "Projets", texte: "Est-ce que je me lance ? Simule, compare, prépare ton dossier.", href: "/produits/projets", position: "70% 50%" },
          { photo: "champ-manioc", titre: "Accueil", texte: "Qu'est-ce qui m'attend aujourd'hui ? Les tâches, les alertes, les décisions.", href: "/produits/accueil", position: "50% 30%" },
          { photo: "sarclage-houe", titre: "Gestion", texte: "Où en est ma campagne ? Les dépenses, les stocks, l'équipe, le terrain.", href: "/produits/gestion" },
          { photo: "vendeuse-ignames", titre: "Marché", texte: "À quel prix vendre ? Les relevés par ville, puis bientôt l'achat et la vente.", href: "/produits/marche" },
          { photo: "maraicher", titre: "Cultisia", texte: "Qu'est-ce que je fais ? Une réponse, ses sources, et ton accord.", href: "/intelligence", position: "50% 40%" },
          { photo: "laboratoire-tomate", titre: "Experts", texte: "Quelqu'un peut vérifier ? Un avis humain sur un plan ou un problème.", href: "/produits/experts" },
        ]} />
      </Section>
      <Section ton="creux" id="provenance">
        <Rangees items={[
          { titre: "Chaque chiffre dit d'où il vient", texte: "Une estimation n'est pas une mesure. Cultiso l'écrit à côté du montant, pour que tu saches sur quoi tu t'appuies.", visuel: <Morceau cle="provenance" />, points: ["Référence : une valeur vérifiée de l'activité", "Estimation : un ordre de grandeur, à confirmer", "Ta saisie : ce que tu as noté toi-même"] },
          { titre: "Ta simulation ne finit pas dans un tiroir", texte: "Elle devient ton budget. Ton budget devient ton suivi. Ton suivi te donne ton prix minimum. Tu n'as rien à recopier.", visuel: <Morceau cle="planreel" />, lien: { href: "/fonctionnalites", label: "Voir toutes les fonctionnalités" } },
        ]} />
      </Section>
      <Section titre="Compare avant de choisir." texte="Ton cahier et ton tableur font déjà une partie du travail. Regarde ce que tu gagnes, et ce que tu ne gagnes pas."><LienFleche href="/comparer">Cahier, tableur ou Cultiso</LienFleche></Section>
      <Fin photo="poules-parcours" position="60% 40%" titre="Un compte, cinq espaces, zéro recopie." />
    </>
  );
}
