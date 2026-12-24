"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircleIcon, ClockCircleIcon, DocumentTextIcon } from "@solar-icons/react/linear";
import { SuitesExpert, SuiteDemande } from "@/components/espaces/types/SuitesExpert";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { entrepriseActive, activite, cycle as trouverCycle, jourRelatif, membre as trouverMembre, tacheParId } from "@/lib/demo";

const STATUT: Record<string, string> = {
  brouillon: "Brouillon",
  envoyee: "Envoyée",
  en_attente_conseiller: "En attente d'un conseiller",
  en_cours: "Un expert s'en occupe",
  repondue: "Répondue",
  acceptee: "Acceptée",
  cloturee: "Clôturée",
  refusee: "Refusée",
  annulee: "Annulée",
};

type FiltreDemande = "toutes" | "ouvertes" | "repondues";

/** Traduit « cycle cy-tomate-1 » en libellé + lien cliquable quand c'est résolvable. */
function resoudreDossier(x: string): { label: string; href?: string } {
  const [genre, ...reste] = x.split(" ");
  const id = reste.join(" ");
  if (genre === "cycle") {
    const c = trouverCycle(id);
    return {
      label: c ? `${activite(c.activite_id)?.nom ?? "Cycle"} : ${c.nom.charAt(0).toLowerCase() + c.nom.slice(1)}` : "Le cycle concerné",
      href: c ? `/gestion/cycles/${c.id}` : undefined,
    };
  }
  if (genre === "tâche") {
    const t = tacheParId(id);
    return {
      label: t?.tache.titre ?? "La tâche concernée",
      href: t ? `/gestion/taches/${t.tache.id}` : undefined,
    };
  }
  if (genre === "projet") {
    const p = entrepriseActive().plans.find((pl) => pl.id === id);
    return {
      label: p?.nom ?? "Le projet concerné",
      href: p ? `/projets/${p.id}` : undefined,
    };
  }
  return { label: x };
}

export default function PageExperts() {
  const [filtre, setFiltre] = useState<FiltreDemande>("toutes");

  // Lu dans le contexte pour se redessiner quand l'entreprise arrive de la base.
  const demandes = useDemo().entrepriseCourante.experts.demandes;
  const repondues = demandes.filter((d) => d.statut === "repondue");
  const ouvertes = demandes.filter((d) => d.statut !== "repondue");

  const affichees = useMemo(() => {
    if (filtre === "ouvertes") return ouvertes;
    if (filtre === "repondues") return repondues;
    return demandes;
  }, [filtre, demandes, ouvertes, repondues]);

  return (
    <SiDemo>
      {() => (
        <PageEspace large>
          <EnTeteEcran
            signature="Experts"
            titre="Mes demandes"
            etat={demandes.length === 0 ? "Aucune demande." : `${demandes.length} demande${demandes.length > 1 ? "s" : ""} · ${ouvertes.length} en cours`}
            action={{ libelle: "Demander un expert", href: "/cultisia/experts/nouvelle" }}
          />

          {demandes.length === 0 ? (
            <EtatVide
              pourquoi="Un expert valide tes fiches ou répond à un doute technique avec ton dossier joint."
              action={{ libelle: "Demander un expert", href: "/cultisia/experts/nouvelle" }}
            />
          ) : (
            <>
              {/* Ruban KPI Experts coloré */}
              <section aria-label="Résumé des demandes expert" className="grid gap-3 grid-cols-1 @lg:grid-cols-3">
                <Carte className="flex flex-col justify-between gap-1.5 min-h-[82px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">Total</span>
                    <DocumentTextIcon className="w-4 h-4 text-[var(--cul-blue-fg)] shrink-0" aria-hidden="true" />
                  </div>
                  <p className="m-0 tabular-nums font-bold text-[22px] leading-7 text-[var(--cul-ink-display)]">{demandes.length}</p>
                </Carte>

                <Carte className="flex flex-col justify-between gap-1.5 min-h-[82px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">En cours</span>
                    <ClockCircleIcon className="w-4 h-4 text-[var(--cul-amber-fg)] shrink-0" aria-hidden="true" />
                  </div>
                  <p className="m-0 tabular-nums font-bold text-[22px] leading-7 text-[var(--cul-ink-display)]">{ouvertes.length}</p>
                </Carte>

                <Carte className="flex flex-col justify-between gap-1.5 min-h-[82px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11.5px] font-semibold uppercase tracking-[0.04em] text-[var(--cul-ink-muted)]">Répondues</span>
                    <CheckCircleIcon className="w-4 h-4 text-[var(--cul-emerald-fg)] shrink-0" aria-hidden="true" />
                  </div>
                  <p className="m-0 tabular-nums font-bold text-[22px] leading-7 text-[var(--cul-ink-display)]">{repondues.length}</p>
                </Carte>
              </section>

              {/* Filtre pilules */}
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    ["toutes", `Toutes (${demandes.length})`],
                    ["ouvertes", `En cours (${ouvertes.length})`],
                    ["repondues", `Répondues (${repondues.length})`],
                  ] as const
                ).map(([cle, lib]) => (
                  <button
                    key={cle}
                    type="button"
                    aria-pressed={filtre === cle}
                    onClick={() => setFiltre(cle)}
                    className="cul-focus cul-pill-tab"
                  >
                    {lib}
                  </button>
                ))}
              </div>

              <SuitesExpert>
              <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 lg:grid-cols-2">
                {affichees.map((d) => {
                  const estRepondue = d.statut === "repondue";
                  return (
                    <Carte as="li" key={d.id} className="flex flex-col justify-between gap-2.5">
                      <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11.5px] text-[var(--cul-ink-muted)] truncate">
                            {jourRelatif(d.jour)} · {trouverMembre(d.ouverte_par)?.nom.split(" ")[0] ?? "toi"}
                          </span>
                          <span
                            className={`cul-badge-statut shrink-0 ${
                              estRepondue ? "cul-badge-statut--emerald" : "cul-badge-statut--amber"
                            }`}
                          >
                            {STATUT[d.statut] ?? d.statut}
                          </span>
                        </div>

                        <h2 className="m-0 font-title text-[15px] leading-5 font-semibold text-foreground line-clamp-2">{d.sujet}</h2>

                        {d.reponse && <p className="m-0 text-[13px] leading-5 text-foreground whitespace-pre-line">{d.reponse}</p>}
                        <SuiteDemande id={d.id} repondue={estRepondue} />

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
                          {d.lie_a && (
                            d.lie_a.startsWith("pr-") ? (
                              <Link href={`/projets/${d.lie_a}`} className="cul-focus text-t-brand font-medium no-underline truncate max-w-full">
                                {entrepriseActive().plans.find((p) => p.id === d.lie_a)?.nom ?? "Projet lié"}
                              </Link>
                            ) : (
                              <Link href={`/gestion/taches/${d.lie_a}`} className="cul-focus text-t-brand font-medium no-underline truncate max-w-full">
                                {tacheParId(d.lie_a)?.tache.titre ?? "Tâche liée"}
                              </Link>
                            )
                          )}
                          {d.lie_a && !d.lie_a.startsWith("pr-") && !estRepondue && tacheParId(d.lie_a) && (
                            <span className="font-semibold text-[var(--cul-amber-fg)] whitespace-nowrap">
                              Avant tâche : {jourRelatif(tacheParId(d.lie_a)?.tache.debut_jour ?? 0)}
                            </span>
                          )}
                        </div>
                      </div>

                      {d.dossier_joint.length > 0 && (
                        <div className="pt-2 border-t border-border/60 flex flex-wrap items-center gap-1.5 text-[11.5px]">
                          <span className="text-[var(--cul-ink-muted)] mr-0.5">Pièces :</span>
                          {d.dossier_joint.map((x) => {
                            const piece = resoudreDossier(x);
                            return piece.href ? (
                              <Link
                                key={x}
                                href={piece.href}
                                className="cul-focus inline-flex items-center px-2 py-0.5 rounded-[6px] bg-sunken hover:bg-selected text-[11.5px] font-medium text-foreground hover:text-t-brand no-underline transition-colors"
                              >
                                {piece.label}
                              </Link>
                            ) : (
                              <span
                                key={x}
                                className="inline-flex items-center px-2 py-0.5 rounded-[6px] bg-sunken text-[11.5px] text-[var(--cul-ink-muted)]"
                              >
                                {piece.label}
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </Carte>
                  );
                })}
              </ul>
              </SuitesExpert>
            </>
          )}
        </PageEspace>
      )}
    </SiDemo>
  );
}
