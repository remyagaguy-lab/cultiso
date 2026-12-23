"use client";

import React, { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { Button, Checkbox, Input, Select, Switch, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  AddCircleIcon,
  ArrowRightIcon,
  BellIcon,
  BoltIcon,
  Buildings2Icon,
  ChecklistMinimalisticIcon,
  LinkRoundIcon,
  TrashBin2Icon,
  Tuning2Icon,
  UserCheckIcon,
} from "@solar-icons/react/linear";
import {
  LIBELLE_NIVEAU,
  LIBELLE_ROLE,
  LIBELLE_TYPE,
  activitesActuelles,
  entrepriseActive,
  formatFcfa,
  sitePath,
  sitesActuels,
} from "@/lib/demo";
import { libelleTaille } from "@/lib/demo/taille";
import { aUnAcces } from "@/lib/demo/equipe";
import type { Membre } from "@/lib/demo/types";
import {
  CHAMPS_SUGGERES,
  LIBELLES_ACTION_AUTO,
  LIBELLES_DECLENCHEUR,
  LIBELLES_PORTEE_CHAMP,
  LIBELLES_TYPE_CHAMP,
  MODULES_DEFAUT_COMPLET,
  MODULES_DEFAUT_DEBUTANT,
  MODULES_TRANSFORMATION,
  MODULE_DEFINITIONS,
  formulerRegleEnFrancais,
  type ActionAuto,
  type ChampSurMesure,
  type CleModule,
  type DeclencheurAuto,
  type PorteeChamp,
  type RegleAutomatisation,
  type TypeChampSurMesure,
} from "@/lib/entreprise/options";
import {
  CATALOGUE_CONNECTEURS,
  LIBELLES_CATEGORIE_CONNECTEUR,
  formulerSyncEnFrancais,
  trouverConnecteur,
  type CategorieConnecteur,
  type CodeConnecteur,
  type RegleSyncIntegration,
} from "@/lib/entreprise/integrations";
import { definirOptionsEntreprise } from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";
import { useModifierEtat } from "@/lib/local/hooks";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import { useDemo } from "@/components/app/DemoContext";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "@/components/app/localStore";

type OngletParametres =
  | "general"
  | "equipe"
  | "notifications"
  | "activites"
  | "modules"
  | "automatismes"
  | "champs"
  | "applications";

interface ReglesNotifEntreprise {
  retardsCritiques: boolean;
  rupturesStock: boolean;
  echeancesFinancieres: boolean;
}

const REGLES_DEFAUT: ReglesNotifEntreprise = {
  retardsCritiques: true,
  rupturesStock: true,
  echeancesFinancieres: true,
};

const LIBELLE_ESPACE: Record<string, string> = {
  accueil: "Accueil",
  projets: "Projets",
  gestion: "Gestion",
  marche: "Marché",
  experts: "Experts",
};

const LIBELLE_TYPE_SITE: Record<string, string> = {
  ferme: "Exploitation",
  parcelle: "Parcelle",
  batiment: "Bâtiment",
  entrepot: "Entrepôt",
  unite_transformation: "Unité de transformation",
  boutique: "Boutique",
};

const ONGLETS_PARAMETRES: {
  id: OngletParametres;
  label: string;
  sousTitre: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: "general", label: "Général & sites", sousTitre: "Fiche du domaine et unités", icon: Buildings2Icon },
  { id: "equipe", label: "Équipe & rôles", sousTitre: "Postes actifs et accès", icon: UserCheckIcon },
  { id: "notifications", label: "Alertes d'équipe", sousTitre: "Règles de diffusion", icon: BellIcon },
  { id: "activites", label: "Activités", sousTitre: "Cultures, élevage et services", icon: ChecklistMinimalisticIcon },
  { id: "modules", label: "Modules actifs", sousTitre: "Apps et affichage par profil", icon: Tuning2Icon },
  { id: "automatismes", label: "Automatismes", sousTitre: "Règles Quand → Alors", icon: BoltIcon },
  { id: "champs", label: "Suivis sur mesure", sousTitre: "Ce que tu veux noter en plus", icon: ChecklistMinimalisticIcon },
  { id: "applications", label: "Centre d'applications", sousTitre: "Google Calendar, Sheets, WhatsApp, n8n", icon: LinkRoundIcon },
];

const ONGLETS_VALIDES = new Set<OngletParametres>(ONGLETS_PARAMETRES.map((o) => o.id));

function abonnerNavigation(rappel: () => void): () => void {
  window.addEventListener("popstate", rappel);
  window.addEventListener("cultiso-params-change", rappel);
  return () => {
    window.removeEventListener("popstate", rappel);
    window.removeEventListener("cultiso-params-change", rappel);
  };
}

function lireSearch(): string {
  return typeof window === "undefined" ? "" : window.location.search;
}

function extraireOnglet(search: string): OngletParametres | null {
  if (!search) return null;
  const q = new URLSearchParams(search).get("onglet");
  return q && ONGLETS_VALIDES.has(q as OngletParametres) ? (q as OngletParametres) : null;
}

export default function ParametresPage() {
  const { activeWorkspace } = useAppWorkspace();
  const { estDemo, etatLocal, optionsEntreprise, membres } = useDemo();
  const modifierEtat = useModifierEtat();
  const searchCourant = useSyncExternalStore(abonnerNavigation, lireSearch, () => "");
  const onglet: OngletParametres = extraireOnglet(searchCourant) ?? "general";

  const setOnglet = (suivant: OngletParametres) => {
    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", `?onglet=${suivant}`);
      window.dispatchEvent(new CustomEvent("cultiso-params-change"));
    }
  };

  // État formulaire d'un nouveau champ JSONB
  const [champNom, setChampNom] = useState("");
  const [champType, setChampType] = useState<TypeChampSurMesure>("texte");
  const [champPortee, setChampPortee] = useState<PorteeChamp>("tache");
  const [champUnite, setChampUnite] = useState("");
  const [champOptions, setChampOptions] = useState("");
  const [erreurChamp, setErreurChamp] = useState<string | null>(null);

  // État formulaire d'une nouvelle règle Quand -> Alors
  const [regleNom, setRegleNom] = useState("");
  const [regleDeclencheur, setRegleDeclencheur] = useState<DeclencheurAuto>("tache_terminee");
  const [regleAction, setRegleAction] = useState<ActionAuto>("proposer_journal");
  const [regleParametre, setRegleParametre] = useState("");
  const [erreurRegle, setErreurRegle] = useState<string | null>(null);

  const rawRegles = useSyncExternalStore(
    subscribeLocalStore,
    () => getLocalItem("cultiso_entreprise_notifs"),
    () => null,
  );

  const regles = useMemo<ReglesNotifEntreprise>(() => {
    if (!rawRegles) return REGLES_DEFAUT;
    try {
      const parsed = JSON.parse(rawRegles) as Partial<ReglesNotifEntreprise>;
      return {
        retardsCritiques: parsed.retardsCritiques ?? true,
        rupturesStock: parsed.rupturesStock ?? true,
        echeancesFinancieres: parsed.echeancesFinancieres ?? true,
      };
    } catch {
      return REGLES_DEFAUT;
    }
  }, [rawRegles]);

  const majRegles = (patch: Partial<ReglesNotifEntreprise>) => {
    setLocalItem("cultiso_entreprise_notifs", JSON.stringify({ ...regles, ...patch }));
  };

  const sauverOptions = (suivant: typeof optionsEntreprise) => {
    modifierEtat((e) => definirOptionsEntreprise(e, suivant, new Date().toISOString()));
  };

  const basculerModule = (cle: CleModule, actif: boolean) => {
    sauverOptions({
      ...optionsEntreprise,
      modules: { ...optionsEntreprise.modules, [cle]: actif },
    });
  };

  const appliquerProfilModules = (profil: "debutant" | "complet" | "transformation") => {
    const modules =
      profil === "debutant"
        ? { ...MODULES_DEFAUT_DEBUTANT }
        : profil === "transformation"
          ? { ...MODULES_TRANSFORMATION }
          : { ...MODULES_DEFAUT_COMPLET };
    sauverOptions({ ...optionsEntreprise, modules });
  };

  const ajouterChamp = () => {
    if (!champNom.trim()) {
      setErreurChamp("Indique un nom clair pour ce suivi (ex. N° de lot, Humidité).");
      return;
    }
    setErreurChamp(null);
    const nouveau: ChampSurMesure = {
      id: `ch-${Date.now().toString(36)}`,
      nom: champNom.trim(),
      type: champType,
      portee: champPortee,
      unite: champType === "nombre" && champUnite.trim() ? champUnite.trim() : undefined,
      optionsListe:
        champType === "liste"
          ? champOptions
              .split(",")
              .map((s) => s.trim())
              .filter(Boolean)
          : undefined,
      activiteType: "toutes",
    };
    sauverOptions({
      ...optionsEntreprise,
      modules: { ...optionsEntreprise.modules, champsSurMesure: true },
      champs: [nouveau, ...optionsEntreprise.champs],
    });
    setChampNom("");
    setChampUnite("");
    setChampOptions("");
  };

  const ajouterChampSuggere = (modele: ChampSurMesure) => {
    if (optionsEntreprise.champs.some((c) => c.id === modele.id || c.nom === modele.nom)) return;
    sauverOptions({
      ...optionsEntreprise,
      modules: { ...optionsEntreprise.modules, champsSurMesure: true },
      champs: [modele, ...optionsEntreprise.champs],
    });
  };

  const supprimerChamp = (id: string) => {
    sauverOptions({
      ...optionsEntreprise,
      champs: optionsEntreprise.champs.filter((c) => c.id !== id),
    });
  };

  const basculerRegleAuto = (id: string, actif: boolean) => {
    sauverOptions({
      ...optionsEntreprise,
      automatismes: optionsEntreprise.automatismes.map((r) => (r.id === id ? { ...r, actif } : r)),
    });
  };

  const creerRegleAuto = () => {
    if (!regleNom.trim()) {
      setErreurRegle("Donne un titre court à cette règle.");
      return;
    }
    setErreurRegle(null);
    const nouvelle: RegleAutomatisation = {
      id: `auto-custom-${Date.now().toString(36)}`,
      nom: regleNom.trim(),
      description: "Règle personnalisée créée pour l'entreprise.",
      declencheur: regleDeclencheur,
      action: regleAction,
      parametre: regleParametre.trim() || undefined,
      actif: true,
      predefini: false,
      executionsCount: 0,
    };
    sauverOptions({
      ...optionsEntreprise,
      modules: { ...optionsEntreprise.modules, automatismes: true },
      automatismes: [nouvelle, ...optionsEntreprise.automatismes],
    });
    setRegleNom("");
    setRegleParametre("");
  };

  const supprimerRegleAuto = (id: string) => {
    sauverOptions({
      ...optionsEntreprise,
      automatismes: optionsEntreprise.automatismes.filter((r) => r.id !== id),
    });
  };

  // État Centre d'applications & Intégrations multi-outils
  const [filtreCatApp, setFiltreCatApp] = useState<CategorieConnecteur | "toutes">("toutes");
  const [appSelectionnee, setAppSelectionnee] = useState<CodeConnecteur>("google_calendar");
  const [syncEmplacement, setSyncEmplacement] = useState<string>("entreprise");
  const [syncCompte, setSyncCompte] = useState<string>("");
  const [syncMesTaches, setSyncMesTaches] = useState<boolean>(false);
  const [syncConserverTerminees, setSyncConserverTerminees] = useState<boolean>(true);
  const [syncBidirectionnel, setSyncBidirectionnel] = useState<boolean>(false);
  const [erreurApp, setErreurApp] = useState<string | null>(null);

  const ent = entrepriseActive();
  const sites = sitesActuels();
  const activites = activitesActuelles();
  const integrationsActives = optionsEntreprise.integrations ?? [];
  const connecteurActif = trouverConnecteur(appSelectionnee) ?? CATALOGUE_CONNECTEURS[0];

  const ajouterSyncIntegration = () => {
    if (!syncCompte.trim()) {
      setErreurApp("Renseigne le compte, le lien ou l'identifiant cible pour cette connexion.");
      return;
    }
    setErreurApp(null);
    const estEntreprise = syncEmplacement === "entreprise";
    const actCible = estEntreprise ? undefined : activites.find((a) => a.id === syncEmplacement);
    const nouvelle: RegleSyncIntegration = {
      id: nouvelId("sync"),
      connecteurCode: appSelectionnee,
      emplacementType: estEntreprise ? "entreprise" : "activite",
      emplacementId: actCible?.id,
      emplacementLibelle: estEntreprise ? `Toute l'entreprise (${ent.entreprise.nom})` : actCible?.nom ?? "Activité",
      compteExterne: syncCompte.trim(),
      uniquementMesTaches: syncMesTaches,
      conserverTerminees: syncConserverTerminees,
      bidirectionnel: connecteurActif.bidirectionnelPossible ? syncBidirectionnel : false,
      parametres: {},
      actif: true,
      creeLe: new Date().toISOString(),
    };
    sauverOptions({
      ...optionsEntreprise,
      integrations: [nouvelle, ...integrationsActives],
    });
    setSyncCompte("");
  };

  const basculerSyncIntegration = (id: string, actif: boolean) => {
    sauverOptions({
      ...optionsEntreprise,
      integrations: integrationsActives.map((s) => (s.id === id ? { ...s, actif } : s)),
    });
  };

  const supprimerSyncIntegration = (id: string) => {
    sauverOptions({
      ...optionsEntreprise,
      integrations: integrationsActives.filter((s) => s.id !== id),
    });
  };

  const colonnesEquipe: ColumnsType<Membre> = [
    {
      title: "Membre",
      dataIndex: "nom",
      key: "nom",
      render: (_, m) => (
        <div>
          <div className="font-semibold text-foreground text-sm">{m.nom}</div>
          <div className="text-xs text-muted">{m.poste}</div>
        </div>
      ),
    },
    {
      title: "Rôle",
      dataIndex: "role",
      key: "role",
      render: (role: Membre["role"]) => (
        <span className="inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold bg-sunken border border-border text-foreground">
          {LIBELLE_ROLE[role] ?? role}
        </span>
      ),
    },
    {
      title: "Espaces autorisés",
      dataIndex: "espaces",
      key: "espaces",
      render: (espaces: Membre["espaces"]) => (
        <span className="text-xs text-muted">{espaces.map((e) => LIBELLE_ESPACE[e] ?? e).join(" · ")}</span>
      ),
    },
    {
      title: "Statut du poste",
      key: "statut",
      align: "right",
      render: (_, m) => {
        const actif = m.role === "conseiller" || aUnAcces(m.id, etatLocal.equipe ?? undefined);
        return (
          <span
            className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold ${
              actif
                ? "bg-[var(--ork-use-background-brand-subtle)] text-t-brand border border-[var(--ork-use-border-selected)]"
                : "bg-sunken text-t-action border border-[var(--ork-use-border-action)]"
            }`}
          >
            {actif ? "Actif" : "Accès coupé"}
          </span>
        );
      },
    },
  ];

  const nbActifs = membres.filter(
    (m) => m.role === "conseiller" || aUnAcces(m.id, etatLocal.equipe ?? undefined),
  ).length;

  return (
    <div className="max-w-[1280px] mx-auto px-4 md:px-6 py-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-title text-foreground m-0">Paramètres de l&apos;entreprise</h1>
          <p className="text-sm text-muted mt-1 mb-0">
            Organisation de {activeWorkspace.name}, modules actifs, automatismes métier et suivis sur mesure.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/compte"
            className="cul-focus inline-flex items-center gap-1.5 px-3.5 h-(--cible-tactile) rounded-[var(--ork-use-radius-button)] border border-border bg-surface hover:bg-sunken text-xs font-semibold text-foreground no-underline transition-colors"
          >
            Mon compte personnel
          </Link>
          <Link
            href="/gestion/equipe"
            className="cul-focus inline-flex items-center gap-1.5 px-3.5 h-(--cible-tactile) rounded-[var(--ork-use-radius-button)] bg-primary text-on-primary hover:bg-[var(--ork-use-background-brand-bold-hover)] text-xs font-semibold no-underline transition-colors"
          >
            Gérer l&apos;équipe
            <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>
        </div>
      </header>

      <div className="grid grid-cols-1 @4xl:grid-cols-[224px_1fr] gap-6 items-start">
        <nav
          aria-label="Sections des paramètres de l'entreprise"
          className="flex @4xl:flex-col gap-1.5 overflow-x-auto no-scrollbar pb-1 @4xl:pb-0"
        >
          {ONGLETS_PARAMETRES.map((item) => {
            const Icon = item.icon;
            const actif = onglet === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setOnglet(item.id)}
                aria-current={actif ? "page" : undefined}
                className={`cul-focus cul-rail-item !justify-start !gap-2.5 shrink-0 text-left min-h-(--cible-tactile) ${
                  actif ? "" : "text-foreground"
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${actif ? "" : "text-muted"}`} aria-hidden="true" />
                <div className="min-w-0">
                  <div className={`text-[13.5px] leading-[18px] truncate ${actif ? "font-semibold" : "font-medium"}`}>
                    {item.label}
                  </div>
                  <div className={`hidden @4xl:block text-[11.5px] leading-4 font-normal truncate ${actif ? "" : "text-muted"}`}>{item.sousTitre}</div>
                </div>
              </button>
            );
          })}
        </nav>

        <section className="min-w-0 dash-carte p-5 md:p-6 space-y-6">
          {onglet === "general" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold font-title text-foreground m-0">{activeWorkspace.name}</h2>
                  <p className="text-xs text-muted mt-0.5 mb-0">
                    {ent.entreprise.forme} · {ent.entreprise.localisation.ville}, {ent.entreprise.localisation.region}
                  </p>
                </div>
                {estDemo && (
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-sunken border border-border text-muted">
                    Données de démonstration
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 @xl:grid-cols-3 gap-4">
                <div className="p-4 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Profil</div>
                  <div className="text-sm font-bold text-foreground mt-1">{ent.entreprise.profil}</div>
                </div>
                <div className="p-4 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Effectif</div>
                  <div className="text-sm font-bold text-foreground mt-1 tabular-nums">
                    {estDemo
                      ? `${ent.entreprise.effectif.permanents} permanents · ${ent.entreprise.effectif.saisonniers} saisonniers`
                      : `${nbActifs} membre(s)`}
                  </div>
                </div>
                <div className="p-4 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">
                    Trésorerie de référence
                  </div>
                  <div className="text-sm font-bold text-foreground mt-1 tabular-nums">
                    {formatFcfa(ent.finances.comptes.reduce((s, c) => s + c.solde_fcfa, 0))}
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-foreground m-0">Sites &amp; unités du domaine ({sites.length})</h3>
                  <Link
                    href="/gestion/activites"
                    className="text-xs font-semibold text-t-brand no-underline hover:underline"
                  >
                    Gérer les activités et sites →
                  </Link>
                </div>
                <div className="grid grid-cols-1 @lg:grid-cols-2 gap-3">
                  {sites.map((site) => (
                    <div
                      key={site.id}
                      className="p-3.5 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-foreground truncate">{site.nom}</div>
                        <div className="text-xs text-muted truncate mt-0.5">{sitePath(site.id).join(" › ")}</div>
                        {site.note && <div className="text-xs text-muted mt-1">{site.note}</div>}
                      </div>
                      <span className="shrink-0 text-xs font-semibold px-2 py-0.5 rounded bg-surface border border-border text-muted tabular-nums">
                        {site.surface_ha
                          ? `${site.surface_ha} ha`
                          : site.capacite
                            ? `${site.capacite.valeur} ${site.capacite.unite}`
                            : LIBELLE_TYPE_SITE[site.type] ?? site.type}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {onglet === "equipe" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold font-title text-foreground m-0">Équipe &amp; droits d&apos;accès</h2>
                  <p className="text-xs text-muted mt-0.5 mb-0">
                    {nbActifs} sur {membres.length} postes actifs. Les absences et affectations se gèrent dans le module Équipe.
                  </p>
                </div>
                <Link
                  href="/gestion/equipe"
                  className="cul-focus inline-flex items-center gap-1.5 px-3.5 h-(--cible-tactile) rounded-[var(--ork-use-radius-button)] bg-primary text-on-primary text-xs font-semibold no-underline hover:bg-[var(--ork-use-background-brand-bold-hover)] transition-colors"
                >
                  Ouvrir le module Équipe
                  <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              <div
                role="region"
                aria-label="Tableau des membres et rôles de l'entreprise"
                className="overflow-x-auto rounded-[var(--ork-use-radius-control)] border border-border"
              >
                <Table
                  dataSource={membres}
                  columns={colonnesEquipe}
                  rowKey="id"
                  pagination={false}
                  size="small"
                />
              </div>
            </div>
          )}

          {onglet === "notifications" && (
            <div className="space-y-5">
              <div>
                <h2 className="text-lg font-bold font-title text-foreground m-0">Alertes de l&apos;entreprise</h2>
                <p className="text-xs text-muted mt-0.5 mb-0">
                  Canal unique dans l&apos;application (1 à 3 alertes ciblées par jour pour l&apos;équipe concernée).
                </p>
              </div>

              <div className="divide-y divide-border rounded-[var(--ork-use-radius-control)] border border-border bg-sunken overflow-hidden">
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Tâches critiques en retard</div>
                    <p className="text-xs text-muted m-0 mt-0.5">
                      Notifie le gérant et le responsable de l&apos;activité dès qu&apos;une étape clé glisse.
                    </p>
                  </div>
                  <Switch
                    checked={regles.retardsCritiques}
                    onChange={(v) => majRegles({ retardsCritiques: v })}
                    aria-label="Notifier les tâches critiques en retard"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Ruptures de stock imminentes</div>
                    <p className="text-xs text-muted m-0 mt-0.5">
                      Signale au gérant quand un intrant ou aliment descend sous son seuil d&apos;alerte.
                    </p>
                  </div>
                  <Switch
                    checked={regles.rupturesStock}
                    onChange={(v) => majRegles({ rupturesStock: v })}
                    aria-label="Notifier les ruptures de stock imminentes"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Échéances de crédit &amp; factures</div>
                    <p className="text-xs text-muted m-0 mt-0.5">
                      Rappel 3 jours avant une échéance au propriétaire et au gérant.
                    </p>
                  </div>
                  <Switch
                    checked={regles.echeancesFinancieres}
                    onChange={(v) => majRegles({ echeancesFinancieres: v })}
                    aria-label="Notifier les échéances financières"
                  />
                </div>
              </div>
            </div>
          )}

          {onglet === "activites" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold font-title text-foreground m-0">Activités &amp; accompagnement</h2>
                  <p className="text-xs text-muted mt-0.5 mb-0">
                    Vue synthétique des {activites.length} activité{activites.length > 1 ? "s" : ""} suivie{activites.length > 1 ? "s" : ""} sur {activeWorkspace.name}.
                  </p>
                </div>
                <Link
                  href="/gestion/activites"
                  className="cul-focus inline-flex items-center gap-1.5 px-3.5 h-(--cible-tactile) rounded-[var(--ork-use-radius-button)] border border-border bg-surface hover:bg-sunken text-xs font-semibold text-foreground no-underline transition-colors"
                >
                  Gérer et ajouter des activités
                  <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>

              {activites.length === 0 ? (
                <div className="p-4 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border text-sm text-muted">
                  Aucune activité configurée pour l&apos;instant. Ouvre <strong className="text-foreground">Activités &amp; sites</strong> pour créer ta première unité ou lancer un projet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {activites.map((a) => (
                    <div
                      key={a.id}
                      className="p-4 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border flex flex-col justify-between gap-2"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-sm font-bold text-foreground">{a.nom}</div>
                          <div className="text-xs text-muted mt-0.5">
                            {LIBELLE_TYPE[a.type_activite]} · {sitePath(a.site_id).join(" › ")}
                          </div>
                        </div>
                        <span className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-surface border border-border text-t-brand">
                          {libelleTaille(a.taille) || "Taille à préciser"}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs text-muted pt-2 border-t border-border/60">
                        <span>{LIBELLE_NIVEAU[a.niveau_accompagnement]}</span>
                        <span className="capitalize">{a.statut === "en_cours" ? "En cours" : a.statut}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ONGLET 5 : Modules actifs (ClickApps adaptés à Cultiso) */}
          {onglet === "modules" && (
            <div className="space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold font-title text-foreground m-0">
                    Modules actifs de l&apos;entreprise
                  </h2>
                  <p className="text-xs text-muted mt-0.5 mb-0">
                    Inspiré des ClickApps : active uniquement les briques utiles à ton activité pour alléger la navigation.
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <Button size="small" onClick={() => appliquerProfilModules("debutant")}>
                    Profil débutant (essentiel)
                  </Button>
                  <Button size="small" onClick={() => appliquerProfilModules("transformation")}>
                    Atelier sans météo
                  </Button>
                  <Button size="small" type="primary" ghost onClick={() => appliquerProfilModules("complet")}>
                    Tout activer
                  </Button>
                </div>
              </div>

              <div className="divide-y divide-border rounded-[var(--ork-use-radius-control)] border border-border bg-sunken overflow-hidden">
                {MODULE_DEFINITIONS.map((m) => {
                  const actif = optionsEntreprise.modules[m.cle];
                  return (
                    <div key={m.cle} className="p-4 flex items-center justify-between gap-4">
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-semibold text-foreground">{m.nom}</span>
                          <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-surface border border-border text-muted">
                            {m.impactNavigation}
                          </span>
                        </div>
                        <p className="text-xs text-muted m-0">{m.description}</p>
                        <p className="text-[11.5px] text-t-brand m-0">Recommandé : {m.pourQui}</p>
                      </div>
                      <Switch
                        checked={actif}
                        onChange={(val) => basculerModule(m.cle, val)}
                        aria-label={`Activer le module ${m.nom}`}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ONGLET 6 : Automatismes métier (Quand -> Alors) */}
          {onglet === "automatismes" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold font-title text-foreground m-0">
                    Automatismes métier (Quand → Alors)
                  </h2>
                  <p className="text-xs text-muted mt-0.5 mb-0">
                    Règles agricoles prêtes à activer en un clic + constructeur simple en français.
                  </p>
                </div>
                <Switch
                  checked={optionsEntreprise.modules.automatismes}
                  onChange={(v) => basculerModule("automatismes", v)}
                  aria-label="Activer le moteur d'automatismes"
                />
              </div>

              <div className="divide-y divide-border rounded-[var(--ork-use-radius-control)] border border-border bg-sunken overflow-hidden">
                {optionsEntreprise.automatismes.map((regle) => (
                  <div key={regle.id} className="p-4 flex items-start justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-foreground">{regle.nom}</span>
                        {regle.executionsCount > 0 && (
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-selected text-t-brand tabular-nums">
                            {regle.executionsCount} exécution{regle.executionsCount > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                      {regle.description && regle.description !== formulerRegleEnFrancais(regle) && (
                        <p className="text-xs text-muted m-0">{regle.description}</p>
                      )}
                      <p className="text-[12px] font-medium text-t-brand m-0">
                        {formulerRegleEnFrancais(regle)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <Switch
                        checked={regle.actif}
                        onChange={(v) => basculerRegleAuto(regle.id, v)}
                        aria-label={`Activer l'automatisme ${regle.nom}`}
                      />
                      {!regle.predefini && (
                        <button
                          type="button"
                          onClick={() => supprimerRegleAuto(regle.id)}
                          aria-label={`Supprimer ${regle.nom}`}
                          className="cul-focus w-8 h-8 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-muted hover:text-[var(--cul-feu-rouge-fg)] flex items-center justify-center cursor-pointer"
                        >
                          <TrashBin2Icon className="w-4 h-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              <div className="p-4 rounded-[var(--ork-use-radius-control)] border border-border bg-sunken/70 space-y-4">
                <h3 className="text-sm font-bold text-foreground m-0">Créer une règle personnalisée</h3>
                <div className="grid grid-cols-1 @lg:grid-cols-2 gap-3">
                  <div>
                    <label htmlFor="auto-nom" className="block text-xs font-semibold text-foreground mb-1">
                      Nom de la règle
                    </label>
                    <Input
                      id="auto-nom"
                      placeholder="Ex. Rappel achat engrais après sarclage"
                      value={regleNom}
                      onChange={(e) => setRegleNom(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="auto-param" className="block text-xs font-semibold text-foreground mb-1">
                      Détail / libellé généré (optionnel)
                    </label>
                    <Input
                      id="auto-param"
                      placeholder="Ex. Vérifier facture ou créer tâche suivante"
                      value={regleParametre}
                      onChange={(e) => setRegleParametre(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="auto-decl" className="block text-xs font-semibold text-muted mb-1">
                      QUAND… (Déclencheur)
                    </label>
                    <Select
                      id="auto-decl"
                      className="w-full"
                      value={regleDeclencheur}
                      onChange={setRegleDeclencheur}
                      options={Object.entries(LIBELLES_DECLENCHEUR).map(([value, label]) => ({
                        value,
                        label,
                      }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="auto-act" className="block text-xs font-semibold text-muted mb-1">
                      ALORS… (Action)
                    </label>
                    <Select
                      id="auto-act"
                      className="w-full"
                      value={regleAction}
                      onChange={setRegleAction}
                      options={Object.entries(LIBELLES_ACTION_AUTO).map(([value, label]) => ({
                        value,
                        label,
                      }))}
                    />
                  </div>
                </div>
                <p className="m-0 text-xs text-t-brand font-medium">
                  Aperçu : {formulerRegleEnFrancais({ declencheur: regleDeclencheur, action: regleAction, parametre: regleParametre })}
                </p>
                {erreurRegle && (
                  <p className="m-0 text-xs font-semibold text-[var(--cul-feu-rouge-fg)]" role="alert">
                    {erreurRegle}
                  </p>
                )}
                <Button type="primary" icon={<AddCircleIcon className="w-4 h-4" />} onClick={creerRegleAuto}>
                  Ajouter cette règle
                </Button>
              </div>

              {optionsEntreprise.historiqueAuto.length > 0 && (
                <div className="space-y-2">
                  <h3 className="text-sm font-bold text-foreground m-0">Dernières exécutions</h3>
                  <ul className="m-0 p-0 list-none divide-y divide-border rounded-[var(--ork-use-radius-control)] border border-border bg-surface">
                    {optionsEntreprise.historiqueAuto.slice(0, 6).map((h) => (
                      <li key={h.id} className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs">
                        <span className="font-medium text-foreground">{h.resume}</span>
                        <span className="text-muted shrink-0">{h.regleNom}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* ONGLET 7 : Suivis & champs sur mesure (JSONB) */}
          {onglet === "champs" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold font-title text-foreground m-0">
                    Suivis &amp; champs sur mesure
                  </h2>
                  <p className="text-xs text-muted mt-0.5 mb-0">
                    Stockage dynamique sans aucune colonne SQL rigide : visibles uniquement dans les écrans choisis (tâches ou Journal).
                  </p>
                </div>
                <Switch
                  checked={optionsEntreprise.modules.champsSurMesure}
                  onChange={(v) => basculerModule("champsSurMesure", v)}
                  aria-label="Activer les champs sur mesure"
                />
              </div>

              {/* Suggestions en 1 clic pour débutants et pros */}
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wider text-muted">
                  Ajouter un suivi prêt à l&apos;emploi en 1 clic
                </div>
                <div className="flex flex-wrap gap-2">
                  {CHAMPS_SUGGERES.map((s) => {
                    const deja = optionsEntreprise.champs.some((c) => c.id === s.id || c.nom === s.nom);
                    return (
                      <Button
                        key={s.id}
                        size="small"
                        disabled={deja}
                        onClick={() => ajouterChampSuggere(s)}
                      >
                        {deja ? `✓ ${s.nom}` : `+ ${s.nom}`}
                      </Button>
                    );
                  })}
                </div>
              </div>

              {/* Liste des champs configurés */}
              <div className="divide-y divide-border rounded-[var(--ork-use-radius-control)] border border-border bg-sunken overflow-hidden">
                {optionsEntreprise.champs.length === 0 ? (
                  <p className="m-0 p-4 text-xs text-muted">
                    Aucun champ sur mesure actif (mode simplifié pour débutant). Utilise les suggestions ci-dessus ou crée le tien.
                  </p>
                ) : (
                  optionsEntreprise.champs.map((ch) => (
                    <div key={ch.id} className="p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-foreground">{ch.nom}</span>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-surface border border-border text-t-brand">
                            {LIBELLES_TYPE_CHAMP[ch.type]}
                            {ch.unite ? ` (${ch.unite})` : ""}
                          </span>
                          <span className="text-[11px] px-2 py-0.5 rounded bg-surface border border-border text-muted">
                            {LIBELLES_PORTEE_CHAMP[ch.portee]}
                          </span>
                        </div>
                        {ch.optionsListe && ch.optionsListe.length > 0 && (
                          <div className="text-xs text-muted mt-0.5">
                            Choix : {ch.optionsListe.join(" · ")}
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => supprimerChamp(ch.id)}
                        aria-label={`Supprimer le champ ${ch.nom}`}
                        className="cul-focus w-8 h-8 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-muted hover:text-[var(--cul-feu-rouge-fg)] flex items-center justify-center cursor-pointer shrink-0"
                      >
                        <TrashBin2Icon className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  ))
                )}
              </div>

              {/* Formulaire d'ajout d'un champ sur mesure */}
              <div className="p-4 rounded-[var(--ork-use-radius-control)] border border-border bg-sunken/70 space-y-4">
                <h3 className="text-sm font-bold text-foreground m-0">Créer un champ personnalisé</h3>
                <div className="grid grid-cols-1 @lg:grid-cols-3 gap-3">
                  <div>
                    <label htmlFor="ch-nom" className="block text-xs font-semibold text-foreground mb-1">
                      Libellé du champ
                    </label>
                    <Input
                      id="ch-nom"
                      placeholder="Ex. Mortalité constatée, N° Parcelle"
                      value={champNom}
                      onChange={(e) => setChampNom(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="ch-type" className="block text-xs font-semibold text-muted mb-1">
                      Format de saisie
                    </label>
                    <Select
                      id="ch-type"
                      className="w-full"
                      value={champType}
                      onChange={setChampType}
                      options={Object.entries(LIBELLES_TYPE_CHAMP).map(([value, label]) => ({
                        value,
                        label,
                      }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="ch-portee" className="block text-xs font-semibold text-muted mb-1">
                      Où l&apos;afficher ?
                    </label>
                    <Select
                      id="ch-portee"
                      className="w-full"
                      value={champPortee}
                      onChange={setChampPortee}
                      options={Object.entries(LIBELLES_PORTEE_CHAMP).map(([value, label]) => ({
                        value,
                        label,
                      }))}
                    />
                  </div>
                </div>

                {champType === "nombre" && (
                  <div className="max-w-[240px]">
                    <label htmlFor="ch-unite" className="block text-xs font-semibold text-muted mb-1">
                      Unité (optionnel)
                    </label>
                    <Input
                      id="ch-unite"
                      placeholder="Ex. kg, %, L"
                      value={champUnite}
                      onChange={(e) => setChampUnite(e.target.value)}
                    />
                  </div>
                )}

                {champType === "liste" && (
                  <div>
                    <label htmlFor="ch-opts" className="block text-xs font-semibold text-muted mb-1">
                      Choix possibles (séparés par des virgules)
                    </label>
                    <Input
                      id="ch-opts"
                      placeholder="Ex. Sec, Humide, Inondé"
                      value={champOptions}
                      onChange={(e) => setChampOptions(e.target.value)}
                    />
                  </div>
                )}

                {erreurChamp && (
                  <p className="m-0 text-xs font-semibold text-[var(--cul-feu-rouge-fg)]" role="alert">
                    {erreurChamp}
                  </p>
                )}
                <Button type="primary" icon={<AddCircleIcon className="w-4 h-4" />} onClick={ajouterChamp}>
                  Ajouter ce suivi sur mesure
                </Button>
              </div>
            </div>
          )}

          {onglet === "applications" && (
            <div className="space-y-6">
              <div>
                <h2 className="m-0 text-[18px] font-bold text-foreground">
                  Centre d&apos;applications &amp; intégrations
                </h2>
                <p className="mt-1 mb-0 text-[14px] text-muted">
                  Connecte Cultiso aux outils du quotidien (Google Calendar, Sheets, Drive, WhatsApp, Telegram, Météo/IoT, Webhooks n8n, Mobile Money) et choisis quelles activités synchroniser.
                </p>
              </div>

              {/* Filtre catégories */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setFiltreCatApp("toutes")}
                  className={`cul-focus min-h-(--cible-min) px-3 rounded-[var(--ork-use-radius-control)] border text-xs font-semibold cursor-pointer ${
                    filtreCatApp === "toutes"
                      ? "border-[var(--ork-use-border-brand)] bg-[var(--ork-use-surface-selected)] text-[var(--ork-use-text-brand)]"
                      : "border-border bg-surface text-muted hover:text-foreground"
                  }`}
                >
                  Toutes ({CATALOGUE_CONNECTEURS.length})
                </button>
                {(Object.entries(LIBELLES_CATEGORIE_CONNECTEUR) as [CategorieConnecteur, string][]).map(
                  ([cat, libelle]) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setFiltreCatApp(cat)}
                      className={`cul-focus min-h-(--cible-min) px-3 rounded-[var(--ork-use-radius-control)] border text-xs font-semibold cursor-pointer ${
                        filtreCatApp === cat
                          ? "border-[var(--ork-use-border-brand)] bg-[var(--ork-use-surface-selected)] text-[var(--ork-use-text-brand)]"
                          : "border-border bg-surface text-muted hover:text-foreground"
                      }`}
                    >
                      {libelle}
                    </button>
                  ),
                )}
              </div>

              {/* Catalogue des connecteurs */}
              <div className="grid gap-3 md:grid-cols-2">
                {CATALOGUE_CONNECTEURS.filter(
                  (c) => filtreCatApp === "toutes" || c.categorie === filtreCatApp,
                ).map((c) => {
                  const selectionne = appSelectionnee === c.code;
                  const nbRegles = integrationsActives.filter((i) => i.connecteurCode === c.code && i.actif).length;
                  return (
                    <button
                      key={c.code}
                      type="button"
                      onClick={() => {
                        setAppSelectionnee(c.code);
                        setErreurApp(null);
                      }}
                      className={`cul-focus text-left rounded-[var(--ork-use-radius-card)] border p-4 transition-colors cursor-pointer ${
                        selectionne
                          ? "border-[var(--ork-use-border-brand)] bg-[var(--ork-use-surface-selected)]"
                          : "border-border bg-sunken/50 hover:bg-sunken"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="m-0 text-[14px] font-bold text-foreground">{c.nom}</p>
                          <p className="m-0 text-[11px] font-semibold text-t-brand">
                            {LIBELLES_CATEGORIE_CONNECTEUR[c.categorie]}
                          </p>
                        </div>
                        {nbRegles > 0 && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--cul-feu-vert-bg)] text-[var(--cul-feu-vert-fg)]">
                            {nbRegles} active{nbRegles > 1 ? "s" : ""}
                          </span>
                        )}
                      </div>
                      <p className="mt-2 mb-1 text-[12.5px] text-foreground">{c.resume}</p>
                      <p className="m-0 text-[11.5px] text-muted">Usage terrain : {c.casUsageAgri}</p>
                    </button>
                  );
                })}
              </div>

              {/* Configurateur ciblé de la connexion sélectionnée */}
              <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-sunken/60 p-4 space-y-3">
                <div>
                  <h3 className="m-0 text-[15px] font-bold text-foreground">
                    Configurer : {connecteurActif.nom}
                  </h3>
                  <p className="mt-1 mb-0 text-[12px] text-muted">
                    Choisis l&apos;emplacement à synchroniser (toute l&apos;entreprise ou une activité précise), comme dans ClickUp.
                  </p>
                </div>

                <div className="grid gap-3 md:grid-cols-2">
                  <div>
                    <label htmlFor="sync-emplacement" className="block text-xs font-semibold text-muted mb-1">
                      Emplacement source
                    </label>
                    <Select
                      id="sync-emplacement"
                      className="w-full"
                      value={syncEmplacement}
                      onChange={setSyncEmplacement}
                      options={[
                        { value: "entreprise", label: `Toute l'entreprise (${ent.entreprise.nom})` },
                        ...activites.map((a) => ({ value: a.id, label: `Activité : ${a.nom}` })),
                      ]}
                    />
                  </div>
                  <div>
                    <label htmlFor="sync-compte" className="block text-xs font-semibold text-muted mb-1">
                      {connecteurActif.champsConfig[0]?.libelle ?? "Compte / Identifiant cible"}
                    </label>
                    <Input
                      id="sync-compte"
                      placeholder={connecteurActif.champsConfig[0]?.placeholder ?? "Ex. mon-compte@gmail.com"}
                      value={syncCompte}
                      onChange={(e) => setSyncCompte(e.target.value)}
                    />
                  </div>
                </div>

                <div className="flex flex-wrap gap-4 pt-1">
                  <Checkbox checked={syncMesTaches} onChange={(e) => setSyncMesTaches(e.target.checked)}>
                    Uniquement mes tâches
                  </Checkbox>
                  <Checkbox
                    checked={syncConserverTerminees}
                    onChange={(e) => setSyncConserverTerminees(e.target.checked)}
                  >
                    Conserver les tâches terminées
                  </Checkbox>
                  {connecteurActif.bidirectionnelPossible && (
                    <Checkbox
                      checked={syncBidirectionnel}
                      onChange={(e) => setSyncBidirectionnel(e.target.checked)}
                    >
                      Synchronisation bidirectionnelle
                    </Checkbox>
                  )}
                </div>

                {erreurApp && (
                  <p className="m-0 text-xs font-semibold text-[var(--cul-feu-rouge-fg)]" role="alert">
                    {erreurApp}
                  </p>
                )}

                <Button type="primary" icon={<AddCircleIcon className="w-4 h-4" />} onClick={ajouterSyncIntegration}>
                  Ajouter la synchronisation {connecteurActif.nom}
                </Button>
              </div>

              {/* Liste des synchronisations configurées */}
              <div className="space-y-2.5">
                <h3 className="m-0 text-[15px] font-bold text-foreground">
                  Synchronisations actives ({integrationsActives.length})
                </h3>
                {integrationsActives.length === 0 ? (
                  <p className="m-0 text-sm text-muted">
                    Aucune application connectée pour le moment. Sélectionne Google Calendar, WhatsApp ou un autre outil ci-dessus.
                  </p>
                ) : (
                  <ul className="list-none p-0 m-0 space-y-2">
                    {integrationsActives.map((s) => (
                      <li
                        key={s.id}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--ork-use-radius-control)] border border-border bg-surface p-3"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="m-0 text-[13.5px] font-semibold text-foreground">
                            {formulerSyncEnFrancais(s)}
                          </p>
                          <p className="mt-0.5 mb-0 text-[11.5px] text-muted">
                            {s.conserverTerminees ? "Conserve les tâches terminées" : "Masque les tâches terminées"}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={s.actif}
                            onChange={(v) => basculerSyncIntegration(s.id, v)}
                            aria-label={`Activer ou suspendre ${s.connecteurCode}`}
                          />
                          <Button
                            type="text"
                            danger
                            icon={<TrashBin2Icon className="w-4 h-4" />}
                            onClick={() => supprimerSyncIntegration(s.id)}
                            aria-label="Supprimer cette synchronisation"
                          />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
