"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AltArrowDownIcon,
  AltArrowRightIcon,
  CloseIcon,
  HamburgerMenuIcon,
} from "@solar-icons/react/linear";
import { Logo } from "@/components/ui/Logo";
import {
  LIENS_DIRECTS_NAV,
  SECTIONS_MEGA_MENU,
  WHATSAPP_CONTACT_URL,
} from "./marketing-nav";
import { MegaMenuPanel } from "./MegaMenuPanel";
import { useRubriques } from "@/components/ui/Rubriques";
type CleMenu = "produits" | "solutions" | "ressources";
const CLES_MENUS: CleMenu[] = ["produits", "solutions", "ressources"];

export const Header = () => {
  const pathname = usePathname();
  const ouvert = useRubriques();
  const [hoverMenu, setHoverMenu] = useState<CleMenu | null>(null);
  const [pinnedMenu, setPinnedMenu] = useState<CleMenu | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openMobileSection, setOpenMobileSection] = useState<CleMenu | null>("produits");

  const headerRef = useRef<HTMLElement>(null);
  const triggerRefs = useRef<Record<CleMenu, HTMLButtonElement | null>>({
    produits: null,
    solutions: null,
    ressources: null,
  });
  const closeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const activeMenu = pinnedMenu ?? hoverMenu;

  const annulerFermeture = useCallback(() => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  }, []);

  const fermerTout = useCallback(() => {
    annulerFermeture();
    setHoverMenu(null);
    setPinnedMenu(null);
  }, [annulerFermeture]);

  const planifierFermeture = useCallback(() => {
    annulerFermeture();
    closeTimerRef.current = setTimeout(() => {
      setHoverMenu(null);
    }, 160);
  }, [annulerFermeture]);

  const ouvrirAuSurvol = useCallback(
    (cle: CleMenu, pointerType?: string) => {
      if (pointerType === "touch") return;
      if (
        typeof window !== "undefined" &&
        window.matchMedia &&
        !window.matchMedia("(hover: hover)").matches
      ) {
        return;
      }
      annulerFermeture();
      setHoverMenu(cle);
      if (pinnedMenu && pinnedMenu !== cle) {
        setPinnedMenu(cle);
      }
    },
    [annulerFermeture, pinnedMenu],
  );

  const basculerAuClic = useCallback(
    (cle: CleMenu) => {
      annulerFermeture();
      if (pinnedMenu === cle) {
        setPinnedMenu(null);
        setHoverMenu(null);
        return;
      }
      setPinnedMenu(cle);
      setHoverMenu(cle);
    },
    [annulerFermeture, pinnedMenu],
  );

  // Fermeture sur clic extérieur ou Escape (desktop + mobile)
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (!headerRef.current) return;
      if (!headerRef.current.contains(e.target as Node)) {
        fermerTout();
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (mobileMenuOpen) {
          setMobileMenuOpen(false);
          return;
        }
        if (activeMenu) {
          const prev = activeMenu;
          fermerTout();
          triggerRefs.current[prev]?.focus();
        }
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [activeMenu, fermerTout, mobileMenuOpen]);

  // Verrouille le scroll du document lorsque le tiroir mobile est ouvert
  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen]);

  useEffect(() => () => annulerFermeture(), [annulerFermeture]);

  if (pathname === "/cultisia" || pathname.startsWith("/projets") || pathname.startsWith("/cultisia/experts")) {
    return null;
  }

  return (
    <header
      ref={headerRef}
      className={`border-b border-border sticky top-0 z-50 transition-colors duration-200 ${
        mobileMenuOpen ? "bg-surface" : "bg-surface"
      }`}
    >
      <div className="relative max-w-[1280px] mx-auto px-4 sm:px-6">
        <div className="flex justify-between items-center gap-3 min-h-[64px]">
          {/* Logo officiel Cultiso */}
          <div className="flex-shrink-0 flex items-center z-50">
            <Link
              href="/"
              aria-label="Cultiso, accueil"
              className="block transition-transform active:scale-[0.97]"
              onClick={() => {
                setMobileMenuOpen(false);
                fermerTout();
              }}
            >
              <span className="inline-flex [[data-theme=dark]_&]:hidden">
                <Logo
                  variant="horizontal"
                  size="md"
                  tone="on-light"
                  priority
                  className="w-[132px] xl:w-[152px] shrink-0"
                />
              </span>
              <span className="hidden [[data-theme=dark]_&]:inline-flex">
                <Logo
                  variant="horizontal"
                  size="md"
                  tone="on-dark"
                  priority
                  className="w-[132px] xl:w-[152px] shrink-0"
                />
              </span>
            </Link>
          </div>

          {/* Navigation Desktop */}
          <nav
            aria-label="Navigation principale"
            className="hidden lg:flex items-center gap-0.5 xl:gap-1 self-stretch min-w-0"
            onPointerLeave={() => {
              if (!pinnedMenu) planifierFermeture();
            }}
            onBlurCapture={(e) => {
              const next = e.relatedTarget as Node | null;
              if (next && headerRef.current && !headerRef.current.contains(next)) {
                fermerTout();
              }
            }}
          >
            {CLES_MENUS.map((cle) => {
              const section = SECTIONS_MEGA_MENU[cle];
              const isOpen = activeMenu === cle;
              return (
                <div
                  key={cle}
                  className="flex items-center self-stretch"
                  onPointerEnter={(e) => ouvrirAuSurvol(cle, e.pointerType)}
                >
                  <button
                    ref={(el) => {
                      triggerRefs.current[cle] = el;
                    }}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`megamenu-${cle}`}
                    onClick={() => basculerAuClic(cle)}
                    className={`cul-focus rounded-full font-medium px-2.5 xl:px-3 py-1.5 min-h-9 text-[13px] xl:text-[13.5px] inline-flex items-center gap-1 whitespace-nowrap cursor-pointer transition-colors ${
                      isOpen
                        ? "bg-[var(--cul-pill-active-bg)] text-t-brand"
                        : "text-foreground hover:bg-sunken"
                    }`}
                  >
                    <span>{section.label}</span>
                    <AltArrowDownIcon
                      className={`w-3.5 h-3.5 opacity-75 transition-transform duration-150 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                </div>
              );
            })}

            {LIENS_DIRECTS_NAV.filter((lien) => ouvert(lien.href)).map((lien) => {
              const actif = pathname === lien.href || pathname?.startsWith(`${lien.href}/`);
              return (
                <Link
                  key={lien.id}
                  href={lien.href}
                  aria-current={actif ? "page" : undefined}
                  onPointerEnter={() => {
                    if (!pinnedMenu) planifierFermeture();
                  }}
                  onClick={fermerTout}
                  className={`cul-focus rounded-full font-medium px-2.5 xl:px-3 py-1.5 min-h-9 text-[13px] xl:text-[13.5px] inline-flex items-center whitespace-nowrap no-underline transition-colors ${
                    actif
                      ? "bg-[var(--cul-pill-active-bg)] text-t-brand font-semibold"
                      : "text-foreground hover:bg-sunken"
                  }`}
                >
                  {lien.label}
                </Link>
              );
            })}
          </nav>

          {/* CTA & Bouton Mobile */}
          <div className="flex items-center gap-2 z-50 shrink-0">
            <Link
              href="/login"
              onClick={fermerTout}
              className="hidden lg:inline-flex cul-focus cul-btn-secondary cul-btn-pill no-underline whitespace-nowrap !px-3.5 xl:!px-4 text-[12.5px] xl:text-[13px]"
            >
              Se connecter
            </Link>

            <Link
              href="/register"
              onClick={fermerTout}
              className="cul-focus cul-btn-primary cul-btn-pill no-underline whitespace-nowrap !px-3.5 xl:!px-4 text-[12.5px] xl:text-[13px]"
            >
              Créer un compte
            </Link>

            <button
              type="button"
              className="lg:hidden min-w-[44px] min-h-[44px] flex items-center justify-center -mr-1.5 text-foreground hover:bg-sunken rounded-full transition-colors cursor-pointer"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? "Fermer le menu" : "Ouvrir le menu"}
              aria-expanded={mobileMenuOpen}
              aria-controls="menu-mobile-cultiso"
            >
              {mobileMenuOpen ? (
                <CloseIcon className="w-6 h-6" />
              ) : (
                <HamburgerMenuIcon className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>

        {/* Panneau Méga-Menu Desktop (ancré au conteneur header, zéro zone morte) */}
        {CLES_MENUS.map((cle) => (
          <MegaMenuPanel
            key={cle}
            section={SECTIONS_MEGA_MENU[cle]}
            isOpen={activeMenu === cle}
            onClose={fermerTout}
            onPointerEnter={annulerFermeture}
            onPointerLeave={() => {
              if (!pinnedMenu) planifierFermeture();
            }}
          />
        ))}
      </div>

      {/* Tiroir de navigation Mobile */}
      {mobileMenuOpen && (
        <div
          id="menu-mobile-cultiso"
          role="dialog"
          aria-modal="true"
          aria-label="Menu mobile"
          className="fixed inset-x-0 top-[64px] bottom-0 bg-surface z-40 lg:hidden flex flex-col border-t border-border"
        >
          <nav
            aria-label="Menu mobile"
            className="flex-1 overflow-y-auto px-5 py-4 flex flex-col text-foreground"
          >
            {CLES_MENUS.map((cle) => {
              const section = SECTIONS_MEGA_MENU[cle];
              const isExpanded = openMobileSection === cle;
              const liens = section.colonnes.flatMap((c) => c.liens).filter((l) => ouvert(l.href));

              return (
                <div key={cle} className="border-b border-border">
                  <button
                    type="button"
                    aria-expanded={isExpanded}
                    className="w-full flex justify-between items-center py-4 text-[18px] font-title font-bold tracking-tight cursor-pointer text-left"
                    onClick={() =>
                      setOpenMobileSection((prev) => (prev === cle ? null : cle))
                    }
                  >
                    <span>{section.label}</span>
                    <AltArrowRightIcon
                      className={`w-5 h-5 text-muted transition-transform duration-200 ${
                        isExpanded ? "rotate-90 text-t-brand" : ""
                      }`}
                    />
                  </button>
                  {isExpanded && (
                    <div className="pb-4 pl-2 flex flex-col gap-2">
                      {liens.map((lien) =>
                        lien.externe ? (
                          <a
                            key={lien.id}
                            href={lien.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => setMobileMenuOpen(false)}
                            className="py-2 px-3 rounded-xl hover:bg-sunken flex flex-col no-underline"
                          >
                            <span className="text-[15px] font-semibold text-foreground">
                              {lien.titre}
                            </span>
                            <span className="text-[12.5px] text-muted">
                              {lien.description}
                            </span>
                          </a>
                        ) : (
                          <Link
                            key={lien.id}
                            href={lien.href}
                            onClick={() => setMobileMenuOpen(false)}
                            className="py-2 px-3 rounded-xl hover:bg-sunken flex flex-col no-underline"
                          >
                            <div className="flex items-center gap-2">
                              <span className="text-[15px] font-semibold text-foreground">
                                {lien.titre}
                              </span>
                              {lien.badge && (
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--cul-pill-active-bg)] text-t-brand">
                                  {lien.badge}
                                </span>
                              )}
                            </div>
                            <span className="text-[12.5px] text-muted">
                              {lien.description}
                            </span>
                          </Link>
                        ),
                      )}
                    </div>
                  )}
                </div>
              );
            })}

            {LIENS_DIRECTS_NAV.filter((lien) => ouvert(lien.href)).map((lien) => (
              <Link
                key={lien.id}
                href={lien.href}
                aria-current={pathname === lien.href ? "page" : undefined}
                onClick={() => setMobileMenuOpen(false)}
                className="block py-4 text-[18px] font-title font-bold tracking-tight border-b border-border text-foreground no-underline"
              >
                {lien.label}
              </Link>
            ))}

            <a
              href={WHATSAPP_CONTACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileMenuOpen(false)}
              className="block py-4 text-[18px] font-title font-bold tracking-tight border-b border-border text-foreground no-underline"
            >
              Nous contacter (WhatsApp)
            </a>
          </nav>

          {/* Barre d'actions toujours accessible sans scroll */}
          <div className="p-4 border-t border-border bg-background flex items-center gap-3">
            <Link
              href="/login"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill no-underline"
            >
              Se connecter
            </Link>
            <Link
              href="/register"
              onClick={() => setMobileMenuOpen(false)}
              className="flex-1 cul-focus cul-btn-primary cul-btn-lg cul-btn-pill no-underline"
            >
              Créer un compte
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
