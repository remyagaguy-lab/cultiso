import MarketTicker from "@/components/cours-des-prix/MarketTicker";
import { chargerDonneesCoursDesPrix } from "@/components/cours-des-prix/donneesPrix";
import { TableauCours } from "@/components/marche-public/TableauCours";
import { jour } from "@/components/marche-public/jour";
import { LienFleche, Section } from "@/components/site/Blocs";
import { Fin } from "@/components/site/Compositions";
import { chargerMarche } from "@/lib/marche/lire-cours";

export const revalidate = 60;

export const metadata = {
  title: "Cours des prix agricoles | Cultiso",
  description: "Les prix relevés sur les marchés, par produit et par ville, avec leur date. En accès libre.",
  alternates: { canonical: "/cours-des-prix" },
};

export default async function CoursDesPrixPage() {
  const [{ initialData }, marche] = await Promise.all([chargerDonneesCoursDesPrix(), chargerMarche()]);
  const villes = new Set(marche.lignes.flatMap((l) => l.cours.villes.map((v) => v.ville))).size;
  const date = marche.lignes.reduce((d, l) => (l.cours.date > d ? l.cours.date : d), "");
  return (
    <>
      <MarketTicker data={initialData} />
      <section className="sp-bandeau sp-bandeau-nu"><div className="sp-int"><div className="sp-bandeau-texte">
        <h1>Combien ça vaut, et où.</h1>
        <p>{date ? `${marche.lignes.length} produits suivis dans ${villes} lieux. Dernier relevé le ${jour(date)}. ` : ""}Un prix ancien se vérifie sur place avant de décider.</p>
      </div></div></section>
      <div className="sp-int ct-page"><TableauCours lignes={marche.lignes} autres={marche.autres} panne={marche.panne} /></div>
      <Section ton="creux" titre="Un prix ne dit pas tout." texte="Compte le transport, les pertes et ton prix minimum avant de choisir un marché.">
        <div className="sp-actions"><LienFleche href="/blog/lire-un-prix-de-marche">Lire un prix de marché</LienFleche><LienFleche href="/blog/calculer-son-prix-minimum">Calculer son prix minimum</LienFleche><LienFleche href="/catalogue">Bien choisir chaque produit</LienFleche></div>
      </Section>
      <Fin photo="vendeuse-ignames" position="60% 50%" titre="Arrive au marché avec ton prix en tête." />
    </>
  );
}
