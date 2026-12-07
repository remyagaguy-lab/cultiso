"use client";

import React, { useState } from "react";
import { useDemo } from "@/components/app/DemoContext";
import { evaluerAutomatismesTache, type EffetAutomatisation } from "@/lib/entreprise/options";
import { appliquerTacheFaiteAvecAutomatismes, definirNote, definirValeurChampJsonb } from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import Link from "next/link";
import { Button, Input } from "antd";
import { DangerTriangleIcon } from "@solar-icons/react/linear";
import { entrepriseActive, etatTacheDemo, jourRelatif, retardJours, membre as trouverMembre, type Cycle, type Tache } from "@/lib/demo";
import { ChampsJsonbSection } from "./ChampsJsonbSection";
import { Bandeau, Carte } from "./Structure";

const STATUT_CONTENU: Record<string, string> = {
  brouillon_ia: "Brouillon, pas encore validé par un expert",
  a_valider: "En cours de validation",
  validee: "Validée par un expert",
  a_valider_par_expert: "En attente de validation par un expert",
};

function Bloc({ titre, children }: { titre: string; children: React.ReactNode }) {
  return (
    <section className="space-y-1">
      <h3 className="m-0 text-[14px] leading-5 font-semibold text-muted">{titre}</h3>
      <p className="m-0 text-[16px] leading-6 text-foreground">{children}</p>
    </section>
  );
}

/** « Ce que ça change » : ce que coûte un retard, tiré du bilan du cycle précédent quand il en parle, sinon de la suite du calendrier. */
function CeQueCaChange({ tache, cycle }: { tache: Tache; cycle: Cycle }) {
  const hist = entrepriseActive().historique?.cycles_clos.find((x) => x.activite_id === cycle.activite_id);
  const mot = tache.titre.split(" ")[0].toLowerCase();
  const lecon = hist?.bilan.a_corriger?.find((l) => l.toLowerCase().includes(mot.slice(0, 6)));
  const suivante = (cycle.taches ?? []).filter((t) => t.etat !== "terminee" && t.id !== tache.id && !t.recurrence).sort((a, b) => a.debut_jour - b.debut_jour)[0];
  return (
    <section aria-labelledby="titre-ce-que-ca-change" className="rounded-[var(--ork-use-radius-card)] border border-border bg-sunken p-4 space-y-1">
      <h2 id="titre-ce-que-ca-change" className="m-0 font-title font-semibold text-foreground text-[16px] leading-6">
        Ce que ça change
      </h2>
      {hist && lecon ? (
        <p className="m-0 text-[15px] leading-6 text-foreground">
          {hist.bilan.constats?.[0] ? `${hist.nom} : ${hist.bilan.constats[0]} ` : ""}
          {lecon}
        </p>
      ) : (
        <p className="m-0 text-[15px] leading-6 text-foreground">Un retard sur une tâche importante peut peser sur la récolte ou la vente. Fais-la, ou décale ce qui en dépend.</p>
      )}
      {suivante && <p className="m-0 text-[14px] leading-5 text-muted">Ensuite : {suivante.titre}, {jourRelatif(suivante.debut_jour)}.</p>}
    </section>
  );
}

/**
 * Fiche d'une tâche, dans l'ordre fixe du DESIGN-FRONT.md §6.3.
 * Les fiches restreintes (produit et dose) n'affichent jamais de produit ni de dose.
 */
export function FicheTache({ tache, cycle, repliee = false }: { tache: Tache; cycle: Cycle; repliee?: boolean }) {
  const { etatLocal, optionsEntreprise, membreActif } = useDemo();
  const modifier = useModifierEtat();
  const [gardee, setGardee] = useState(true);
  const [effetsAuto, setEffetsAuto] = useState<EffetAutomatisation[]>([]);
  const faite = tache.etat === "terminee"; // `tache` porte déjà l'état de l'appareil
  const faiteDansLaDemo = etatTacheDemo(tache.id) === "terminee";
  const basculer = () => {
    const devientFaite = !faite;
    const maintenant = new Date().toISOString();
    const effets = devientFaite ? evaluerAutomatismesTache(optionsEntreprise, tache) : [];
    const ok = modifier((e) =>
      appliquerTacheFaiteAvecAutomatismes(e, {
        tache,
        cycle,
        faite: devientFaite,
        etatDemo: etatTacheDemo(tache.id),
        membreId: membreActif.id,
        maintenant,
        effets,
        optionsCourantes: optionsEntreprise,
      }),
    );
    setGardee(ok);
    setEffetsAuto(ok ? effets : []);
  };
  const champsTache = optionsEntreprise.modules.champsSurMesure
    ? optionsEntreprise.champs.filter((c) => c.portee === "tache")
    : [];
  const noteLocale = etatLocal.notes[tache.id] ?? tache.note ?? "";
  const [ouverte, setOuverte] = useState(!repliee);
  const retard = retardJours(tache);
  const fiche = tache.fiche;
  const responsable = trouverMembre(tache.assigne_a);

  return (
    <article className="space-y-5">
      <header className="space-y-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Link
              href={`/gestion/cycles/${cycle.id}`}
              className="text-[13px] font-semibold text-t-brand no-underline hover:underline"
            >
              {cycle.nom}
            </Link>
            <span
              className={`text-[11.5px] font-semibold px-2.5 py-0.5 rounded-full border ${
                faite
                  ? "bg-[var(--ork-use-background-brand-subtle)] border-[var(--ork-use-border-selected)] text-t-brand"
                  : retard > 0
                    ? "bg-sunken border-[var(--ork-use-border-action)] text-t-action"
                    : "bg-sunken border-border text-muted"
              }`}
            >
              {faite ? "Terminée" : retard > 0 ? `En retard (${retard} j)` : "À faire"}
            </span>
          </div>
          <h1 className="m-0 font-title font-bold text-foreground text-[22px] leading-7 sm:text-2xl sm:leading-8">
            {tache.titre}
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 p-3.5 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Responsable</div>
            <div className="text-[13px] font-semibold text-foreground mt-0.5 truncate">
              {responsable ? responsable.nom.split(" ")[0] : "Équipe"}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Planification</div>
            <div className="text-[13px] font-semibold text-foreground mt-0.5 truncate">
              {tache.recurrence === "quotidienne"
                ? "Chaque jour"
                : retard > 0
                  ? `Retard de ${retard} j`
                  : jourRelatif(tache.debut_jour)}
            </div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Cycle</div>
            <div className="text-[13px] font-semibold text-foreground mt-0.5 truncate">{cycle.nom}</div>
          </div>
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Fiche guide</div>
            <div className="text-[13px] font-semibold text-foreground mt-0.5 truncate">
              {fiche ? "Disponible" : "Libre"}
            </div>
          </div>
        </div>

        {retard > 0 && !faite && (
          <Bandeau ton="rouge">
            <DangerTriangleIcon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>Cette tâche devait être finie il y a {retard} jour{retard > 1 ? "s" : ""}. Fais-la dès que possible.</span>
          </Bandeau>
        )}
        {retard > 0 && !faite && <CeQueCaChange tache={tache} cycle={cycle} />}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <Button type="primary" onClick={basculer} aria-pressed={faite}>
            {faite ? "Faite, annuler" : "Marquer comme faite"}
          </Button>
          <Link href="/experts/nouvelle" className="no-underline">
            <Button>Demander un expert</Button>
          </Link>
        </div>
        {!gardee && (
          <p className="m-0 text-[14px] leading-5 text-[var(--cul-feu-orange-fg)]" role="status">
            Ce changement n&apos;a pas pu être gardé sur cet appareil (stockage plein ou bloqué).
          </p>
        )}
        {faite && !faiteDansLaDemo && (
          <p className="m-0 text-[14px] leading-5 text-muted" role="status">
            Si cette tâche a coûté de l&apos;argent, <Link href="/gestion/journal" className="text-t-brand font-semibold">note la dépense réelle dans le journal</Link>.
          </p>
        )}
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
                    href={`/gestion/journal?libelle=${encodeURIComponent(tache.titre)}`}
                    className="text-[12.5px] font-bold text-t-brand no-underline hover:underline"
                  >
                    Ouvrir le Journal →
                  </Link>
                )}
              </div>
            ))}
          </div>
        )}
      </header>

      {fiche ? (
        <Carte className="space-y-4">
          {fiche.produit_et_dose_bloques && (
            <Bandeau ton="orange">
              <DangerTriangleIcon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
              <span>
                Produit et dose : en attente de validation par un expert. Cultiso ne te propose rien d&apos;autre qu&apos;une fiche validée.{" "}
                <Link href="/experts/nouvelle" className="font-semibold text-inherit underline">Demander à un expert</Link>
              </span>
            </Bandeau>
          )}
          {!ouverte ? (
            <Button onClick={() => setOuverte(true)} size="large">Voir la fiche</Button>
          ) : (
            <>
              <Bloc titre="Quoi faire">{fiche.action}</Bloc>
              <Bloc titre="Pourquoi">{fiche.interet}</Bloc>
              <Bloc titre="Erreurs à éviter">{fiche.erreurs}</Bloc>
              <Bloc titre="Signe que c'est réussi">{fiche.indicateur}</Bloc>
              {fiche.materiel && <Bloc titre="Matériel">{fiche.materiel}</Bloc>}
            </>
          )}
          <p className="m-0 pt-2 border-t border-border text-[13px] leading-5 text-muted">
            Origine de la fiche : référentiel Cultiso. {STATUT_CONTENU[fiche.statut_contenu] ?? fiche.statut_contenu}.
          </p>
        </Carte>
      ) : (
        <Carte>
          <p className="m-0 text-[16px] leading-6 text-foreground">
            Il n&apos;y a pas encore de fiche détaillée pour cette tâche. Demande à Cultisia comment la faire, ou à un expert.
          </p>
        </Carte>
      )}

      <Carte className="space-y-2">
        <label htmlFor="note-tache" className="block text-[14px] leading-5 font-semibold text-muted">Ta note</label>
        <Input.TextArea
          id="note-tache"
          key={noteLocale}
          rows={3}
          defaultValue={noteLocale}
          onBlur={(ev) => {
            if (ev.target.value !== noteLocale) modifier((e) => definirNote(e, tache.id, ev.target.value));
          }}
          placeholder="Ce que tu as vu, ce qui a changé…" aria-describedby="note-aide" />
        <p id="note-aide" className="m-0 text-[13px] leading-5 text-muted">
          Ta note reste sur ton appareil, même sans réseau, et part avec le reste au retour du réseau.
        </p>
      </Carte>

      {champsTache.length > 0 && (
        <Carte>
          <ChampsJsonbSection
            champs={champsTache}
            valeurs={etatLocal.donneesJsonb?.[tache.id] ?? {}}
            onChange={(champId, valeur) => modifier((e) => definirValeurChampJsonb(e, tache.id, champId, valeur))}
          />
        </Carte>
      )}
    </article>
  );
}
