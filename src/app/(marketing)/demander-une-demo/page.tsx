import { FormulaireContact } from "@/components/site/FormulaireContact";
import { Photo } from "@/components/site/Photo";
import { lirePage, metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("demander-une-demo");
export default async function PageDemo() {
  const p = await lirePage("demander-une-demo");
  return (
    <div className="sp-int sp-form-page">
      <div>
        <h1>{p.titre}</h1><p>{p.texte}</p>
        <ol className="sp-numeros">
          <li><span><b>Tu nous laisses un contact</b>Deux lignes suffisent.</span></li>
          <li><span><b>Nous fixons un jour</b>À l&apos;heure qui t&apos;arrange, au téléphone ou en réunion.</span></li>
          <li><span><b>Nous regardons ton activité</b>Tes questions d&apos;abord, l&apos;outil ensuite. Aucun engagement.</span></li>
        </ol>
        {p.photo ? <Photo photo={p.photo} format="3x2" position="40% 40%" prioritaire /> : null}
      </div>
      <FormulaireContact demo />
    </div>
  );
}
