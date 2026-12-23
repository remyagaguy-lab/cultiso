import Link from "next/link";
import { APPEL } from "@/components/layout/marketing-nav";
import { LienFleche, Points, Questions, Section } from "@/components/site/Blocs";
import { BandePhoto, Fin, OuverturePage } from "@/components/site/Compositions";
import { metaPage } from "@/lib/site/pages";

export const revalidate = 300;
export const generateMetadata = () => metaPage("tarifs");

const LIGNES: [string, string, string, string][] = [
  ["Cours des prix", "Oui", "Oui", "Oui"],
  ["Simulation de projet", "Une offerte", "Oui", "Lecture des dossiers partagés"],
  ["Suivi des campagnes et des dépenses", "Non", "Oui", "Suivi partagé par l'entrepreneur"],
  ["Personnes qui pilotent", "Toi", "5 places incluses", "Selon l'accord"],
  ["Équipe de terrain", "Non", "Illimitée, gratuite", "Sans objet"],
  ["Comptable, conseiller, financeur", "Non", "Accès gratuit", "Sans objet"],
  ["Cultisia", "Avec des crédits", "Avec des crédits", "Avec des crédits"],
];

export default function PageTarifs() {
  return (
    <>
      <OuverturePage cle="tarifs" forme="texte">{null}</OuverturePage>
      <Section>
        <div className="sp-offres">
          <article className="sp-offre">
            <h2>Découvrir</h2>
            <p>Pour vérifier une idée avant de se lancer.</p>
            <p className="sp-offre-prix">Gratuit<small>Sans limite de durée</small></p>
            <Points items={["Un compte personnel", "Une première simulation complète", "Les cours des prix"]} />
            <Link href={APPEL.href} className="cs-btn cs-btn-outline cs-btn-plein">{APPEL.label}</Link>
          </article>
          <article className="sp-offre sp-offre-forte">
            <h2>Entreprise</h2>
            <p>Pour tenir l&apos;exploitation toute l&apos;année.</p>
            <p className="sp-offre-prix">Au mois<small>Montant annoncé en 2027</small></p>
            <Points items={["5 places de pilotage incluses", "Équipe de terrain illimitée et gratuite", "Comptable, conseiller et financeur invités sans frais", "Pause possible hors saison"]} />
            <Link href={APPEL.href} className="cs-btn cs-btn-cta cs-btn-plein">{APPEL.label}</Link>
          </article>
          <article className="sp-offre">
            <h2>Organisation</h2>
            <p>Pour les banques, les projets et les ONG.</p>
            <p className="sp-offre-prix">Sur accord<small>Selon le nombre de dossiers</small></p>
            <Points items={["Lecture des dossiers partagés", "Suivi du plan face au réel", "Présentation et mise en route"]} />
            <Link href="/demander-une-demo" className="cs-btn cs-btn-outline cs-btn-plein">Demander une démo</Link>
          </article>
        </div>
      </Section>
      <BandePhoto photo="equipe-labour" titre="Qui travaille au champ ne coûte rien." texte="Tu paies pour les personnes qui pilotent l'entreprise ou touchent à l'argent. L'équipe de terrain est gratuite, sans limite de nombre."><LienFleche href="/produits/gestion">Voir comment l&apos;équipe travaille</LienFleche></BandePhoto>
      <Section titre="Ce que chaque formule comprend.">
        <div className="sp-grille" role="region" aria-label="Comparaison des formules" tabIndex={0}>
          <table>
            <thead><tr><td /><th scope="col">Découvrir</th><th scope="col">Entreprise</th><th scope="col">Organisation</th></tr></thead>
            <tbody>{LIGNES.map(([n, ...v]) => <tr key={n}><th scope="row">{n}</th>{v.map((x, i) => <td key={i} data-formule={["Découvrir", "Entreprise", "Organisation"][i]}>{x}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </Section>
      <Questions items={[
        { q: "Pourquoi le montant n'est-il pas affiché ?", r: "Parce qu'il n'est pas encore fixé. Nous le décidons après avoir échangé avec des exploitants, et nous l'afficherons ici avant tout paiement." },
        { q: "Qui occupe une place payante ?", r: "Qui touche à l'argent ou pilote une activité occupe une place. Qui exécute ne coûte rien. Aucune place payante n'est ajoutée sans ta confirmation." },
        { q: "Que se passe-t-il hors saison ?", r: "Tu pourras mettre l'abonnement en pause entre deux campagnes, sans perdre tes données." },
        { q: "Et les experts ?", r: "Leur avis est payé à part, à la demande. Tu connais le prix avant d'envoyer." },
      ]} />
      <Fin photo="portrait-houe" position="60% 30%" titre="Commence par le gratuit. Tu verras bien." />
    </>
  );
}
