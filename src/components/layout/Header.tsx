"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AltArrowDownIcon, AltArrowLeftIcon, AltArrowRightIcon, ArrowRightIcon, CloseIcon, HamburgerMenuIcon } from "@solar-icons/react/linear";
import { Logo } from "@/components/ui/Logo";
import { APPEL, DISCUTER, LIENS_DIRECTS, MENUS, type EntreeMenu, type LienNavigation } from "./marketing-nav";
import { IconeNav } from "./IconeNav";
import { Photo } from "@/components/site/Photo";

type Cle = EntreeMenu["cle"];

function LienMenu({ lien, onClick }: { lien: LienNavigation; onClick: () => void }) {
  return (
    <Link href={lien.href} onClick={onClick} className="sp-menu-lien">
      {lien.icone ? <span className="sp-menu-icone"><IconeNav nom={lien.icone} className="sp-ic" /></span> : null}
      <span className="sp-menu-texte">
        <span className="sp-menu-titre">{lien.titre}</span>
        {lien.description ? <span className="sp-menu-desc">{lien.description}</span> : null}
      </span>
    </Link>
  );
}

/** Barre du site public : méga-menus au survol et au clic sur ordinateur, menu à deux niveaux sur tablette et téléphone. */
export const Header = () => {
  const chemin = usePathname() ?? "/";
  const [ouvert, setOuvert] = useState<Cle | null>(null);
  const [epingle, setEpingle] = useState(false);
  const [tiroir, setTiroir] = useState(false);
  const [niveau, setNiveau] = useState<Cle | null>(null);
  const ref = useRef<HTMLElement>(null);
  const boutonTiroir = useRef<HTMLButtonElement>(null);
  const boutons = useRef<Partial<Record<Cle, HTMLButtonElement | null>>>({});
  const minuteur = useRef<ReturnType<typeof setTimeout> | null>(null);

  const garder = useCallback(() => {
    if (minuteur.current) clearTimeout(minuteur.current);
    minuteur.current = null;
  }, []);
  const fermer = useCallback(() => {
    garder();
    setOuvert(null);
    setEpingle(false);
  }, [garder]);
  const fermerTiroir = useCallback(() => {
    setTiroir(false);
    setNiveau(null);
  }, []);
  const fermerBientot = () => {
    if (epingle) return;
    garder();
    minuteur.current = setTimeout(() => setOuvert(null), 180);
  };
  const survoler = (cle: Cle, type: string) => {
    if (type !== "mouse") return;
    garder();
    // Un court délai à la première ouverture : traverser la barre ne déclenche rien.
    if (ouvert) setOuvert(cle);
    else minuteur.current = setTimeout(() => setOuvert(cle), 90);
  };

  useEffect(() => {
    const dehors = (e: PointerEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) fermer();
    };
    const touche = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (tiroir) {
        fermerTiroir();
        boutonTiroir.current?.focus();
      } else if (ouvert) {
        const cle = ouvert;
        fermer();
        boutons.current[cle]?.focus();
      }
    };
    document.addEventListener("pointerdown", dehors);
    document.addEventListener("keydown", touche);
    return () => {
      document.removeEventListener("pointerdown", dehors);
      document.removeEventListener("keydown", touche);
    };
  }, [fermer, fermerTiroir, ouvert, tiroir]);

  useEffect(() => {
    if (!tiroir) return undefined;
    const avant = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // Passer en grand écran referme le menu du téléphone (sinon la page resterait bloquée).
    const large = window.matchMedia?.("(min-width: 1024px)");
    const surLarge = () => large?.matches && fermerTiroir();
    large?.addEventListener("change", surLarge);
    return () => {
      document.body.style.overflow = avant;
      large?.removeEventListener("change", surLarge);
    };
  }, [tiroir, fermerTiroir]);

  useEffect(() => garder, [garder]);

  const actif = (href: string) => chemin === href || chemin.startsWith(`${href}/`);
  const sousMenu = MENUS.find((m) => m.cle === niveau);

  return (
    <header ref={ref} className="sp-entete">
      <div className="sp-entete-barre">
        <Link href="/" aria-label="Cultiso, accueil" className="sp-entete-logo" onClick={() => { fermer(); fermerTiroir(); }}>
          <span className="inline-flex [[data-theme=dark]_&]:hidden"><Logo size="md" tone="on-light" priority /></span>
          <span className="hidden [[data-theme=dark]_&]:inline-flex"><Logo size="md" tone="on-dark" priority /></span>
        </Link>

        <nav aria-label="Navigation principale" className="sp-entete-nav" onPointerLeave={fermerBientot}>
          {MENUS.map((m) => (
            <button
              key={m.cle}
              ref={(el) => { boutons.current[m.cle] = el; }}
              type="button"
              className={`sp-entete-lien${actif(m.href) ? " sp-actif" : ""}`}
              aria-expanded={ouvert === m.cle}
              aria-controls={`menu-${m.cle}`}
              onPointerEnter={(e) => survoler(m.cle, e.pointerType)}
              onClick={() => {
                if (ouvert === m.cle && epingle) return fermer();
                garder();
                setOuvert(m.cle);
                setEpingle(true);
              }}
            >
              {m.label}
              <AltArrowDownIcon className="sp-chevron" aria-hidden="true" />
            </button>
          ))}
          {LIENS_DIRECTS.map((l) => (
            <Link key={l.href} href={l.href} className={`sp-entete-lien${actif(l.href) ? " sp-actif" : ""}`} aria-current={chemin === l.href ? "page" : undefined} onPointerEnter={fermerBientot} onClick={fermer}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="sp-entete-actions">
          <Link href="/login" className="sp-entete-lien sp-large" onClick={fermer}>Se connecter</Link>
          <Link href={DISCUTER.href} className="cs-btn cs-btn-sm cs-btn-outline sp-tres-large" onClick={fermer}>{DISCUTER.label}</Link>
          <Link href={APPEL.href} className="cs-btn cs-btn-sm cs-btn-primary" onClick={() => { fermer(); fermerTiroir(); }}>{APPEL.court}</Link>
          <button
            ref={boutonTiroir}
            type="button"
            className="cs-iconbtn sp-etroit"
            aria-label={tiroir ? "Fermer le menu" : "Ouvrir le menu"}
            aria-expanded={tiroir}
            aria-controls="menu-mobile"
            onClick={() => (tiroir ? fermerTiroir() : setTiroir(true))}
          >
            {tiroir ? <CloseIcon className="sp-ic" /> : <HamburgerMenuIcon className="sp-ic" />}
          </button>
        </div>
      </div>

      {MENUS.filter((m) => m.cle === ouvert).map((m) => (
        <div key={m.cle} id={`menu-${m.cle}`} role="region" aria-label={`Menu ${m.label}`} className="sp-mega" onPointerEnter={garder} onPointerLeave={fermerBientot}>
          <div className="sp-mega-int">
            <div className="sp-mega-cols">
              {m.colonnes.map((c) => (
                <div key={c.titre} className="sp-mega-col">
                  <p className="sp-mega-titre">{c.titre}</p>
                  <ul>
                    {c.liens.map((l) => <li key={l.titre}><LienMenu lien={l} onClick={fermer} /></li>)}
                  </ul>
                </div>
              ))}
            </div>
            <Link href={m.vedette.href} onClick={fermer} className="sp-mega-vedette">
              <Photo photo={m.vedette.photo} position={m.vedette.position} format="3x2" tailles="300px" decorative />
              <span className="sp-mega-vedette-titre">{m.vedette.titre}</span>
              <span className="sp-menu-desc">{m.vedette.texte}</span>
              <span className="sp-lien-fleche">{m.vedette.lien}<ArrowRightIcon className="sp-ic-s" aria-hidden="true" /></span>
            </Link>
          </div>
          <div className="sp-mega-pied">
            <Link href={m.href} onClick={fermer} className="sp-lien-fleche">{m.lienEnsemble}<ArrowRightIcon className="sp-ic-s" aria-hidden="true" /></Link>
          </div>
        </div>
      ))}

      {tiroir ? (
        <div id="menu-mobile" role="dialog" aria-modal="true" aria-label="Menu" className="sp-tiroir">
          {sousMenu ? (
            <nav aria-label={sousMenu.label} className="sp-tiroir-corps" key={sousMenu.cle}>
              <button type="button" className="sp-tiroir-retour" onClick={() => setNiveau(null)}>
                <AltArrowLeftIcon className="sp-ic" aria-hidden="true" />Menu
              </button>
              <Link href={sousMenu.href} onClick={fermerTiroir} className="sp-tiroir-titre">{sousMenu.lienEnsemble}<ArrowRightIcon className="sp-ic" aria-hidden="true" /></Link>
              <div className="sp-tiroir-cols">
                {sousMenu.colonnes.map((c) => (
                  <div key={c.titre}>
                    <p className="sp-mega-titre">{c.titre}</p>
                    <ul>{c.liens.map((l) => <li key={l.titre}><LienMenu lien={l} onClick={fermerTiroir} /></li>)}</ul>
                  </div>
                ))}
              </div>
            </nav>
          ) : (
            <nav aria-label="Menu principal" className="sp-tiroir-corps">
              <ul className="sp-tiroir-liste">
                {MENUS.map((m) => (
                  <li key={m.cle}>
                    <button type="button" onClick={() => setNiveau(m.cle)}>{m.label}<AltArrowRightIcon className="sp-ic" aria-hidden="true" /></button>
                  </li>
                ))}
                {LIENS_DIRECTS.map((l) => <li key={l.href}><Link href={l.href} onClick={fermerTiroir}>{l.label}</Link></li>)}
              </ul>
            </nav>
          )}
          <div className="sp-tiroir-pied">
            <Link href={APPEL.href} onClick={fermerTiroir} className="cs-btn cs-btn-primary cs-btn-plein">{APPEL.label}</Link>
            <Link href={DISCUTER.href} onClick={fermerTiroir} className="cs-btn cs-btn-outline cs-btn-plein">{DISCUTER.label}</Link>
            <Link href="/login" onClick={fermerTiroir} className="cs-btn cs-btn-text cs-btn-plein">Se connecter</Link>
          </div>
        </div>
      ) : null}
    </header>
  );
};
