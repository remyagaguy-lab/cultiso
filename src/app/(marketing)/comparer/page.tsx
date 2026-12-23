import { Section } from "@/components/site/Blocs";
import { Fin, OuverturePage, SansAvec } from "@/components/site/Compositions";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("comparer");

const LIGNES: [string, string, string, string][] = [
  ["Marche sans réseau", "Oui", "Oui", "Il faut une connexion"],
  ["Coûte", "Le prix du cahier", "Souvent rien de plus", "Gratuit au départ, puis abonnement"],
  ["Additionne tout seul", "Non", "Oui, si la formule est juste", "Oui"],
  ["Compare au budget", "Non", "Si tu construis le tableau", "Oui, chaque jour"],
  ["Plusieurs personnes en même temps", "Non", "Difficile", "Oui, un accès par poste"],
  ["Connaît les prix des marchés", "Non", "Non", "Oui, ceux qui sont relevés"],
  ["Répond à une question agricole", "Non", "Non", "Oui, avec ses sources"],
  ["Si on le perd", "Tout est perdu", "Il faut une copie", "Les données restent dans ton compte"],
];
const NOMS = ["Cahier", "Tableur", "Cultiso"];

export default function PageComparer() {
  return (
    <>
      <OuverturePage cle="comparer" position="72% 50%" />
      <Section titre="Point par point." texte="Nous avons mis aussi les lignes où nous ne sommes pas les meilleurs.">
        <div className="sp-grille" role="region" aria-label="Comparaison du cahier, du tableur et de Cultiso" tabIndex={0}>
          <table>
            <thead><tr><td />{NOMS.map((n) => <th key={n} scope="col">{n}</th>)}</tr></thead>
            <tbody>{LIGNES.map(([n, ...v]) => <tr key={n}><th scope="row">{n}</th>{v.map((x, i) => <td key={NOMS[i]} data-formule={NOMS[i]}>{x}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </Section>
      <Section ton="creux" titre="Quand passer à autre chose ?" texte="Un cahier bien tenu vaut mieux qu'un logiciel abandonné. Voici les signes qu'il ne suffit plus.">
        <SansAvec sans="Le signe" avec="Ce que tu fais avec Cultiso" lignes={[
          { sujet: "L'argent", sans: "Tu ne peux pas dire ce qu'il reste sans tout reprendre.", avec: "Tu ouvres Gestion : le solde et l'écart au budget sont là." },
          { sujet: "L'équipe", sans: "Deux personnes notent la même dépense, ou personne ne la note.", avec: "Chacun note de son côté, tu confirmes une seule fois." },
          { sujet: "Les activités", sans: "Tomate, poulets et gari se mélangent dans les mêmes pages.", avec: "Chaque activité a son compte et son résultat." },
          { sujet: "Le financement", sans: "On te demande un dossier et tu n'as que des souvenirs.", avec: "Tu pars des chiffres de la dernière campagne." },
        ]} />
      </Section>
      <Section titre="Garde ton cahier pour commencer." texte="Beaucoup notent encore au champ sur papier, puis reportent le soir. C'est une bonne méthode : une campagne en double, et tu décides ensuite." />
      <Fin photo="champ-manioc" position="48% 30%" titre="Essaie avec une seule dépense, celle d'aujourd'hui." />
    </>
  );
}
