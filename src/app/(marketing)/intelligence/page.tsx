import { Points, Questions, Rangees, RegleCultisia, Section } from "@/components/site/Blocs";
import { BandePhoto, Fin, OuverturePage } from "@/components/site/Compositions";
import { Morceau } from "@/components/site/Ecrans";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("intelligence");

const DOMAINES = [
  { titre: "Produire", items: ["Cultures", "Élevage", "Pisciculture"] },
  { titre: "Protéger", items: ["Maladies et ravageurs des cultures", "Santé animale"] },
  { titre: "S'équiper", items: ["Sols, eau et climat", "Matériel et mécanisation"] },
  { titre: "Valoriser et gérer", items: ["Transformation", "Vente et marketing", "Économie de l'exploitation", "Droit et organisation"] },
];

export default function PageIntelligence() {
  return (
    <>
      <OuverturePage cle="intelligence" position="100% 40%" ecran={<Morceau cle="question" />} />
      <Section ton="creux" titre="Trois façons de t'en servir.">
        <Rangees niveau={3} items={[
          { id: "repondre", titre: "Tu poses une question de terrain", texte: "Une feuille qui jaunit, un poulet qui halète, une date de semis. Tu écris ou tu dictes, avec tes mots. Elle répond simplement et montre les documents qu'elle a lus.", visuel: <Morceau cle="terrain" /> },
          { id: "lire", titre: "Tu fais le point avec elle", texte: "« Est-ce que je tiens mon budget ? » Elle ouvre ta campagne, donne le total et désigne la ligne qui dépasse. Elle ne lit que ce que ton poste a le droit de voir.", visuel: <Morceau cle="lecture" /> },
          { id: "preparer", titre: "Tu dictes, elle prépare", texte: "« J'ai payé 36 000 francs d'engrais. » La dépense est rédigée. Tu vérifies le montant, tu confirmes, et c'est à ce moment-là seulement qu'elle compte.", visuel: <Morceau cle="saisie" /> },
        ]} />
      </Section>
      <Section ton="marque" titre="L'IA propose, le logiciel calcule, l'expert valide." texte="Une intelligence artificielle sait parler. Elle ne sait pas toujours compter. Alors, chez nous, elle ne compte pas."><RegleCultisia /></Section>
      <Section titre="Onze domaines, une seule conversation." texte="Tu n'as pas à choisir le bon spécialiste. Elle comprend de quoi tu parles et cherche au bon endroit.">
        <dl className="sp-domaines">{DOMAINES.map((d) => <div key={d.titre}><dt>{d.titre}</dt><dd>{d.items.join(", ")}</dd></div>)}</dl>
      </Section>
      <Section ton="creux" id="garanties">
        <div className="sp-deux">
          <div className="sp-rangee-texte"><h2 className="sp-titre-3">Ce qu&apos;elle fait toujours</h2><Points items={["Montrer les documents utilisés", "Demander ta confirmation avant d'enregistrer", "Laisser les totaux au moteur de calcul", "Dire quand elle ne sait pas"]} /></div>
          <div className="sp-rangee-texte"><h2 className="sp-titre-3">Ce qu&apos;elle ne fait pas</h2><ul className="sp-refus">{["Décider à ta place", "Remplacer un vétérinaire ou un agronome", "Promettre un rendement ou un crédit", "Ouvrir les finances à un poste qui n'y a pas droit"].map((x) => <li key={x}>{x}</li>)}</ul></div>
        </div>
      </Section>
      <BandePhoto photo="laboratoire-tomate" position="60% 40%" titre="Quand ça dépasse une machine, un humain prend le relais." texte="Une maladie qui s'étend, une dose à confirmer, un plan à signer : Cultisia résume ta situation et prépare la demande. Tu la relis avant qu'elle parte." />
      <Questions items={[
        { q: "Cultisia peut-elle se tromper ?", r: "Oui, comme toute intelligence artificielle. C'est pour cela qu'elle montre ses sources et qu'elle t'oriente vers un expert pour un traitement ou une décision lourde." },
        { q: "Puis-je lui parler au lieu d'écrire ?", r: "Oui, avec la saisie vocale, si ton navigateur la prend en charge." },
        { q: "Mes questions servent-elles à d'autres ?", r: "Non. Tes échanges restent dans ton espace. Une autre entreprise ne peut ni les lire ni les retrouver." },
        { q: "Combien ça coûte ?", r: "Cultisia fonctionne avec des crédits. Les montants seront publiés avec les tarifs, avant tout paiement." },
      ]} />
      <Fin photo="poules-parcours" position="50% 50%" titre="Pose-lui ta première question." />
    </>
  );
}
