"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MagnifierIcon,
  Widget2Icon,
  BoltIcon,
  BotIcon,
  AddCircleIcon,
  ArrowRightIcon,
  Buildings2Icon,
  DocumentTextIcon,
  CloseIcon,
  ChecklistMinimalisticIcon,
  UserCheckIcon,
  SettingsIcon,
} from "@solar-icons/react/linear";
import {
  Widget2Icon as Widget2BoldDuotoneIcon,
  BoltIcon as BoltBoldDuotoneIcon,
  BotIcon as BotBoldDuotoneIcon,
  AddCircleIcon as AddCircleBoldDuotoneIcon,
  Buildings2Icon as Buildings2BoldDuotoneIcon,
  DocumentTextIcon as DocumentTextBoldDuotoneIcon,
  StarsIcon as StarsBoldDuotoneIcon,
  ChecklistMinimalisticIcon as ChecklistMinimalisticBoldDuotoneIcon,
  UserCheckIcon as UserCheckBoldDuotoneIcon,
} from "@solar-icons/react/bold-duotone";
import { useAppWorkspace } from "./AppWorkspaceContext";
import { useDemo } from "./DemoContext";
import { cyclesActuels, entrepriseActive } from "@/lib/demo";
import { useRubriques } from "@/components/ui/Rubriques";
type CommandGroup =
  | "Aller à"
  | "Actions rapides"
  | "Projets"
  | "Tâches"
  | "Stocks & ressources"
  | "Experts"
  | "Entreprises";

type PaletteFilter = "Tout" | "Écrans" | "Tâches" | "Projets" | "Ressources" | "Actions";

const FILTRES_PALETTE: { key: PaletteFilter; label: string }[] = [
  { key: "Tout", label: "Tout" },
  { key: "Écrans", label: "Écrans" },
  { key: "Tâches", label: "Tâches" },
  { key: "Projets", label: "Projets" },
  { key: "Ressources", label: "Stocks & experts" },
  { key: "Actions", label: "Actions" },
];

interface CommandItem {
  id: string;
  group: CommandGroup;
  label: string;
  hint?: string;
  renderIcon: (active: boolean) => React.ReactNode;
  onSelect: () => void;
}

/**
 * Palette de commandes native (<dialog>.showModal()) inspirée de ClickUp (⌘K / Ctrl+K).
 */
const RUBRIQUE_DE: Record<string, string> = { "nav-boutique": "/marche/boutique", "nav-annuaire": "/marche/annuaire" };

export function CommandPaletteDialog() {
  const {
    isCommandOpen,
    closeCommand,
    businessPlans,
    workspaces,
    setActiveWorkspaceId,
    openCultisia,
  } = useAppWorkspace();
  const { estExploitationPrete, etatLocal } = useDemo();
  const [query, setQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<PaletteFilter>("Tout");
  const [activeIndex, setActiveIndex] = useState(0);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pressedOutsideRef = useRef(false);
  const router = useRouter();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (isCommandOpen) {
      if (!dialog.open) {
        dialog.showModal();
      }
      requestAnimationFrame(() => inputRef.current?.focus());
    } else if (dialog.open) {
      dialog.close();
    }
  }, [isCommandOpen]);

  const handleClose = () => {
    setQuery("");
    setActiveFilter("Tout");
    setActiveIndex(0);
    closeCommand();
  };

  const ouvert = useRubriques();
  const items = useMemo<CommandItem[]>(() => {
    const lien = (id: string, label: string, hint: string, href: string, kind: "brand" | "action" = "brand"): CommandItem => ({
      id,
      group: "Aller à",
      label,
      hint,
      renderIcon: (active) =>
        kind === "action" ? (
          active ? <BoltBoldDuotoneIcon className="w-4 h-4 text-t-action" /> : <BoltIcon className="w-4 h-4 text-t-action" />
        ) : active ? (
          <Widget2BoldDuotoneIcon className="w-4 h-4 text-t-brand" />
        ) : (
          <Widget2Icon className="w-4 h-4 text-t-brand" />
        ),
      onSelect: () => router.push(href),
    });

    const navItems: CommandItem[] = [
      lien("nav-accueil", "Accueil", "Ton tableau de bord", "/accueil"),
      lien("nav-aujourdhui", "Aujourd'hui", "Les actions du jour", "/accueil/aujourdhui"),
      lien("nav-point", "Le point avec toi", "Les sept feux de ton projet", "/accueil/point"),
      lien("nav-alertes", "Alertes", "Ce qui demande ton attention", "/accueil/alertes"),
      lien("nav-projets", "Projets", "Simuler avant d'investir", "/projets"),
      lien("nav-gestion", "Gestion", "Piloter tes cycles", "/gestion"),
      lien("nav-journal", "Journal", "Dépenses, recettes, observations", "/gestion/journal", "action"),
      lien("nav-ressources", "Ressources", "Stocks, matériel, animaux", "/gestion/ressources"),
      lien("nav-equipe", "Équipe et temps", "Qui fait quoi", "/gestion/equipe"),
      lien("nav-finances", "Finances", "Comptes, crédit, échéances", "/gestion/finances"),
      lien("nav-terrain", "Terrain", "Météo et mesures", "/gestion/terrain"),
      lien("nav-activites", "Activités du domaine", "Cultures, élevage, transformation", "/gestion/activites"),
      lien("nav-explorer", "Explorateur de filières", "Comparer des filières avant de choisir", "/projets/explorer"),
      lien("nav-semences", "Semences et engrais", "Variétés, doses et sol de ton canton", "/projets/explorer/semences"),
      lien("nav-marche", "Cours des prix", "Relevés des marchés", "/marche/prix"),
      ...(estExploitationPrete
        ? [
            lien("nav-prix-proposer", "Proposer un prix", "Ton prix du terrain, comparé à la référence", "/marche/prix/proposer", "action"),
            lien("nav-boutique", "Ma boutique", "Produits, stock et commandes", "/marche/boutique"),
            lien("nav-annuaire", "Annuaire", "Fournisseurs, acheteurs, prestataires", "/marche/annuaire"),
          ]
        : []),
      lien("nav-experts", "Experts", "Mes demandes à un expert", "/cultisia/experts"),
      lien("nav-cultisia", "Cultisia (plein écran)", "Historique des conversations", "/cultisia"),
      lien("nav-compte", "Mon compte & préférences", "Profil, apparence, notifications, crédits", "/compte"),
      {
        id: "nav-parametres",
        group: "Aller à",
        label: "Paramètres de l'entreprise",
        hint: "Entreprise, sites, modules actifs, automatismes et suivis JSONB",
        renderIcon: () => <SettingsIcon className="w-4 h-4 text-t-brand" />,
        onSelect: () => router.push("/gestion/parametres"),
      },
      lien("nav-modules", "Modules actifs de l'entreprise", "Activer ou masquer météo, équipe, boutique, suivis", "/gestion/parametres?onglet=modules"),
      lien("nav-automatismes", "Automatismes métier", "Règles Quand → Alors et déclencheurs", "/gestion/parametres?onglet=automatismes"),
      lien("nav-champs", "Suivis sur mesure (JSONB)", "Champs personnalisés de l'entreprise", "/gestion/parametres?onglet=champs"),
    ];

    const quickActions: CommandItem[] = [
      {
        id: "act-new-enterprise",
        group: "Actions rapides",
        label: "Créer mon entreprise",
        hint: "Depuis un modèle clé en main ou avec Cultisia",
        renderIcon: (active) => active ? <Buildings2BoldDuotoneIcon className="w-4 h-4 text-t-action" /> : <Buildings2Icon className="w-4 h-4 text-t-action" />,
        onSelect: () => router.push("/accueil/creation"),
      },
      {
        id: "act-new-plan",
        group: "Actions rapides",
        label: "Créer un nouveau projet",
        hint: "Cultisia te pose les questions",
        renderIcon: (active) => active ? <AddCircleBoldDuotoneIcon className="w-4 h-4 text-t-action" /> : <AddCircleIcon className="w-4 h-4 text-t-action" />,
        onSelect: () => router.push("/projets/nouveau"),
      },
      {
        id: "act-expense",
        group: "Actions rapides",
        label: "Saisir une dépense ou une recette",
        hint: "Dans le journal de gestion",
        renderIcon: (active) => active ? <BoltBoldDuotoneIcon className="w-4 h-4 text-t-action" /> : <BoltIcon className="w-4 h-4 text-t-action" />,
        onSelect: () => router.push("/gestion/journal"),
      },
      {
        id: "act-expert",
        group: "Actions rapides",
        label: "Demander un expert",
        hint: "Ton dossier est joint tout seul",
        renderIcon: (active) => active ? <BotBoldDuotoneIcon className="w-4 h-4 text-t-brand" /> : <BotIcon className="w-4 h-4 text-t-brand" />,
        onSelect: () => router.push("/cultisia/experts/nouvelle"),
      },
      {
        id: "act-ask-cultisia",
        group: "Actions rapides",
        label: "Demander à Cultisia",
        hint: "Ouvre le panneau sur cette page",
        renderIcon: (active) => active ? <BotBoldDuotoneIcon className="w-4 h-4 text-t-brand" /> : <BotIcon className="w-4 h-4 text-t-brand" />,
        onSelect: () => openCultisia("cultisia"),
      },
    ];

    void etatLocal; // les tâches faites ou lancées sur l'appareil changent la liste (cyclesActuels)
    const ent = entrepriseActive();
    const planItems: CommandItem[] = estExploitationPrete
      ? [
          ...ent.plans.map((p): CommandItem => ({
            id: `plan-${p.id}`,
            group: "Projets",
            label: p.nom,
            hint: p.statut === "lance" ? "Projet lancé" : "Brouillon",
            renderIcon: (active: boolean) => active ? <DocumentTextBoldDuotoneIcon className="w-4 h-4 text-t-brand" /> : <DocumentTextIcon className="w-4 h-4 text-muted" />,
            onSelect: () => router.push(`/projets/${p.id}`),
          })),
          ...cyclesActuels()
            .filter((c) => c.statut === "en_cours")
            .flatMap((c) => (c.taches ?? []).filter((t) => t.etat !== "terminee").map((t) => ({ t, c })))
            .map(({ t, c }): CommandItem => ({
              id: `tache-${t.id}`,
              group: "Tâches",
              label: t.titre,
              hint: c.nom,
              renderIcon: (active: boolean) =>
                active ? <ChecklistMinimalisticBoldDuotoneIcon className="w-4 h-4 text-t-brand" /> : <ChecklistMinimalisticIcon className="w-4 h-4 text-muted" />,
              onSelect: () => router.push(`/gestion/taches/${t.id}`),
            })),
          ...ent.ressources.stocks.map((s): CommandItem => {
            const bas = s.seuil_alerte != null && s.quantite <= s.seuil_alerte;
            return {
              id: `stock-${s.id}`,
              group: "Stocks & ressources",
              label: s.libelle,
              hint: `${s.quantite} ${s.unite}${bas ? " · seuil bas à commander" : " · Ressources"}`,
              renderIcon: (active: boolean) =>
                active ? <Widget2BoldDuotoneIcon className="w-4 h-4 text-t-action" /> : <Widget2Icon className="w-4 h-4 text-muted" />,
              onSelect: () => router.push("/gestion/ressources"),
            };
          }),
          ...ent.experts.demandes.map((d): CommandItem => ({
            id: `expert-${d.id}`,
            group: "Experts",
            label: d.sujet,
            hint: `${d.statut === "repondu" ? "Répondu" : "En attente"}${d.lie_a ? ` · ${d.lie_a}` : ""}`,
            renderIcon: (active: boolean) =>
              active ? <UserCheckBoldDuotoneIcon className="w-4 h-4 text-t-brand" /> : <UserCheckIcon className="w-4 h-4 text-muted" />,
            onSelect: () => router.push("/cultisia/experts"),
          })),
        ]
      : businessPlans.slice(0, 6).map((plan): CommandItem => ({
          id: `plan-${plan.id}`,
          group: "Projets",
          label: plan.title,
          hint: "Projets",
          renderIcon: (active: boolean) => active ? <DocumentTextBoldDuotoneIcon className="w-4 h-4 text-t-brand" /> : <DocumentTextIcon className="w-4 h-4 text-muted" />,
          onSelect: () => router.push(`/projets/plans/${plan.id}`),
        }));

    const wsItems: CommandItem[] = workspaces.map((ws) => ({
      id: `ws-${ws.id}`,
      group: "Entreprises",
      label: ws.name,
      hint: ws.location || ws.domain || "Entreprise agricole",
      renderIcon: (active) => active ? <Buildings2BoldDuotoneIcon className="w-4 h-4 text-t-brand" /> : <Buildings2Icon className="w-4 h-4 text-t-brand" />,
      onSelect: () => setActiveWorkspaceId(ws.id),
    }));

    // Une rubrique fermée du Marché ne se propose pas.
    return [...quickActions, ...navItems.filter((i) => ouvert(RUBRIQUE_DE[i.id] ?? "")), ...planItems, ...wsItems];
  }, [businessPlans, workspaces, router, openCultisia, setActiveWorkspaceId, estExploitationPrete, etatLocal, ouvert]);

  const filtered = useMemo(() => {
    const byTab = items.filter((item) => {
      switch (activeFilter) {
        case "Écrans":
          return item.group === "Aller à";
        case "Tâches":
          return item.group === "Tâches";
        case "Projets":
          return item.group === "Projets" || item.group === "Entreprises";
        case "Ressources":
          return item.group === "Stocks & ressources" || item.group === "Experts";
        case "Actions":
          return item.group === "Actions rapides";
        default:
          return true;
      }
    });
    const q = query.trim().toLowerCase();
    if (!q) return byTab;
    return byTab.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        (item.hint && item.hint.toLowerCase().includes(q)) ||
        item.group.toLowerCase().includes(q)
    );
  }, [items, query, activeFilter]);

  const grouped = useMemo(() => {
    const groups = new Map<string, CommandItem[]>();
    for (const item of filtered) {
      const list = groups.get(item.group) ?? [];
      list.push(item);
      groups.set(item.group, list);
    }
    return Array.from(groups.entries());
  }, [filtered]);

  const executeItem = (item: CommandItem) => {
    handleClose();
    item.onSelect();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (filtered.length ? (prev + 1) % filtered.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) =>
        filtered.length ? (prev - 1 + filtered.length) % filtered.length : 0
      );
    } else if (e.key === "Enter" && filtered[activeIndex]) {
      e.preventDefault();
      executeItem(filtered[activeIndex]);
    }
  };

  const isOutsideDialog = (e: React.PointerEvent<HTMLDialogElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    return (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    );
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="command-palette-title"
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={() => handleClose()}
      onCancel={(e) => {
        e.preventDefault();
        handleClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = isOutsideDialog(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && isOutsideDialog(e)) {
          handleClose();
        }
        pressedOutsideRef.current = false;
      }}
      className="m-auto w-[min(600px,calc(100dvw-2rem))] max-h-[min(520px,80dvh)] rounded-[var(--ork-use-radius-dialog)] border border-border bg-surface p-0 text-foreground shadow-overlay open:flex open:flex-col overflow-hidden"
    >
      <h2 id="command-palette-title" className="sr-only">
        Recherche et commandes rapides Cultiso
      </h2>

      <div className="flex items-center gap-3 px-4 py-3 border-b border-border">
        <MagnifierIcon className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
        <input
          ref={inputRef}
          type="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveIndex(0);
          }}
          onKeyDown={handleKeyDown}
          placeholder="Chercher un écran, une tâche, un stock, un projet…"
          aria-label="Rechercher dans Cultiso"
          className="flex-1 min-w-0 bg-transparent text-sm text-foreground placeholder:text-muted focus:outline-none"
        />
        <button
          type="button"
          onClick={handleClose}
          aria-label="Fermer la recherche rapide"
          className="p-1.5 rounded-[var(--ork-use-radius-control)] text-muted hover:text-foreground hover:bg-sunken transition-colors"
        >
          <CloseIcon className="w-4 h-4" />
        </button>
      </div>

      {/* Onglets de filtre façon ClickUp Search */}
      <div className="flex items-center gap-1.5 px-4 py-2 border-b border-border bg-sunken/50 overflow-x-auto no-scrollbar">
        {FILTRES_PALETTE.map((f) => {
          const actif = activeFilter === f.key;
          return (
            <button
              key={f.key}
              type="button"
              onClick={() => {
                setActiveFilter(f.key);
                setActiveIndex(0);
              }}
              aria-pressed={actif}
              className={`shrink-0 px-2.5 h-7 rounded-full text-[12px] font-semibold transition-colors ${
                actif
                  ? "bg-selected text-t-brand ring-1 ring-inset ring-[var(--ork-use-border-selected)]"
                  : "text-muted hover:text-foreground hover:bg-surface"
              }`}
            >
              {f.label}
            </button>
          );
        })}
      </div>

      <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
        {filtered.length === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-foreground mb-1">
              Aucun résultat pour « {query} »
            </p>
            <p className="text-xs text-muted mb-4">
              Essaie un autre mot ou pose la question à Cultisia.
            </p>
            <button
              type="button"
              onClick={() => {
                closeCommand();
                openCultisia("cultisia");
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 rounded-[var(--ork-use-radius-button)] bg-primary text-on-primary text-xs font-semibold hover:bg-[var(--ork-use-background-brand-bold-hover)] transition-colors"
            >
              <BotBoldDuotoneIcon className="w-3.5 h-3.5" />
              Demander à Cultisia
            </button>
          </div>
        ) : (
          grouped.map(([groupName, groupItems]) => (
            <div key={groupName} className="mb-2 last:mb-0">
              <div className="px-2.5 py-1.5 text-[11px] font-bold uppercase tracking-wider text-muted">
                {groupName}
              </div>
              <ul className="list-none m-0 p-0 space-y-0.5">
                {groupItems.map((item) => {
                  const flatIndex = filtered.indexOf(item);
                  const isActive = flatIndex === activeIndex;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => executeItem(item)}
                        onMouseEnter={() => setActiveIndex(flatIndex)}
                        className={`w-full flex items-center justify-between gap-3 px-2.5 py-2 rounded-[var(--ork-use-radius-control)] text-left transition-colors ${
                          isActive
                            ? "bg-selected text-foreground ring-1 ring-inset ring-[var(--ork-use-border-selected)]"
                            : "text-foreground hover:bg-sunken"
                        }`}
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="w-7 h-7 rounded-[var(--ork-use-radius-control)] bg-surface border border-border flex items-center justify-center shrink-0">
                            {item.renderIcon(isActive)}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[13.5px] font-semibold truncate">
                              {item.label}
                            </div>
                            {item.hint && (
                              <div className="text-[11.5px] text-muted truncate">
                                {item.hint}
                              </div>
                            )}
                          </div>
                        </div>
                        <ArrowRightIcon
                          className={`w-3.5 h-3.5 shrink-0 transition-opacity ${
                            isActive ? "opacity-100 text-t-brand" : "opacity-0"
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>

      {query.trim().length > 0 && filtered.length > 0 && (
        <div className="px-3 py-2 border-t border-border bg-[var(--ork-use-background-brand-subtle)]/60 flex items-center justify-between gap-3">
          <span className="text-[12px] text-foreground truncate">
            Besoin d&apos;une réponse directe sur « <strong className="font-semibold">{query.trim()}</strong> » ?
          </span>
          <button
            type="button"
            onClick={() => {
              const q = query.trim();
              handleClose();
              openCultisia("cultisia");
              if (q) {
                setTimeout(() => {
                  window.dispatchEvent(new CustomEvent("cultisia:prefill", { detail: q }));
                }, 80);
              }
            }}
            className="shrink-0 inline-flex items-center gap-1.5 px-2.5 h-7 rounded-full bg-primary text-on-primary text-[12px] font-semibold hover:bg-[var(--ork-use-background-brand-bold-hover)] transition-colors"
          >
            <StarsBoldDuotoneIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Demander à Cultisia
          </button>
        </div>
      )}

      <div className="px-4 py-2 bg-sunken border-t border-border flex items-center justify-between text-[11px] text-muted">
        <span>↑↓ pour naviguer · Entrée pour ouvrir</span>
        <span>Échap pour fermer</span>
      </div>
    </dialog>
  );
}
