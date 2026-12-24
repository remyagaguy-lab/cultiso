import Link from "next/link";
import { BoutonAppel, LienFleche, NoteExemple, RegleCultisia, Section } from "@/components/site/Blocs";
import { BandePhoto, Champs, Fin, GrilleLecture, Metiers, SansAvec, ScenePhoto } from "@/components/site/Compositions";
import { Morceau } from "@/components/site/Ecrans";
import { Profils } from "@/components/site/Profils";
import { Vitrine } from "@/components/site/Vitrine";
import { lireArticles, lireCategories } from "@/lib/site/articles";
import { lirePage, metaPage } from "@/lib/site/pages";
import { enCarte } from "@/lib/site/types";

export const revalidate = 300;
export const generateMetadata = () => metaPage("accueil");

export default async function PageAccueil() {
  const [page, articles, categories] = await Promise.all([lirePage("accueil"), lireArticles(), lireCategories()]);
  return (
    <>
      <section className="sp-accueil">
        <div className="sp-int">
          <div className="sp-accueil-texte">
            <h1>{page.titre}</h1>
            <p>{page.texte}</p>
            <BoutonAppel note />
            <LienFleche href="/visite-guidee">Faire la visite guidée</LienFleche>
          </div>
          {page.photo ? <ScenePhoto photo={page.photo} prioritaire><Morceau cle="taches" /></ScenePhoto> : <Metiers />}
        </div>
      </section>

      <Section ton="marque" titre="Une semaine à la ferme, sous tes yeux." texte="Un message part, une tâche arrive, le stock remonte, le budget suit. Regarde l'équipe travailler, ou choisis un espace.">
        <Vitrine depart="gestion" />
      </Section>

      <Section titre="Cultiso t'accompagne du début à la fin." texte="Avant de te lancer, pendant le travail, quand un problème arrive et le jour de la vente.">
        <Champs items={[
          { photo: "carnet-champ", titre: "Préparer", texte: "Tu as une idée ? Choisis l'activité et la taille. Tu vois ce qu'il faut réunir, le temps que ça prend et ce qui peut mal tourner.", href: "/produits/projets", position: "78% 50%" },
          { photo: "maraicher", titre: "Produire", texte: "Nourrir, arroser, soigner, récolter : chaque journée a sa liste. Rien n'est oublié, même quand tu n'es pas là.", href: "/produits/gestion", position: "50% 50%" },
          { photo: "laboratoire-tomate", titre: "Demander conseil", texte: "Une bête malade, une feuille tachée, un doute ? Cultisia te répond tout de suite. Si c'est sérieux, un expert prend le relais.", href: "/intelligence", position: "78% 40%" },
          { photo: "commercant-legumes", titre: "Vendre", texte: "Regarde les prix relevés dans les villes avant de te déplacer. Tu choisis où vendre, et quand.", href: "/produits/marche", position: "35% 40%" },
        ]} />
      </Section>

      <Section titre="Tu notes une fois. Tout le reste suit." texte="Kodjo achète deux sacs d'aliment. Le magasin est à jour, la dépense est notée et l'équipe sait qu'elle peut nourrir les poulets demain.">
        <div className="sp-bento">
          <article className="sp-case sp-case-large">
            <div className="sp-case-texte"><h3>Projets : vérifier avant de se lancer</h3><p>Une bonne année, une année normale, une mauvaise : regarde les trois avant de dépenser le premier franc.</p><LienFleche href="/produits/projets">Découvrir Projets</LienFleche></div>
            <Morceau cle="scenarios" />
          </article>
          <article className="sp-case">
            <div className="sp-case-texte"><h3>Accueil : la journée est prête</h3><p>Ce qui presse d&apos;abord. Le reste peut attendre.</p><LienFleche href="/produits/accueil">Découvrir Accueil</LienFleche></div>
            <Morceau cle="tachesVolaille" />
          </article>
          <article className="sp-case">
            <div className="sp-case-texte"><h3>Marché : le prix avant le camion</h3><p>Les relevés par produit et par ville, avec leur date.</p><LienFleche href="/produits/marche">Découvrir Marché</LienFleche></div>
            <Morceau cle="prix" />
          </article>
          <article className="sp-case sp-case-large">
            <div className="sp-case-texte"><h3>Gestion : le magasin ne ment plus</h3><p>Ce qui est entré, ce qui est sorti, ce qui reste. Et l&apos;alerte avant la rupture.</p><LienFleche href="/produits/gestion">Découvrir Gestion</LienFleche></div>
            <Morceau cle="stocksVolaille" />
          </article>
        </div>
        <NoteExemple />
      </Section>

      <Section ton="creux" titre="Pose ta question. Cultisia répond et montre ses sources." texte="Tu parles ou tu écris, comme à un conseiller. Elle cherche dans ses documents, tient compte de ton activité, et attend ton accord avant de noter quoi que ce soit.">
        <div className="sp-ia">
          <ScenePhoto photo="poules-parcours" position="50% 50%"><Morceau cle="terrain" /></ScenePhoto>
          <div><RegleCultisia /><div className="sp-hero-lien"><LienFleche href="/intelligence">Découvrir Cultisia</LienFleche></div></div>
        </div>
      </Section>

      <Section titre="Par où commencer ? Ça dépend de toi.">
        <Profils items={[
          { cle: "projet", nom: "Je prépare un projet", phrase: "Tu as un terrain, une envie, un peu d'épargne. Vérifie que ça tient avant de te lancer.", href: "/solutions/porteurs-de-projet", lien: "Pour les porteurs de projet", scene: <ScenePhoto photo="portrait-houe" format="3x2" cote="droite"><Morceau cle="scenarios" /></ScenePhoto> },
          { cle: "exploitant", nom: "Je dirige une exploitation", phrase: "Tu gères déjà une ferme, un élevage ou des étangs. Garde l'œil sur tout, même à distance.", href: "/solutions/exploitants", lien: "Pour les exploitants", scene: <ScenePhoto photo="pecheur" format="3x2" position="50% 12%" cote="droite"><Morceau cle="tachesEtang" /></ScenePhoto> },
          { cle: "cooperative", nom: "Nous sommes une coopérative", phrase: "Le magasinier, le trésorier et le bureau voient enfin la même chose.", href: "/solutions/cooperatives", lien: "Pour les coopératives", scene: <ScenePhoto photo="equipe-labour" format="3x2" cote="droite"><Morceau cle="equipeCoop" /></ScenePhoto> },
          { cle: "transformateur", nom: "Je transforme ma récolte", phrase: "Gari, jus, huile, farine : suis chaque fournée, de la matière au produit fini.", href: "/solutions/transformation", lien: "Pour la transformation", scene: <ScenePhoto photo="usine-carnet" format="3x2" cote="droite"><Morceau cle="lotGari" /></ScenePhoto> },
          { cle: "financeur", nom: "Nous finançons l'agriculture", phrase: "Un dossier lisible, et un suivi que l'entrepreneur accepte de partager.", href: "/solutions/financeurs", lien: "Pour les financeurs", scene: <ScenePhoto photo="parcelles-ciel" format="3x2" cote="droite"><Morceau cle="provenance" /></ScenePhoto> },
        ]} />
      </Section>

      <Section ton="creux" titre="Ton cahier t'a bien servi. Il a une limite.">
        <SansAvec sans="Avec un cahier" avec="Avec Cultiso" lignes={[
          { sujet: "Le travail du jour", sans: "Tu appelles chacun pour dire quoi faire, puis pour vérifier.", avec: "Chacun voit ses tâches sur son téléphone. Tu vois ce qui est fait." },
          { sujet: "Le magasin", sans: "On va compter les sacs.", avec: "Le reste s'affiche, avec la date du prochain achat." },
          { sujet: "Une maladie", sans: "On demande au voisin et on espère.", avec: "Tu décris le problème, tu as une première réponse et un expert à qui parler." },
          { sujet: "Les dépenses", sans: "Elles sont notées, si le cahier est sous la main.", avec: "Tu les dictes. Elles se rangent dans la bonne activité." },
          { sujet: "La vente", sans: "On prend le prix qu'on te propose.", avec: "Tu compares les prix des villes et tu connais ton minimum." },
        ]} />
        <div className="sp-hero-lien"><LienFleche href="/comparer">Voir la comparaison complète</LienFleche></div>
      </Section>

      <BandePhoto photo="marchande-commande" position="40% 40%" titre="Les prix des marchés, ouverts à tous." texte="Par produit, par ville, avec la date du relevé. Pas besoin de compte pour savoir ce que vaut ta récolte.">
        <Link href="/cours-des-prix" className="cs-btn sp-btn-grand cs-btn-cta">Voir les prix</Link>
      </BandePhoto>

      <Section>
        <div className="sp-tete-ligne"><h2>Lis avant de décider.</h2><LienFleche href="/blog">Tous les articles</LienFleche></div>
        <GrilleLecture articles={articles.slice(0, 3).map(enCarte)} categories={categories} />
      </Section>

      <Fin photo="agricultrice-labour" position="70% 50%" titre="Ton business agricole mérite un vrai outil de travail." />
    </>
  );
}
