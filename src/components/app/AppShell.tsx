"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Home2Icon,
  Chart2Icon,
  ChecklistMinimalisticIcon,
  GraphNewUpIcon,
  UserCheckIcon,
  MagnifierIcon,
  BellIcon,
  AddCircleIcon,
  AltArrowDownIcon,
  PinIcon,
  CheckCircleIcon,
  StarsIcon,
  HamburgerMenuIcon,
  CloseIcon,
  Logout2Icon,
  SettingsIcon,
  UserIcon,
  AltArrowRightIcon,
  SunIcon,
  MoonIcon,
  EyeIcon,
  BoltIcon,
} from "@solar-icons/react/linear";
import {
  Home2Icon as Home2BoldDuotoneIcon,
  Chart2Icon as Chart2BoldDuotoneIcon,
  ChecklistMinimalisticIcon as ChecklistMinimalisticBoldDuotoneIcon,
  GraphNewUpIcon as GraphNewUpBoldDuotoneIcon,
  UserCheckIcon as UserCheckBoldDuotoneIcon,
  PinIcon as PinBoldDuotoneIcon,
  Buildings2Icon as Buildings2BoldDuotoneIcon,
  StarsIcon as StarsBoldDuotoneIcon,
} from "@solar-icons/react/bold-duotone";
import { Dropdown, Avatar } from "antd";
import Logo from "@/components/ui/Logo";
import { setCultisoTheme, type CultisoThemeMode } from "@/components/ui/DsThemeProvider";
import { createClient } from "@/lib/supabase/client";
import { DEMO, LIBELLE_ROLE, alertesPour, jourRelatif } from "@/lib/demo";
import { useAppWorkspace } from "./AppWorkspaceContext";
import { useDemo } from "./DemoContext";
import { CommandPaletteDialog } from "./CommandPaletteDialog";
import { CultisiaSidePanel } from "./CultisiaSidePanel";
import { ArbreGestion } from "./ArbreGestion";
import { BandeauHorsLigne, EnregistrerServiceWorker, viderPagesGardees } from "./HorsLigne";
import { VisiteGuidee, lancerVisite } from "./VisiteGuidee";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "./localStore";
import { ESPACES, espaceDeRoute, espacesVisibles, titreDeRoute, type CleEspace } from "./navigation";

type Icone = React.ComponentType<{ className?: string }>;

const ICONES: Record<CleEspace, { icone: Icone; actif: Icone }> = {
  accueil: { icone: Home2Icon, actif: Home2BoldDuotoneIcon },
  projets: { icone: Chart2Icon, actif: Chart2BoldDuotoneIcon },
  gestion: { icone: ChecklistMinimalisticIcon, actif: ChecklistMinimalisticBoldDuotoneIcon },
  marche: { icone: GraphNewUpIcon, actif: GraphNewUpBoldDuotoneIcon },
  experts: { icone: UserCheckIcon, actif: UserCheckBoldDuotoneIcon },
};

const LARGEUR_ETENDUE = 264;

function abonnerOrdinateur(rappel: () => void): () => void {
  const mq = window.matchMedia("(min-width: 1024px)");
  mq.addEventListener("change", rappel);
  return () => mq.removeEventListener("change", rappel);
}

function routeAlerte(source: string, cible: string): string {
  switch (source) {
    case "tache":
      return `/gestion/taches/${cible}`;
    case "stock":
      return "/gestion/ressources";
    case "finances":
      return "/gestion/finances";
    case "meteo":
      return "/gestion/terrain";
    default:
      return "/accueil/alertes";
  }
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const {
    userDisplayName,
    userInitials,
    tokensBalance,
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    openCommand,
    isCultisiaOpen,
    toggleCultisia,
  } = useAppWorkspace();
  const { estDemo, membreActif, membres, choisirMembre } = useDemo();

  const savedPinned = useSyncExternalStore(
    subscribeLocalStore,
    () => getLocalItem("cultiso_sidebar_pinned"),
    () => "true",
  );
  const epingleChoisi = savedPinned !== "false";
  // Sur tablette la barre est toujours réduite (elle s'étend au survol) ; l'épinglage ne vaut que sur ordinateur.
  const estOrdinateur = useSyncExternalStore(
    abonnerOrdinateur,
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
  const isPinned = epingleChoisi && estOrdinateur;

  const [isHovered, setIsHovered] = useState(false);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [themeMode, setThemeMode] = useState<CultisoThemeMode>("light");

  const mobileDialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideMobileRef = useRef(false);

  useIsomorphicLayoutEffect(() => {
    const root = document.documentElement;
    const syncTheme = () => setThemeMode(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  const toggleThemeMode = () => {
    const next: CultisoThemeMode = themeMode === "dark" ? "light" : "dark";
    setCultisoTheme(next);
    setThemeMode(next);
  };

  useEffect(() => {
    const dialog = mobileDialogRef.current;
    if (!dialog) return;
    if (isMobileDrawerOpen) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isMobileDrawerOpen]);

  const togglePinned = () => setLocalItem("cultiso_sidebar_pinned", String(!epingleChoisi));

  const handleLogout = async () => {
    viderPagesGardees();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const isExpanded = isPinned || isHovered;

  const espaceActif = espaceDeRoute(pathname);
  const titreEcran = titreDeRoute(pathname);
  const contexteCultisia = espaceActif?.contexteCultisia ?? "cultisia";

  // Les espaces absents du rôle n'existent pas (aucun élément grisé). Hors démo : les cinq espaces.
  const espaces = useMemo(
    () => (estDemo ? espacesVisibles(membreActif.espaces) : ESPACES),
    [estDemo, membreActif],
  );

  const alertes = useMemo(() => (estDemo ? alertesPour(membreActif) : []), [estDemo, membreActif]);
  const nbImportantes = alertes.filter((a) => a.niveau === "important").length;

  /* ---------- Menus ---------- */

  const workspaceMenu = {
    items: [
      {
        key: "header",
        type: "group" as const,
        label: <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">Mes entreprises</span>,
        children: workspaces.map((ws) => ({
          key: ws.id,
          onClick: () => setActiveWorkspaceId(ws.id),
          label: (
            <div className="flex items-center justify-between gap-4 py-0.5 min-w-[220px]">
              <div className="min-w-0">
                <div className="text-[14px] font-semibold text-foreground flex items-center gap-1.5">
                  <span className="truncate">{ws.name}</span>
                  {ws.isDemo && (
                    <span className="text-[11px] font-semibold px-1.5 rounded-[var(--ork-use-radius-badge)] bg-sunken text-muted border border-border">
                      Démo
                    </span>
                  )}
                </div>
                <div className="text-[12px] text-muted truncate">{ws.location || ws.domain || "Entreprise agricole"}</div>
              </div>
              {ws.id === activeWorkspace.id && <CheckCircleIcon className="w-4 h-4 text-t-brand shrink-0" aria-label="Entreprise active" />}
            </div>
          ),
        })),
      },
      { type: "divider" as const },
      {
        key: "creer",
        icon: <AddCircleIcon className="w-4 h-4 text-t-action" />,
        label: <span className="text-[14px] font-semibold text-t-action">Créer mon entreprise</span>,
        onClick: () => router.push("/accueil/creation"),
      },
    ],
  };

  const quickCreateMenu = {
    items: [
      { key: "nv-projet", icon: <Chart2Icon className="w-4 h-4 text-t-brand" />, label: "Nouveau projet", onClick: () => router.push("/projets/nouveau") },
      { key: "nv-depense", icon: <BoltIcon className="w-4 h-4 text-t-action" />, label: "Saisir une dépense ou une recette", onClick: () => router.push("/gestion/journal") },
      { key: "nv-expert", icon: <UserCheckIcon className="w-4 h-4 text-t-brand" />, label: "Demander un expert", onClick: () => router.push("/experts/nouvelle") },
      { key: "nv-ia", icon: <StarsIcon className="w-4 h-4 text-t-brand" />, label: "Demander à Cultisia", onClick: () => toggleCultisia(contexteCultisia) },
    ],
  };

  const notificationMenu = {
    items: [
      {
        key: "notif-titre",
        disabled: true,
        label: <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">Pour toi aujourd&apos;hui</span>,
      },
      ...(alertes.length === 0
        ? [{ key: "aucune", disabled: true, label: <span className="text-[14px] text-muted">Rien de nouveau.</span> }]
        : alertes.slice(0, 5).map((a) => ({
            key: a.id,
            label: (
              <div className="max-w-[300px] py-1 whitespace-normal">
                <div className="text-[14px] leading-5 text-foreground">{a.message}</div>
                <div className="text-[12px] text-muted">{a.niveau === "important" ? "À traiter" : "Pour info"} · {jourRelatif(a.jour)}</div>
              </div>
            ),
            onClick: () => router.push(routeAlerte(a.source, a.cible)),
          }))),
      { type: "divider" as const },
      { key: "toutes", label: <span className="text-[14px] font-semibold text-t-brand">Voir toutes les alertes</span>, onClick: () => router.push("/accueil/alertes") },
    ],
  };

  const voirCommeItems = estDemo
    ? [
        { type: "divider" as const },
        {
          key: "voir-comme",
          type: "group" as const,
          label: <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">Voir la démo comme</span>,
          children: membres.map((m) => ({
            key: `m-${m.id}`,
            icon: <EyeIcon className="w-4 h-4" />,
            label: (
              <span className="text-[14px]">
                {m.nom.split(" ")[0]} <span className="text-muted">({LIBELLE_ROLE[m.role]})</span>
              </span>
            ),
            onClick: () => choisirMembre(m.id),
          })),
        },
      ]
    : [];

  const userMenuItems = {
    items: [
      {
        key: "user-info",
        disabled: true,
        label: (
          <div className="py-0.5">
            <div className="text-[14px] font-bold text-foreground">{estDemo ? membreActif.nom : userDisplayName}</div>
            <div className="text-[12px] text-muted">{estDemo ? `${LIBELLE_ROLE[membreActif.role]} · ${membreActif.poste}` : activeWorkspace.name}</div>
          </div>
        ),
      },
      ...voirCommeItems,
      ...(estDemo ? [{ key: "visite", label: "Refaire la visite guidée", icon: <EyeIcon className="w-4 h-4" />, onClick: () => lancerVisite() }] : []),
      { type: "divider" as const },
      { key: "compte", label: "Compte et abonnement", icon: <UserIcon className="w-4 h-4" />, onClick: () => router.push("/compte") },
      { key: "param", label: "Paramètres de l'entreprise", icon: <SettingsIcon className="w-4 h-4" />, onClick: () => router.push("/gestion/parametres") },
      { type: "divider" as const },
      { key: "logout", label: "Se déconnecter", icon: <Logout2Icon className="w-4 h-4" />, onClick: handleLogout, danger: true },
    ],
  };

  /* ---------- Contenu de la navigation (barre latérale et tiroir) ---------- */

  const classeLien = (actif: boolean, deploye: boolean) =>
    `cul-focus flex items-center gap-3 min-h-11 rounded-[var(--ork-use-radius-control)] text-[15px] font-medium no-underline transition-colors ${
      deploye ? "px-3 justify-start" : "justify-center px-0"
    } ${actif ? "bg-selected text-t-brand font-semibold ring-1 ring-inset ring-[var(--ork-use-border-selected)]" : "text-foreground/85 hover:text-foreground hover:bg-sunken"}`;

  const renderNav = (deploye: boolean, fermer?: () => void) => (
    <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4 custom-scrollbar">
      <Dropdown menu={workspaceMenu} trigger={["click"]} placement="bottomLeft">
        <button
          type="button"
          aria-label={`Changer d'entreprise. Entreprise active : ${activeWorkspace.name}`}
          className={`cul-focus w-full flex items-center gap-2.5 rounded-[var(--ork-use-radius-control)] border border-border bg-sunken/70 hover:bg-sunken transition-colors text-left min-h-11 ${
            deploye ? "px-2.5 py-2 justify-between" : "p-2 justify-center"
          }`}
        >
          <span className="flex items-center gap-2.5 min-w-0">
            <span className="w-8 h-8 rounded-[var(--ork-use-radius-control)] bg-brand text-on-brand flex items-center justify-center text-[13px] font-bold shrink-0">
              {activeWorkspace.name.slice(0, 2).toUpperCase()}
            </span>
            {deploye && (
              <span className="min-w-0">
                <span className="block text-[14px] font-bold text-foreground truncate">{activeWorkspace.name}</span>
                <span className="block text-[12px] text-muted truncate">{activeWorkspace.isDemo ? "Entreprise de démonstration" : activeWorkspace.location || "Entreprise"}</span>
              </span>
            )}
          </span>
          {deploye && <AltArrowDownIcon className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />}
        </button>
      </Dropdown>

      <ul className="list-none m-0 p-0 space-y-1">
        {espaces.map((e) => {
          const actif = espaceActif?.cle === e.cle;
          const { icone, actif: iconeActive } = ICONES[e.cle];
          const Icone = actif ? iconeActive : icone;
          return (
            <li key={e.cle}>
              <Link
                href={e.href}
                onClick={fermer}
                aria-current={actif ? "page" : undefined}
                title={!deploye ? e.nom : undefined}
                className={classeLien(actif, deploye)}
              >
                <Icone className={`w-5 h-5 shrink-0 ${actif ? "text-t-brand" : "text-muted"}`} />
                {deploye && (
                  <span className="truncate">
                    {e.nom}
                    {e.signature && <span className="ml-1.5 text-[12px] font-normal text-muted">{e.signature}</span>}
                  </span>
                )}
              </Link>
              {deploye && actif && e.cle === "gestion" && estDemo && (
                <div className="mt-1 mb-2 pl-2">
                  <ArbreGestion membre={membreActif} onNavigate={fermer} />
                </div>
              )}
            </li>
          );
        })}
      </ul>

      <div className="border-t border-border pt-3 space-y-1">
        <button
          type="button"
          onClick={() => {
            fermer?.();
            toggleCultisia(contexteCultisia);
          }}
          aria-pressed={isCultisiaOpen}
          title={!deploye ? "Cultisia" : undefined}
          className={`${classeLien(isCultisiaOpen, deploye)} w-full bg-transparent border-0 cursor-pointer`}
        >
          {isCultisiaOpen ? <StarsBoldDuotoneIcon className="w-5 h-5 shrink-0 text-t-brand" /> : <StarsIcon className="w-5 h-5 shrink-0 text-muted" />}
          {deploye && <span>Cultisia</span>}
        </button>
        <Link
          href="/compte"
          onClick={fermer}
          title={!deploye ? "Compte" : undefined}
          aria-current={pathname?.startsWith("/compte") ? "page" : undefined}
          className={classeLien(Boolean(pathname?.startsWith("/compte")), deploye)}
        >
          <UserIcon className="w-5 h-5 shrink-0 text-muted" />
          {deploye && <span>Compte</span>}
        </Link>
      </div>
    </div>
  );

  const hors = (e: React.PointerEvent<HTMLDialogElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  const logo = (taille: "horizontal" | "symbol", classe: string) => (
    <>
      <span className="contents [[data-theme=dark]_&]:hidden">
        <Logo variant={taille} size="sm" tone="on-light" priority className={classe} />
      </span>
      <span className="hidden [[data-theme=dark]_&]:contents">
        <Logo variant={taille} size="sm" tone="on-dark" priority className={classe} />
      </span>
    </>
  );

  return (
    <div className="fixed inset-0 overflow-hidden bg-background text-foreground flex flex-col lg:flex-row">
      <a
        href="#contenu-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:top-2 focus:left-2 focus:px-3 focus:py-2 focus:rounded-[var(--ork-use-radius-control)] focus:bg-surface focus:text-foreground focus:border focus:border-border"
      >
        Aller au contenu
      </a>

      {/* ══ Barre latérale (tablette réduite, ordinateur étendue) ══ */}
      <aside
        aria-label="Navigation principale"
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        style={{ width: isExpanded ? LARGEUR_ETENDUE : 64 }}
        className={`hidden md:flex inset-y-0 left-0 z-30 flex-col bg-surface border-r border-border absolute h-full transition-[width] duration-200 ease-out motion-reduce:transition-none ${
          isExpanded && !isPinned ? "shadow-overlay" : ""
        }`}
      >
        <div className="flex h-[52px] items-center px-3.5 shrink-0 border-b border-border">
          <Link href="/accueil" aria-label="Cultiso, aller à l'accueil" className={`flex items-center no-underline overflow-hidden ${isExpanded ? "w-[126px] min-h-11" : "w-11 min-h-11 justify-center mx-auto"}`}>
            {isExpanded ? logo("horizontal", "w-full") : logo("symbol", "w-7")}
          </Link>
        </div>
        {renderNav(isExpanded)}
        <div className="border-t border-border p-2.5 shrink-0 bg-sunken/50 hidden lg:block">
          <button
            type="button"
            onClick={togglePinned}
            aria-label={isPinned ? "Réduire la barre latérale" : "Épingler la barre latérale"}
            className={`cul-focus w-full flex items-center gap-2.5 min-h-9 rounded-[var(--ork-use-radius-control)] text-[13px] font-medium text-muted hover:text-foreground hover:bg-sunken transition-colors ${
              isExpanded ? "px-2.5 justify-start" : "justify-center"
            }`}
          >
            {isPinned ? <PinBoldDuotoneIcon className="w-4 h-4 shrink-0 text-t-brand" /> : <PinIcon className="w-4 h-4 shrink-0" />}
            {isExpanded && <span className="truncate">{isPinned ? "Réduire le menu" : "Épingler le menu"}</span>}
          </button>
        </div>
      </aside>

      {/* ══ Tiroir de navigation (téléphone) ══ */}
      <dialog
        ref={mobileDialogRef}
        aria-label="Menu de navigation Cultiso"
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => setIsMobileDrawerOpen(false)}
        onCancel={(e) => {
          e.preventDefault();
          setIsMobileDrawerOpen(false);
        }}
        onPointerDown={(e) => {
          pressedOutsideMobileRef.current = hors(e);
        }}
        onPointerUp={(e) => {
          if (pressedOutsideMobileRef.current && hors(e)) setIsMobileDrawerOpen(false);
          pressedOutsideMobileRef.current = false;
        }}
        className="m-0 h-dvh max-h-dvh w-[min(300px,86dvw)] max-w-none border-r border-border bg-surface p-0 text-foreground shadow-overlay open:flex open:flex-col"
      >
        <div className="h-[52px] px-4 border-b border-border flex items-center justify-between shrink-0">
          <Link href="/accueil" onClick={() => setIsMobileDrawerOpen(false)} aria-label="Cultiso, aller à l'accueil" className="block w-[122px]">
            {logo("horizontal", "")}
          </Link>
          <button
            type="button"
            autoFocus
            onClick={() => setIsMobileDrawerOpen(false)}
            aria-label="Fermer le menu"
            className="cul-focus min-w-11 min-h-11 flex items-center justify-center rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-sunken"
          >
            <CloseIcon className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          {isMobileDrawerOpen && renderNav(true, () => setIsMobileDrawerOpen(false))}
        </div>
      </dialog>

      {/* ══ Colonne principale ══ */}
      <div className={`flex-1 flex flex-col min-w-0 overflow-hidden relative transition-[margin] duration-200 ease-out motion-reduce:transition-none md:ml-[64px] ${isPinned ? "lg:ml-[264px]" : "lg:ml-[64px]"} pb-16 md:pb-0`}>
        <header className="h-[52px] shrink-0 bg-surface border-b border-border px-3 sm:px-5 flex items-center justify-between gap-3 z-20">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              aria-expanded={isMobileDrawerOpen}
              className="cul-focus md:hidden min-w-11 min-h-11 flex items-center justify-center rounded-[var(--ork-use-radius-control)] text-foreground hover:bg-sunken"
            >
              <HamburgerMenuIcon className="w-5 h-5" />
            </button>
            <nav aria-label="Fil d'Ariane" className="flex items-center gap-1.5 text-[14px] min-w-0">
              <span className="hidden md:inline-flex items-center gap-1.5 text-muted font-medium truncate max-w-[180px]">
                <Buildings2BoldDuotoneIcon className="w-4 h-4 text-t-brand shrink-0" aria-hidden="true" />
                <span className="truncate">{activeWorkspace.name}</span>
              </span>
              <AltArrowRightIcon className="hidden md:inline w-3.5 h-3.5 text-muted/70 shrink-0" aria-hidden="true" />
              <span className="font-title font-bold text-foreground truncate" aria-current="page">{titreEcran}</span>
            </nav>
          </div>

          <button
            type="button"
            onClick={openCommand}
            aria-label="Rechercher ou exécuter une commande (Ctrl+K)"
            className="cul-focus hidden lg:flex items-center justify-between gap-4 w-full max-w-[340px] h-9 px-3 rounded-[var(--ork-use-radius-control)] bg-sunken hover:bg-selected/50 border border-border text-[13px] text-muted transition-colors"
          >
            <span className="flex items-center gap-2 truncate">
              <MagnifierIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="truncate">Chercher, aller à, créer</span>
            </span>
            <kbd className="hidden xl:inline-flex items-center px-1.5 py-0.5 text-[11px] font-semibold text-muted bg-surface border border-border rounded">Ctrl K</kbd>
          </button>

          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button type="button" onClick={openCommand} aria-label="Rechercher" className="cul-focus lg:hidden min-w-11 min-h-11 flex items-center justify-center rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-sunken">
              <MagnifierIcon className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label={themeMode === "dark" ? "Activer le mode clair" : "Activer le mode nuit"}
              className="cul-focus hidden sm:flex min-w-11 min-h-11 items-center justify-center rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-sunken transition-colors"
            >
              {themeMode === "dark" ? <SunIcon className="w-5 h-5 text-[var(--ork-use-icon-warning)]" aria-hidden="true" /> : <MoonIcon className="w-5 h-5" aria-hidden="true" />}
            </button>

            <Dropdown menu={quickCreateMenu} trigger={["click"]} placement="bottomRight">
              <button
                type="button"
                aria-label="Créer"
                className="cul-focus hidden sm:inline-flex items-center gap-1.5 h-11 px-3 rounded-[var(--ork-use-radius-button)] bg-action hover:bg-[var(--ork-use-background-action-bold-hover)] text-on-action text-[14px] font-semibold transition-colors shadow-raised"
              >
                <AddCircleIcon className="w-4 h-4" aria-hidden="true" />
                Créer
              </button>
            </Dropdown>

            <button
              type="button"
              onClick={() => toggleCultisia(contexteCultisia)}
              aria-label="Ouvrir Cultisia"
              aria-pressed={isCultisiaOpen}
              className={`cul-focus hidden md:inline-flex items-center gap-1.5 h-11 px-3 rounded-[var(--ork-use-radius-button)] border text-[14px] font-semibold transition-colors ${
                isCultisiaOpen
                  ? "bg-selected text-t-brand border-[var(--ork-use-border-selected)]"
                  : "bg-[var(--ork-use-background-brand-subtle)] hover:bg-selected text-t-brand border-[var(--ork-use-border-selected)]"
              }`}
            >
              {isCultisiaOpen ? <StarsBoldDuotoneIcon className="w-4 h-4" aria-hidden="true" /> : <StarsIcon className="w-4 h-4" aria-hidden="true" />}
              Cultisia
            </button>

            <div
              className="hidden xl:flex items-center gap-1 bg-[var(--ork-use-background-brand-subtle)] text-t-brand px-2 h-7 rounded-[var(--ork-use-radius-badge)] border border-[var(--ork-use-border-selected)]"
              title="Crédits Cultisia"
            >
              <BoltIcon className="w-3.5 h-3.5 text-t-action" aria-hidden="true" />
              <span className="text-[12px] font-bold font-mono-numbers" aria-label={`${estDemo ? DEMO.compte.credits_cultisia.solde : tokensBalance} crédits Cultisia`}>
                {new Intl.NumberFormat("fr-FR").format(estDemo ? DEMO.compte.credits_cultisia.solde : tokensBalance)}
              </span>
            </div>

            <Dropdown menu={notificationMenu} trigger={["click"]} placement="bottomRight">
              <button
                type="button"
                aria-label={nbImportantes > 0 ? `Notifications, ${nbImportantes} à traiter` : "Notifications"}
                className="cul-focus relative min-w-11 min-h-11 flex items-center justify-center rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-sunken transition-colors"
              >
                <BellIcon className="w-5 h-5" />
                {nbImportantes > 0 && (
                  <span className="absolute top-1.5 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-action text-on-action text-[11px] font-bold flex items-center justify-center" aria-hidden="true">
                    {nbImportantes}
                  </span>
                )}
              </button>
            </Dropdown>

            <Dropdown menu={userMenuItems} trigger={["click"]} placement="bottomRight">
              <button type="button" aria-label={`Menu de ${estDemo ? membreActif.nom : userDisplayName}`} className="cul-focus flex items-center justify-center gap-2 pl-1 pr-1.5 min-h-11 min-w-11 rounded-full hover:bg-sunken transition-colors">
                <Avatar size={30} style={{ backgroundColor: "var(--ork-comp-avatar-base-container-color)", color: "var(--ork-comp-avatar-base-label-color)", fontSize: "12px", fontWeight: 700 }}>
                  {estDemo ? membreActif.nom.split(" ").map((p) => p[0]).slice(0, 2).join("") : userInitials}
                </Avatar>
                <span className="hidden xl:inline text-[13px] font-semibold text-foreground max-w-[110px] truncate">
                  {(estDemo ? membreActif.nom : userDisplayName).split(" ")[0]}
                </span>
              </button>
            </Dropdown>
          </div>
        </header>

        <BandeauHorsLigne actif={estDemo} />
        <EnregistrerServiceWorker actif={estDemo} />
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <main id="contenu-principal" tabIndex={-1} className="flex-1 min-w-0 overflow-y-auto custom-scrollbar focus:outline-none">
            {children}
          </main>
          <CultisiaSidePanel />
        </div>
      </div>

      {/* ══ Barre du bas (téléphone) : les cinq espaces, Cultisia en bouton flottant ══ */}
      <nav
        aria-label="Les espaces de Cultiso"
        className="md:hidden fixed bottom-0 left-0 right-0 bg-surface border-t border-border flex justify-around items-stretch h-16 z-30"
      >
        {espaces.map((e) => {
          const actif = espaceActif?.cle === e.cle;
          const { icone, actif: iconeActive } = ICONES[e.cle];
          const Icone = actif ? iconeActive : icone;
          return (
            <Link
              key={e.cle}
              href={e.href}
              aria-current={actif ? "page" : undefined}
              className={`cul-focus flex flex-col items-center justify-center flex-1 min-w-0 gap-0.5 no-underline transition-colors ${actif ? "text-t-brand" : "text-muted"}`}
            >
              <Icone className="w-6 h-6" />
              <span className="text-[12px] font-semibold leading-4">{e.nom}</span>
            </Link>
          );
        })}
      </nav>

      {!isCultisiaOpen && (
        <button
          type="button"
          onClick={() => toggleCultisia(contexteCultisia)}
          aria-label="Ouvrir Cultisia"
          className="cul-focus md:hidden fixed right-4 bottom-20 z-30 w-14 h-14 rounded-full bg-brand text-on-brand shadow-overlay flex items-center justify-center active:scale-95 transition-transform"
        >
          <StarsBoldDuotoneIcon className="w-6 h-6" aria-hidden="true" />
        </button>
      )}

      <VisiteGuidee />
      <CommandPaletteDialog />
    </div>
  );
}
