"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button, Input } from "antd";
import { DangerTriangleIcon } from "@solar-icons/react/linear";
import { jourRelatif, retardJours, membre as trouverMembre, type Cycle, type Tache } from "@/lib/demo";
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

/**
 * Fiche d'une tâche, dans l'ordre fixe du DESIGN-FRONT.md §6.3.
 * Les fiches restreintes (produit et dose) n'affichent jamais de produit ni de dose.
 */
export function FicheTache({ tache, cycle, repliee = false }: { tache: Tache; cycle: Cycle; repliee?: boolean }) {
  const [faite, setFaite] = useState(tache.etat === "terminee");
  const [ouverte, setOuverte] = useState(!repliee);
  const retard = retardJours(tache);
  const fiche = tache.fiche;
  const responsable = trouverMembre(tache.assigne_a);

  return (
    <article className="space-y-5">
      <header className="space-y-2">
        <p className="m-0 text-[14px] leading-5 text-muted">{cycle.nom}</p>
        <h1 className="m-0 font-title font-bold text-foreground text-[22px] leading-7 sm:text-2xl sm:leading-8">{tache.titre}</h1>
        <p className="m-0 text-[15px] leading-6 text-muted">
          {responsable ? `${responsable.nom.split(" ")[0]} · ` : ""}
          {tache.recurrence === "quotidienne"
            ? "chaque jour"
            : retard > 0
              ? `en retard de ${retard} jour${retard > 1 ? "s" : ""}`
              : `commence ${jourRelatif(tache.debut_jour)}`}
        </p>
        {retard > 0 && !faite && (
          <Bandeau ton="rouge">
            <DangerTriangleIcon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span>Cette tâche devait être finie il y a {retard} jour{retard > 1 ? "s" : ""}. Fais-la dès que possible.</span>
          </Bandeau>
        )}
        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="primary" size="large" onClick={() => setFaite((v) => !v)} aria-pressed={faite}>
            {faite ? "Faite, annuler" : "Marquer comme faite"}
          </Button>
        </div>
        {faite && tache.etat !== "terminee" && (
          <p className="m-0 text-[14px] leading-5 text-muted" role="status">
            Si cette tâche a coûté de l&apos;argent, <Link href="/gestion/journal" className="text-t-brand font-semibold">note la dépense réelle dans le journal</Link>.
          </p>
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
        <Input.TextArea id="note-tache" rows={3} defaultValue={tache.note ?? ""} placeholder="Ce que tu as vu, ce qui a changé…" aria-describedby="note-aide" />
        <p id="note-aide" className="m-0 text-[13px] leading-5 text-muted">
          Ta note reste sur ton appareil dans cette démo.
        </p>
      </Carte>
    </article>
  );
}
