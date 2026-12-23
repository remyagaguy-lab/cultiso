"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Checkbox, Input, InputNumber, Modal, Select, Table } from "antd";
import {
  AltArrowRightIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClipboardListIcon,
  ClockCircleIcon,
  CopyIcon,
  LayersMinimalisticIcon,
  ListCheckMinimalisticIcon,
  MagnifierIcon,
  WalletMoneyIcon,
} from "@solar-icons/react/linear";
import {
  PHASES,
  avancement,
  budgetPrevu,
  consommePct,
  dateDuJour,
  depenseReelle,
  etatTacheDemo,
  feuCycle,
  formatFcfa,
  membre as trouverMembre,
  phaseCourante,
  phaseDeTache,
  planContreReel,
  prochaineTache,
  recetteReelle,
  retardJours,
  revenuPrevu,
  sitePath,
  type Activite,
  type Cycle,
  type Membre,
  type Phase,
  type Tache,
} from "@/lib/demo";
import { useDemo } from "@/components/app/DemoContext";
import { clonerCyclePourNouvelleCampagne } from "@/lib/entreprise/modeles";
import { ajouterModeleCycle, lireModelesCycles, magasinNavigateurSecurise } from "@/lib/entreprise/registre";
import { previsualiserModeleCycle, remapperCalendrierModele } from "@/moteurs/templates";
import { ajouterCycleLocal, definirTacheFaite, definirValeurChampJsonb } from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";
import { useModifierEtat } from "@/lib/local/hooks";
import { ChampsJsonbSection } from "./ChampsJsonbSection";
import { LigneTache, OrigineLigne } from "./Cycles";
import { FeuPastille, NiveauPastille } from "./Pastilles";
import { Bandeau, BarrePrevuReel, Carte } from "./Structure";
import { TacheDrawer } from "./TacheDrawer";

type VueCycle = "liste" | "kanban" | "calendrier" | "tableur" | "budget" | "bilan";
type FiltreStatut = "toutes" | "a_faire" | "retard" | "terminee";

interface CycleWorkspaceProps {
  cycle: Cycle;
  activite?: Activite;
  membre: Membre;
  renderSante?: React.ReactNode;
  renderBilan?: React.ReactNode;
}

export function CycleWorkspace({
  cycle: c,
  activite: act,
  membre,
  renderSante,
  renderBilan,
}: CycleWorkspaceProps) {
  const router = useRouter();
  const { etatLocal, optionsEntreprise, ecriture } = useDemo();
  const clos = c.statut === "cloture";
  const [vue, setVue] = useState<VueCycle>(() => {
    if (clos) return "bilan";
    return typeof window !== "undefined" && new URLSearchParams(window.location.search).get("onglet") === "budget" ? "budget" : "liste";
  });
  const [recherche, setRecherche] = useState("");
  const [filtreStatut, setFiltreStatut] = useState<FiltreStatut>("toutes");
  const [afficherTerminees, setAfficherTerminees] = useState(true);
  const [tacheOuverte, setTacheOuverte] = useState<Tache | null>(null);
  const [messageAction, setMessageAction] = useState<string | null>(null);
  const [modalModeleOuverte, setModalModeleOuverte] = useState(false);
  const [modeleChoisiId, setModeleChoisiId] = useState<string>("courant");
  const [nomNouveauCycle, setNomNouveauCycle] = useState<string>(`${c.nom} · Nouveau`);
  const [decalageJ0, setDecalageJ0] = useState<number>(0);
  const [impTaches, setImpTaches] = useState<boolean>(true);
  const [impFiches, setImpFiches] = useState<boolean>(true);
  const [impBudget, setImpBudget] = useState<boolean>(true);
  const [remettreAFaire, setRemettreAFaire] = useState<boolean>(true);
  const modifier = useModifierEtat();

  const modelesDisponibles = useMemo(() => {
    const persos = lireModelesCycles(magasinNavigateurSecurise());
    return [
      { id: "courant", nom: `Ce cycle (${c.nom})`, cycleModele: c },
      ...persos.map((m) => ({ id: m.id, nom: m.nom, cycleModele: m.cycleModele })),
    ];
  }, [c]);

  const modeleActifPourApercu =
    modelesDisponibles.find((m) => m.id === modeleChoisiId)?.cycleModele ?? c;
  const apercuModele = useMemo(
    () => previsualiserModeleCycle(modeleActifPourApercu),
    [modeleActifPourApercu],
  );

  /** Enregistre un nouveau cycle dans la base, puis ouvre-le (l'écran l'a relu avant d'y aller). */
  const enregistrerCycleBase = async (nouveau: Cycle, message: string) => {
    if (!ecriture) return;
    try {
      const id = await ecriture.creerCycle(nouveau);
      setMessageAction(message);
      router.push(`/gestion/cycles/${id}`);
    } catch (erreur) {
      setMessageAction(`Le cycle n'a pas pu être créé${erreur instanceof Error ? ` (${erreur.message})` : ""}.`);
    }
  };

  const appliquerModeleCycle = () => {
    const maintenant = new Date().toISOString();
    const nouveauId = nouvelId("cy");
    const nouveau = remapperCalendrierModele(
      modeleActifPourApercu,
      act?.id ?? c.activite_id,
      nouveauId,
      {
        nouveauNom: nomNouveauCycle.trim() || `${c.nom} · Modèle`,
        decalageJ0,
        importerTaches: impTaches,
        importerFiches: impFiches,
        importerBudget: impBudget,
        remettreToutAFaire: remettreAFaire,
        assigneParDefautId: membre.id,
      },
    );
    setModalModeleOuverte(false);
    if (ecriture) {
      void enregistrerCycleBase(nouveau, `Cycle « ${nouveau.nom} » créé depuis le modèle.`);
      return;
    }
    modifier((e) => ajouterCycleLocal(e, nouveau, maintenant));
    setMessageAction(`Cycle « ${nouveau.nom} » créé depuis le modèle.`);
    router.push(`/gestion/cycles/${nouveau.id}`);
  };

  const champsCycle = optionsEntreprise.modules.champsSurMesure
    ? optionsEntreprise.champs.filter((ch) => ch.portee === "cycle")
    : [];

  const taches = useMemo(() => [...(c.taches ?? [])].sort((a, b) => a.ordre - b.ordre), [c.taches]);
  const { faites, total } = avancement(c);
  const pctAvancement = total > 0 ? Math.round((faites / total) * 100) : 0;
  const pctBudget = consommePct(c);
  const prevu = budgetPrevu(c);
  const reel = depenseReelle(c);
  const caPrevu = revenuPrevu(c);
  const caReel = recetteReelle(c);
  const { feu, raison } = feuCycle(c);
  const prochaine = prochaineTache(c);
  const cheminSite = act ? sitePath(act.site_id) : [];

  const clonerCycle = () => {
    const maintenant = new Date().toISOString();
    const { cycle: clone, reportCorrections } = clonerCyclePourNouvelleCampagne(
      c,
      act,
      undefined,
      membre.id,
    );
    const message =
      reportCorrections.length > 0
        ? `Nouveau cycle « ${clone.nom} » créé avec ${reportCorrections.length} point(s) à corriger reporté(s).`
        : `Nouveau cycle « ${clone.nom} » créé.`;
    if (ecriture) {
      void enregistrerCycleBase(clone, message);
      return;
    }
    modifier((e) => ajouterCycleLocal(e, clone, maintenant));
    setMessageAction(message);
    router.push(`/gestion/cycles/${clone.id}`);
  };

  const sauverEnModele = () => {
    ajouterModeleCycle(magasinNavigateurSecurise(), {
      id: nouvelId("mod-cy"),
      nom: `${act?.nom ?? "Cycle"} · ${c.nom}`,
      activiteNom: act?.nom ?? "Activité",
      typeActivite: act?.type_activite ?? "vegetal",
      nbTaches: taches.length,
      budgetPrevuFcfa: prevu,
      creeLe: new Date().toISOString(),
      cycleModele: c,
    });
    setMessageAction(`Modèle « ${c.nom} » enregistré pour tes prochaines campagnes.`);
  };

  const basculerTache = (t: Tache) => {
    const devienFaite = t.etat !== "terminee";
    if (ecriture) {
      ecriture.basculerTache(t.id, devienFaite).catch((erreur: unknown) => {
        setMessageAction(`Ça n'a pas pu être enregistré${erreur instanceof Error ? ` (${erreur.message})` : ""}.`);
      });
      return;
    }
    modifier((e) =>
      definirTacheFaite(e, t.id, t.titre, devienFaite, etatTacheDemo(t.id), new Date().toISOString()),
    );
  };

  const tachesFiltrees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return taches.filter((t) => {
      if (!afficherTerminees && filtreStatut !== "terminee" && t.etat === "terminee") return false;
      if (filtreStatut === "a_faire" && t.etat === "terminee") return false;
      if (filtreStatut === "retard" && retardJours(t) === 0) return false;
      if (filtreStatut === "terminee" && t.etat !== "terminee") return false;
      if (q && !t.titre.toLowerCase().includes(q) && !phaseDeTache(t).toLowerCase().includes(q)) return false;
      return true;
    });
  }, [taches, afficherTerminees, filtreStatut, recherche]);

  const nbEnRetard = useMemo(() => taches.filter((t) => retardJours(t) > 0).length, [taches]);

  const parPhase = useMemo(() => {
    const groupes = new Map<Phase, Tache[]>();
    for (const p of PHASES) groupes.set(p, []);
    for (const t of tachesFiltrees) {
      const p = phaseDeTache(t);
      const liste = groupes.get(p) ?? [];
      liste.push(t);
      groupes.set(p, liste);
    }
    return PHASES.map((p) => ({ phase: p, taches: groupes.get(p) ?? [] })).filter((g) => g.taches.length > 0);
  }, [tachesFiltrees]);

  const parStatut = useMemo(
    () => [
      { cle: "a_faire", libelle: "À faire", taches: tachesFiltrees.filter((t) => t.etat === "a_faire"), teinte: "bg-sunken text-foreground" },
      { cle: "en_cours", libelle: "En cours", taches: tachesFiltrees.filter((t) => t.etat === "en_cours"), teinte: "bg-selected text-t-brand" },
      { cle: "terminee", libelle: "Terminée", taches: tachesFiltrees.filter((t) => t.etat === "terminee"), teinte: "bg-[var(--cul-feu-vert-bg)] text-[var(--cul-feu-vert-fg)]" },
    ],
    [tachesFiltrees],
  );

  const colonnesCalendrier = useMemo(() => {
    const enRetard = tachesFiltrees.filter((t) => retardJours(t) > 0);
    const cetteSemaine = tachesFiltrees.filter((t) => retardJours(t) === 0 && !t.recurrence && t.debut_jour <= 7);
    const plusTard = tachesFiltrees.filter((t) => retardJours(t) === 0 && !t.recurrence && t.debut_jour > 7);
    const recurrentes = tachesFiltrees.filter((t) => Boolean(t.recurrence));
    return { enRetard, cetteSemaine, plusTard, recurrentes };
  }, [tachesFiltrees]);

  const lignesBudget = useMemo(() => planContreReel(c), [c]);
  const ecartTotal = reel - prevu;

  const onglets: { cle: VueCycle; libelle: string; icone: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }> }[] = clos
    ? [
        { cle: "bilan", libelle: "Bilan", icone: CheckCircleIcon },
        { cle: "liste", libelle: "Tâches par phases", icone: ListCheckMinimalisticIcon },
        { cle: "budget", libelle: "Plan contre réel", icone: WalletMoneyIcon },
      ]
    : [
        { cle: "liste", libelle: "Par phases", icone: ListCheckMinimalisticIcon },
        { cle: "kanban", libelle: "Tableau Kanban", icone: LayersMinimalisticIcon },
        { cle: "calendrier", libelle: "Calendrier", icone: CalendarIcon },
        { cle: "tableur", libelle: "Tableur", icone: ClipboardListIcon },
        { cle: "budget", libelle: "Plan contre réel", icone: WalletMoneyIcon },
      ];

  const vueEstTaches = vue !== "budget" && vue !== "bilan";

  return (
    <div className="flex flex-col gap-5">
      {/* En-tête façon ClickUp : Fil d'Ariane hiérarchique + Titre + Pastilles + Action */}
      <header className="flex flex-col gap-3 pb-4 border-b border-border">
        <nav aria-label="Fil d'Ariane du cycle" className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted">
          <Link href="/gestion" className="cul-focus text-muted hover:text-foreground no-underline font-medium">
            Gestion
          </Link>
          {cheminSite.slice(-1)[0] && (
            <>
              <span aria-hidden="true">/</span>
              <span>{cheminSite.slice(-1)[0]}</span>
            </>
          )}
          {act && (
            <>
              <span aria-hidden="true">/</span>
              <span className="font-medium text-foreground/80">{act.nom}</span>
            </>
          )}
          <span aria-hidden="true">/</span>
          <span className="font-semibold text-foreground">{c.nom}</span>
        </nav>

        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="m-0 font-title text-[24px] leading-8 font-bold tracking-[-0.02em] text-foreground">
                {c.nom}
              </h1>
              <FeuPastille feu={clos ? "vert" : feu} libelle={clos ? "Terminé" : undefined} />
              {act && <NiveauPastille niveau={act.niveau_accompagnement} />}
            </div>
            <p className="m-0 text-[15px] leading-6 text-muted">
              {clos
                ? `Cycle clôturé · ${faites} tâche${faites > 1 ? "s" : ""} achevée${faites > 1 ? "s" : ""} sur ${total}.`
                : `Phase en cours : ${phaseCourante(c)} · ${raison}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/gestion/journal"
              className="cul-focus min-h-(--cible-tactile) px-3.5 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[13px] font-semibold text-foreground no-underline inline-flex items-center gap-1.5 hover:bg-sunken"
            >
              Noter une opération
            </Link>
            {membre.role !== "ouvrier" && (
              <>
                <button
                  type="button"
                  onClick={clonerCycle}
                  title="Créer le cycle suivant en reprenant tâches et budget"
                  className="cul-focus min-h-(--cible-tactile) px-3 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[12.5px] font-semibold text-foreground inline-flex items-center gap-1.5 hover:bg-sunken cursor-pointer"
                >
                  <CopyIcon className="w-4 h-4 text-t-brand" aria-hidden="true" />
                  Nouvelle campagne
                </button>
                <button
                  type="button"
                  onClick={sauverEnModele}
                  title="Enregistrer ce cycle comme modèle réutilisable"
                  className="cul-focus min-h-(--cible-tactile) px-3 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[12.5px] font-medium text-muted hover:text-foreground inline-flex items-center gap-1.5 hover:bg-sunken cursor-pointer"
                >
                  Sauver modèle
                </button>
                <button
                  type="button"
                  onClick={() => setModalModeleOuverte(true)}
                  title="Appliquer un modèle avec aperçu et remappage des dates"
                  className="cul-focus min-h-(--cible-tactile) px-3 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[12.5px] font-medium text-muted hover:text-foreground inline-flex items-center gap-1.5 hover:bg-sunken cursor-pointer"
                >
                  Appliquer un modèle
                </button>
              </>
            )}
            {!clos && membre.finances !== "aucun" && (
              <Link
                href={`/gestion/cycles/${c.id}/budget`}
                className="cul-focus min-h-(--cible-tactile) px-3.5 rounded-[var(--ork-use-radius-control)] bg-primary hover:bg-[var(--ork-use-background-brand-bold-hover)] text-on-primary text-[13px] font-semibold no-underline inline-flex items-center gap-1.5"
              >
                Budget détaillé
              </Link>
            )}
          </div>
        </div>
        {messageAction && <Bandeau ton="info">{messageAction}</Bandeau>}
        {champsCycle.length > 0 && (
          <div className="pt-2">
            <ChampsJsonbSection
              champs={champsCycle}
              valeurs={etatLocal.donneesJsonb?.[c.id] ?? {}}
              titre="Suivis sur mesure du cycle"
              onChange={(champId, valeur) =>
                modifier((e) => definirValeurChampJsonb(e, c.id, champId, valeur))
              }
            />
          </div>
        )}
      </header>

      {/* Ruban Bento 4 indicateurs compacts (remplace le mur vertical au-dessus de la feuille de route) */}
      <section aria-label="Résumé du cycle" className="grid gap-3 grid-cols-1 @lg:grid-cols-2 @4xl:grid-cols-4">
        <Carte className="flex flex-col justify-between gap-2 min-h-[106px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Avancement</span>
            <span className="font-mono-numbers tabular-nums text-[12px] font-semibold text-foreground whitespace-nowrap shrink-0">{pctAvancement}&nbsp;%</span>
          </div>
          <p className="m-0 font-mono-numbers tabular-nums text-[22px] leading-7 font-bold text-foreground">
            {faites} / {total} <span className="text-[13px] font-normal text-muted">tâches</span>
          </p>
          <BarrePrevuReel pct={pctAvancement} libelle="Avancement des tâches" teinte={nbEnRetard > 0 ? "orange" : "vert"} />
        </Carte>

        <Carte className="flex flex-col justify-between gap-2 min-h-[106px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Dépensé vs prévu</span>
            <span className="font-mono-numbers tabular-nums text-[12px] font-semibold text-muted whitespace-nowrap shrink-0">{Math.round(pctBudget)}&nbsp;%</span>
          </div>
          <p className="m-0 font-mono-numbers tabular-nums text-[18px] @md:text-[20px] leading-7 font-bold text-foreground break-words">
            {formatFcfa(reel)}
          </p>
          <div className="flex items-center justify-between gap-2 text-[12px] text-muted">
            <span className="font-mono-numbers tabular-nums">sur {formatFcfa(prevu)}</span>
            {!clos && (
              <button
                type="button"
                onClick={() => setVue("budget")}
                className="cul-focus shrink-0 bg-transparent border-0 p-0 text-[12px] font-semibold text-t-brand cursor-pointer"
              >
                Détail →
              </button>
            )}
          </div>
        </Carte>

        <Carte className="flex flex-col justify-between gap-2 min-h-[106px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Prochaine action</span>
            {nbEnRetard > 0 && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--cul-feu-rouge-bg)] text-[var(--cul-feu-rouge-fg)] whitespace-nowrap shrink-0">
                {nbEnRetard} retard
              </span>
            )}
          </div>
          {prochaine ? (
            <>
              <button
                type="button"
                onClick={() => setTacheOuverte(prochaine)}
                className="cul-focus text-left bg-transparent border-0 p-0 text-[14px] leading-5 font-bold text-foreground hover:text-t-brand cursor-pointer line-clamp-2"
              >
                {prochaine.titre}
              </button>
              <span className="text-[12px] text-muted">
                {trouverMembre(prochaine.assigne_a)?.nom.split(" ")[0] ?? prochaine.assigne_a} · Cliquer pour ouvrir
              </span>
            </>
          ) : (
            <p className="m-0 text-[14px] font-semibold text-[var(--cul-feu-vert-fg)]">Toutes les tâches sont faites</p>
          )}
        </Carte>

        <Carte className="flex flex-col justify-between gap-2 min-h-[106px]">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Recettes / Prévu</span>
          </div>
          <p className="m-0 font-mono-numbers tabular-nums text-[18px] @md:text-[20px] leading-7 font-bold text-foreground break-words">
            {formatFcfa(caReel)}
          </p>
          <p className="m-0 text-[12px] text-muted font-mono-numbers tabular-nums break-words">
            Objectif : {formatFcfa(caPrevu)}
          </p>
        </Carte>
      </section>

      {c.estimation_non_validee && (
        <Bandeau ton="info">
          Activité libre : les repères budgétaires sont des estimations tant qu&apos;un conseiller ne les a pas validés.
        </Bandeau>
      )}

      {/* Santé métier dépliable à la demande pour préserver le contenu prioritaire */}
      {!clos && renderSante && (
        <details className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface group">
          <summary className="cul-focus flex items-center justify-between gap-3 px-4 py-3 cursor-pointer list-none font-semibold text-[14px] text-foreground hover:bg-sunken/40 [&::-webkit-details-marker]:hidden">
            <span className="inline-flex items-center gap-2">
              <AltArrowRightIcon className="w-4 h-4 text-muted transition-transform group-open:rotate-90" aria-hidden="true" />
              Indicateurs détaillés de l&apos;activité
            </span>
            <span className="text-[12px] font-normal text-muted">Déplier la fiche santé complète</span>
          </summary>
          <div className="px-4 pb-4 pt-1 border-t border-border">
            {renderSante}
          </div>
        </details>
      )}

      {/* Barre de vues persistante façon ClickUp + Barre d'outils */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-0.5">
          <div role="tablist" aria-label="Vues du cycle" className="flex items-center gap-1 overflow-x-auto no-scrollbar max-w-full">
            {onglets.map((o) => {
              const Icone = o.icone;
              const actif = vue === o.cle;
              return (
                <button
                  key={o.cle}
                  type="button"
                  role="tab"
                  aria-selected={actif}
                  onClick={() => setVue(o.cle)}
                  className={`cul-focus relative shrink-0 min-h-(--cible-tactile) px-3 rounded-t-[var(--ork-use-radius-control)] border-0 inline-flex items-center gap-1.5 text-[13px] whitespace-nowrap cursor-pointer transition-colors ${
                    actif
                      ? "bg-selected/50 text-t-brand font-semibold after:content-[''] after:absolute after:inset-x-2 after:bottom-0 after:h-[2.5px] after:bg-primary"
                      : "bg-transparent text-muted font-medium hover:text-foreground hover:bg-sunken/60"
                  }`}
                >
                  <Icone className="w-4 h-4 shrink-0" aria-hidden />
                  <span>{o.libelle}</span>
                </button>
              );
            })}
          </div>
        </div>

        {vueEstTaches && (
          <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-[var(--ork-use-radius-control)] border border-border bg-surface px-3 py-2">
            <div className="flex flex-wrap items-center gap-2 min-w-0 flex-1">
              <div className="w-full sm:w-[220px]">
                <Input
                  size="middle"
                  allowClear
                  value={recherche}
                  onChange={(e) => setRecherche(e.target.value)}
                  placeholder="Rechercher une tâche…"
                  prefix={<MagnifierIcon className="w-3.5 h-3.5 text-muted" aria-hidden="true" />}
                  aria-label="Rechercher une tâche dans ce cycle"
                />
              </div>
              <div className="flex flex-wrap items-center gap-1">
                {(
                  [
                    ["toutes", "Toutes"],
                    ["a_faire", "À faire"],
                    ["retard", `En retard (${nbEnRetard})`],
                    ["terminee", "Faites"],
                  ] as const
                ).map(([cle, libelle]) => (
                  <button
                    key={cle}
                    type="button"
                    aria-pressed={filtreStatut === cle}
                    onClick={() => setFiltreStatut(cle)}
                    className={`cul-focus min-h-8 px-2.5 rounded-[var(--ork-use-radius-control)] border text-[12px] font-semibold cursor-pointer transition-colors ${
                      filtreStatut === cle
                        ? "border-primary bg-selected text-t-brand"
                        : "border-border bg-transparent text-muted hover:text-foreground hover:bg-sunken"
                    }`}
                  >
                    {libelle}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center gap-3 shrink-0">
              {filtreStatut === "toutes" && (
                <label className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={afficherTerminees}
                    onChange={(e) => setAfficherTerminees(e.target.checked)}
                    className="accent-brand"
                  />
                  Afficher faites
                </label>
              )}
              <span className="text-[12px] font-mono-numbers tabular-nums text-muted">
                {tachesFiltrees.length} affichée{tachesFiltrees.length > 1 ? "s" : ""}
              </span>
            </div>
          </div>
        )}
      </div>

      {/* Corps selon la vue active */}
      {vue === "bilan" && renderBilan}

      {vue === "liste" && (
        <div className="flex flex-col gap-3">
          {parPhase.length > 0 ? (
            parPhase.map(({ phase, taches: liste }) => {
              const nbFaites = liste.filter((t) => t.etat === "terminee").length;
              const nbRet = liste.filter((t) => retardJours(t) > 0).length;
              return (
                <details key={phase} open className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface overflow-hidden group">
                  <summary className="cul-focus flex items-center justify-between gap-3 px-4 py-3 bg-sunken/40 border-b border-border cursor-pointer list-none hover:bg-sunken/70 [&::-webkit-details-marker]:hidden">
                    <div className="flex items-center gap-2 min-w-0">
                      <AltArrowRightIcon className="w-4 h-4 text-muted transition-transform group-open:rotate-90 shrink-0" aria-hidden="true" />
                      <span className="font-title font-bold text-[15px] text-foreground">{phase}</span>
                      <span className="font-mono-numbers tabular-nums text-[12px] font-semibold px-2 py-0.5 rounded-full bg-surface border border-border text-muted">
                        {nbFaites}/{liste.length}
                      </span>
                    </div>
                    {nbRet > 0 && (
                      <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-[var(--cul-feu-rouge-bg)] text-[var(--cul-feu-rouge-fg)]">
                        {nbRet} en retard
                      </span>
                    )}
                  </summary>
                  <ul className="m-0 p-0 list-none">
                    {liste.map((t) => (
                      <LigneTache
                        key={t.id}
                        tache={t}
                        responsable={trouverMembre(t.assigne_a)?.nom.split(" ")[0] ?? t.assigne_a}
                        onOuvrir={(tacheCliquee) => setTacheOuverte(tacheCliquee)}
                        onBasculer={basculerTache}
                      />
                    ))}
                  </ul>
                </details>
              );
            })
          ) : (
            <Carte className="text-center py-8">
              <p className="m-0 text-[14px] text-muted">Aucune tâche ne correspond à tes filtres.</p>
            </Carte>
          )}
        </div>
      )}

      {vue === "kanban" && (
        <div className="grid gap-4 grid-cols-1 @3xl:grid-cols-3 items-start">
          {parStatut.map((col) => (
            <section
              key={col.cle}
              aria-label={`Colonne ${col.libelle}`}
              className="rounded-[var(--ork-use-radius-card)] border border-border bg-sunken/35 p-3 flex flex-col gap-2.5 min-h-[220px]"
            >
              <div className="flex items-center justify-between gap-2 px-1 pb-1">
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[12px] font-bold ${col.teinte}`}>
                  {col.libelle}
                </span>
                <span className="font-mono-numbers tabular-nums text-[12px] font-semibold text-muted">
                  {col.taches.length}
                </span>
              </div>

              <div className="flex flex-col gap-2">
                {col.taches.length > 0 ? (
                  col.taches.map((t) => {
                    const r = retardJours(t);
                    const resp = trouverMembre(t.assigne_a)?.nom.split(" ")[0] ?? t.assigne_a;
                    return (
                      <div
                        key={t.id}
                        className="rounded-[var(--ork-use-radius-control)] border border-border bg-surface p-3 shadow-xs hover:border-primary transition-colors flex flex-col gap-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-muted">
                          <span className="font-semibold uppercase tracking-[0.03em] truncate">{phaseDeTache(t)}</span>
                          {r > 0 && (
                            <span className="inline-flex items-center gap-1 text-[var(--cul-feu-rouge-fg)] font-semibold shrink-0">
                              <ClockCircleIcon className="w-3 h-3" aria-hidden="true" /> +{r} j
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => setTacheOuverte(t)}
                          className={`cul-focus text-left bg-transparent border-0 p-0 cursor-pointer text-[14px] leading-5 font-semibold ${
                            t.etat === "terminee" ? "line-through text-muted" : "text-foreground hover:text-t-brand"
                          }`}
                        >
                          {t.titre}
                        </button>
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-border/60">
                          <span className="text-[12px] text-muted truncate">{resp}</span>
                          <button
                            type="button"
                            onClick={() => basculerTache(t)}
                            className="cul-focus text-[11px] font-semibold px-2 py-1 rounded bg-sunken hover:bg-selected text-foreground border-0 cursor-pointer"
                          >
                            {t.etat === "terminee" ? "Rouvrir" : "Fait ✓"}
                          </button>
                        </div>
                      </div>
                    );
                  })
                ) : (
                  <p className="m-0 py-6 text-center text-[13px] text-muted">Vide</p>
                )}
              </div>
            </section>
          ))}
        </div>
      )}

      {vue === "calendrier" && (
        <div className="grid gap-4 grid-cols-1 @4xl:grid-cols-12 items-start">
          <div className="@4xl:col-span-8 flex flex-col gap-3 min-w-0">
            {(
              [
                { titre: "Cette semaine (J0 à J+7)", items: colonnesCalendrier.cetteSemaine },
                { titre: "À venir plus tard", items: colonnesCalendrier.plusTard },
                { titre: "Tâches récurrentes", items: colonnesCalendrier.recurrentes },
              ] as const
            ).map((bloc) => (
              <Carte key={bloc.titre} className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2 pb-1 border-b border-border">
                  <h3 className="m-0 font-title text-[15px] font-bold text-foreground">{bloc.titre}</h3>
                  <span className="font-mono-numbers tabular-nums text-[12px] text-muted">{bloc.items.length}</span>
                </div>
                {bloc.items.length > 0 ? (
                  <ul className="m-0 p-0 list-none divide-y divide-border">
                    {bloc.items.map((t) => (
                      <li key={t.id} className="py-2.5 flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <button
                            type="button"
                            onClick={() => setTacheOuverte(t)}
                            className={`cul-focus text-left bg-transparent border-0 p-0 cursor-pointer text-[14px] font-semibold ${
                              t.etat === "terminee" ? "line-through text-muted" : "text-foreground hover:text-t-brand"
                            }`}
                          >
                            {t.titre}
                          </button>
                          <p className="m-0 text-[12px] text-muted">
                            {t.recurrence ? "Régulière" : dateDuJour(t.debut_jour)} · {t.duree_jours} j · {trouverMembre(t.assigne_a)?.nom.split(" ")[0] ?? t.assigne_a}
                          </p>
                        </div>
                        <span className="text-[12px] font-medium text-muted shrink-0">{phaseDeTache(t)}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 text-[13px] text-muted py-2">Aucune tâche sur cette plage.</p>
                )}
              </Carte>
            ))}
          </div>

          <Carte className="@4xl:col-span-4 flex flex-col gap-3 min-w-0">
            <div className="flex items-center justify-between gap-2 pb-1 border-b border-border">
              <h3 className="m-0 font-title text-[15px] font-bold text-[var(--cul-feu-rouge-fg)]">En retard</h3>
              <span className="font-mono-numbers tabular-nums text-[12px] font-bold text-[var(--cul-feu-rouge-fg)]">
                {colonnesCalendrier.enRetard.length}
              </span>
            </div>
            {colonnesCalendrier.enRetard.length > 0 ? (
              <ul className="m-0 p-0 list-none flex flex-col gap-2">
                {colonnesCalendrier.enRetard.map((t) => (
                  <li key={t.id} className="rounded-[var(--ork-use-radius-control)] border border-border bg-sunken/40 p-2.5 flex flex-col gap-1">
                    <button
                      type="button"
                      onClick={() => setTacheOuverte(t)}
                      className="cul-focus text-left bg-transparent border-0 p-0 cursor-pointer text-[13px] font-semibold text-foreground hover:text-t-brand"
                    >
                      {t.titre}
                    </button>
                    <div className="flex items-center justify-between text-[12px]">
                      <span className="text-[var(--cul-feu-rouge-fg)] font-semibold">+{retardJours(t)} j de retard</span>
                      <span className="text-muted">{trouverMembre(t.assigne_a)?.nom.split(" ")[0] ?? t.assigne_a}</span>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 text-[13px] text-muted">Aucun retard signalé.</p>
            )}
          </Carte>
        </div>
      )}

      {vue === "tableur" && (
        <Carte className="!p-0 overflow-hidden">
          <div tabIndex={0} role="region" aria-label="Tableau des tâches du cycle" className="overflow-x-auto">
            <Table<Tache>
              size="middle"
              pagination={false}
              rowKey="id"
              scroll={{ x: 720 }}
              dataSource={tachesFiltrees}
              columns={[
                {
                  title: "Tâche",
                  dataIndex: "titre",
                  render: (_: unknown, t) => (
                    <button
                      type="button"
                      onClick={() => setTacheOuverte(t)}
                      className={`cul-focus text-left bg-transparent border-0 p-0 cursor-pointer text-[14px] font-semibold ${
                        t.etat === "terminee" ? "line-through text-muted" : "text-foreground hover:text-t-brand"
                      }`}
                    >
                      {t.titre}
                    </button>
                  ),
                },
                {
                  title: "Phase",
                  render: (_: unknown, t) => <span className="text-[13px] text-muted">{phaseDeTache(t)}</span>,
                },
                {
                  title: "Responsable",
                  render: (_: unknown, t) => (
                    <span className="text-[13px] font-medium text-foreground">
                      {trouverMembre(t.assigne_a)?.nom.split(" ")[0] ?? t.assigne_a}
                    </span>
                  ),
                },
                {
                  title: "Échéance",
                  render: (_: unknown, t) => {
                    const r = retardJours(t);
                    if (r > 0) return <span className="text-[12px] font-semibold text-[var(--cul-feu-rouge-fg)]">+{r} j retard</span>;
                    if (t.recurrence) return <span className="text-[12px] text-muted">Régulière</span>;
                    return <span className="text-[12px] text-muted">{dateDuJour(t.debut_jour)}</span>;
                  },
                },
                {
                  title: "Statut",
                  render: (_: unknown, t) => (
                    <span
                      className={`text-[12px] font-semibold px-2 py-0.5 rounded-full ${
                        t.etat === "terminee"
                          ? "bg-[var(--cul-feu-vert-bg)] text-[var(--cul-feu-vert-fg)]"
                          : t.etat === "en_cours"
                            ? "bg-selected text-t-brand"
                            : "bg-sunken text-muted"
                      }`}
                    >
                      {t.etat === "terminee" ? "Terminée" : t.etat === "en_cours" ? "En cours" : "À faire"}
                    </span>
                  ),
                },
                {
                  title: "Action",
                  align: "right",
                  render: (_: unknown, t) => (
                    <button
                      type="button"
                      onClick={() => basculerTache(t)}
                      className="cul-focus min-h-8 px-2.5 rounded bg-sunken hover:bg-selected text-[12px] font-semibold text-foreground border-0 cursor-pointer"
                    >
                      {t.etat === "terminee" ? "Rouvrir" : "Marquer faite"}
                    </button>
                  ),
                },
              ]}
            />
          </div>
        </Carte>
      )}

      {vue === "budget" && (
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 font-title text-[18px] font-bold text-foreground">Plan contre réel des charges</h2>
            <Link
              href={`/gestion/cycles/${c.id}/budget`}
              className="cul-focus text-[13px] font-semibold text-t-brand no-underline"
            >
              Ouvrir la vue budget dédiée →
            </Link>
          </div>
          <Carte className="!p-0 overflow-hidden">
            <div tabIndex={0} role="region" aria-label="Budget prévu contre réel" className="overflow-x-auto">
              <Table
                size="middle"
                pagination={false}
                rowKey="cle"
                scroll={{ x: 640 }}
                dataSource={lignesBudget}
                columns={[
                  { title: "Poste", dataIndex: "libelle" },
                  {
                    title: "Prévu",
                    align: "right",
                    render: (_: unknown, l) => <span className="font-mono-numbers tabular-nums">{formatFcfa(l.prevu)}</span>,
                  },
                  {
                    title: "Réel",
                    align: "right",
                    render: (_: unknown, l) => <span className="font-mono-numbers tabular-nums font-semibold">{formatFcfa(l.reel)}</span>,
                  },
                  {
                    title: "Écart",
                    align: "right",
                    render: (_: unknown, l) => (
                      <span
                        className={`font-mono-numbers tabular-nums font-semibold ${
                          l.ecart > 0 ? "text-[var(--cul-feu-rouge-fg)]" : "text-[var(--cul-feu-vert-fg)]"
                        }`}
                      >
                        {l.ecart > 0 ? `+${formatFcfa(l.ecart)}` : formatFcfa(l.ecart)}
                      </span>
                    ),
                  },
                  {
                    title: "Origine",
                    render: (_: unknown, l) => <OrigineLigne origine={l.origine} />,
                  },
                ]}
                summary={() => (
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0}>
                      <strong>Total des charges</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={1} align="right">
                      <strong className="font-mono-numbers tabular-nums">{formatFcfa(prevu)}</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={2} align="right">
                      <strong className="font-mono-numbers tabular-nums">{formatFcfa(reel)}</strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={3} align="right">
                      <strong
                        className={`font-mono-numbers tabular-nums ${
                          ecartTotal > 0 ? "text-[var(--cul-feu-rouge-fg)]" : "text-[var(--cul-feu-vert-fg)]"
                        }`}
                      >
                        {ecartTotal > 0 ? `+${formatFcfa(ecartTotal)}` : formatFcfa(ecartTotal)}
                      </strong>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={4} />
                  </Table.Summary.Row>
                )}
              />
            </div>
          </Carte>
        </div>
      )}

      {/* Tiroir latéral de détail tâche façon ClickUp */}
      <TacheDrawer
        open={Boolean(tacheOuverte)}
        onClose={() => setTacheOuverte(null)}
        tache={tacheOuverte}
        cycle={c}
        activiteNom={act?.nom}
        tachesOrdre={tachesFiltrees}
        onSelectTache={setTacheOuverte}
        role={membre.role}
      />

      {/* Modale d'application de modèle façon ClickUp (aperçu + options + remappage J0) */}
      <Modal
        open={modalModeleOuverte}
        onCancel={() => setModalModeleOuverte(false)}
        onOk={appliquerModeleCycle}
        okText="Créer le cycle depuis ce modèle"
        cancelText="Annuler"
        title="Appliquer un modèle de cycle"
      >
        <div className="space-y-4 pt-2">
          <div>
            <label htmlFor="select-modele-cycle" className="block text-xs font-semibold text-muted mb-1">
              Modèle source
            </label>
            <Select
              id="select-modele-cycle"
              className="w-full"
              value={modeleChoisiId}
              onChange={setModeleChoisiId}
              options={modelesDisponibles.map((m) => ({ value: m.id, label: m.nom }))}
            />
          </div>

          <div className="rounded-[var(--ork-use-radius-control)] border border-border bg-sunken/70 p-3 space-y-1.5">
            <p className="m-0 text-xs font-bold uppercase tracking-[0.04em] text-t-brand">
              Ce modèle inclut
            </p>
            <p className="m-0 text-[13px] text-foreground">
              <strong>{apercuModele.nbTaches}</strong> tâches ·{" "}
              <strong>{apercuModele.nbFiches}</strong> fiches pratiques ·{" "}
              <strong>{apercuModele.nbLignesCharges}</strong> lignes de budget (
              {formatFcfa(apercuModele.budgetPrevuFcfa)}) · Durée{" "}
              <strong>{apercuModele.dureeTotaleJours} j</strong>
            </p>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="nom-nouveau-cycle" className="block text-xs font-semibold text-muted mb-1">
                Nom du nouveau cycle
              </label>
              <Input
                id="nom-nouveau-cycle"
                value={nomNouveauCycle}
                onChange={(e) => setNomNouveauCycle(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="decalage-j0" className="block text-xs font-semibold text-muted mb-1">
                Démarrage (décalage J0 en jours)
              </label>
              <InputNumber
                id="decalage-j0"
                className="w-full"
                value={decalageJ0}
                onChange={(v) => setDecalageJ0(typeof v === "number" ? v : 0)}
              />
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-1">
            <Checkbox checked={impTaches} onChange={(e) => setImpTaches(e.target.checked)}>
              Importer les tâches ({apercuModele.nbTaches})
            </Checkbox>
            <Checkbox checked={impFiches} onChange={(e) => setImpFiches(e.target.checked)} disabled={!impTaches}>
              Importer les fiches pratiques ({apercuModele.nbFiches})
            </Checkbox>
            <Checkbox checked={impBudget} onChange={(e) => setImpBudget(e.target.checked)}>
              Importer le budget prévisionnel ({apercuModele.nbLignesCharges} lignes)
            </Checkbox>
            <Checkbox checked={remettreAFaire} onChange={(e) => setRemettreAFaire(e.target.checked)}>
              Remettre toutes les tâches à « À faire »
            </Checkbox>
          </div>
        </div>
      </Modal>
    </div>
  );
}
