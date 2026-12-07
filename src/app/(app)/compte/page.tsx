"use client";

import React, { Suspense, useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Modal, Switch } from "antd";
import {
  UserIcon,
  SunIcon,
  MoonIcon,
  BellIcon,
  BoltIcon,
  SettingsIcon,
  EyeIcon,
  Logout2Icon,
  CheckCircleIcon,
  ArrowRightIcon,
} from "@solar-icons/react/linear";
import { setCultisoTheme, type CultisoThemeMode } from "@/components/ui/DsThemeProvider";
import { createClient } from "@/lib/supabase/client";
import { DEMO, LIBELLE_ROLE } from "@/lib/demo";
import { ETAT_VIDE } from "@/lib/local/etat";
import { useEnLigne, useEtatLocal, useModifierEtat } from "@/lib/local/hooks";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import { useDemo } from "@/components/app/DemoContext";
import { viderPagesGardees } from "@/components/app/HorsLigne";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "@/components/app/localStore";
import { lancerVisite } from "@/components/app/VisiteGuidee";

type OngletCompte = "profil" | "apparence" | "notifications" | "abonnement" | "appareil";

interface PrefsNotif {
  tachesUrgentes: boolean;
  stocksBas: boolean;
  resumeHebdo: boolean;
  plafondJour: 1 | 2 | 3;
}

const PREFS_NOTIF_DEFAUT: PrefsNotif = {
  tachesUrgentes: true,
  stocksBas: true,
  resumeHebdo: true,
  plafondJour: 2,
};

const ONGLETS: { id: OngletCompte; label: string; sousTitre: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: "profil", label: "Mon profil", sousTitre: "Identité, rôle et session", icon: UserIcon },
  { id: "apparence", label: "Apparence", sousTitre: "Thème et barre latérale", icon: SunIcon },
  { id: "notifications", label: "Notifications", sousTitre: "Alertes et plafond quotidien", icon: BellIcon },
  { id: "abonnement", label: "Abonnement & crédits", sousTitre: "Formule et solde Cultisia", icon: BoltIcon },
  { id: "appareil", label: "Appareil & hors ligne", sousTitre: "Synchro, cache et remise à zéro", icon: SettingsIcon },
];

const NOOP = () => () => {};

function parserOnglet(raw: string | null): OngletCompte {
  if (raw === "apparence" || raw === "notifications" || raw === "abonnement" || raw === "appareil") {
    return raw;
  }
  return "profil";
}

function abonnerTheme(rappel: () => void): () => void {
  if (typeof window === "undefined") return () => {};
  const obs = new MutationObserver(rappel);
  obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("storage", rappel);
  window.addEventListener("cultiso-theme-change", rappel);
  return () => {
    obs.disconnect();
    window.removeEventListener("storage", rappel);
    window.removeEventListener("cultiso-theme-change", rappel);
  };
}

function lireThemePref(): CultisoThemeMode | "system" {
  try {
    const s = localStorage.getItem("cultiso-theme");
    return s === "dark" ? "dark" : s === "light" ? "light" : "system";
  } catch {
    return "light";
  }
}

function CompteContenu() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const supabase = useMemo(() => createClient(), []);
  const { user, userDisplayName, userInitials, userRole, tokensBalance, workspaces, activeWorkspace } = useAppWorkspace();
  const { estDemo, membreActif } = useDemo();
  const enLigne = useEnLigne();
  const etatLocal = useEtatLocal();
  const modifierEtat = useModifierEtat();

  const onglet = parserOnglet(searchParams.get("onglet"));
  const themePref = useSyncExternalStore(abonnerTheme, lireThemePref, () => "light");
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [feedbackAppareil, setFeedbackAppareil] = useState<string | null>(null);

  const barreEpinglee = useSyncExternalStore(
    subscribeLocalStore,
    () => getLocalItem("cultiso_sidebar_pinned") !== "false",
    () => true,
  );

  const rawNotifs = useSyncExternalStore(
    subscribeLocalStore,
    () => getLocalItem("cultiso_prefs_notif"),
    () => null,
  );

  const prefsNotif = useMemo<PrefsNotif>(() => {
    if (!rawNotifs) return PREFS_NOTIF_DEFAUT;
    try {
      const parsed = JSON.parse(rawNotifs) as Partial<PrefsNotif>;
      return {
        tachesUrgentes: parsed.tachesUrgentes ?? PREFS_NOTIF_DEFAUT.tachesUrgentes,
        stocksBas: parsed.stocksBas ?? PREFS_NOTIF_DEFAUT.stocksBas,
        resumeHebdo: parsed.resumeHebdo ?? PREFS_NOTIF_DEFAUT.resumeHebdo,
        plafondJour: parsed.plafondJour === 1 || parsed.plafondJour === 3 ? parsed.plafondJour : 2,
      };
    } catch {
      return PREFS_NOTIF_DEFAUT;
    }
  }, [rawNotifs]);

  const estClient = useSyncExternalStore(NOOP, () => true, () => false);

  const changerOnglet = (next: OngletCompte) => {
    router.replace(next === "profil" ? "/compte" : `/compte?onglet=${next}`, { scroll: false });
    if (typeof window !== "undefined") {
      setTimeout(() => window.dispatchEvent(new CustomEvent("cultiso-compte-change")), 30);
    }
  };

  const choisirTheme = (next: CultisoThemeMode | "system") => {
    setCultisoTheme(next);
    window.dispatchEvent(new Event("cultiso-theme-change"));
  };

  const majPrefsNotif = (patch: Partial<PrefsNotif>) => {
    setLocalItem("cultiso_prefs_notif", JSON.stringify({ ...prefsNotif, ...patch }));
  };

  const handleLogout = async () => {
    viderPagesGardees();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  };

  const nomAffiche = estDemo ? membreActif.nom : userDisplayName;
  const initialesAffichees = estDemo
    ? membreActif.nom.split(" ").map((p) => p[0]).slice(0, 2).join("")
    : userInitials;
  const roleAffiche = estDemo ? `${LIBELLE_ROLE[membreActif.role]} · ${membreActif.poste}` : userRole;
  const creditsAffiches = estDemo ? DEMO.compte.credits_cultisia.solde : tokensBalance;

  return (
    <div className="max-w-[1160px] mx-auto px-4 md:px-6 py-6 space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-5">
        <div>
          <h1 className="text-2xl font-bold font-title text-foreground m-0">Mon compte &amp; préférences</h1>
          <p className="text-sm text-muted mt-1 mb-0">
            Profil personnel, affichage, notifications et suivi de l&apos;appareil.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-surface border border-border text-xs font-semibold text-foreground">
            <span className={`w-2 h-2 rounded-full ${enLigne ? "bg-[var(--cul-emerald-solid)]" : "bg-[var(--cul-amber-solid)]"}`} aria-hidden="true" />
            {enLigne ? "En ligne" : "Hors ligne"}
          </span>
          <Link
            href="/gestion/parametres"
            className="cul-focus inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[var(--ork-use-radius-button)] border border-border bg-surface hover:bg-sunken text-xs font-semibold text-foreground no-underline transition-colors"
          >
            <SettingsIcon className="w-4 h-4 text-t-brand" aria-hidden="true" />
            Paramètres de l&apos;entreprise
          </Link>
        </div>
      </header>

      <div className="space-y-4">
        <nav
          aria-label="Sections de mon compte"
          className="flex lg:hidden gap-1.5 overflow-x-auto no-scrollbar pb-1"
        >
          {ONGLETS.map((item) => {
            const Icon = item.icon;
            const actif = onglet === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => changerOnglet(item.id)}
                aria-current={actif ? "page" : undefined}
                className="cul-focus cul-pill-tab shrink-0"
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <section className="dash-carte p-5 md:p-6 space-y-6">
          {onglet === "profil" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-border">
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full bg-brand text-on-brand flex items-center justify-center text-base font-bold shrink-0">
                    {initialesAffichees}
                  </div>
                  <div>
                    <h2 className="text-lg font-bold font-title text-foreground m-0">{nomAffiche}</h2>
                    <p className="text-xs text-muted mt-0.5 mb-0">{roleAffiche}</p>
                  </div>
                </div>
                {estDemo && (
                  <span className="text-xs font-semibold px-3 py-1 rounded-full bg-sunken text-muted">
                    Session de démonstration
                  </span>
                )}
              </div>

              <dl className="m-0 grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-4">
                <div className="py-2 border-b border-border/70">
                  <dt className="text-[12px] font-medium text-muted">Nom affiché</dt>
                  <dd className="m-0 text-sm font-semibold text-foreground mt-1">{nomAffiche}</dd>
                </div>
                <div className="py-2 border-b border-border/70">
                  <dt className="text-[12px] font-medium text-muted">Adresse e-mail</dt>
                  <dd className="m-0 text-sm font-semibold text-foreground mt-1">
                    {user?.email ?? (estDemo ? "Non requise en mode démo" : "Non renseignée")}
                  </dd>
                </div>
                <div className="py-2 border-b border-border/70">
                  <dt className="text-[12px] font-medium text-muted">Entreprise active</dt>
                  <dd className="m-0 text-sm font-semibold text-foreground mt-1">{activeWorkspace.name}</dd>
                </div>
                <div className="py-2 border-b border-border/70">
                  <dt className="text-[12px] font-medium text-muted">Poste dans l&apos;équipe</dt>
                  <dd className="m-0 text-sm font-semibold text-foreground mt-1">{roleAffiche}</dd>
                </div>
              </dl>

              {estDemo && (
                <div className="p-4 rounded-[var(--ork-use-radius-control)] bg-[var(--ork-use-background-brand-subtle)] border border-[var(--ork-use-border-selected)] flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Changer de profil en démo</div>
                    <p className="text-xs text-muted m-0 mt-0.5">
                      Ouvre le menu de ton avatar en haut à droite pour tester la vue Propriétaire, Gérant, Ouvrier ou Conseiller.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => lancerVisite()}
                    className="cul-focus inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[var(--ork-use-radius-button)] bg-surface border border-border hover:bg-sunken text-xs font-semibold text-foreground transition-colors"
                  >
                    <EyeIcon className="w-4 h-4 text-t-brand" aria-hidden="true" />
                    Refaire la visite guidée
                  </button>
                </div>
              )}

              <div className="pt-4 border-t border-border flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-muted m-0">
                  La déconnexion ferme ta session sur cet appareil et nettoie les pages en cache.
                </p>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="cul-focus inline-flex items-center gap-2 px-4 h-10 rounded-[var(--ork-use-radius-button)] border border-border text-xs font-semibold text-foreground hover:bg-sunken transition-colors"
                >
                  <Logout2Icon className="w-4 h-4" aria-hidden="true" />
                  Se déconnecter
                </button>
              </div>
            </div>
          )}

          {onglet === "apparence" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold font-title text-foreground m-0">Apparence &amp; espace de travail</h2>
                <p className="text-xs text-muted mt-1 mb-0">
                  Choisis le contraste adapté à la lumière du terrain ou du bureau.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {(
                  [
                    {
                      id: "light",
                      label: "Mode clair",
                      desc: "Fond chaud lisible en plein soleil",
                      icon: SunIcon,
                    },
                    {
                      id: "dark",
                      label: "Mode nuit",
                      desc: "Contraste doux pour travailler le soir",
                      icon: MoonIcon,
                    },
                    {
                      id: "system",
                      label: "Selon l'appareil",
                      desc: "Suit automatiquement ton téléphone ou PC",
                      icon: SettingsIcon,
                    },
                  ] as const
                ).map((opt) => {
                  const Icon = opt.icon;
                  const actif = themePref === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => choisirTheme(opt.id)}
                      aria-pressed={actif}
                      className={`cul-focus p-4 rounded-[var(--ork-use-radius-control)] border text-left transition-colors ${
                        actif
                          ? "bg-selected border-[var(--ork-use-border-selected)] text-t-brand"
                          : "bg-sunken border-border text-foreground hover:bg-surface"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-2">
                        <Icon className="w-4 h-4" aria-hidden="true" />
                        {actif && <CheckCircleIcon className="w-4 h-4 text-t-brand" aria-hidden="true" />}
                      </div>
                      <div className="text-sm font-bold">{opt.label}</div>
                      <div className="text-xs text-muted mt-0.5">{opt.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div className="p-4 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border flex items-center justify-between gap-4">
                <div>
                  <div className="text-sm font-semibold text-foreground">Épingler la barre latérale sur ordinateur</div>
                  <p className="text-xs text-muted m-0 mt-0.5">
                    Garde tes espaces et l&apos;arbre de gestion ouverts en permanence sur grand écran.
                  </p>
                </div>
                <Switch
                  checked={barreEpinglee}
                  onChange={(checked) => setLocalItem("cultiso_sidebar_pinned", String(checked))}
                  aria-label="Épingler la barre latérale sur ordinateur"
                />
              </div>
            </div>
          )}

          {onglet === "notifications" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold font-title text-foreground m-0">Notifications personnelles</h2>
                <p className="text-xs text-muted mt-1 mb-0">
                  Alertes directes dans l&apos;application, limitées au maximum à 3 rappels par jour pour ne pas te submerger.
                </p>
              </div>

              <div className="divide-y divide-border rounded-[var(--ork-use-radius-control)] border border-border bg-sunken overflow-hidden">
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Tâches du jour &amp; échéances urgentes</div>
                    <p className="text-xs text-muted m-0 mt-0.5">
                      Rappel le matin lorsqu&apos;une tâche critique arrive à échéance ou prend du retard.
                    </p>
                  </div>
                  <Switch
                    checked={prefsNotif.tachesUrgentes}
                    onChange={(v) => majPrefsNotif({ tachesUrgentes: v })}
                    aria-label="Activer les alertes de tâches urgentes"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Stocks sous seuil minimum</div>
                    <p className="text-xs text-muted m-0 mt-0.5">
                      Préviens avant la rupture d&apos;intrants, d&apos;aliment ou d&apos;emballages.
                    </p>
                  </div>
                  <Switch
                    checked={prefsNotif.stocksBas}
                    onChange={(v) => majPrefsNotif({ stocksBas: v })}
                    aria-label="Activer les alertes de stocks sous seuil"
                  />
                </div>
                <div className="p-4 flex items-center justify-between gap-4">
                  <div>
                    <div className="text-sm font-semibold text-foreground">Point hebdomadaire du lundi</div>
                    <p className="text-xs text-muted m-0 mt-0.5">
                      Synthèse rapide de l&apos;avancement des cycles, dépenses de la semaine et trésorerie.
                    </p>
                  </div>
                  <Switch
                    checked={prefsNotif.resumeHebdo}
                    onChange={(v) => majPrefsNotif({ resumeHebdo: v })}
                    aria-label="Activer le point hebdomadaire"
                  />
                </div>
              </div>

              <div className="p-4 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-sm font-semibold text-foreground">Plafond d&apos;alertes par jour</div>
                  <p className="text-xs text-muted m-0 mt-0.5">Enregistré sur cet appareil.</p>
                </div>
                <div className="flex items-center gap-1.5">
                  {([1, 2, 3] as const).map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => majPrefsNotif({ plafondJour: n })}
                      aria-pressed={prefsNotif.plafondJour === n}
                      className={`px-3 h-8 rounded-full text-xs font-semibold border transition-colors ${
                        prefsNotif.plafondJour === n
                          ? "bg-selected border-[var(--ork-use-border-selected)] text-t-brand"
                          : "bg-surface border-border text-muted hover:text-foreground"
                      }`}
                    >
                      {n} / jour
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end">
                <Link
                  href="/accueil/alertes"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-t-brand no-underline hover:underline"
                >
                  Voir toutes mes alertes en cours
                  <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}

          {onglet === "abonnement" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold font-title text-foreground m-0">Abonnement &amp; crédits Cultisia</h2>
                <p className="text-xs text-muted mt-1 mb-0">
                  Suis ta formule active et tes crédits disponibles pour l&apos;assistant IA et les simulations.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="p-4 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Formule</div>
                  <div className="text-lg font-bold text-foreground mt-1">
                    {estDemo ? "Cultiso Aperçu" : "Cultiso Pro"}
                  </div>
                  <div className="text-xs text-muted mt-0.5">Cinq espaces unifiés</div>
                </div>
                <div className="p-4 rounded-[var(--ork-use-radius-control)] bg-[var(--ork-use-background-brand-subtle)] border border-[var(--ork-use-border-selected)]">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-t-brand">Crédits Cultisia</div>
                  <div className="text-lg font-bold text-foreground mt-1 tabular-nums">
                    {creditsAffiches.toLocaleString("fr-FR")}
                  </div>
                  <div className="text-xs text-muted mt-0.5">
                    {estDemo
                      ? `${DEMO.compte.credits_cultisia.consommes_ce_mois} utilisés ce mois`
                      : "Conversations, bilans & dossiers"}
                  </div>
                </div>
                <div className="p-4 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Entreprises</div>
                  <div className="text-lg font-bold text-foreground mt-1 tabular-nums">{workspaces.length}</div>
                  <div className="text-xs text-muted mt-0.5 truncate">{activeWorkspace.name}</div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <Link
                  href="/cultisia"
                  className="cul-focus inline-flex items-center gap-2 px-4 h-10 rounded-[var(--ork-use-radius-button)] bg-brand text-on-brand text-xs font-semibold no-underline hover:bg-[var(--ork-use-background-brand-bold-hover)] transition-colors"
                >
                  Ouvrir Cultisia (plein écran)
                  <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                <Link
                  href="/projets"
                  className="text-xs font-semibold text-t-brand no-underline hover:underline"
                >
                  Simuler un nouveau projet
                </Link>
              </div>
            </div>
          )}

          {onglet === "appareil" && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold font-title text-foreground m-0">Appareil &amp; fonctionnement hors ligne</h2>
                <p className="text-xs text-muted mt-1 mb-0">
                  Tes saisies sur le terrain sont gardées sur cet appareil en attendant le retour du réseau.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-3.5 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Connexion</div>
                  <div className="text-sm font-bold text-foreground mt-1">
                    {enLigne ? "Connecté" : "Hors ligne"}
                  </div>
                </div>
                <div className="p-3.5 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">File d&apos;envoi</div>
                  <div className="text-sm font-bold text-foreground mt-1 tabular-nums">
                    {etatLocal.file.length} saisie{etatLocal.file.length > 1 ? "s" : ""}
                  </div>
                </div>
                <div className="p-3.5 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Éditions locales</div>
                  <div className="text-sm font-bold text-foreground mt-1 tabular-nums">
                    {Object.keys(etatLocal.taches).length +
                      Object.keys(etatLocal.notes).length +
                      etatLocal.journal.length +
                      etatLocal.prix.length +
                      etatLocal.mesures.length}{" "}
                    élément(s)
                  </div>
                </div>
                <div className="p-3.5 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Dernière synchro</div>
                  <div className="text-sm font-bold text-foreground mt-1">
                    {estClient && etatLocal.derniereSynchro
                      ? new Date(etatLocal.derniereSynchro).toLocaleTimeString("fr-FR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })
                      : "Prêt"}
                  </div>
                </div>
              </div>

              {feedbackAppareil && (
                <div className="p-3 rounded-[var(--ork-use-radius-control)] bg-[var(--ork-use-background-brand-subtle)] border border-[var(--ork-use-border-selected)] text-xs font-medium text-foreground">
                  {feedbackAppareil}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-border">
                <button
                  type="button"
                  onClick={() => {
                    viderPagesGardees();
                    setFeedbackAppareil("Les pages mises en cache hors ligne ont été nettoyées.");
                  }}
                  className="cul-focus px-4 h-10 rounded-[var(--ork-use-radius-button)] border border-border bg-surface hover:bg-sunken text-xs font-semibold text-foreground transition-colors"
                >
                  Vider le cache des pages
                </button>
                {estDemo && (
                  <button
                    type="button"
                    onClick={() => setConfirmResetOpen(true)}
                    className="cul-focus px-4 h-10 rounded-[var(--ork-use-radius-button)] border border-[var(--ork-use-border-action)] text-t-action hover:bg-sunken text-xs font-semibold transition-colors"
                  >
                    Réinitialiser mes essais démo
                  </button>
                )}
              </div>

              <Modal
                open={confirmResetOpen}
                onCancel={() => setConfirmResetOpen(false)}
                onOk={() => {
                  modifierEtat(() => ETAT_VIDE);
                  setConfirmResetOpen(false);
                  setFeedbackAppareil("Les données de démonstration locales ont été remises à zéro.");
                }}
                okText="Oui, réinitialiser"
                cancelText="Annuler"
                title="Réinitialiser les saisies de démonstration ?"
              >
                <p className="text-sm text-foreground m-0">
                  Tes tâches cochées, dépenses saisies, observations et modifications locales seront remises à l&apos;état initial du Domaine de Kloto.
                </p>
              </Modal>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default function ComptePage() {
  return (
    <Suspense fallback={<div className="max-w-[1160px] mx-auto px-4 md:px-6 py-6 text-sm text-muted">Chargement du compte…</div>}>
      <CompteContenu />
    </Suspense>
  );
}
