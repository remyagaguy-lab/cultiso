import { Logo } from "@/components/ui/Logo";
import { BasculeTheme } from "./BasculeTheme";
import { SectionLogo, SectionFormes } from "./SectionsIdentite";
import { SectionCouleur, SectionTypographie, SectionMiseEnPage, SectionMouvement } from "./SectionsStyle";
import { SectionDonnees, SectionVoix, SectionEspaces, SectionRegles, SectionIcones, SectionComposants } from "./SectionsUsage";

const SECTIONS = [
  ["logo", "Logo"], ["formes", "Formes"], ["couleur", "Couleur"], ["typographie", "Typographie"], ["mise-en-page", "Mise en page"], ["mouvement", "Mouvement"],
  ["donnees", "Données"], ["voix", "Voix"], ["marques-filles", "Espaces"], ["regles", "Règles"], ["iconographie", "Icônes"], ["composants", "Composants"],
] as const;

// Page publique (sans compte), non indexée, rendue côté serveur : le seul JavaScript est la bascule Clair / Nuit, les onglets
// et, à la fin de la page, le chargement différé des composants Ant Design.
export default function DesignSystemPage() {
  return (
    <div className="ds-page">
      <header className="ds-entete">
        <div className="ds-entete-int">
          <a href="/" className="ds-logo" aria-label="Cultiso, accueil">
            <span className="inline-flex [[data-theme=dark]_&]:hidden"><Logo size="sm" priority className="block" /></span>
            <span className="hidden [[data-theme=dark]_&]:inline-flex"><Logo size="sm" tone="on-dark" priority className="block" /></span>
          </a>
          <p className="ds-entete-titre">Design system v1</p>
          <div className="ds-entete-droite"><BasculeTheme /></div>
        </div>
        <nav className="ds-sommaire" aria-label="Sections du design system">
          <ul>
            {SECTIONS.map(([id, nom]) => (
              <li key={id}><a href={`#${id}`}>{nom}</a></li>
            ))}
          </ul>
        </nav>
      </header>

      <main className="ds-corps">
        <section className="ds-section" aria-labelledby="t-intro">
          <header>
            <p className="ds-surtitre">Version 1 · 19 décembre 2026</p>
            <h1 id="t-intro" className="t-display-md">Cultiso : l’agrobusiness sans improvisation</h1>
            <p className="ds-lead">Le design system est la référence de tout ce que la marque montre : application Web, application Android, documents pour la banque, réseaux. Il remplace l’ancienne palette (« Lin Minéral et Basalte »). Construit sur le logo final W4, en deux thèmes : Clair, sur le coton du logo, et Nuit, sur un vert presque noir.</p>
          </header>
          <ul className="ds-liste">
            <li><b>Rôles d’abord.</b> Une interface n’emploie que les rôles de couleur, jamais les gammes ni les valeurs de marque.</li>
            <li><b>Contraste.</b> Tout couple texte et fond passe 4,5:1 dans les deux thèmes.</li>
            <li><b>Contenu.</b> Français, montants en FCFA, nombres à la française. Chaque chiffre porte son origine. On ne montre que ce qui fonctionne : aucun témoignage, client ou chiffre inventé.</li>
          </ul>
        </section>
        <SectionLogo />
        <SectionFormes />
        <SectionCouleur />
        <SectionTypographie />
        <SectionMiseEnPage />
        <SectionMouvement />
        <SectionDonnees />
        <SectionVoix />
        <SectionEspaces />
        <SectionRegles />
        <SectionIcones />
        <SectionComposants />
      </main>
      <footer className="ds-pied">Cultiso, un projet Orkedio · Lomé, Togo · Les jetons viennent de <span className="ds-code">src/design-system/tokens.json</span></footer>
    </div>
  );
}
