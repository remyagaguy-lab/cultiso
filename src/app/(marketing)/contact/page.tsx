import { ListeLiens, Section } from "@/components/site/Blocs";
import { FormulaireContact } from "@/components/site/FormulaireContact";
import { Photo } from "@/components/site/Photo";
import { WHATSAPP_CONTACT_URL } from "@/components/layout/marketing-nav";
import { lirePage, metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("contact");
export default async function PageContact() {
  const p = await lirePage("contact");
  return (
    <>
      <div className="sp-int sp-form-page">
        <div>
          <h1>{p.titre}</h1><p>{p.texte}</p>
          {p.photo ? <Photo photo={p.photo} format="3x2" position="60% 35%" prioritaire /> : null}
          <p>Pour les nouvelles, suis la <a className="sp-lien" href={WHATSAPP_CONTACT_URL} target="_blank" rel="noopener noreferrer">chaîne WhatsApp de Cultiso</a>.</p>
        </div>
        <FormulaireContact />
      </div>
      <Section ton="creux" titre="Peut-être plus rapide.">
        <ListeLiens items={[{ href: "/centre-daide", titre: "Centre d'aide", texte: "Mot de passe, simulation, équipe, prix : les réponses courantes." }, { href: "/demander-une-demo", titre: "Demander une démo", texte: "Une réunion pour voir Cultiso sur ton cas." }]} />
      </Section>
    </>
  );
}
