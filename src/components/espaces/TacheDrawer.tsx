"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Button, Input } from "antd";
import {
  AltArrowLeftIcon,
  AltArrowRightIcon,
  ArrowRightUpIcon,
  CalendarIcon,
  CheckCircleIcon,
  ClockCircleIcon,
  CloseCircleIcon,
  DangerTriangleIcon,
  UserIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import {
  dateDuJour,
  etatTacheDemo,
  membre as trouverMembre,
  phaseDeTache,
  retardJours,
  type Cycle,
  type Tache,
} from "@/lib/demo";
import {
  evaluerAutomatismesTache,
  type EffetAutomatisation,
} from "@/lib/entreprise/options";
import {
  appliquerTacheFaiteAvecAutomatismes,
  definirNote,
  definirValeurChampJsonb,
} from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import { ChampsJsonbSection } from "./ChampsJsonbSection";
import { OutilTerrainTache } from "./OutilTerrainTache";
import { Bandeau } from "./Structure";

interface TacheDrawerProps {
  open: boolean;
  onClose: () => void;
  tache: Tache | null;
  cycle: Cycle | null;
  activiteNom?: string;
  tachesOrdre?: Tache[];
  onSelectTache?: (tache: Tache) => void;
  role?: string;
}

const ETAT_LIBELLE: Record<Tache["etat"], string> = {
  a_faire: "À faire",
  en_cours: "En cours",
  terminee: "Terminée",
};

function CorpsDrawer({
  tacheEffective,
  cycle,
  activiteNom,
  tachesOrdre,
  onSelectTache,
  onClose,
  role,
  noteEnregistree,
}: {
  tacheEffective: Tache;
  cycle: Cycle | null;
  activiteNom?: string;
  tachesOrdre: Tache[];
  onSelectTache?: (tache: Tache) => void;
  onClose: () => void;
  role?: string;
  noteEnregistree: string;
}) {
  const { etatLocal, optionsEntreprise, membreActif } = useDemo();
  const modifier = useModifierEtat();
  const [noteLocale, setNoteLocale] = useState(noteEnregistree);
  const [etatNote, setEtatNote] = useState<"idle" | "saved" | "err">("idle");
  const [erreurSauv, setErreurSauv] = useState<string | null>(null);
  const [effetsAuto, setEffetsAuto] = useState<EffetAutomatisation[]>([]);

  const champsTache = optionsEntreprise.modules.champsSurMesure
    ? optionsEntreprise.champs.filter((ch) => ch.portee === "tache")
    : [];

  const idx = tachesOrdre.findIndex((t) => t.id === tacheEffective.id);
  const prec = idx > 0 ? tachesOrdre[idx - 1] : null;
  const suiv = idx >= 0 && idx < tachesOrdre.length - 1 ? tachesOrdre[idx + 1] : null;

  const restreintExpert = role === "ouvrier" && Boolean(tacheEffective.fiche?.produit_et_dose_bloques);
  const estFaite = tacheEffective.etat === "terminee";
  const retard = retardJours(tacheEffective);
  const phase = phaseDeTache(tacheEffective);
  const resp = trouverMembre(tacheEffective.assigne_a);
  const initiales = resp?.nom
    .split(" ")
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();

  const basculerFaite = () => {
    setErreurSauv(null);
    const devientFaite = !estFaite;
    const maintenant = new Date().toISOString();
    const effets = devientFaite ? evaluerAutomatismesTache(optionsEntreprise, tacheEffective) : [];
    const ok = modifier((e) =>
      appliquerTacheFaiteAvecAutomatismes(e, {
        tache: tacheEffective,
        cycle,
        faite: devientFaite,
        etatDemo: etatTacheDemo(tacheEffective.id),
        membreId: membreActif.id,
        maintenant,
        effets,
        optionsCourantes: optionsEntreprise,
      }),
    );
    if (!ok) {
      setErreurSauv("Mémoire du navigateur saturée : impossible d'enregistrer.");
    } else {
      setEffetsAuto(effets);
    }
  };

  const sauverNote = () => {
    setErreurSauv(null);
    const ok = modifier((e) => definirNote(e, tacheEffective.id, noteLocale));
    setEtatNote(ok ? "saved" : "err");
  };

  return (
    <div className="flex flex-col h-full w-full bg-background text-foreground overflow-hidden">
      {/* Barre supérieure façon ClickUp */}
      <div className="flex items-center justify-between gap-2 px-4 md:px-6 py-3 border-b border-border bg-surface shrink-0">
        <div className="min-w-0 flex items-center gap-1.5 text-[12px] text-muted truncate">
          {activiteNom && <span className="truncate max-w-[120px] font-medium">{activiteNom}</span>}
          {activiteNom && cycle && <span aria-hidden="true">/</span>}
          {cycle && <span className="truncate max-w-[140px]">{cycle.nom}</span>}
          <span aria-hidden="true">/</span>
          <span className="truncate font-semibold text-foreground">{phase}</span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {onSelectTache && tachesOrdre.length > 1 && (
            <div className="inline-flex items-center rounded-[var(--ork-use-radius-control)] border border-border bg-sunken p-0.5 mr-1">
              <button
                type="button"
                disabled={!prec}
                onClick={() => prec && onSelectTache(prec)}
                aria-label="Tâche précédente"
                title="Tâche précédente"
                className="cul-focus w-8 h-8 inline-flex items-center justify-center rounded border-0 bg-transparent text-foreground disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed hover:bg-surface"
              >
                <AltArrowLeftIcon className="w-4 h-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                disabled={!suiv}
                onClick={() => suiv && onSelectTache(suiv)}
                aria-label="Tâche suivante"
                title="Tâche suivante"
                className="cul-focus w-8 h-8 inline-flex items-center justify-center rounded border-0 bg-transparent text-foreground disabled:opacity-35 cursor-pointer disabled:cursor-not-allowed hover:bg-surface"
              >
                <AltArrowRightIcon className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          )}

          <Link
            href={`/gestion/taches/${tacheEffective.id}`}
            onClick={onClose}
            className="cul-focus min-h-8 px-2.5 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[12px] font-semibold text-foreground no-underline inline-flex items-center gap-1 hover:bg-sunken"
          >
            <span className="hidden sm:inline">Pleine page</span>
            <ArrowRightUpIcon className="w-3.5 h-3.5" aria-hidden="true" />
          </Link>

          <button
            type="button"
            autoFocus
            onClick={onClose}
            aria-label="Fermer le panneau de tâche"
            className="cul-focus w-9 h-9 inline-flex items-center justify-center rounded-[var(--ork-use-radius-control)] border-0 bg-transparent text-muted hover:text-foreground hover:bg-sunken cursor-pointer"
          >
            <CloseCircleIcon className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Contenu défilant */}
      <div className="flex-1 overflow-y-auto px-4 md:px-6 py-5 flex flex-col gap-5">
        <div className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`cul-pastille ${
                estFaite
                  ? "cul-teinte-vert"
                  : retard > 0
                    ? "cul-teinte-rouge"
                    : tacheEffective.etat === "en_cours"
                      ? "cul-teinte-calcule"
                      : "bg-sunken text-muted border border-border"
              }`}
            >
              {estFaite ? "Terminée" : retard > 0 ? `En retard (${retard} j)` : ETAT_LIBELLE[tacheEffective.etat]}
            </span>
            {tacheEffective.criticite === "haute" && (
              <span className="cul-pastille cul-teinte-orange">Critique</span>
            )}
          </div>

          <h1
            id="drawer-tache-titre"
            className={`m-0 font-title text-[22px] leading-7 font-bold ${estFaite ? "line-through text-muted" : "text-foreground"}`}
          >
            {tacheEffective.titre}
          </h1>

          <div className="flex flex-wrap items-center gap-2">
            <Button
              type={estFaite ? "default" : "primary"}
              onClick={basculerFaite}
              icon={<CheckCircleIcon className="w-4 h-4" aria-hidden="true" />}
            >
              {estFaite ? "Rouvrir la tâche" : "Marquer comme faite"}
            </Button>
          </div>
          {erreurSauv && <Bandeau ton="orange">{erreurSauv}</Bandeau>}
          {effetsAuto.length > 0 && (
            <div className="rounded-[var(--ork-use-radius-control)] border border-[var(--ork-use-border-selected)] bg-selected/60 p-3 space-y-1.5" role="status">
              <div className="text-[11.5px] font-bold uppercase tracking-wider text-t-brand">
                Automatisme exécuté
              </div>
              {effetsAuto.map((eff) => (
                <div key={eff.regle.id} className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-foreground">
                  <span>{eff.resume}</span>
                  {eff.action === "proposer_journal" && (
                    <Link
                      href={`/gestion/journal?libelle=${encodeURIComponent(tacheEffective.titre)}`}
                      onClick={onClose}
                      className="text-[12.5px] font-bold text-t-brand no-underline hover:underline"
                    >
                      Ouvrir le Journal →
                    </Link>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Grille de métadonnées ClickUp (2 colonnes structurées) */}
        <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface p-4 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <UserIcon className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="m-0 text-[11px] uppercase tracking-[0.04em] font-semibold text-muted">Responsable</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                {initiales && (
                  <span className="w-5 h-5 rounded-full bg-selected text-t-brand text-[10px] font-bold inline-flex items-center justify-center shrink-0">
                    {initiales}
                  </span>
                )}
                <span className="text-[13px] font-semibold text-foreground truncate">
                  {resp?.nom ?? tacheEffective.assigne_a}
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <CalendarIcon className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="m-0 text-[11px] uppercase tracking-[0.04em] font-semibold text-muted">Planification</p>
              <p className="m-0 mt-0.5 text-[13px] font-semibold text-foreground truncate">
                {tacheEffective.recurrence
                  ? tacheEffective.recurrence === "quotidienne"
                    ? "Chaque jour"
                    : "Régulière"
                  : `${dateDuJour(tacheEffective.debut_jour)} · ${tacheEffective.duree_jours} j`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <ClockCircleIcon className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="m-0 text-[11px] uppercase tracking-[0.04em] font-semibold text-muted">Phase du cycle</p>
              <p className="m-0 mt-0.5 text-[13px] font-semibold text-foreground truncate">{phase}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 min-w-0">
            <DangerTriangleIcon className="w-4 h-4 text-muted shrink-0" aria-hidden="true" />
            <div className="min-w-0">
              <p className="m-0 text-[11px] uppercase tracking-[0.04em] font-semibold text-muted">Ordre &amp; suivi</p>
              <p className="m-0 mt-0.5 text-[13px] font-mono-numbers tabular-nums font-semibold text-foreground">
                Étape #{tacheEffective.ordre}
              </p>
            </div>
          </div>
        </div>

        {tacheEffective.fiche?.produit_et_dose_bloques && (
          <Bandeau ton="orange">
            <div className="flex-1 min-w-0 flex flex-col gap-1.5">
              <span>Produit et dose en attente de validation d&apos;un expert agricole.</span>
              <Link href="/experts/nouvelle" className="text-[13px] font-bold text-t-brand no-underline self-start hover:underline">
                Demander une validation expert →
              </Link>
            </div>
          </Bandeau>
        )}

        {/* Fiche d'exécution terrain */}
        {tacheEffective.fiche ? (
          <div className="flex flex-col gap-3">
            <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface p-4 flex flex-col gap-1">
              <h2 className="m-0 text-[13px] font-bold uppercase tracking-[0.04em] text-t-brand">Quoi faire</h2>
              <p className="m-0 text-[15px] leading-6 text-foreground">{tacheEffective.fiche.action}</p>
            </div>

            {!restreintExpert && (
              <>
                <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface p-4 flex flex-col gap-1">
                  <h2 className="m-0 text-[13px] font-bold uppercase tracking-[0.04em] text-muted">Pourquoi</h2>
                  <p className="m-0 text-[14px] leading-6 text-foreground">{tacheEffective.fiche.interet}</p>
                </div>

                <div className="grid gap-3 grid-cols-1 sm:grid-cols-2">
                  <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface p-4 flex flex-col gap-1">
                    <h2 className="m-0 text-[13px] font-bold uppercase tracking-[0.04em] text-[var(--cul-feu-rouge-fg)]">Erreurs à éviter</h2>
                    <p className="m-0 text-[14px] leading-6 text-foreground">{tacheEffective.fiche.erreurs}</p>
                  </div>

                  <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface p-4 flex flex-col gap-1">
                    <h2 className="m-0 text-[13px] font-bold uppercase tracking-[0.04em] text-[var(--cul-feu-vert-fg)]">Signe de réussite</h2>
                    <p className="m-0 text-[14px] leading-6 text-foreground">{tacheEffective.fiche.indicateur}</p>
                  </div>
                </div>

                {tacheEffective.fiche.materiel && (
                  <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-sunken/70 p-3.5 flex flex-col gap-1">
                    <h2 className="m-0 text-[12px] font-bold uppercase tracking-[0.04em] text-muted">Matériel nécessaire</h2>
                    <p className="m-0 text-[14px] leading-5 text-foreground">{tacheEffective.fiche.materiel}</p>
                  </div>
                )}
              </>
            )}
          </div>
        ) : (
          <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-sunken/60 p-4">
            <p className="m-0 text-[14px] text-muted">Aucune fiche détaillée supplémentaire pour cette tâche libre.</p>
          </div>
        )}

        {/* Outil terrain contextuel (uniquement si pertinent pour cette tâche) */}
        <OutilTerrainTache
          titre={tacheEffective.titre}
          categorie={tacheEffective.categorie}
          surfaceDefautHa={cycle?.taille?.unite === "ha" ? cycle.taille.valeur : 1}
        />

        {/* Notes terrain */}
        <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface p-4 flex flex-col gap-2.5">
          <label htmlFor="drawer-note-tache" className="text-[13px] font-bold uppercase tracking-[0.04em] text-muted">
            Ta note de terrain
          </label>
          <Input.TextArea
            id="drawer-note-tache"
            rows={3}
            value={noteLocale}
            onChange={(e) => {
              setNoteLocale(e.target.value);
              setEtatNote("idle");
            }}
            placeholder="Note une observation, la quantité réellement utilisée ou un point de suivi…"
          />
          <div className="flex items-center justify-between gap-2">
            <div className="text-[12px]" role="status">
              {etatNote === "saved" && <span className="text-[var(--cul-feu-vert-fg)] font-semibold">Note enregistrée localement.</span>}
              {etatNote === "err" && <span className="text-[var(--cul-feu-rouge-fg)] font-semibold">Impossible d&apos;enregistrer la note.</span>}
            </div>
            <Button size="middle" onClick={sauverNote}>
              Enregistrer la note
            </Button>
          </div>
        </div>

        {champsTache.length > 0 && (
          <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface p-4">
            <ChampsJsonbSection
              champs={champsTache}
              valeurs={etatLocal.donneesJsonb?.[tacheEffective.id] ?? {}}
              onChange={(champId, valeur) =>
                modifier((e) => definirValeurChampJsonb(e, tacheEffective.id, champId, valeur))
              }
            />
          </div>
        )}
      </div>
    </div>
  );
}

export function TacheDrawer({
  open,
  onClose,
  tache,
  cycle,
  activiteNom,
  tachesOrdre = [],
  onSelectTache,
  role,
}: TacheDrawerProps) {
  const { etatLocal } = useDemo();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const pressedOutsideRef = useRef(false);

  const tacheEffective = useMemo(() => {
    if (!tache) return null;
    const etatOverride = etatLocal.taches[tache.id];
    return etatOverride ? { ...tache, etat: etatOverride } : tache;
  }, [tache, etatLocal.taches]);

  const estOuvert = open && Boolean(tacheEffective);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (estOuvert) {
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [estOuvert]);

  const hors = (e: React.PointerEvent<HTMLDialogElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="drawer-tache-titre"
      {...({ closedby: "any" } as Record<string, string>)}
      onClose={() => onClose()}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onPointerDown={(e) => {
        pressedOutsideRef.current = hors(e);
      }}
      onPointerUp={(e) => {
        if (pressedOutsideRef.current && hors(e)) onClose();
        pressedOutsideRef.current = false;
      }}
      className="fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-dvh w-full md:w-[680px] max-w-none border-0 md:border-l border-border bg-surface p-0 text-foreground shadow-overlay open:flex open:flex-col"
    >
      {tacheEffective && (
        <CorpsDrawer
          key={tacheEffective.id}
          tacheEffective={tacheEffective}
          cycle={cycle}
          activiteNom={activiteNom}
          tachesOrdre={tachesOrdre}
          onSelectTache={onSelectTache}
          onClose={onClose}
          role={role}
          noteEnregistree={etatLocal.notes[tacheEffective.id] ?? tacheEffective.note ?? ""}
        />
      )}
    </dialog>
  );
}
