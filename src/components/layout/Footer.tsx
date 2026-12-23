import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { COLONNES_PIED, LIENS_LEGAUX } from "./marketing-nav";

export const Footer = () => (
  <footer className="cs-pied sp-pied">
    <div className="sp-pied-haut">
      <div className="cs-pied-marque">
        <Link href="/" aria-label="Cultiso, accueil" className="inline-flex"><Logo size="md" tone="on-dark" /></Link>
        <p>Le logiciel de l&apos;entreprise agricole : cultures, élevage, poisson et transformation, de la préparation à la vente.</p>
        <p>Une marque Orkedio, à Lomé, au Togo.</p>
        <p className="sp-pied-reseaux">
          <a href="https://www.linkedin.com/company/cultiso" target="_blank" rel="noopener noreferrer">LinkedIn</a>
          <a href="https://www.facebook.com/cultiso" target="_blank" rel="noopener noreferrer">Facebook</a>
        </p>
      </div>
      {COLONNES_PIED.map((c) => (
        <nav key={c.titre} className="cs-pied-col" aria-label={c.titre}>
          <h2>{c.titre}</h2>
          <ul>
            {c.liens.map((l) => (
              <li key={l.href}>
                {l.externe ? <a href={l.href} target="_blank" rel="noopener noreferrer">{l.titre}</a> : <Link href={l.href}>{l.titre}</Link>}
              </li>
            ))}
          </ul>
        </nav>
      ))}
    </div>
    <div className="cs-pied-bas">
      <span>© {new Date().getFullYear()} Cultiso, Orkedio. Conçu par <a href="https://remyaga.com/portfolio" target="_blank" rel="noopener noreferrer" className="sp-souligne">Remyaga Guy</a></span>
      <span className="cs-pied-liens sp-pied-legal">{LIENS_LEGAUX.map((l) => <Link key={l.href} href={l.href}>{l.label}</Link>)}</span>
    </div>
  </footer>
);
