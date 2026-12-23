import type { Metadata } from "next";
import "@/design-system/composants.css";
import "@/app/site.css";
import "@/app/site-grille.css";
import "@/app/site-scene.css";
import "@/app/site-marche.css";
import Link from "next/link";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ListeLiens } from "@/components/site/Blocs";
import { Photo } from "@/components/site/Photo";

export const metadata: Metadata = { title: "Page introuvable | Cultiso", robots: { index: false } };

export default function NotFound() {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow sp-page">
        <section className="sp-affiche">
          <div className="sp-affiche-texte">
            <h1>Rien ne pousse ici.</h1>
            <p>Cette page n&apos;existe pas, ou elle a changé d&apos;adresse. Le reste du champ est en bon état.</p>
            <Link href="/" className="cs-btn cs-btn-cta sp-btn-grand">Revenir à l&apos;accueil</Link>
          </div>
          <Photo photo="agricultrice-labour" position="70% 50%" prioritaire />
        </section>
        <section className="sp-section"><div className="sp-int">
          <ListeLiens items={[
            { href: "/cours-des-prix", titre: "Cours des prix", texte: "Les relevés des marchés, par produit et par ville." },
            { href: "/blog", titre: "Blog", texte: "Des analyses et des guides, avec leurs sources." },
            { href: "/centre-daide", titre: "Centre d'aide", texte: "Les réponses aux questions courantes." },
            { href: "/contact", titre: "Nous écrire", texte: "Dis-nous quel lien t'a mené ici, nous le réparerons." },
          ]} />
        </div></section>
      </main>
      <Footer />
    </div>
  );
}
