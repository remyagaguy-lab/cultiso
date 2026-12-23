"use client";

import React, { useState } from "react";
import Link from "next/link";
import { AltArrowRightIcon, CheckCircleIcon } from "@solar-icons/react/linear";
import { CheckCircleIcon as FaitIcon } from "@solar-icons/react/bold";
import { getLocalItem, setLocalItem } from "@/components/app/localStore";
import { activitesVisibles, cyclesActuels, entrepriseActive, type Activite, type Cycle, type Membre } from "@/lib/demo";
import { libelleTaille } from "@/lib/demo/taille";
import "./premiers-pas.css";

interface Pas {
  cle: string;
  titre: string;
  aide: string;
  href: string;
  fait: boolean;
}

export interface Demarrage {
  /** Rien n'a encore été écrit : ni tâche, ni dépense, ni budget. Aucun chiffre n'aurait de sens. */
  vierge: boolean;
  pas: Pas[];
}

/** Où en est l'entreprise, lu dans ses vraies données. */
export function demarrage(activites: Activite[], cycles: Cycle[], nbMembres: number, peutInviter: boolean): Demarrage {
  const ids = new Set(activites.map((a) => a.id));
  const siens = cycles.filter((c) => ids.has(c.activite_id));
  const taches = siens.some((c) => (c.taches?.length ?? 0) > 0);
  const saisies = siens.some((c) => (c.operations?.length ?? 0) > 0);
  const budget = siens.some((c) => (c.lignes_charges?.length ?? 0) > 0);
  const premier = siens.find((c) => c.statut === "en_cours");
  const pas: Pas[] = [
    { cle: "configuration", titre: "Décrire ton activité", aide: "", href: "/gestion/activites", fait: activites.length > 0 },
    { cle: "tache", titre: "Noter une première tâche", aide: "Semer, vacciner, livrer : Cultiso te la rappelle le bon jour.", href: "/gestion/taches?ajouter=1", fait: taches },
    { cle: "saisie", titre: "Noter une dépense ou une vente", aide: "Tu vois tout de suite où part ton argent.", href: "/gestion/journal?type=depense", fait: saisies },
    { cle: "budget", titre: "Prévoir ton budget", aide: "Ce que tu vas dépenser, et ce que tu espères vendre.", href: premier ? `/gestion/cycles/${premier.id}?onglet=budget` : "/projets/nouveau", fait: budget },
    ...(peutInviter ? [{ cle: "equipe", titre: "Inviter une personne", aide: "Un associé, un ouvrier, un comptable. Chacun voit seulement sa part.", href: "/gestion/equipe", fait: nbMembres > 1 }] : []),
  ];
  return { vierge: !taches && !saisies && !budget, pas };
}

export function PremiersPas({ membre, demarrage: d }: { membre: Membre; demarrage: Demarrage }) {
  const cle = `cultiso_premiers_pas_${entrepriseActive().entreprise.id}`;
  const [ferme, setFerme] = useState(() => getLocalItem(cle) === "ferme");
  const faits = d.pas.filter((p) => p.fait).length;
  // Une fois l'essentiel fait, ou quand la personne l'a rangé, l'accueil reprend toute la place.
  if (faits === d.pas.length || (ferme && !d.vierge)) return null;
  const prochain = d.pas.find((p) => !p.fait);
  const activites = activitesVisibles(membre);
  const cycles = cyclesActuels();

  return (
    <div className="pp" data-vierge={d.vierge || undefined}>
      <section className="pp-pas" aria-labelledby="pp-titre">
        <header>
          <h2 id="pp-titre">Premiers pas</h2>
          <span>
            {faits} sur {d.pas.length}
          </span>
          {!d.vierge && (
            <button
              type="button"
              onClick={() => {
                setLocalItem(cle, "ferme");
                setFerme(true);
              }}
            >
              Ranger
            </button>
          )}
        </header>
        <div className="pp-barre" role="progressbar" aria-label="Premiers pas" aria-valuemin={0} aria-valuemax={d.pas.length} aria-valuenow={faits}>
          <i style={{ transform: `scaleX(${faits / d.pas.length})` }} />
        </div>
        <ol>
          {(d.vierge ? d.pas : d.pas.filter((p) => p === prochain)).map((p) => (
            <li key={p.cle} data-fait={p.fait || undefined} data-prochain={p === prochain || undefined}>
              {p.fait ? (
                <span className="pp-ligne">
                  <FaitIcon aria-hidden="true" />
                  <b>
                    {p.titre}
                    <span className="sr-only"> : fait</span>
                  </b>
                </span>
              ) : (
                <Link href={p.href} className="pp-ligne cul-focus">
                  <CheckCircleIcon aria-hidden="true" />
                  <span>
                    <b>{p.titre}</b>
                    <small>{p.aide}</small>
                  </span>
                  <AltArrowRightIcon aria-hidden="true" />
                </Link>
              )}
            </li>
          ))}
        </ol>
      </section>
      {d.vierge && activites.length > 0 && (
        <section className="pp-activites" aria-labelledby="pp-activites">
          <header>
            <h2 id="pp-activites">Tes activités</h2>
            <Link href="/gestion/activites" className="cul-focus">
              Modifier
            </Link>
          </header>
          <ul>
            {activites.map((a) => {
              const c = cycles.find((x) => x.activite_id === a.id && x.statut === "en_cours");
              const taille = libelleTaille(a.taille);
              return (
                <li key={a.id}>
                  <Link href={c ? `/gestion/cycles/${c.id}` : "/gestion/activites"} className="cul-focus">
                    <b>{a.nom}</b>
                    <span>{taille || "Taille à préciser"}</span>
                    <AltArrowRightIcon aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
