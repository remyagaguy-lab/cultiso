"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRightIcon,
  BellIcon,
  Book2Icon,
  BoxIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockCircleIcon,
  DangerTriangleIcon,
  LayersMinimalisticIcon,
  MapPointIcon,
  UsersGroupTwoRoundedIcon,
  WalletMoneyIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { BarrePrevuReel, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { CarteCycle } from "@/components/espaces/Cycles";
import { FeuPastille } from "@/components/espaces/Pastilles";
import { TacheDrawer } from "@/components/espaces/TacheDrawer";
import {
  entrepriseActive,
  activitesVisibles,
  alertesPour,
  avancement,
  budgetPrevu,
  cyclesActuels,
  depenseReelle,
  feuCycle,
  formatFcfa,
  formatNombre,
  membre as trouverMembre,
  retardJours,
  sitePath,
  stocksSousSeuil,
  type Cycle,
  type Membre,
  type Tache,
} from "@/lib/demo";

type FiltreCycles = "tous" | "a_surveiller";
type OngletFile = "taches" | "alertes";

interface TachePrioritaire {
  cycle: Cycle;
  activiteNom: string;
  tache: Tache;
  retard: number;
}

function EcheanceBadge({ tache, retard }: { tache: Tache; retard: number }) {
  if (tache.recurrence) {
    return <span className="text-[11.5px] text-[var(--cul-ink-muted)] whitespace-nowrap">{tache.recurrence === "quotidienne" ? "Quotidien" : "Régulier"}</span>;
  }
  if (retard > 0) {
    return (
      <span className="cul-badge-statut cul-badge-statut--danger">
        <ClockCircleIcon className="w-3 h-3 shrink-0" aria-hidden="true" />
        +{retard} j
      </span>
    );
  }
  if (tache.etat === "en_cours") {
    return <span className="cul-badge-statut cul-badge-statut--violet">En cours</span>;
  }
  return (
    <span className="text-[11.5px] text-[var(--cul-ink-muted)] tabular-nums whitespace-nowrap">
      {tache.debut_jour === 0 ? "Aujourd'hui" : tache.debut_jour > 0 ? `Dans ${tache.debut_jour} j` : `J${tache.debut_jour}`}
    </span>
  );
}

function Gestion({ membre }: { membre: Membre }) {
  const { optionsEntreprise } = useDemo();
  const [filtreCycles, setFiltreCycles] = useState<FiltreCycles>("tous");
  const [ongletFile, setOngletFile] = useState<OngletFile>("taches");
  const [selectionTache, setSelectionTache] = useState<TachePrioritaire | null>(null);

  const visibles = useMemo(() => activitesVisibles(membre), [membre]);
  const idsActivites = useMemo(() => new Set(visibles.map((a) => a.id)), [visibles]);
  const nomActivite = useMemo(() => new Map(visibles.map((a) => [a.id, a.nom])), [visibles]);

  const tousCycles = useMemo(
    () => cyclesActuels().filter((c) => idsActivites.has(c.activite_id)),
    [idsActivites],
  );
  const enCours = useMemo(() => tousCycles.filter((c) => c.statut === "en_cours"), [tousCycles]);
  const clotures = useMemo(() => tousCycles.filter((c) => c.statut === "cloture"), [tousCycles]);

  const alertes = useMemo(() => alertesPour(membre), [membre]);
  const alertesImportantes = alertes.filter((a) => a.niveau === "important").length;
  const sousSeuil = useMemo(() => stocksSousSeuil(), []);

  const {
    tachesOuvertes,
    tachesFaitesTotal,
    tachesTotal,
    tachesEnRetard,
    budgetPrevuTotal,
    depenseReelleTotal,
    cyclesASurveiller,
    nbOperations,
  } = useMemo(() => {
    const queue: TachePrioritaire[] = [];
    let faites = 0;
    let total = 0;
    let retards = 0;
    let prevu = 0;
    let reel = 0;
    let ops = 0;
    const surveiller: Cycle[] = [];

    for (const c of enCours) {
      const av = avancement(c);
      faites += av.faites;
      total += av.total;
      prevu += budgetPrevu(c);
      reel += depenseReelle(c);
      ops += (c.operations ?? []).length;

      const { feu } = feuCycle(c);
      if (feu !== "vert") surveiller.push(c);

      for (const t of c.taches ?? []) {
        if (t.etat !== "terminee") {
          const r = retardJours(t);
          if (r > 0) retards += 1;
          queue.push({
            cycle: c,
            activiteNom: nomActivite.get(c.activite_id) ?? "",
            tache: t,
            retard: r,
          });
        }
      }
    }

    queue.sort((a, b) => {
      if (b.retard !== a.retard) return b.retard - a.retard;
      if (a.tache.etat === "en_cours" && b.tache.etat !== "en_cours") return -1;
      if (b.tache.etat === "en_cours" && a.tache.etat !== "en_cours") return 1;
      return a.tache.debut_jour - b.tache.debut_jour;
    });

    return {
      tachesOuvertes: queue,
      tachesFaitesTotal: faites,
      tachesTotal: total,
      tachesEnRetard: retards,
      budgetPrevuTotal: prevu,
      depenseReelleTotal: reel,
      cyclesASurveiller: surveiller,
      nbOperations: ops,
    };
  }, [enCours, nomActivite]);

  const cyclesAffiches = useMemo(() => {
    const base = filtreCycles === "a_surveiller" ? cyclesASurveiller : enCours;
    const poids: Record<string, number> = { rouge: 0, orange: 1, vert: 2 };
    return [...base].sort((a, b) => (poids[feuCycle(a).feu] ?? 2) - (poids[feuCycle(b).feu] ?? 2));
  }, [filtreCycles, cyclesASurveiller, enCours]);

  const ent = entrepriseActive();
  const voitFinances = membre.finances !== "aucun" && optionsEntreprise.modules.financesDetaillees;
  const voitActivites = membre.role !== "ouvrier";
  const pctBudget = budgetPrevuTotal > 0 ? (depenseReelleTotal / budgetPrevuTotal) * 100 : 0;
  const pctAvancement = tachesTotal > 0 ? Math.round((tachesFaitesTotal / tachesTotal) * 100) : 0;
  const heures7j = ent.temps.pointages.reduce((s, p) => s + p.heures, 0);
  const soldeTotal = ent.finances.comptes.reduce((s, c) => s + c.solde_fcfa, 0);

  const outils = [
    {
      href: "/gestion/journal",
      titre: "Journal",
      stat: `${nbOperations} saisie${nbOperations > 1 ? "s" : ""}`,
      icone: Book2Icon,
      visible: true,
    },
    {
      href: "/gestion/ressources",
      titre: "Ressources",
      stat:
        sousSeuil.length > 0
          ? `${sousSeuil.length} stock${sousSeuil.length > 1 ? "s" : ""} bas`
          : `${ent.ressources.stocks.length} stocks suivis`,
      alerte: sousSeuil.length > 0,
      icone: BoxIcon,
      visible: true,
    },
    {
      href: "/gestion/equipe",
      titre: "Équipe et temps",
      stat: `${heures7j} h / 7 j`,
      icone: UsersGroupTwoRoundedIcon,
      visible: optionsEntreprise.modules.equipeTemps,
    },
    {
      href: "/gestion/finances",
      titre: "Finances",
      stat: formatFcfa(soldeTotal),
      icone: WalletMoneyIcon,
      visible: voitFinances,
    },
    {
      href: "/gestion/terrain",
      titre: "Terrain",
      stat: `${ent.terrain.appareils.length} capteur${ent.terrain.appareils.length > 1 ? "s" : ""}`,
      icone: MapPointIcon,
      visible: optionsEntreprise.modules.terrainMeteo,
    },
    {
      href: "/gestion/activites",
      titre: "Activités & sites",
      stat: `${visibles.length} activité${visibles.length > 1 ? "s" : ""}`,
      icone: LayersMinimalisticIcon,
      visible: voitActivites,
    },
  ].filter((o) => o.visible);

  return (
    <PageEspace large>
      <EnTeteEcran
        titre="Gestion"
        etat={
          tachesEnRetard > 0
            ? `${enCours.length} cycles · ${tachesOuvertes.length} tâches · ${tachesEnRetard} en retard`
            : `${enCours.length} cycles · ${tachesOuvertes.length} tâches`
        }
        action={{ libelle: "Noter une opération", href: "/gestion/journal" }}
      />

      {/* Rangée 1 : 4 indicateurs exécutifs Bento colorés par rôle */}
      <section aria-label="Indicateurs clés de gestion" className="grid gap-3 grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-4">
        <Carte className="flex flex-col justify-between gap-2 min-h-[96px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--cul-ink-muted)]">Cycles en cours</span>
            <CalendarIcon className="w-4 h-4 text-[var(--cul-blue-fg)] shrink-0" aria-hidden="true" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="tabular-nums font-bold text-[22px] leading-7 text-[var(--cul-ink-display)]">
              {enCours.length}
            </span>
            {cyclesASurveiller.length > 0 ? (
              <span className="cul-badge-statut cul-badge-statut--amber">
                {cyclesASurveiller.length} à surveiller
              </span>
            ) : (
              <span className="cul-badge-statut cul-badge-statut--emerald">
                Conformes
              </span>
            )}
          </div>
          <p className="m-0 text-[11.5px] text-[var(--cul-ink-muted)]">
            {visibles.length} activité{visibles.length > 1 ? "s" : ""}
          </p>
        </Carte>

        <Carte className="flex flex-col justify-between gap-2 min-h-[96px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--cul-ink-muted)]">Tâches restantes</span>
            <CheckCircleIcon className="w-4 h-4 text-[var(--cul-violet-fg)] shrink-0" aria-hidden="true" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="tabular-nums font-bold text-[22px] leading-7 text-[var(--cul-ink-display)]">
              {tachesOuvertes.length}
            </span>
            {tachesEnRetard > 0 ? (
              <span className="cul-badge-statut cul-badge-statut--danger">
                {tachesEnRetard} en retard
              </span>
            ) : (
              <span className="cul-badge-statut cul-badge-statut--emerald">
                {pctAvancement} % fait
              </span>
            )}
          </div>
          <p className="m-0 text-[11.5px] text-[var(--cul-ink-muted)] tabular-nums">
            {tachesFaitesTotal} / {tachesTotal} faites
          </p>
        </Carte>

        {voitFinances ? (
          <Carte className="flex flex-col justify-between gap-2 min-h-[96px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[var(--cul-ink-muted)]">Budget engagé</span>
              <WalletMoneyIcon className="w-4 h-4 text-[var(--cul-emerald-fg)] shrink-0" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="tabular-nums font-bold text-[20px] leading-7 text-[var(--cul-ink-display)] whitespace-nowrap">
                {formatNombre(depenseReelleTotal)}{" "}
                <span className="text-[11.5px] font-medium text-[var(--cul-ink-muted)]">FCFA</span>
              </span>
              <span className="text-[12px] tabular-nums font-bold text-[var(--cul-emerald-fg)] shrink-0">
                {Math.round(pctBudget)} %
              </span>
            </div>
            <BarrePrevuReel
              pct={pctBudget}
              libelle="Consommation budgétaire globale des cycles en cours"
              teinte={pctBudget > 100 ? "rouge" : pctBudget > 85 ? "orange" : "vert"}
            />
          </Carte>
        ) : (
          <Carte className="flex flex-col justify-between gap-2 min-h-[96px]">
            <div className="flex items-center justify-between gap-2">
              <span className="text-[12px] font-medium text-[var(--cul-ink-muted)]">Avancement</span>
              <CheckCircleIcon className="w-4 h-4 text-[var(--cul-emerald-fg)] shrink-0" aria-hidden="true" />
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <span className="tabular-nums font-bold text-[22px] leading-7 text-[var(--cul-ink-display)]">
                {pctAvancement} %
              </span>
            </div>
            <BarrePrevuReel pct={pctAvancement} libelle="Avancement global des tâches" teinte="vert" />
          </Carte>
        )}

        <Carte className="flex flex-col justify-between gap-2 min-h-[96px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[var(--cul-ink-muted)]">Alertes &amp; stocks</span>
            <BellIcon className="w-4 h-4 text-[var(--cul-amber-fg)] shrink-0" aria-hidden="true" />
          </div>
          <div className="flex items-baseline justify-between gap-2">
            <span className="tabular-nums font-bold text-[22px] leading-7 text-[var(--cul-ink-display)]">
              {alertes.length}
            </span>
            {sousSeuil.length > 0 && (
              <Link
                href="/gestion/ressources"
                className="cul-focus cul-badge-statut cul-badge-statut--amber no-underline"
              >
                {sousSeuil.length} stock bas
              </Link>
            )}
          </div>
          <p className={`m-0 text-[11.5px] ${alertesImportantes > 0 ? "text-[var(--cul-danger-fg)] font-semibold" : "text-[var(--cul-ink-muted)]"}`}>
            {alertesImportantes > 0
              ? `${alertesImportantes} prioritaire${alertesImportantes > 1 ? "s" : ""}`
              : "Aucune alerte critique"}
          </p>
        </Carte>
      </section>

      {/* Rangée 2 : Tuiles modules colorées façon ClickUp Overview */}
      <section aria-labelledby="titre-modules-gestion" className="flex flex-col gap-2">
        <TitreSection titre="Outils du quotidien" id="titre-modules-gestion" />
        <ul className="m-0 p-0 list-none grid gap-2.5 grid-cols-2 @lg:grid-cols-3 @4xl:grid-cols-6">
          {outils.map((o) => {
            const Icone = o.icone;
            const teinte = o.href.includes("journal")
              ? "bg-[var(--cul-blue-subtle)] text-[var(--cul-blue-fg)]"
              : o.href.includes("ressources")
                ? "bg-[var(--ork-use-background-brand-subtle)] text-t-brand"
                : o.href.includes("equipe")
                  ? "bg-[var(--cul-violet-subtle)] text-[var(--cul-violet-fg)]"
                  : o.href.includes("finances")
                    ? "bg-[var(--cul-emerald-subtle)] text-[var(--cul-emerald-fg)]"
                    : o.href.includes("terrain")
                      ? "bg-[var(--cul-amber-subtle)] text-[var(--cul-amber-fg)]"
                      : "bg-sunken text-foreground";
            return (
              <Carte key={o.href} as="li" className="cul-carte-lien relative !p-3 min-h-[78px] flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className={`w-7 h-7 rounded-[7px] flex items-center justify-center shrink-0 ${teinte}`}>
                    <Icone className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                  <ArrowRightIcon className="w-3.5 h-3.5 text-[var(--cul-ink-muted)] shrink-0" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <Link
                    href={o.href}
                    className="cul-focus font-title text-[12.5px] leading-4 font-semibold text-foreground no-underline block whitespace-nowrap truncate after:absolute after:inset-0 after:content-['']"
                  >
                    {o.titre}
                  </Link>
                  <p
                    className={`m-0 mt-0.5 text-[11.5px] leading-4 truncate tabular-nums ${
                      o.alerte ? "text-[var(--cul-amber-fg)] font-semibold" : "text-[var(--cul-ink-muted)]"
                    }`}
                  >
                    {o.stat}
                  </p>
                </div>
              </Carte>
            );
          })}
        </ul>
      </section>

      {/* Rangée 3 : Split Principal façon ClickUp (Cycles actifs vs File prioritaire) */}
      <div className="grid gap-5 grid-cols-1 @4xl:grid-cols-12 items-start">
        <section aria-labelledby="titre-cycles" className="@4xl:col-span-7 flex flex-col gap-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TitreSection titre={`Cycles en cours (${cyclesAffiches.length})`} id="titre-cycles" />
            <div className="inline-flex items-center gap-1 rounded-full bg-sunken p-0.5">
              <button
                type="button"
                onClick={() => setFiltreCycles("tous")}
                aria-pressed={filtreCycles === "tous"}
                className="cul-focus cul-pill-tab !border-0"
              >
                Tous ({enCours.length})
              </button>
              <button
                type="button"
                onClick={() => setFiltreCycles("a_surveiller")}
                aria-pressed={filtreCycles === "a_surveiller"}
                className="cul-focus cul-pill-tab !border-0"
              >
                À surveiller ({cyclesASurveiller.length})
              </button>
            </div>
          </div>

          {cyclesAffiches.length > 0 ? (
            <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2">
              {cyclesAffiches.map((c) => (
                <CarteCycle key={c.id} cycle={c} />
              ))}
            </ul>
          ) : (
            <Carte className="text-center py-6">
              <p className="m-0 text-[13.5px] text-muted">Tous tes cycles sont conformes.</p>
            </Carte>
          )}
        </section>

        <section aria-labelledby="titre-file-action" className="@4xl:col-span-5 flex flex-col gap-3 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <TitreSection titre="File d'action" id="titre-file-action" />
            <div role="tablist" aria-label="Filtrer la file d'action" className="inline-flex items-center gap-1 rounded-full bg-sunken p-0.5">
              <button
                type="button"
                role="tab"
                aria-selected={ongletFile === "taches"}
                onClick={() => setOngletFile("taches")}
                className="cul-focus cul-pill-tab !border-0"
              >
                Tâches ({tachesOuvertes.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={ongletFile === "alertes"}
                onClick={() => setOngletFile("alertes")}
                className="cul-focus cul-pill-tab !border-0"
              >
                Alertes ({alertes.length})
              </button>
            </div>
          </div>

          <Carte className="!p-0 overflow-hidden">
            {ongletFile === "taches" ? (
              tachesOuvertes.length > 0 ? (
                <ul className="m-0 p-0 list-none divide-y divide-border">
                  {tachesOuvertes.slice(0, 7).map((item) => {
                    const { cycle: c, activiteNom, tache: t, retard } = item;
                    const resp = trouverMembre(t.assigne_a)?.nom.split(" ")[0] ?? t.assigne_a;
                    return (
                      <li key={`${c.id}-${t.id}`} className="cul-carte-lien relative flex items-center gap-2.5 px-3.5 py-2.5 hover:bg-sunken/60 transition-colors">
                        <span
                          className={`w-2 h-2 rounded-full shrink-0 ${
                            retard > 0
                              ? "bg-[var(--cul-danger-solid)]"
                              : t.etat === "en_cours"
                                ? "bg-[var(--cul-violet-solid)]"
                                : "border-[1.5px] border-[var(--cul-ink-muted)] bg-transparent"
                          }`}
                          aria-hidden="true"
                        />
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => setSelectionTache(item)}
                            className="cul-focus text-left bg-transparent border-0 p-0 cursor-pointer text-[13px] leading-4.5 font-medium text-foreground truncate block w-full after:absolute after:inset-0 after:content-['']"
                          >
                            {t.titre}
                          </button>
                          <div className="flex items-center gap-1.5 text-[11.5px] leading-4 text-[var(--cul-ink-muted)] truncate">
                            <span className="truncate font-medium text-[var(--cul-ink-secondary)]">
                              {activiteNom ?? c.nom}
                            </span>
                            <span>·</span>
                            <span className="shrink-0">{resp}</span>
                          </div>
                        </div>
                        <div className="shrink-0 text-right">
                          <EcheanceBadge tache={t} retard={retard} />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <div className="p-5 text-center">
                  <p className="m-0 text-[14px] text-muted">Toutes les tâches des cycles en cours sont terminées.</p>
                </div>
              )
            ) : alertes.length > 0 ? (
              <ul className="m-0 p-0 list-none divide-y divide-border">
                {alertes.map((a) => (
                  <li key={a.id} className="relative flex items-start gap-3 px-4 py-3 hover:bg-sunken/50 transition-colors">
                    <DangerTriangleIcon
                      className={`w-4 h-4 mt-0.5 shrink-0 ${
                        a.niveau === "important" ? "text-[var(--cul-feu-orange-fg)]" : "text-muted"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1 flex flex-col gap-1">
                      <p className="m-0 text-[14px] leading-5 font-medium text-foreground">{a.message}</p>
                      {a.lien && (
                        <Link
                          href={a.lien}
                          className="cul-focus text-[12px] font-semibold text-t-brand no-underline inline-flex items-center gap-1 self-start"
                        >
                          Ouvrir l&apos;élément <ArrowRightIcon className="w-3 h-3" aria-hidden="true" />
                        </Link>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="p-5 text-center">
                <p className="m-0 text-[14px] text-muted">Aucune alerte active.</p>
              </div>
            )}
          </Carte>
        </section>
      </div>

      {/* Rangée 4 : Cycles terminés */}
      {clotures.length > 0 && (
        <section aria-labelledby="titre-clos" className="flex flex-col gap-3">
          <TitreSection titre={`Cycles terminés (${clotures.length})`} id="titre-clos" />
          <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 md:grid-cols-2 lg:grid-cols-3">
            {clotures.map((c) => {
              const av = avancement(c);
              const site = visibles.find((a) => a.id === c.activite_id);
              const lieu = site ? sitePath(site.site_id).slice(-1)[0] : "";
              return (
                <Carte key={c.id} as="li" className="cul-carte-lien relative flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="m-0 text-[12px] text-muted truncate">{site?.nom}{lieu ? ` · ${lieu}` : ""}</p>
                    <Link
                      href={`/gestion/cycles/${c.id}`}
                      className="cul-focus font-title font-bold text-[15px] leading-6 text-foreground no-underline after:absolute after:inset-0 after:content-['']"
                    >
                      {c.nom}
                    </Link>
                    <p className="m-0 text-[12px] text-muted font-mono-numbers tabular-nums">
                      {av.faites}/{av.total} tâches achevées
                    </p>
                  </div>
                  <FeuPastille feu="vert" libelle="Terminé" />
                </Carte>
              );
            })}
          </ul>
        </section>
      )}
      <TacheDrawer
        open={Boolean(selectionTache)}
        onClose={() => setSelectionTache(null)}
        tache={selectionTache?.tache ?? null}
        cycle={selectionTache?.cycle ?? null}
        activiteNom={selectionTache?.activiteNom}
        tachesOrdre={tachesOuvertes.slice(0, 7).map((x) => x.tache)}
        onSelectTache={(t) => {
          const trouvé = tachesOuvertes.find((x) => x.tache.id === t.id);
          if (trouvé) setSelectionTache(trouvé);
        }}
        role={membre.role}
      />
    </PageEspace>
  );
}

export default function PageGestion() {
  return <SiDemo>{(membre) => <Gestion membre={membre} />}</SiDemo>;
}
