"use client";

import React, { useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AddCircleIcon,
  AltArrowLeftIcon,
  BellIcon,
  BoltIcon,
  Book2Icon,
  BoxIcon,
  Chart2Icon,
  ChartSquareIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  GraphNewUpIcon,
  Home2Icon,
  LayersMinimalisticIcon,
  LeafIcon,
  MagnifierIcon,
  MapPointIcon,
  PinIcon,
  SettingsIcon,
  StarsIcon,
  SunIcon,
  UserCheckIcon,
  UserIcon,
  UsersGroupTwoRoundedIcon,
  WalletMoneyIcon,
  WheelIcon,
} from "@solar-icons/react/linear";
import {
  activite,
  activitesVisibles,
  cyclesEnCours,
  entrepriseActive,
  formatFcfa,
  nbAFaireAujourdhui,
  type Membre,
} from "@/lib/demo";
import { MODULES_DEFAUT_COMPLET, type ModulesEntreprise } from "@/lib/entreprise/options";
import type { BusinessPlanSummary } from "./AppWorkspaceContext";
import { ArbreGestion } from "./ArbreGestion";
import type { CleEspace } from "./navigation";
import { useRubriques } from "@/components/ui/Rubriques";
export type ClePanneauSecondaire = CleEspace | "compte";

function abonnerRechercheUrl(rappel: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  window.addEventListener("popstate", rappel);
  window.addEventListener("cultiso-compte-change", rappel);
  window.addEventListener("cultiso-params-change", rappel);
  return () => {
    window.removeEventListener("popstate", rappel);
    window.removeEventListener("cultiso-compte-change", rappel);
    window.removeEventListener("cultiso-params-change", rappel);
  };
}

function lireOngletUrl(): string {
  if (typeof window === "undefined") return "";
  return new URLSearchParams(window.location.search).get("onglet") ?? "";
}

interface PanneauSecondaireEspaceProps {
  espace: ClePanneauSecondaire;
  membre: Membre;
  estDemo: boolean;
  estExploitationPrete?: boolean;
  modulesActifs?: ModulesEntreprise;
  isPinned: boolean;
  enOverlay?: boolean;
  businessPlans: BusinessPlanSummary[];
  nbAlertesImportantes: number;
  peutAdministrer: boolean;
  onTogglePin?: () => void;
  onNavigate?: () => void;
}

interface LienSecondaire {
  href: string;
  libelle: string;
  exact?: boolean;
  ongletAttendu?: string;
  badge?: string | number;
  /** Un simple compte, sans l'alerte du rouge. */
  badgeDoux?: boolean;
  icone: React.ComponentType<{ className?: string }>;
}

const INFO_ESPACE: Record<ClePanneauSecondaire, { titre: string; ajoutHref?: string; ajoutLabel?: string }> = {
  accueil: { titre: "Accueil", ajoutHref: "/gestion/taches?ajouter=1", ajoutLabel: "Ajouter une tâche" },
  gestion: { titre: "Gestion", ajoutHref: "/gestion/journal", ajoutLabel: "Nouvelle opération" },
  cultisia: { titre: "Cultisia", ajoutHref: "/cultisia/experts/nouvelle", ajoutLabel: "Demander un expert" },
  projets: { titre: "Projets", ajoutHref: "/projets/nouveau", ajoutLabel: "Simuler un projet" },
  marche: { titre: "Marché", ajoutHref: "/marche/prix/proposer", ajoutLabel: "Proposer un prix" },
  compte: { titre: "Mon compte" },
};

function LienItem({
  item,
  chemin,
  ongletActif,
  onNavigate,
}: {
  item: LienSecondaire;
  chemin: string;
  ongletActif?: string;
  onNavigate?: () => void;
}) {
  const Icone = item.icone;
  const baseHref = item.href.split("?")[0];
  const correspondChemin = item.exact
    ? chemin === baseHref
    : chemin === baseHref || chemin.startsWith(`${baseHref}/`);
  const actif =
    item.ongletAttendu !== undefined
      ? chemin === baseHref &&
        (item.ongletAttendu === ""
          ? !ongletActif || ongletActif === "profil"
          : ongletActif === item.ongletAttendu)
      : correspondChemin;

  return (
    <li>
      <Link
        href={item.href}
        onClick={() => {
          if (item.ongletAttendu !== undefined && typeof window !== "undefined") {
            setTimeout(() => window.dispatchEvent(new CustomEvent("cultiso-compte-change")), 30);
          }
          onNavigate?.();
        }}
        aria-current={actif ? "page" : undefined}
        className={`cul-focus cul-rail-item flex items-center justify-between gap-2 text-[13px] no-underline ${
          actif ? "" : "text-muted hover:text-foreground font-medium"
        }`}
      >
        <span className="flex items-center gap-2 min-w-0">
          <Icone
            className={`w-4 h-4 shrink-0 ${
              actif ? "text-[var(--ork-use-icon-selected)]" : "text-[var(--cul-ink-muted)]"
            }`}
          />
          <span className="truncate">{item.libelle}</span>
        </span>
        {item.badge !== undefined && (
          <span
            className={`shrink-0 min-w-[18px] h-[18px] px-1 rounded-full text-[10.5px] font-bold flex items-center justify-center tabular-nums ${
              actif
                ? "bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)]"
                : item.badgeDoux
                  ? "bg-sunken text-foreground"
                  : "bg-danger text-on-danger"
            }`}
          >
            {item.badge}
          </span>
        )}
      </Link>
    </li>
  );
}

/**
 * Seconde barre latérale rétractable et contextuelle (architecture double-rail ClickUp).
 * S'adapte automatiquement à l'espace actif (Accueil, Gestion, Cultisia, Projets, Marché).
 */
export function PanneauSecondaireEspace({
  espace,
  membre,
  estDemo,
  estExploitationPrete,
  modulesActifs,
  isPinned,
  enOverlay = false,
  businessPlans,
  nbAlertesImportantes,
  peutAdministrer,
  onTogglePin,
  onNavigate,
}: PanneauSecondaireEspaceProps) {
  const ouvert = useRubriques();
  const chemin = usePathname() ?? "/accueil";
  const ongletUrl = useSyncExternalStore(abonnerRechercheUrl, lireOngletUrl, () => "");
  const info = INFO_ESPACE[espace];
  const estPrete = estExploitationPrete ?? estDemo;
  const modules = modulesActifs ?? MODULES_DEFAUT_COMPLET;
  const ent = entrepriseActive();

  const visiblesIds = new Set(activitesVisibles(membre).map((a) => a.id));
  const cyclesActifs = estPrete ? cyclesEnCours().filter((c) => visiblesIds.has(c.activite_id)) : [];

  const nbAFaire = estPrete ? nbAFaireAujourdhui(membre) : 0;
  const liensAccueil: LienSecondaire[] = [
    { href: "/accueil", libelle: "Vue d'ensemble", exact: true, icone: Home2Icon },
    ...(estPrete
      ? [
          { href: "/accueil/aujourdhui", libelle: "À faire", icone: CheckCircleIcon, badge: nbAFaire > 0 ? nbAFaire : undefined, badgeDoux: true },
          { href: "/accueil/point", libelle: "Le point avec toi", icone: ChartSquareIcon },
          {
            href: "/accueil/alertes",
            libelle: "Alertes",
            icone: BellIcon,
            badge: nbAlertesImportantes > 0 ? nbAlertesImportantes : undefined,
          },
        ]
      : [{ href: "/accueil/creation", libelle: "Créer mon entreprise", icone: AddCircleIcon }]),
    // Un livreur salarié n'a pas l'espace Marché : ses courses s'ouvrent d'ici.
    ...(estPrete && membre.role === "ouvrier" && ouvert("/livreur") ? [{ href: "/livreur", libelle: "Mes courses", icone: WheelIcon }] : []),
    ...(estPrete && !estDemo && peutAdministrer && ouvert("/accueil/liens") ? [{ href: "/accueil/liens", libelle: "Mes partages", icone: UsersGroupTwoRoundedIcon }] : []),
  ];

  const liensCompte: LienSecondaire[] = [
    { href: "/compte", libelle: "Mon profil", ongletAttendu: "", icone: UserIcon },
    { href: "/compte?onglet=apparence", libelle: "Apparence", ongletAttendu: "apparence", icone: SunIcon },
    { href: "/compte?onglet=notifications", libelle: "Notifications", ongletAttendu: "notifications", icone: BellIcon },
    { href: "/compte?onglet=abonnement", libelle: "Abonnement & crédits", ongletAttendu: "abonnement", icone: BoltIcon },
    { href: "/compte?onglet=appareil", libelle: "Appareil & hors ligne", ongletAttendu: "appareil", icone: SettingsIcon },
  ];

  const liensCultisia: LienSecondaire[] = [
    { href: "/cultisia", libelle: "Conversation plein écran", exact: true, icone: StarsIcon },
    { href: "/cultisia/experts", libelle: "Mes demandes d'expert", exact: true, icone: UserCheckIcon },
    { href: "/cultisia/experts/nouvelle", libelle: "Demander un expert", icone: AddCircleIcon },
  ];

  const liensProjets: LienSecondaire[] = [
    { href: "/projets", libelle: "Mes projets", exact: true, icone: Chart2Icon },
    { href: "/projets/explorer", libelle: "Explorer les filières", exact: true, icone: MagnifierIcon },
    { href: "/projets/explorer/semences", libelle: "Semences et engrais", icone: LeafIcon },
    { href: "/projets/nouveau", libelle: "Simuler un projet", icone: AddCircleIcon },
  ];

  const liensGestion: LienSecondaire[] = [
    { href: "/gestion", libelle: "Vue d'ensemble", exact: true, icone: LayersMinimalisticIcon },
    ...(estPrete ? [{ href: "/gestion/taches", libelle: "Tâches", icone: CheckCircleIcon }] : []),
    { href: "/gestion/journal", libelle: "Journal", icone: Book2Icon },
    { href: "/gestion/ressources", libelle: "Ressources", icone: BoxIcon },
    ...(modules.equipeTemps
      ? [{ href: "/gestion/equipe", libelle: "Équipe", icone: UsersGroupTwoRoundedIcon }]
      : []),
    ...(membre.finances !== "aucun" && modules.financesDetaillees
      ? [{ href: "/gestion/finances", libelle: "Finances", icone: WalletMoneyIcon }]
      : []),
    ...(modules.terrainMeteo
      ? [{ href: "/gestion/terrain", libelle: "Terrain & météo", icone: MapPointIcon }]
      : []),
    ...(membre.role !== "ouvrier"
      ? [{ href: "/gestion/activites", libelle: "Activités & sites", icone: ChartSquareIcon }]
      : []),
    ...(peutAdministrer && !estDemo
      ? [
          { href: "/gestion/missions", libelle: "Travail saisonnier", icone: UserCheckIcon },
          { href: "/gestion/cooperative", libelle: "Coopérative", icone: UsersGroupTwoRoundedIcon },
          { href: "/gestion/conservation", libelle: "Conservation", icone: BoxIcon },
        ].filter((l) => ouvert(l.href))
      : []),
    ...(peutAdministrer
      ? [{ href: "/gestion/parametres", libelle: "Paramètres", icone: SettingsIcon }]
      : []),
  ];

  // Acheter et livrer ne demandent pas d'entreprise ; vendre, si.
  const liensMarche = ([
    { href: "/marche/catalogue", libelle: "Place de marché", icone: LayersMinimalisticIcon },
    { href: "/marche/commandes", libelle: "Mes achats", icone: MapPointIcon },
    ...(estPrete && !estDemo ? [{ href: "/marche/listes", libelle: "Mes listes d'achat", icone: ClipboardListIcon }] : []),
    ...(estPrete && modules.marcheBoutique
      ? [
          { href: "/marche/boutique", libelle: "Ma boutique", icone: BoxIcon },
          { href: "/marche/demandes", libelle: "Demandes & WhatsApp", icone: StarsIcon },
          { href: "/marche/demandes-b2b", libelle: "Contrats B2B", icone: ClipboardListIcon },
          { href: "/marche/annuaire", libelle: "Annuaire", icone: UsersGroupTwoRoundedIcon },
          { href: "/stockage", libelle: "Stockage froid", icone: SunIcon },
          ...(peutAdministrer
            ? [{ href: "/admin/marche", libelle: "Admin Marché", icone: UserCheckIcon }]
            : []),
        ]
      : []),
    { href: "/livreur", libelle: "Livrer", icone: WheelIcon },
    { href: "/marche/prix", libelle: "Cours des prix", exact: true, icone: GraphNewUpIcon },
    ...(estPrete ? [{ href: "/marche/prix/proposer", libelle: "Proposer un prix", icone: AddCircleIcon }] : []),
  ] as LienSecondaire[]).filter((l) => ouvert(l.href));

  const afficherAjout = Boolean(
    info.ajoutHref && ((espace !== "marche" && espace !== "accueil") || estPrete),
  );

  return (
    <div className="flex flex-col h-full bg-surface text-foreground min-w-0">
      <div className="h-(--barre-haute) shrink-0 px-3 border-b border-border flex items-center justify-between gap-2">
        <span className="font-title font-bold text-[14px] text-foreground truncate">
          {info.titre}
        </span>

        <div className="flex items-center gap-1 shrink-0">
          {afficherAjout && info.ajoutHref && (
            <Link
              href={info.ajoutHref}
              onClick={onNavigate}
              aria-label={info.ajoutLabel}
              title={info.ajoutLabel}
              className="cul-focus w-7 h-7 rounded-[7px] text-t-brand hover:bg-selected/60 flex items-center justify-center transition-colors no-underline"
            >
              <AddCircleIcon className="w-4 h-4" />
            </Link>
          )}
          {onTogglePin && (
            <button
              type="button"
              onClick={onTogglePin}
              aria-label={
                enOverlay || !isPinned
                  ? "Épingler le panneau latéral"
                  : "Réduire le panneau latéral"
              }
              title={
                enOverlay || !isPinned
                  ? "Ancrer le panneau latéral (Ctrl+\\)"
                  : "Réduire le panneau latéral (Ctrl+\\)"
              }
              className="cul-focus w-7 h-7 rounded-[7px] text-muted hover:text-foreground hover:bg-sunken flex items-center justify-center transition-colors"
            >
              {enOverlay || !isPinned ? (
                <PinIcon className="w-4 h-4 text-t-brand" />
              ) : (
                <AltArrowLeftIcon className="w-4 h-4" />
              )}
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4 custom-scrollbar">
        {espace === "accueil" && (
          <div>
            <p className="m-0 px-2 pb-2 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
              Vues
            </p>
            <ul className="list-none m-0 p-0 space-y-1">
              {liensAccueil.map((item) => (
                <LienItem key={item.href} item={item} chemin={chemin} ongletActif={ongletUrl} onNavigate={onNavigate} />
              ))}
            </ul>
          </div>
        )}

        {espace === "gestion" && (
          <>
            <div>
              <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                Modules
              </p>
              <ul className="list-none m-0 p-0 space-y-0.5">
                {liensGestion.map((item) => (
                  <LienItem key={item.href} item={item} chemin={chemin} onNavigate={onNavigate} />
                ))}
              </ul>
            </div>

            <div className="border-t border-border pt-3">
              <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                Sites &amp; cycles
              </p>
              {estPrete && cyclesActifs.length > 0 ? (
                <ArbreGestion membre={membre} onNavigate={onNavigate} />
              ) : estPrete ? (
                <p className="m-0 px-2 text-[12.5px] leading-5 text-muted">
                  Aucun cycle actif : ajoute une activité dans Activités &amp; sites ou lance un projet.
                </p>
              ) : (
                <p className="m-0 px-2 text-[12.5px] leading-5 text-muted">
                  Lance un projet pour voir apparaître tes cycles ici.
                </p>
              )}
            </div>
          </>
        )}

        {espace === "projets" && (
          <>
            <div>
              <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                Vues
              </p>
              <ul className="list-none m-0 p-0 space-y-0.5">
                {liensProjets.map((item) => (
                  <LienItem key={item.href} item={item} chemin={chemin} onNavigate={onNavigate} />
                ))}
              </ul>
            </div>

            <div className="border-t border-border pt-3">
              <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                Dossiers
              </p>
              <ul className="list-none m-0 p-0 space-y-0.5">
                {estPrete && ent.plans.length > 0 ? (
                  ent.plans.map((p) => {
                    const href = `/projets/${p.id}`;
                    const actif = chemin === href;
                    return (
                      <li key={p.id}>
                        <Link
                          href={href}
                          onClick={onNavigate}
                          aria-current={actif ? "page" : undefined}
                          className={`cul-focus cul-rail-item flex items-center justify-between gap-2 min-h-(--cible-min) px-3 text-[12.5px] no-underline ${
                            actif ? "" : "text-muted hover:text-foreground font-medium"
                          }`}
                        >
                          <span className="flex items-center gap-2 min-w-0">
                            <ClipboardListIcon
                              className={`w-3.5 h-3.5 shrink-0 ${
                                actif ? "text-t-brand" : "text-muted"
                              }`}
                            />
                            <span className="truncate">{p.nom}</span>
                          </span>
                          <span
                            className={`text-[10.5px] shrink-0 ${
                              actif ? "text-foreground font-semibold" : "text-muted"
                            }`}
                          >
                            {p.statut === "lance" ? "Lancé" : "Brouillon"}
                          </span>
                        </Link>
                      </li>
                    );
                  })
                ) : businessPlans.length === 0 ? (
                  <li className="px-2 text-[12.5px] text-muted">Aucun projet enregistré.</li>
                ) : (
                  businessPlans.slice(0, 6).map((plan) => (
                    <li key={plan.id}>
                      <Link
                        href="/projets/nouveau"
                        onClick={onNavigate}
                        className="cul-focus flex items-center gap-2 min-h-(--cible-min) px-2.5 rounded-[var(--ork-use-radius-control)] text-[12.5px] text-foreground/85 hover:text-foreground hover:bg-sunken no-underline"
                      >
                        <ClipboardListIcon className="w-3.5 h-3.5 shrink-0 text-muted" />
                        <span className="truncate">{plan.title}</span>
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </div>
          </>
        )}

        {espace === "marche" && (
          <>
            <div>
              <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                Vues
              </p>
              <ul className="list-none m-0 p-0 space-y-0.5">
                {liensMarche.map((item) => (
                  <LienItem key={item.href} item={item} chemin={chemin} onNavigate={onNavigate} />
                ))}
              </ul>
            </div>

            {estPrete && ent.marche.prix_references.length > 0 && (
              <div className="border-t border-border pt-3">
                <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                  Références du moment
                </p>
                <ul className="list-none m-0 p-0 space-y-1">
                  {ent.marche.prix_references.slice(0, 5).map((r) => (
                    <li key={r.produit}>
                      <Link
                        href="/marche/prix"
                        onClick={onNavigate}
                        className="cul-focus flex items-center justify-between gap-2 min-h-8 px-2.5 rounded-[var(--ork-use-radius-control)] text-[12px] text-muted hover:text-foreground hover:bg-sunken no-underline"
                      >
                        <span className="truncate">{r.produit}</span>
                        <span className="font-mono-numbers tabular-nums text-foreground font-semibold shrink-0">
                          {formatFcfa(r.prix_fcfa_kg)}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {espace === "cultisia" && (
          <>
            <div>
              <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                Copilote &amp; expertise
              </p>
              <ul className="list-none m-0 p-0 space-y-0.5">
                {liensCultisia.map((item) => (
                  <LienItem key={item.href} item={item} chemin={chemin} onNavigate={onNavigate} />
                ))}
              </ul>
            </div>

            {cyclesActifs.length > 0 && (
              <div className="border-t border-border pt-3">
                <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                  Cycles analysables
                </p>
                <ul className="list-none m-0 p-0 space-y-0.5">
                  {cyclesActifs.slice(0, 5).map((c) => (
                    <li key={c.id}>
                      <Link
                        href={`/gestion/cycles/${c.id}`}
                        onClick={onNavigate}
                        className="cul-focus flex items-center gap-2 min-h-8 px-2.5 rounded-[var(--ork-use-radius-control)] text-[12.5px] text-muted hover:text-foreground hover:bg-sunken no-underline transition-colors"
                      >
                        <ClipboardListIcon className="w-3.5 h-3.5 shrink-0 text-t-brand" />
                        <span className="truncate">{activite(c.activite_id)?.nom ?? c.nom}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {estPrete && ent.experts.demandes.length > 0 && (
              <div className="border-t border-border pt-3">
                <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                  Demandes récentes
                </p>
                <ul className="list-none m-0 p-0 space-y-1">
                  {ent.experts.demandes.map((d) => (
                    <li key={d.id}>
                      <Link
                        href="/cultisia/experts"
                        onClick={onNavigate}
                        className="cul-focus flex flex-col gap-0.5 px-2.5 py-2 rounded-[var(--ork-use-radius-control)] hover:bg-sunken no-underline transition-colors"
                      >
                        <span className="text-[12.5px] font-medium text-foreground line-clamp-2 leading-4">
                          {d.sujet}
                        </span>
                        <span className="text-[11px] text-t-brand font-semibold">
                          {d.statut === "repondu" ? "Répondu" : "En attente"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </>
        )}

        {espace === "compte" && (
          <>
            <div>
              <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                Préférences personnelles
              </p>
              <ul className="list-none m-0 p-0 space-y-0.5">
                {liensCompte.map((item) => (
                  <LienItem key={item.href} item={item} chemin={chemin} ongletActif={ongletUrl} onNavigate={onNavigate} />
                ))}
              </ul>
            </div>

            {peutAdministrer && (
              <div className="border-t border-border pt-3">
                <p className="m-0 px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
                  Entreprise active
                </p>
                <ul className="list-none m-0 p-0 space-y-0.5">
                  <LienItem
                    item={{ href: "/gestion/parametres", libelle: "Paramètres entreprise", icone: SettingsIcon }}
                    chemin={chemin}
                    onNavigate={onNavigate}
                  />
                  <LienItem
                    item={{ href: "/gestion/equipe", libelle: "Équipe et accès", icone: UsersGroupTwoRoundedIcon }}
                    chemin={chemin}
                    onNavigate={onNavigate}
                  />
                </ul>
              </div>
            )}
          </>
        )}

      </div>
    </div>
  );
}
