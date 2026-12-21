"use client";

// La visite guidée : on choisit son besoin, puis chaque étape ouvre le vrai écran, éclaire la zone dont on parle et dit
// à quoi elle sert et comment s'en servir. Elle s'ouvre après l'inscription et se rejoue à volonté.
import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname, useRouter } from "next/navigation";
import { Button } from "antd";
import { AltArrowLeftIcon, AltArrowRightIcon, CloseIcon } from "@solar-icons/react/linear";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import { createClient } from "@/lib/supabase/client";
import { CHAPITRES, PARCOURS, dureeMinutes, etapesDuParcours, type CleParcours, type EtapeDuParcours } from "@/lib/visite/scenario";
import { allerEtape, fermerVisite, lancerVisite, terminerVisite, useEtatVisite } from "@/lib/visite/etat";
import { COQUE, useRepere, type Rect } from "./useRepere";

const CARTE = 392;
const MARGE = 14;

/** Place la carte à côté de la zone éclairée, là où il y a de la place, sans sortir de l'écran. */
export function placerCarte(cible: Rect | null, hauteur: number, ecran: { largeur: number; hauteur: number }): { left: number; top: number } {
  const borner = (v: number, max: number) => Math.max(MARGE, Math.min(v, max - MARGE));
  const centre = { left: (ecran.largeur - CARTE) / 2, top: Math.max(MARGE, (ecran.hauteur - hauteur) / 2) };
  if (!cible) return centre;
  const aDroite = ecran.largeur - (cible.left + cible.width);
  const enBas = ecran.hauteur - (cible.top + cible.height);
  const hautAligne = borner(cible.top, ecran.hauteur - hauteur);
  const gaucheAligne = borner(cible.left, ecran.largeur - CARTE);
  if (aDroite >= CARTE + 2 * MARGE) return { left: cible.left + cible.width + MARGE, top: hautAligne };
  if (cible.left >= CARTE + 2 * MARGE) return { left: cible.left - CARTE - MARGE, top: hautAligne };
  if (enBas >= hauteur + 2 * MARGE) return { left: gaucheAligne, top: cible.top + cible.height + MARGE };
  if (cible.top >= hauteur + 2 * MARGE) return { left: gaucheAligne, top: cible.top - hauteur - MARGE };
  // Zone plus grande que l'écran : la carte se pose dans son coin bas droit.
  return { left: ecran.largeur - CARTE - MARGE, top: ecran.hauteur - hauteur - MARGE };
}

function useEcran() {
  const [ecran, setEcran] = useState({ largeur: 1280, hauteur: 800 });
  useEffect(() => {
    const lire = () => setEcran({ largeur: window.innerWidth, hauteur: window.innerHeight });
    lire();
    window.addEventListener("resize", lire);
    return () => window.removeEventListener("resize", lire);
  }, []);
  return ecran;
}

function Voile({ children }: { children: React.ReactNode }) {
  return <div className="fixed inset-0 z-[1200] flex items-end sm:items-center justify-center p-3 bg-[rgba(9,24,21,0.62)]">{children}</div>;
}

const boite = "bg-surface text-foreground border border-border rounded-[var(--ork-use-radius-dialog)] shadow-overlay";

function Choix({ onChoisir, onPlusTard }: { onChoisir: (p: CleParcours) => void; onPlusTard: () => void }) {
  return (
    <Voile>
      <section role="dialog" aria-modal="true" aria-labelledby="visite-choix" className={`${boite} w-full max-w-[560px] max-h-[calc(100dvh-24px)] overflow-y-auto p-5 sm:p-7 space-y-4`}>
        <div className="space-y-1.5">
          <p className="m-0 text-[13px] font-semibold text-muted">Visite guidée</p>
          <h2 id="visite-choix" className="m-0 font-title font-bold text-[24px] leading-[30px] sm:text-[28px] sm:leading-[34px]">Qu&apos;est-ce qui t&apos;amène ?</h2>
          <p className="m-0 text-[15px] leading-6 text-muted">On te montre les écrans qui te servent, un par un, avec un exemple. Rien n&apos;est enregistré dans ton compte.</p>
        </div>
        <ul className="m-0 p-0 list-none space-y-2.5">
          {(Object.keys(PARCOURS) as CleParcours[]).map((p, i) => (
            <li key={p}>
              <button
                type="button"
                autoFocus={i === 0}
                onClick={() => onChoisir(p)}
                className="cul-focus group w-full text-left flex items-center gap-3 rounded-[var(--ork-use-radius-card)] border border-border bg-surface hover:bg-[var(--ork-use-background-brand-subtle)] hover:border-[var(--ork-use-border-brand,var(--ork-ref-primary-25))] p-4 transition-colors"
              >
                <span className="min-w-0 flex-1">
                  <span className="block font-title font-bold text-[17px] leading-6">{PARCOURS[p].titre}</span>
                  <span className="block mt-0.5 text-[14px] leading-5 text-muted">{PARCOURS[p].texte}</span>
                  <span className="block mt-1.5 text-[12.5px] font-semibold text-t-brand">
                    {etapesDuParcours(p).length} étapes · environ {dureeMinutes(p)} min
                  </span>
                </span>
                <AltArrowRightIcon className="w-5 h-5 shrink-0 text-t-brand" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
        <div className="flex justify-end">
          <Button type="text" onClick={onPlusTard}>Plus tard</Button>
        </div>
      </section>
    </Voile>
  );
}

function Fin({ parcours, onAller, onFermer }: { parcours: CleParcours; onAller: (route: string) => void; onFermer: () => void }) {
  const actions =
    parcours === "projet"
      ? [{ libelle: "Simuler mon projet", route: "/cultiplan" }, { libelle: "Comparer des filières", route: "/explorer" }]
      : [{ libelle: "Créer mon entreprise", route: "/accueil/creation" }, { libelle: "Simuler un projet", route: "/cultiplan" }];
  return (
    <Voile>
      <section role="dialog" aria-modal="true" aria-labelledby="visite-fin" className={`${boite} w-full max-w-[480px] p-5 sm:p-7 space-y-4`}>
        <h2 id="visite-fin" className="m-0 font-title font-bold text-[24px] leading-[30px]">À toi de jouer</h2>
        <p className="m-0 text-[15.5px] leading-6">L&apos;exemple a disparu : tu es de nouveau sur ton espace. Cette visite se rejoue depuis le menu à tes initiales, en haut à droite.</p>
        <div className="flex flex-col gap-2">
          {actions.map((a, i) => (
            <Button key={a.route} size="large" type={i === 0 ? "primary" : "default"} autoFocus={i === 0} onClick={() => onAller(a.route)}>
              {a.libelle}
            </Button>
          ))}
          <Button size="large" type="text" onClick={onFermer}>Explorer par moi-même</Button>
        </div>
      </section>
    </Voile>
  );
}

function Progression({ etapes, rang }: { etapes: EtapeDuParcours[]; rang: number }) {
  const chapitres = CHAPITRES.filter((c) => etapes.some((e) => e.chapitreCle === c.cle));
  return (
    <div className="flex items-center gap-1" aria-hidden="true">
      {chapitres.map((c) => {
        const debut = etapes.findIndex((e) => e.chapitreCle === c.cle);
        const fait = Math.max(0, Math.min(c.etapes.length, rang - debut + 1));
        return (
          <span key={c.cle} className="h-1.5 rounded-full bg-sunken overflow-hidden" style={{ flexGrow: c.etapes.length }}>
            <span className="block h-full bg-brand transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(100 * fait) / c.etapes.length}%` }} />
          </span>
        );
      })}
    </div>
  );
}

function Parcours({ parcours, rang }: { parcours: CleParcours; rang: number }) {
  const router = useRouter();
  const chemin = usePathname();
  const ecran = useEcran();
  const etapes = useMemo(() => etapesDuParcours(parcours), [parcours]);
  const etape = etapes[rang];
  const telephone = ecran.largeur < 768;
  const arrive = chemin === etape.route;
  const rect = useRepere(arrive ? etape.cible : undefined, etape.cibleMobile, etape.cle, telephone);
  const [sommaire, setSommaire] = useState(false);
  const carte = useRef<HTMLElement>(null);
  const [hauteur, setHauteur] = useState(320);

  useEffect(() => {
    if (!arrive) router.push(etape.route);
  }, [arrive, etape.route, router]);

  useLayoutEffect(() => {
    if (carte.current) setHauteur(carte.current.offsetHeight);
  }, [etape.cle, sommaire, ecran]);

  // Le texte de la nouvelle étape est annoncé et la carte reçoit le clavier.
  useEffect(() => {
    carte.current?.focus({ preventScroll: true });
  }, [etape.cle]);

  const aller = useCallback(
    (n: number) => {
      setSommaire(false);
      if (n >= etapes.length) terminerVisite(parcours);
      else allerEtape(parcours, Math.max(0, n));
    },
    [etapes.length, parcours],
  );

  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === "Escape") fermerVisite();
      else if (e.key === "ArrowRight") aller(rang + 1);
      else if (e.key === "ArrowLeft") aller(rang - 1);
    };
    window.addEventListener("keydown", surTouche);
    return () => window.removeEventListener("keydown", surTouche);
  }, [aller, rang]);

  // Sur téléphone, la carte se tient du côté opposé à la zone éclairée.
  const enHaut = telephone && rect !== null && rect.top + rect.height / 2 > ecran.hauteur / 2;
  const position: React.CSSProperties = telephone
    ? { left: 8, right: 8, ...(enHaut ? { top: 8 } : { bottom: 8 }) }
    : { width: CARTE, ...placerCarte(rect, hauteur, ecran) };
  const chapitres = CHAPITRES.filter((c) => etapes.some((e) => e.chapitreCle === c.cle));

  return (
    <div className="fixed inset-0 z-[1200]">
      {rect ? (
        <div
          aria-hidden="true"
          className="fixed rounded-[12px] ring-2 ring-[var(--ork-ref-primary-25,#7fd1c4)] shadow-[0_0_0_200vmax_rgba(9,24,21,0.62)] transition-[top,left,width,height] duration-300 motion-reduce:transition-none"
          style={{ top: rect.top - 6, left: rect.left - 6, width: rect.width + 12, height: rect.height + 12 }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-[rgba(9,24,21,0.62)]" />
      )}
      {etape.exemple && (
        <p className={`fixed left-1/2 -translate-x-1/2 m-0 whitespace-nowrap rounded-full bg-surface text-foreground border border-border shadow-overlay px-3 py-1 text-[12.5px] font-semibold ${enHaut ? "bottom-2" : "top-2"}`}>
          Exemple : rien n&apos;est enregistré
        </p>
      )}
      <section
        ref={carte}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby="visite-titre"
        aria-describedby="visite-texte"
        className={`${boite} fixed flex flex-col max-h-[62dvh] md:max-h-[calc(100dvh-28px)] focus:outline-none`}
        style={position}
      >
        <header className="px-4 pt-3 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <p className="m-0 text-[13px] font-semibold text-t-brand">
              {etape.chapitre} <span className="text-muted font-medium">· {rang + 1} sur {etapes.length}</span>
            </p>
            <button type="button" onClick={fermerVisite} aria-label="Quitter la visite guidée" className="cul-focus min-w-10 min-h-10 -mr-2 flex items-center justify-center rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-sunken">
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>
          <Progression etapes={etapes} rang={rang} />
        </header>

        <div className="px-4 py-3 overflow-y-auto space-y-2.5">
          {sommaire ? (
            <ul className="m-0 p-0 list-none space-y-1">
              {chapitres.map((c) => (
                <li key={c.cle}>
                  <button
                    type="button"
                    onClick={() => aller(etapes.findIndex((e) => e.chapitreCle === c.cle))}
                    aria-current={c.cle === etape.chapitreCle ? "step" : undefined}
                    className="cul-focus w-full flex items-center justify-between gap-2 rounded-[var(--ork-use-radius-control)] px-3 py-2 text-left text-[15px] font-semibold hover:bg-sunken aria-[current=step]:bg-[var(--ork-use-background-brand-subtle)] aria-[current=step]:text-t-brand"
                  >
                    {c.nom}
                    <span className="text-[12.5px] font-medium text-muted">{c.etapes.length} étapes</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <>
              <h2 id="visite-titre" className="m-0 font-title font-bold text-[19px] leading-[25px]">{etape.titre}</h2>
              <p id="visite-texte" className="m-0 text-[15px] leading-6">{etape.utilite}</p>
              <ul className="m-0 p-0 list-none space-y-1.5 border-t border-border pt-2.5">
                {etape.gestes.map((g) => (
                  <li key={g} className="flex gap-2 text-[14px] leading-5 text-muted">
                    <AltArrowRightIcon className="w-4 h-4 shrink-0 mt-0.5 text-t-brand" aria-hidden="true" />
                    <span>{g}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>

        <footer className="flex items-center justify-between gap-2 px-4 pb-3">
          <Button type="text" aria-expanded={sommaire} onClick={() => setSommaire((s) => !s)}>
            {sommaire ? "Reprendre" : "Sommaire"}
          </Button>
          <div className="flex items-center gap-2">
            <Button aria-label="Étape précédente" icon={<AltArrowLeftIcon className="w-4 h-4" />} disabled={rang === 0} onClick={() => aller(rang - 1)} />
            <Button type="primary" onClick={() => aller(rang + 1)}>
              {rang === etapes.length - 1 ? "Terminer" : "Suivant"}
            </Button>
          </div>
        </footer>
      </section>
    </div>
  );
}

export function VisiteGuidee() {
  const router = useRouter();
  const { user, loadingData } = useAppWorkspace();
  const etat = useEtatVisite();
  const supabase = useMemo(() => createClient(), []);
  const [monte, setMonte] = useState(false);
  useEffect(() => setMonte(true), []);

  // Après l'inscription, la visite se propose d'elle-même, une seule fois par compte.
  const jamaisVue = Boolean(user) && !loadingData && !user?.user_metadata?.visite_vue;
  useEffect(() => {
    if (jamaisVue) {
      void supabase.auth.updateUser({ data: { visite_vue: true } });
      lancerVisite();
    }
  }, [jamaisVue, supabase]);

  // Pendant la visite, l'application derrière ne reçoit ni clic ni clavier.
  const ouverte = etat !== null;
  useEffect(() => {
    const coque = document.getElementById(COQUE);
    if (!coque || !ouverte) return;
    coque.setAttribute("inert", "");
    return () => coque.removeAttribute("inert");
  }, [ouverte]);

  if (!monte || !etat) return null;
  const quitter = (route?: string) => {
    fermerVisite();
    if (route) router.push(route);
  };

  return createPortal(
    etat.ecran === "choix" ? (
      <Choix onChoisir={(p) => allerEtape(p, 0)} onPlusTard={() => quitter()} />
    ) : etat.ecran === "fin" ? (
      <Fin parcours={etat.parcours} onAller={quitter} onFermer={() => quitter("/accueil")} />
    ) : (
      <Parcours parcours={etat.parcours} rang={etat.rang} />
    ),
    document.body,
  );
}
