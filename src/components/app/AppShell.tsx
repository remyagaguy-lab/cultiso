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
  CheckCircleIcon,
  StarsIcon,
  HamburgerMenuIcon,
  CloseIcon,
  Logout2Icon,
  SettingsIcon,
  UserIcon,
  AltArrowRightIcon,
  AltArrowDownIcon,
  ArrowLeftIcon,
  SunIcon,
  MoonIcon,
  EyeIcon,
  BoltIcon,
  Grid3x3Icon,
  CopyIcon,
  Tuning2Icon,
} from "@solar-icons/react/linear";
import {
  Home2Icon as Home2BoldDuotoneIcon,
  Chart2Icon as Chart2BoldDuotoneIcon,
  ChecklistMinimalisticIcon as ChecklistMinimalisticBoldDuotoneIcon,
  GraphNewUpIcon as GraphNewUpBoldDuotoneIcon,
  UserCheckIcon as UserCheckBoldDuotoneIcon,
  StarsIcon as StarsBoldDuotoneIcon,
  CheckCircleIcon as CheckCircleBoldDuotoneIcon,
  Grid3x3Icon as Grid3x3BoldDuotoneIcon,
} from "@solar-icons/react/bold-duotone";
import { Dropdown } from "antd";
import Logo from "@/components/ui/Logo";
import { setCultisoTheme, type CultisoThemeMode } from "@/components/ui/DsThemeProvider";
import { createClient } from "@/lib/supabase/client";
import {
  LIBELLE_SECTION,
  ORDRE_SECTIONS,
  sectionDuContexte,
} from "@/domaines/entreprise/contextes";
import { LIBELLE_MODULE } from "@/domaines/entreprise/intentions";
import { entrepriseActive, LIBELLE_ROLE, alertesPour, cycle, jourRelatif, tacheParId } from "@/lib/demo";
import { aUnAcces } from "@/lib/demo/equipe";
import { useEnLigne } from "@/lib/local/hooks";
import { useAppWorkspace } from "./AppWorkspaceContext";
import { useDemo } from "./DemoContext";
import { CommandPaletteDialog } from "./CommandPaletteDialog";
import { CultisiaSidePanel } from "./CultisiaSidePanel";
import { PanneauSecondaireEspace, type ClePanneauSecondaire } from "./PanneauSecondaireEspace";
import { BandeauHorsLigne, EnregistrerServiceWorker, viderPagesGardees } from "./HorsLigne";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "./localStore";
import { ESPACES, espaceDeRoute, espacesVisibles, titreDeRoute, type CleEspace } from "./navigation";

type Icone = React.ComponentType<{ className?: string }>;

const ICONES: Record<CleEspace, { icone: Icone; actif: Icone }> = {
  accueil: { icone: Home2Icon, actif: Home2BoldDuotoneIcon },
  gestion: { icone: ChecklistMinimalisticIcon, actif: ChecklistMinimalisticBoldDuotoneIcon },
  cultisia: { icone: StarsIcon, actif: StarsBoldDuotoneIcon },
  projets: { icone: Chart2Icon, actif: Chart2BoldDuotoneIcon },
  marche: { icone: GraphNewUpIcon, actif: GraphNewUpBoldDuotoneIcon },
};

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

function parentDeRoute(chemin: string | null): string | null {
  if (!chemin || chemin === "/accueil") return null;
  const matchBudget = chemin.match(/^\/gestion\/cycles\/([^/]+)\/budget/);
  if (matchBudget) return `/gestion/cycles/${matchBudget[1]}`;
  if (/^\/gestion\/cycles\/[^/]+/.test(chemin)) return "/gestion";
  const matchTache = chemin.match(/^\/gestion\/taches\/([^/]+)/);
  if (matchTache) {
    const t = tacheParId(matchTache[1]);
    return t ? `/gestion/cycles/${t.cycle.id}` : "/gestion";
  }
  if (chemin.startsWith("/gestion/")) return "/gestion";
  if (chemin.startsWith("/projets/") || chemin.startsWith("/explorer")) return "/projets";
  if (chemin === "/marche/prix/proposer") return "/marche/prix";
  if (chemin === "/marche/prix" || chemin === "/marche") return "/accueil";
  if (chemin.startsWith("/marche/")) return "/marche/prix";
  if (chemin.startsWith("/cultisia/experts/")) return "/cultisia/experts";
  if (chemin.startsWith("/cultisia/")) return "/cultisia";
  if (chemin.startsWith("/experts/")) return "/cultisia/experts";
  if (chemin.startsWith("/accueil/")) return "/accueil";
  return "/accueil";
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const {
    user,
    userDisplayName,
    userInitials,
    tokensBalance,
    workspaces,
    activeWorkspace,
    setActiveWorkspaceId,
    businessPlans,
    openCommand,
    isCultisiaOpen,
    toggleCultisia,
    profilPersonnel,
    profilCharge,
    contextes,
  } = useAppWorkspace();
  const {
    estDemo,
    estExploitationPrete,
    optionsEntreprise,
    membreActif,
    membres,
    choisirMembre,
    etatLocal,
  } = useDemo();

  const savedPinned = useSyncExternalStore(
    subscribeLocalStore,
    () => getLocalItem("cultiso_sidebar_pinned"),
    () => "true",
  );
  const epingleChoisi = savedPinned !== "false";
  // Sur tablette la seconde barre est toujours rétractée (s'ouvre au survol) ; l'ancrage permanent vaut sur ordinateur.
  const estOrdinateur = useSyncExternalStore(
    abonnerOrdinateur,
    () => window.matchMedia("(min-width: 1024px)").matches,
    () => true,
  );
  const isPinned = epingleChoisi && estOrdinateur;

  const [espaceSurvole, setEspaceSurvole] = useState<ClePanneauSecondaire | null>(null);
  const [espaceMobileTiroir, setEspaceMobileTiroir] = useState<ClePanneauSecondaire | null>(null);
  const [isMobileDrawerOpen, setIsMobileDrawerOpen] = useState(false);
  const [isPlusOpen, setIsPlusOpen] = useState(false);
  const [themeMode, setThemeMode] = useState<CultisoThemeMode>("light");
  const [themePref, setThemePref] = useState<CultisoThemeMode | "system">("light");
  const enLigne = useEnLigne();

  const mobileDialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideMobileRef = useRef(false);
  const bloquerSurvolRef = useRef(false);
  const timerBlocageRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const timerFermetureRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dernierCheminRef = useRef<string | null>(pathname);
  const routePrecedenteRef = useRef<string | null>(null);

  useEffect(() => {
    if (dernierCheminRef.current && dernierCheminRef.current !== pathname) {
      routePrecedenteRef.current = dernierCheminRef.current;
    }
    dernierCheminRef.current = pathname;
  }, [pathname]);

  // Configuration obligatoire juste après l'inscription (ARCHITECTURE-ESPACES.md §4) :
  // un compte dont la configuration n'est pas terminée y est conduit, quel que soit l'écran demandé.
  useEffect(() => {
    if (!user || !profilCharge) return;
    if (profilPersonnel?.configurationLe) return;
    if (pathname === "/configuration") return;
    router.replace("/configuration");
  }, [user, profilCharge, profilPersonnel, pathname, router]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "\\" || e.code === "Backslash")) {
        e.preventDefault();
        const nextPinned = !(getLocalItem("cultiso_sidebar_pinned") !== "false");
        if (timerBlocageRef.current) clearTimeout(timerBlocageRef.current);
        if (!nextPinned) {
          bloquerSurvolRef.current = true;
          timerBlocageRef.current = setTimeout(() => {
            bloquerSurvolRef.current = false;
          }, 250);
          setEspaceSurvole(null);
        } else {
          bloquerSurvolRef.current = false;
          setEspaceSurvole(null);
        }
        setLocalItem("cultiso_sidebar_pinned", String(nextPinned));
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      if (timerFermetureRef.current) clearTimeout(timerFermetureRef.current);
      if (timerBlocageRef.current) clearTimeout(timerBlocageRef.current);
    };
  }, []);

  useIsomorphicLayoutEffect(() => {
    const root = document.documentElement;
    const syncTheme = () => {
      setThemeMode(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
      try {
        const stored = localStorage.getItem("cultiso-theme");
        setThemePref(stored === "dark" ? "dark" : stored === "light" ? "light" : "system");
      } catch {
        setThemePref(root.getAttribute("data-theme") === "dark" ? "dark" : "light");
      }
    };
    syncTheme();
    const obs = new MutationObserver(syncTheme);
    obs.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);

  const appliquerTheme = (next: CultisoThemeMode | "system") => {
    setCultisoTheme(next);
    setThemePref(next);
    setThemeMode(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
  };

  const toggleThemeMode = () => {
    appliquerTheme(themeMode === "dark" ? "light" : "dark");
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

  const togglePinned = () => {
    const nextPinned = !epingleChoisi;
    if (timerBlocageRef.current) clearTimeout(timerBlocageRef.current);
    if (!nextPinned) {
      bloquerSurvolRef.current = true;
      timerBlocageRef.current = setTimeout(() => {
        bloquerSurvolRef.current = false;
      }, 250);
      setEspaceSurvole(null);
    } else {
      bloquerSurvolRef.current = false;
      setEspaceSurvole(null);
    }
    setLocalItem("cultiso_sidebar_pinned", String(nextPinned));
  };

  const annulerFermeture = () => {
    if (timerFermetureRef.current) {
      clearTimeout(timerFermetureRef.current);
      timerFermetureRef.current = null;
    }
  };

  const ouvrirSurvolEspace = (cle: ClePanneauSecondaire) => {
    if (isPinned || bloquerSurvolRef.current) return;
    annulerFermeture();
    setEspaceSurvole(cle);
  };

  const planifierFermetureSurvol = () => {
    annulerFermeture();
    timerFermetureRef.current = setTimeout(() => {
      setEspaceSurvole(null);
    }, 150);
  };

  const parentRoute = parentDeRoute(pathname);
  const revenirEnArriere = () => {
    const prec = routePrecedenteRef.current;
    if (prec && prec !== pathname) {
      routePrecedenteRef.current = null;
      router.push(prec);
      return;
    }
    if (parentRoute) router.push(parentRoute);
  };

  const cycleParent = useMemo(() => {
    if (!estExploitationPrete || !pathname) return null;
    const matchBudget = pathname.match(/^\/gestion\/cycles\/([^/]+)\/budget/);
    if (matchBudget) return cycle(matchBudget[1]) ?? null;
    const matchTache = pathname.match(/^\/gestion\/taches\/([^/]+)/);
    if (matchTache) return tacheParId(matchTache[1])?.cycle ?? null;
    return null;
  }, [estExploitationPrete, pathname]);

  const espaceActif = espaceDeRoute(pathname);
  const titreEcran = titreDeRoute(pathname);
  const contexteCultisia = espaceActif?.cle ?? "cultisia";

  const titreAriane = useMemo(() => {
    if (!pathname) return titreEcran;
    if (/^\/gestion\/cycles\/[^/]+\/budget/.test(pathname)) return "Plan contre réel";
    const matchCycle = pathname.match(/^\/gestion\/cycles\/([^/]+)/);
    if (matchCycle && estExploitationPrete) {
      return cycle(matchCycle[1])?.nom ?? "Cycle en cours";
    }
    const matchTache = pathname.match(/^\/gestion\/taches\/([^/]+)/);
    if (matchTache && estExploitationPrete) {
      return tacheParId(matchTache[1])?.tache.titre ?? "Fiche tâche";
    }
    const matchProjet = pathname.match(/^\/projets\/([^/]+)/);
    if (matchProjet && matchProjet[1] !== "nouveau" && estExploitationPrete) {
      return entrepriseActive().plans.find((p) => p.id === matchProjet[1])?.nom ?? titreEcran;
    }
    return titreEcran;
  }, [pathname, titreEcran, estExploitationPrete]);

  const handleLogout = async () => {
    viderPagesGardees();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  // Les espaces absents du rôle n'existent pas (aucun élément grisé).
  const espaces = useMemo(
    () =>
      estExploitationPrete
        ? espacesVisibles(
            membreActif.role !== "conseiller" && !aUnAcces(membreActif.id)
              ? ["accueil"]
              : membreActif.espaces,
          )
        : ESPACES,
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [estExploitationPrete, membreActif, etatLocal.equipe],
  );

  // Recalculé à chaque rendu : les alertes dépendent de l'équipe et des saisies de l'entreprise active.
  const alertes = estExploitationPrete ? alertesPour(membreActif) : [];
  const nbImportantes = alertes.filter((a) => a.niveau === "important").length;
  const peutAdministrer = !estExploitationPrete || membreActif.role === "proprietaire" || membreActif.role === "gerant";

  const libelleSource = (source: string) => {
    switch (source) {
      case "tache":
        return "Tâche";
      case "stock":
        return "Stock";
      case "finances":
        return "Finances";
      case "meteo":
        return "Météo";
      default:
        return "Domaine";
    }
  };

  /* ---------- Menus ---------- */

  // Le sélecteur de contextes (Phase 2) : Moi, Mes entreprises, Mes postes, Partenaires, Cultiso.
  const groupesContextes = ORDRE_SECTIONS.flatMap((section) => {
    const liste = contextes.filter((c) => sectionDuContexte(c) === section);
    if (liste.length === 0) return [];
    return [
      {
        key: `ctx-${section}`,
        type: "group" as const,
        label: <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">{LIBELLE_SECTION[section]}</span>,
        children: liste.map((c) => {
          if (c.genre === "moi") {
            const actif = pathname === "/moi" || pathname.startsWith("/moi/");
            return {
              key: "ctx-moi",
              onClick: () => router.push("/moi"),
              label: (
                <div className="flex items-center justify-between gap-4 py-0.5 min-w-[230px]">
                  <div className="min-w-0">
                    <div className="text-[14px] font-semibold text-foreground">Moi</div>
                    <div className="text-[12px] text-muted truncate">
                      {c.modules.map((m) => LIBELLE_MODULE[m]).join(" · ") || "Mon espace personnel"}
                    </div>
                  </div>
                  {actif && <CheckCircleIcon className="w-4 h-4 text-t-brand shrink-0" aria-label="Contexte actif" />}
                </div>
              ),
            };
          }
          const ws = workspaces.find((w) => w.id === c.id);
          const actif = c.id === activeWorkspace.id && !(pathname === "/moi" || pathname.startsWith("/moi/"));
          return {
            key: c.id,
            onClick: () => {
              setActiveWorkspaceId(c.id);
              if (pathname === "/moi" || pathname.startsWith("/moi/")) router.push("/accueil");
            },
            label: (
              <div className="flex items-center justify-between gap-4 py-0.5 min-w-[230px]">
                <div className="min-w-0">
                  <div className="text-[14px] font-semibold text-foreground flex items-center gap-1.5">
                    <span className="truncate">{c.nom}</span>
                    {ws?.isDemo && (
                      <span className="text-[11px] font-semibold px-1.5 rounded-[var(--ork-use-radius-badge)] bg-sunken text-muted border border-border">
                        Démo
                      </span>
                    )}
                    {c.role === "observateur" && (
                      <span className="text-[11px] font-semibold px-1.5 rounded-[var(--ork-use-radius-badge)] bg-sunken text-muted border border-border">
                        Observateur
                      </span>
                    )}
                  </div>
                  <div className="text-[12px] text-muted truncate">
                    {ws?.location || ws?.domain || (c.role === "observateur" ? "Lecture seule" : "Entreprise agricole")}
                  </div>
                </div>
                {actif && <CheckCircleIcon className="w-4 h-4 text-t-brand shrink-0" aria-label="Entreprise active" />}
              </div>
            ),
          };
        }),
      },
    ];
  });

  const workspaceMenu = {
    items: [
      ...groupesContextes,
      ...(peutAdministrer
        ? [
            { type: "divider" as const },
            {
              key: "ws-admin",
              type: "group" as const,
              label: <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">Administration du domaine</span>,
              children: [
                {
                  key: "ws-parametres",
                  icon: <SettingsIcon className="w-4 h-4 text-t-brand" />,
                  label: "Paramètres de l'entreprise",
                  onClick: () => router.push("/gestion/parametres"),
                },
                {
                  key: "ws-equipe",
                  icon: <UserCheckIcon className="w-4 h-4 text-t-brand" />,
                  label: "Équipe et rôles",
                  onClick: () => router.push("/gestion/equipe"),
                },
                {
                  key: "ws-activites",
                  icon: <ChecklistMinimalisticIcon className="w-4 h-4 text-muted" />,
                  label: "Sites et activités",
                  onClick: () => router.push("/gestion/activites"),
                },
              ],
            },
          ]
        : []),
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
      { key: "nv-expert", icon: <UserCheckIcon className="w-4 h-4 text-t-brand" />, label: "Demander un expert", onClick: () => router.push("/cultisia/experts/nouvelle") },
      { key: "nv-ia", icon: <StarsIcon className="w-4 h-4 text-t-brand" />, label: "Demander à Cultisia", onClick: () => toggleCultisia(contexteCultisia) },
    ],
  };

  const plusRailMenu = {
    items: [
      {
        key: "plus-outils",
        type: "group" as const,
        label: <span className="text-[11.5px] font-semibold uppercase tracking-wider text-muted">Outils &amp; modèles</span>,
        children: [
          {
            key: "plus-explorer",
            icon: <MagnifierIcon className="w-4 h-4 text-t-brand" />,
            label: "Explorateur de filières",
            onClick: () => router.push("/projets/explorer"),
          },
          {
            key: "plus-modeles",
            icon: <CopyIcon className="w-4 h-4 text-t-brand" />,
            label: "Modèles clés en main",
            onClick: () => router.push("/accueil/creation?tab=modeles"),
          },
          ...(peutAdministrer
            ? [
                {
                  key: "plus-modules",
                  icon: <Tuning2Icon className="w-4 h-4 text-muted" />,
                  label: "Modules actifs (Apps)",
                  onClick: () => {
                    router.push("/gestion/parametres?onglet=modules");
                    setTimeout(() => window.dispatchEvent(new CustomEvent("cultiso-params-change")), 40);
                  },
                },
                {
                  key: "plus-auto",
                  icon: <BoltIcon className="w-4 h-4 text-t-action" />,
                  label: "Automatismes métier",
                  onClick: () => {
                    router.push("/gestion/parametres?onglet=automatismes");
                    setTimeout(() => window.dispatchEvent(new CustomEvent("cultiso-params-change")), 40);
                  },
                },
                {
                  key: "plus-champs",
                  icon: <ChecklistMinimalisticIcon className="w-4 h-4 text-muted" />,
                  label: "Suivis sur mesure (JSONB)",
                  onClick: () => {
                    router.push("/gestion/parametres?onglet=champs");
                    setTimeout(() => window.dispatchEvent(new CustomEvent("cultiso-params-change")), 40);
                  },
                },
              ]
            : []),
        ],
      },
      { type: "divider" as const },
      {
        key: "plus-terrain",
        type: "group" as const,
        label: <span className="text-[11.5px] font-semibold uppercase tracking-wider text-muted">Terrain &amp; aide</span>,
        children: [
          {
            key: "plus-synchro",
            icon: <CheckCircleIcon className={`w-4 h-4 ${enLigne ? "text-t-brand" : "text-t-action"}`} />,
            label: enLigne
              ? etatLocal.file.length > 0
                ? `En ligne · ${etatLocal.file.length} à synchroniser`
                : "En ligne · Tout est synchronisé"
              : `Hors ligne · ${etatLocal.file.length} en attente`,
            onClick: () => router.push(peutAdministrer ? "/gestion/parametres" : "/accueil/aujourdhui"),
          },
          {
            key: "plus-creer-ent",
            icon: <AddCircleIcon className="w-4 h-4 text-t-action" />,
            label: "Créer mon entreprise",
            onClick: () => router.push("/accueil/creation"),
          },
        ],
      },
    ],
  };

  const notificationMenu = {
    items: [
      {
        key: "notif-titre",
        type: "group" as const,
        label: (
          <div className="flex items-center justify-between gap-4 min-w-[260px]">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">
              Pour toi aujourd&apos;hui
            </span>
            <span
              className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                nbImportantes > 0
                  ? "bg-primary text-on-action"
                  : "bg-sunken text-muted border border-border"
              }`}
            >
              {nbImportantes > 0 ? `${nbImportantes} urgente${nbImportantes > 1 ? "s" : ""}` : "À jour"}
            </span>
          </div>
        ),
        children: [],
      },
      ...(alertes.length === 0
        ? [{ key: "aucune", disabled: true, label: <span className="text-[14px] text-muted">Rien de nouveau.</span> }]
        : alertes.slice(0, 5).map((a) => ({
            key: a.id,
            label: (
              <div className="max-w-[310px] py-1 whitespace-normal flex items-start gap-2.5">
                <span
                  className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${
                    a.niveau === "important" ? "bg-primary" : "bg-primary"
                  }`}
                  aria-hidden="true"
                />
                <div className="min-w-0">
                  <div className="text-[13.5px] leading-5 text-foreground font-medium">{a.message}</div>
                  <div className="text-[11.5px] text-muted mt-0.5">
                    {libelleSource(a.source)} · {a.niveau === "important" ? "À traiter" : "Pour info"} · {jourRelatif(a.jour)}
                  </div>
                </div>
              </div>
            ),
            onClick: () => router.push(routeAlerte(a.source, a.cible)),
          }))),
      { type: "divider" as const },
      {
        key: "toutes",
        label: <span className="text-[13.5px] font-semibold text-t-brand">Voir toutes les alertes</span>,
        onClick: () => router.push("/accueil/alertes"),
      },
      {
        key: "notif-prefs",
        icon: <SettingsIcon className="w-4 h-4 text-muted" />,
        label: <span className="text-[13px] text-foreground">Préférences de notifications</span>,
        onClick: () => router.push("/compte?onglet=notifications"),
      },
    ],
  };

  const voirCommeItems = estDemo
    ? [
        { type: "divider" as const },
        {
          key: "voir-comme",
          type: "group" as const,
          label: <span className="text-[12px] font-semibold uppercase tracking-wider text-muted">Voir la démo comme</span>,
          children: membres.map((m) => {
            const actif = m.id === membreActif.id;
            return {
              key: `m-${m.id}`,
              icon: actif ? <CheckCircleIcon className="w-4 h-4 text-t-brand" /> : <EyeIcon className="w-4 h-4" />,
              label: (
                <span className={`text-[14px] ${actif ? "font-semibold text-t-brand" : ""}`}>
                  {m.nom.split(" ")[0]} <span className="text-muted font-normal">({LIBELLE_ROLE[m.role]}{m.role !== "conseiller" && !aUnAcces(m.id, etatLocal.equipe ?? undefined) ? ", poste non actif" : ""})</span>
                </span>
              ),
              onClick: () => choisirMembre(m.id),
            };
          }),
        },
      ]
    : [];

  const userMenuItems = {
    items: [
      {
        key: "user-info",
        type: "group" as const,
        label: (
          <div className="py-1 min-w-[230px] flex items-center gap-2.5 text-foreground font-normal">
            <span
              aria-hidden="true"
              className="w-[34px] h-[34px] rounded-full bg-primary text-on-primary text-[12px] font-bold inline-flex items-center justify-center shrink-0 select-none"
            >
              {estDemo ? membreActif.nom.split(" ").map((p) => p[0]).slice(0, 2).join("") : userInitials}
            </span>
            <div className="min-w-0">
              <div className="text-[14px] font-bold text-foreground truncate">{estDemo ? membreActif.nom : userDisplayName}</div>
              <div className="text-[12px] text-muted truncate">
                {estDemo ? `${LIBELLE_ROLE[membreActif.role]} · ${membreActif.poste}` : activeWorkspace.name}
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-medium text-muted mt-0.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${enLigne ? "bg-primary" : "bg-primary"}`}
                  aria-hidden="true"
                />
                <span>{enLigne ? "En ligne · synchronisé" : "Hors ligne · file locale"}</span>
              </div>
            </div>
          </div>
        ),
        children: [],
      },
      {
        key: "theme-switcher",
        type: "group" as const,
        label: (
          <div className="py-1 font-normal">
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted mb-1.5">Apparence</div>
            <div className="grid grid-cols-3 gap-1 p-0.5 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
              {(
                [
                  { id: "light", label: "Clair" },
                  { id: "dark", label: "Nuit" },
                  { id: "system", label: "Système" },
                ] as const
              ).map((opt) => {
                const actif = themePref === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => appliquerTheme(opt.id)}
                    aria-pressed={actif}
                    className={`px-2 py-1 rounded-[var(--ork-use-radius-control)] text-[12px] font-semibold cursor-pointer transition-colors ${
                      actif ? "bg-surface text-t-brand shadow-xs" : "text-muted hover:text-foreground"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        ),
        children: [],
      },
      { type: "divider" as const },
      {
        key: "mon-compte-groupe",
        type: "group" as const,
        label: <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Mon compte</span>,
        children: [
          { key: "compte", label: "Profil & préférences", icon: <UserIcon className="w-4 h-4" />, onClick: () => router.push("/compte") },
          { key: "compte-notif", label: "Notifications", icon: <BellIcon className="w-4 h-4" />, onClick: () => router.push("/compte?onglet=notifications") },
          {
            key: "compte-credits",
            label: tokensBalance === null ? "Abonnement & crédits" : `Abonnement & crédits (${tokensBalance.toLocaleString("fr-FR")})`,
            icon: <BoltIcon className="w-4 h-4 text-t-action" />,
            onClick: () => router.push("/compte?onglet=abonnement"),
          },
          { key: "compte-appareil", label: "Appareil & hors ligne", icon: <SettingsIcon className="w-4 h-4" />, onClick: () => router.push("/compte?onglet=appareil") },
        ],
      },
      ...(peutAdministrer
        ? [
            { type: "divider" as const },
            {
              key: "admin-groupe",
              type: "group" as const,
              label: <span className="text-[11px] font-semibold uppercase tracking-wider text-muted">Entreprise active</span>,
              children: [
                { key: "param", label: "Paramètres de l'entreprise", icon: <SettingsIcon className="w-4 h-4" />, onClick: () => router.push("/gestion/parametres") },
                { key: "param-equipe", label: "Équipe et accès", icon: <UserCheckIcon className="w-4 h-4" />, onClick: () => router.push("/gestion/equipe") },
              ],
            },
          ]
        : []),
      ...voirCommeItems,
      { type: "divider" as const },
      { key: "logout", label: "Se déconnecter", icon: <Logout2Icon className="w-4 h-4" />, onClick: handleLogout, danger: true },
    ],
  };

  /* ---------- Double barre latérale façon ClickUp ---------- */

  const classeItemRail = (actif: boolean) =>
    `cul-focus flex flex-col items-center justify-center gap-0.5 py-1 px-1 h-[40px] [@media(min-height:740px)]:h-[44px] w-full rounded-[8px] no-underline transition-colors ${
      actif
        ? "bg-[var(--ork-use-background-brand-subtle)] text-t-brand font-semibold"
        : "text-muted hover:text-foreground hover:bg-sunken font-medium"
    }`;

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

  const espaceRouteCourante: ClePanneauSecondaire = pathname?.startsWith("/compte")
    ? "compte"
    : espaceActif?.cle ?? "accueil";
  const espaceSecondaireCourant: ClePanneauSecondaire = espaceSurvole ?? espaceRouteCourante;
  const espaceMobileCourant: ClePanneauSecondaire = espaceMobileTiroir ?? espaceRouteCourante;

  const estSurAujourdhui = pathname === "/accueil/aujourdhui" || Boolean(pathname?.startsWith("/accueil/aujourdhui/"));
  const estSurParametres = pathname === "/gestion/parametres" || Boolean(pathname?.startsWith("/gestion/parametres/"));
  const estSurCompte = Boolean(pathname?.startsWith("/compte"));
  const estSurCultisia = Boolean(pathname?.startsWith("/cultisia"));

  return (
    <div className="fixed inset-0 overflow-hidden bg-background text-foreground flex">
      <a
        href="#contenu-principal"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:top-2 focus:left-2 focus:px-3 focus:py-2 focus:rounded-[var(--ork-use-radius-control)] focus:bg-surface focus:text-foreground focus:border focus:border-border"
      >
        Aller au contenu
      </a>

      {/* ══ Barre latérale 1 (Rail primaire mince, fixe, non rétractable et sans scroll) ══ */}
      <aside
        aria-label="Navigation principale"
        onMouseEnter={annulerFermeture}
        onMouseLeave={planifierFermetureSurvol}
        className="hidden md:flex flex-col shrink-0 w-[74px] bg-surface border-r border-border h-full overflow-hidden z-30 select-none"
      >
        <div className="h-12 shrink-0 px-1.5 flex items-center justify-center border-b border-border">
          <Link
            href="/accueil"
            aria-label="Cultiso, aller à l'accueil"
            title="Cultiso"
            className="cul-focus flex items-center justify-center w-9 h-9 rounded-[8px] no-underline hover:bg-sunken transition-colors"
          >
            {logo("symbol", "w-6.5")}
          </Link>
        </div>

        <div className="flex-1 flex flex-col justify-start px-1.5 pt-2.5 pb-4 min-h-0 overflow-hidden">
          <ul className="list-none m-0 p-0 flex flex-col gap-1 [@media(min-height:740px)]:gap-1.5">
            {espaces.map((e) => {
              const actif =
                e.cle === "accueil"
                  ? espaceActif?.cle === "accueil" && !estSurAujourdhui
                  : e.cle === "gestion"
                    ? espaceActif?.cle === "gestion" && !estSurParametres
                    : espaceActif?.cle === e.cle;
              const { icone, actif: iconeActive } = ICONES[e.cle];
              const Icone = actif ? iconeActive : icone;
              const teinteIcone = actif
                ? "text-t-brand"
                : e.cle === "projets"
                  ? "text-[var(--cul-blue-fg)]/80"
                  : e.cle === "gestion"
                    ? "text-[var(--cul-amber-fg)]/80"
                    : e.cle === "marche"
                      ? "text-[var(--cul-emerald-fg)]/80"
                      : e.cle === "cultisia"
                        ? "text-[var(--cul-violet-fg)]/80"
                        : "text-muted";
              return (
                <React.Fragment key={e.cle}>
                  <li>
                    <Link
                      href={e.href}
                      onMouseEnter={() => ouvrirSurvolEspace(e.cle)}
                      onFocus={() => ouvrirSurvolEspace(e.cle)}
                      onClick={() => setEspaceSurvole(null)}
                      aria-current={actif ? "page" : undefined}
                      title={e.nom}
                      className={classeItemRail(actif)}
                    >
                      <Icone className={`w-[18px] h-[18px] shrink-0 ${teinteIcone}`} />
                      <span className="text-[10px] leading-3 text-center truncate w-full">{e.nom}</span>
                    </Link>
                  </li>
                  {e.cle === "accueil" && estExploitationPrete && (
                    <li>
                      <Link
                        href="/accueil/aujourdhui"
                        onMouseEnter={() => ouvrirSurvolEspace("accueil")}
                        onFocus={() => ouvrirSurvolEspace("accueil")}
                        onClick={() => setEspaceSurvole(null)}
                        aria-current={estSurAujourdhui ? "page" : undefined}
                        title="À faire — tâches et priorités du jour"
                        className={classeItemRail(estSurAujourdhui)}
                      >
                        {estSurAujourdhui ? (
                          <CheckCircleBoldDuotoneIcon className="w-[18px] h-[18px] shrink-0 text-t-brand" />
                        ) : (
                          <CheckCircleIcon className="w-[18px] h-[18px] shrink-0 text-[var(--cul-emerald-fg)]/80" />
                        )}
                        <span className="text-[10px] leading-3 text-center truncate w-full">À faire</span>
                      </Link>
                    </li>
                  )}
                </React.Fragment>
              );
            })}
            <li>
              <Link
                href="/compte"
                onMouseEnter={() => ouvrirSurvolEspace("compte")}
                onFocus={() => ouvrirSurvolEspace("compte")}
                onClick={() => setEspaceSurvole(null)}
                aria-current={estSurCompte ? "page" : undefined}
                title="Mon compte"
                className={classeItemRail(estSurCompte)}
              >
                <UserIcon className={`w-[18px] h-[18px] shrink-0 ${estSurCompte ? "text-t-brand" : "text-muted"}`} />
                <span className="text-[10px] leading-3 text-center truncate w-full">Compte</span>
              </Link>
            </li>
            {peutAdministrer && (
              <li>
                <Link
                  href="/gestion/parametres"
                  onMouseEnter={() => ouvrirSurvolEspace("gestion")}
                  onFocus={() => ouvrirSurvolEspace("gestion")}
                  onClick={() => setEspaceSurvole(null)}
                  aria-current={estSurParametres ? "page" : undefined}
                  title="Paramètres de l'entreprise"
                  className={classeItemRail(estSurParametres)}
                >
                  <SettingsIcon className={`w-[18px] h-[18px] shrink-0 ${estSurParametres ? "text-t-brand" : "text-muted"}`} />
                  <span className="text-[9.5px] leading-3 text-center tracking-[-0.025em] truncate w-full">Paramètres</span>
                </Link>
              </li>
            )}
            <li>
              <Dropdown
                menu={plusRailMenu}
                open={isPlusOpen}
                onOpenChange={(next) => {
                  setIsPlusOpen(next);
                  if (next) setEspaceSurvole(null);
                }}
                trigger={["click"]}
                placement="rightBottom"
                styles={{ root: { maxHeight: "calc(100dvh - 24px)", overflowY: "auto" } }}
              >
                <button
                  type="button"
                  onMouseEnter={() => setEspaceSurvole(null)}
                  aria-expanded={isPlusOpen}
                  aria-label="Plus d'outils et options"
                  title="Plus — explorateur, modèles, modules et réglages"
                  className={`${classeItemRail(isPlusOpen)} border-0 cursor-pointer`}
                >
                  {isPlusOpen ? (
                    <Grid3x3BoldDuotoneIcon className="w-[18px] h-[18px] shrink-0 text-t-brand" />
                  ) : (
                    <Grid3x3Icon className="w-[18px] h-[18px] shrink-0 text-muted" />
                  )}
                  <span className="text-[10px] leading-3 text-center truncate w-full">Plus</span>
                </button>
              </Dropdown>
            </li>
          </ul>
        </div>
      </aside>

      {/* ══ Barre latérale 2 ancrée (Desktop >= 1024 px) ══ */}
      {isPinned && !estSurCultisia && (
        <aside
          aria-label="Navigation de l'espace actif"
          className={`hidden lg:flex flex-col shrink-0 border-r border-border bg-surface h-full overflow-hidden z-20 ${
            isCultisiaOpen ? "w-[212px] xl:w-[224px] 2xl:w-[236px]" : "w-[228px] 2xl:w-[244px]"
          }`}
        >
          <PanneauSecondaireEspace
            espace={espaceRouteCourante}
            membre={membreActif}
            estDemo={estDemo}
            estExploitationPrete={estExploitationPrete}
            modulesActifs={optionsEntreprise.modules}
            isPinned={true}
            businessPlans={businessPlans}
            nbAlertesImportantes={nbImportantes}
            peutAdministrer={peutAdministrer}
            onTogglePin={togglePinned}
          />
        </aside>
      )}

      {/* ══ Barre latérale 2 flottante au survol du rail (quand repliée ou tablette 768–1023 px) ══ */}
      {!isPinned && espaceSurvole && (
        <aside
          aria-label="Aperçu de l'espace survolé"
          onMouseEnter={annulerFermeture}
          onMouseLeave={planifierFermetureSurvol}
          className="hidden md:flex flex-col fixed left-[78px] top-2 bottom-2 w-[248px] rounded-[var(--ork-use-radius-card)] border border-border bg-surface shadow-overlay z-40 overflow-hidden"
        >
          <PanneauSecondaireEspace
            espace={espaceSecondaireCourant}
            membre={membreActif}
            estDemo={estDemo}
            estExploitationPrete={estExploitationPrete}
            modulesActifs={optionsEntreprise.modules}
            isPinned={false}
            enOverlay={true}
            businessPlans={businessPlans}
            nbAlertesImportantes={nbImportantes}
            peutAdministrer={peutAdministrer}
            onTogglePin={estOrdinateur ? togglePinned : undefined}
            onNavigate={() => setEspaceSurvole(null)}
          />
        </aside>
      )}

      {/* ══ Tiroir de navigation (téléphone) : double rail compact ══ */}
      <dialog
        ref={mobileDialogRef}
        aria-label="Menu de navigation Cultiso"
        {...({ closedby: "any" } as Record<string, string>)}
        onClose={() => {
          setIsMobileDrawerOpen(false);
          setEspaceMobileTiroir(null);
        }}
        onCancel={(e) => {
          e.preventDefault();
          setIsMobileDrawerOpen(false);
          setEspaceMobileTiroir(null);
        }}
        onPointerDown={(e) => {
          pressedOutsideMobileRef.current = hors(e);
        }}
        onPointerUp={(e) => {
          if (pressedOutsideMobileRef.current && hors(e)) {
            setIsMobileDrawerOpen(false);
            setEspaceMobileTiroir(null);
          }
          pressedOutsideMobileRef.current = false;
        }}
        className="m-0 h-dvh max-h-dvh w-[min(344px,92dvw)] max-w-none border-r border-border bg-surface p-0 text-foreground shadow-overlay open:flex open:flex-col"
      >
        <div className="h-[52px] px-3 border-b border-border flex items-center justify-between gap-2 shrink-0">
          <Link href="/accueil" onClick={() => setIsMobileDrawerOpen(false)} aria-label="Cultiso, aller à l'accueil" className="block w-[112px] shrink-0">
            {logo("horizontal", "")}
          </Link>
          <div className="flex items-center gap-1">
            <Dropdown menu={workspaceMenu} trigger={["click"]} placement="bottomRight">
              <button
                type="button"
                aria-label={`Entreprise active : ${activeWorkspace.name}`}
                className="cul-focus px-2 h-8 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border text-[11.5px] font-semibold text-foreground max-w-[120px] truncate"
              >
                {activeWorkspace.name}
              </button>
            </Dropdown>
            <button
              type="button"
              autoFocus
              onClick={() => setIsMobileDrawerOpen(false)}
              aria-label="Fermer le menu"
              className="cul-focus min-w-10 min-h-10 flex items-center justify-center rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-sunken"
            >
              <CloseIcon className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 flex min-h-0 overflow-hidden">
          {isMobileDrawerOpen && (
            <>
              <div className="w-[64px] shrink-0 bg-sunken/70 border-r border-border py-2.5 px-1 flex flex-col justify-start items-center overflow-hidden">
                <ul className="list-none m-0 p-0 flex flex-col gap-1.5 w-full">
                  {espaces.map((e) => {
                    const actif = espaceMobileCourant === e.cle;
                    const { icone, actif: iconeActive } = ICONES[e.cle];
                    const Icone = actif ? iconeActive : icone;
                    return (
                      <li key={e.cle}>
                        <button
                          type="button"
                          onClick={() => setEspaceMobileTiroir(e.cle)}
                          aria-pressed={actif}
                          className={`${classeItemRail(actif)} border-0 cursor-pointer ${actif ? "" : "bg-transparent"}`}
                        >
                          <Icone className={`w-5 h-5 shrink-0 ${actif ? "text-t-brand" : "text-muted"}`} />
                          <span className="text-[10px] leading-3 text-center truncate w-full">{e.nom}</span>
                        </button>
                      </li>
                    );
                  })}
                  {estExploitationPrete && (
                    <li>
                      <Link
                        href="/accueil/aujourdhui"
                        onClick={() => setIsMobileDrawerOpen(false)}
                        className={classeItemRail(pathname === "/accueil/aujourdhui")}
                      >
                        <CheckCircleIcon className="w-5 h-5 shrink-0 text-muted" />
                        <span className="text-[10px] leading-3 text-center truncate w-full">À faire</span>
                      </Link>
                    </li>
                  )}
                  <li>
                    <Link
                      href="/projets/explorer"
                      onClick={() => setIsMobileDrawerOpen(false)}
                      className={classeItemRail(Boolean(pathname?.startsWith("/projets/explorer")))}
                    >
                      <MagnifierIcon className="w-5 h-5 shrink-0 text-muted" />
                      <span className="text-[10px] leading-3 text-center truncate w-full">Filières</span>
                    </Link>
                  </li>
                  <li>
                    <Link
                      href="/compte"
                      onClick={() => setIsMobileDrawerOpen(false)}
                      className={classeItemRail(estSurCompte)}
                    >
                      <UserIcon className="w-5 h-5 text-muted" />
                      <span className="text-[10px] leading-3 truncate w-full text-center">Compte</span>
                    </Link>
                  </li>
                  {peutAdministrer && (
                    <li>
                      <Link
                        href="/gestion/parametres"
                        onClick={() => setIsMobileDrawerOpen(false)}
                        className={classeItemRail(estSurParametres)}
                      >
                        <SettingsIcon className="w-5 h-5 text-muted" />
                        <span className="text-[10px] leading-3 truncate w-full text-center">Paramètres</span>
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
              <div className="flex-1 min-w-0">
                <PanneauSecondaireEspace
                  espace={espaceMobileCourant}
                  membre={membreActif}
                  estDemo={estDemo}
                  estExploitationPrete={estExploitationPrete}
                  modulesActifs={optionsEntreprise.modules}
                  isPinned={true}
                  businessPlans={businessPlans}
                  nbAlertesImportantes={nbImportantes}
                  peutAdministrer={peutAdministrer}
                  onNavigate={() => {
                    setIsMobileDrawerOpen(false);
                    setEspaceMobileTiroir(null);
                  }}
                />
              </div>
            </>
          )}
        </div>
      </dialog>

      {/* ══ Colonne principale ══ */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative pb-16 md:pb-0">
        <header className="h-12 shrink-0 bg-surface border-b border-border px-3 sm:px-4 flex items-center justify-between gap-2 sm:gap-2.5 z-20">
          <div className="flex items-center gap-1.5 sm:gap-2 min-w-0 flex-1 overflow-hidden">
            <button
              type="button"
              onClick={() => setIsMobileDrawerOpen(true)}
              aria-label="Ouvrir le menu de navigation"
              aria-expanded={isMobileDrawerOpen}
              className="cul-focus md:hidden min-w-9 min-h-9 flex items-center justify-center rounded-[8px] text-foreground hover:bg-sunken shrink-0"
            >
              <HamburgerMenuIcon className="w-5 h-5" />
            </button>
            {!isPinned && !estSurCultisia && (
              <button
                type="button"
                onClick={togglePinned}
                aria-label="Ouvrir le panneau latéral"
                title="Ouvrir et ancrer le panneau latéral (Ctrl+\)"
                className="cul-focus hidden lg:flex w-7 h-7 items-center justify-center rounded-[7px] border border-border bg-surface hover:bg-sunken text-muted hover:text-foreground transition-colors shrink-0"
              >
                <AltArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            <Dropdown menu={workspaceMenu} trigger={["click"]} placement="bottomLeft">
              <button
                type="button"
                aria-label={`Changer d'entreprise. Entreprise active : ${activeWorkspace.name}`}
                title={`${activeWorkspace.name} — changer d'entreprise`}
                className="cul-focus hidden md:inline-flex items-center gap-1.5 h-7 px-2 rounded-[8px] border border-border bg-surface hover:bg-sunken text-[12.5px] font-semibold text-foreground transition-colors max-w-[190px] shrink-0"
              >
                <span className="w-4.5 h-4.5 rounded-[5px] bg-primary text-on-primary text-[9.5px] font-bold flex items-center justify-center shrink-0">
                  {activeWorkspace.name.slice(0, 2).toUpperCase()}
                </span>
                <span className="hidden md:inline lg:hidden xl:inline truncate">{activeWorkspace.name}</span>
                <AltArrowDownIcon className="w-3 h-3 text-muted shrink-0" aria-hidden="true" />
              </button>
            </Dropdown>
            <span className="hidden md:block h-3.5 w-px bg-border/80 shrink-0" aria-hidden="true" />
            {parentRoute && (
              <button
                type="button"
                onClick={revenirEnArriere}
                aria-label="Revenir à l'écran précédent"
                title="Revenir en arrière"
                className="cul-focus shrink-0 w-7 h-7 rounded-[7px] border border-border bg-surface hover:bg-sunken text-foreground flex items-center justify-center transition-colors"
              >
                <ArrowLeftIcon className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            )}
            <nav aria-label="Fil d'Ariane" className="flex items-center gap-1.5 text-[13px] min-w-0 flex-1 overflow-hidden">
              {espaceActif && pathname !== espaceActif.href && titreAriane !== espaceActif.nom && (
                <>
                  <Link
                    href={espaceActif.href}
                    className="hidden sm:inline text-[var(--cul-ink-muted)] hover:text-foreground font-medium no-underline truncate max-w-[110px]"
                  >
                    {espaceActif.nom}
                  </Link>
                  <AltArrowRightIcon className="hidden sm:inline w-3 h-3 text-[var(--cul-ink-muted)]/70 shrink-0" aria-hidden="true" />
                </>
              )}
              {cycleParent && (
                <>
                  <Link
                    href={`/gestion/cycles/${cycleParent.id}`}
                    className="hidden md:inline text-[var(--cul-ink-muted)] hover:text-foreground font-medium no-underline truncate max-w-[180px]"
                  >
                    {cycleParent.nom}
                  </Link>
                  <AltArrowRightIcon className="hidden md:inline w-3 h-3 text-[var(--cul-ink-muted)]/70 shrink-0" aria-hidden="true" />
                </>
              )}
              <span className="font-title font-semibold text-foreground truncate" aria-current="page">
                {titreAriane}
              </span>
            </nav>
          </div>

          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <div
              className={`h-7 sm:h-7 rounded-full bg-sunken border border-border hover:border-border-strong transition-colors flex items-center pl-2 sm:pl-3 pr-1 gap-1 sm:gap-1.5 shrink-0 ${
                isPinned && !estSurCultisia
                  ? "w-auto sm:w-[190px] xl:w-[245px] 2xl:w-[290px]"
                  : "w-auto sm:w-[215px] xl:w-[270px] 2xl:w-[320px]"
              }`}
            >
              <button
                type="button"
                onClick={openCommand}
                aria-label="Rechercher ou exécuter une commande (Ctrl+K)"
                className="cul-focus flex-1 min-w-0 h-full flex items-center justify-between gap-2 text-[12.5px] text-[var(--cul-ink-muted)] hover:text-foreground cursor-pointer bg-transparent border-0 p-0"
              >
                <span className="flex items-center gap-1.5 min-w-0 truncate">
                  <MagnifierIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span className="hidden sm:inline truncate">Rechercher…</span>
                </span>
                <kbd className="hidden xl:inline-flex items-center px-1 py-0.2 text-[10px] font-medium text-[var(--cul-ink-muted)] bg-surface border border-border rounded shrink-0">
                  Ctrl K
                </kbd>
              </button>
              <span className="h-3.5 w-px bg-border shrink-0" aria-hidden="true" />
              <button
                type="button"
                onClick={() => {
                  if (!estSurCultisia) toggleCultisia(contexteCultisia);
                }}
                aria-label="Ouvrir Cultisia"
                aria-pressed={isCultisiaOpen || estSurCultisia}
                title="Cultisia IA"
                className={`cul-focus inline-flex items-center justify-center h-5 min-w-[24px] px-1.5 rounded-full text-[11px] font-semibold cursor-pointer border-0 transition-colors shrink-0 ${
                  isCultisiaOpen || estSurCultisia
                    ? "bg-[var(--tertiary-container)] text-[var(--on-tertiary-container)]"
                    : "bg-surface text-[var(--cul-violet-fg)] hover:bg-[var(--cul-violet-bg)]"
                }`}
              >
                {isCultisiaOpen || estSurCultisia ? (
                  <StarsBoldDuotoneIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <StarsIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
              </button>
            </div>

            <button
              type="button"
              onClick={toggleThemeMode}
              aria-label={themeMode === "dark" ? "Activer le mode clair" : "Activer le mode nuit"}
              className="cul-focus hidden sm:flex w-7 h-7 items-center justify-center rounded-[7px] text-muted hover:text-foreground hover:bg-sunken transition-colors"
            >
              {themeMode === "dark" ? <SunIcon className="w-4 h-4 text-[var(--cul-amber-fg)]" aria-hidden="true" /> : <MoonIcon className="w-4 h-4" aria-hidden="true" />}
            </button>

            <Dropdown menu={quickCreateMenu} trigger={["click"]} placement="bottomRight">
              <button
                type="button"
                aria-label="Créer"
                className="cul-focus hidden sm:inline-flex items-center gap-1 h-8 px-3 rounded-full bg-primary hover:bg-[var(--ork-use-background-action-bold-hover)] text-on-action text-[12.5px] font-semibold transition-colors"
              >
                <AddCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                Créer
              </button>
            </Dropdown>

            <Dropdown menu={notificationMenu} trigger={["click"]} placement="bottomRight">
              <button
                type="button"
                aria-label={nbImportantes > 0 ? `Notifications, ${nbImportantes} à traiter` : "Notifications"}
                className="cul-focus relative w-7 h-7 flex items-center justify-center rounded-[7px] text-muted hover:text-foreground hover:bg-sunken transition-colors"
              >
                <BellIcon className="w-4 h-4" />
                {nbImportantes > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[15px] h-[15px] px-1 rounded-full bg-danger text-on-danger text-[9.5px] font-bold flex items-center justify-center" aria-hidden="true">
                    {nbImportantes}
                  </span>
                )}
              </button>
            </Dropdown>

            <Dropdown menu={userMenuItems} trigger={["click"]} placement="bottomRight">
              <button type="button" aria-label={`Menu de ${user && !estDemo ? userDisplayName : membreActif.nom}`} className="cul-focus flex items-center justify-center gap-1.5 pl-0.5 pr-1 h-8 min-w-8 rounded-[8px] hover:bg-sunken transition-colors">
                <span
                  aria-hidden="true"
                  className="w-[26px] h-[26px] rounded-full bg-primary text-on-primary text-[11px] font-bold inline-flex items-center justify-center shrink-0 select-none"
                >
                  {user && !estDemo ? userInitials : membreActif.nom.split(" ").map((p) => p[0]).slice(0, 2).join("")}
                </span>
                <span className="hidden 2xl:inline text-[12.5px] font-semibold text-foreground max-w-[110px] truncate">
                  {(user && !estDemo ? userDisplayName : membreActif.nom).split(" ")[0]}
                </span>
              </button>
            </Dropdown>
          </div>
        </header>

        <BandeauHorsLigne actif={estExploitationPrete} />
        <EnregistrerServiceWorker actif={estExploitationPrete} />
        <div className="flex-1 flex min-h-0 overflow-hidden">
          <main
            id="contenu-principal"
            tabIndex={-1}
            className={`@container flex-1 min-w-0 focus:outline-none ${
              estSurCultisia
                ? "flex flex-col overflow-hidden max-md:pb-16"
                : "overflow-y-auto custom-scrollbar max-md:pb-24"
            }`}
          >
            {children}
          </main>
          {!estSurCultisia && <CultisiaSidePanel barreEpinglee={isPinned} />}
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

      <CommandPaletteDialog />
    </div>
  );
}
