"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { CloseCircleIcon } from "@solar-icons/react/linear";
import { useAjouterTache } from "@/components/espaces/ecritureGestion";
import { isoDuJour, jourDeIso } from "@/domaines/taches/organiser";
import type { Activite, Cycle, Membre } from "@/lib/demo/types";

export interface LieuTache {
  cycle: Cycle;
  activite: Activite;
}

interface Props {
  lieux: LieuTache[];
  membres: Membre[];
  moi: string;
  /** Jour proposé (relatif à aujourd'hui). */
  jour?: number;
  activiteId?: string;
  onFini: () => void;
  onAjoutee: (titre: string) => void;
}

/** Une ligne pour écrire une tâche. Entrée l'enregistre et laisse la place à la suivante. */
export function FormulaireTache({ lieux, membres, moi, jour = 0, activiteId, onFini, onAjoutee }: Props) {
  const ajouter = useAjouterTache();
  const id = useId();
  const champ = useRef<HTMLInputElement>(null);
  const [titre, setTitre] = useState("");
  const [cycleId, setCycleId] = useState(() => (lieux.find((l) => l.activite.id === activiteId) ?? lieux[0])?.cycle.id ?? "");
  const [date, setDate] = useState(() => isoDuJour(jour));
  const [personne, setPersonne] = useState(moi);
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => champ.current?.focus(), []);

  const enregistrer = async (e: React.FormEvent) => {
    e.preventDefault();
    const propre = titre.trim();
    const lieu = lieux.find((l) => l.cycle.id === cycleId);
    const debut = jourDeIso(date);
    if (!propre) return setErreur("Écris ce qu'il y a à faire.");
    if (!lieu) return setErreur("Choisis l'activité concernée.");
    if (debut === null) return setErreur("Choisis une date.");
    setErreur("");
    setEnvoi(true);
    const probleme = await ajouter(lieu.cycle, { titre: propre.slice(0, 200), debut_jour: debut, duree_jours: 1, assigne_a: personne });
    setEnvoi(false);
    if (probleme) return setErreur(probleme);
    setTitre("");
    onAjoutee(propre);
    champ.current?.focus();
  };

  return (
    <form className="tc-form" onSubmit={enregistrer} onKeyDown={(e) => e.key === "Escape" && onFini()}>
      <label className="tc-form-titre" htmlFor={`${id}-t`}>
        <span>Tâche</span>
        <input id={`${id}-t`} ref={champ} value={titre} maxLength={200} placeholder="Ex. Arroser la pépinière" autoComplete="off" onChange={(e) => setTitre(e.target.value)} />
      </label>
      <label>
        <span>Activité</span>
        <select value={cycleId} onChange={(e) => setCycleId(e.target.value)}>
          {lieux.map((l) => (
            <option key={l.cycle.id} value={l.cycle.id}>
              {l.activite.nom}
              {lieux.filter((x) => x.activite.id === l.activite.id).length > 1 ? `, ${l.cycle.nom}` : ""}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span>Date</span>
        <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
      </label>
      {membres.length > 1 && (
        <label>
          <span>Qui</span>
          <select value={personne} onChange={(e) => setPersonne(e.target.value)}>
            {membres.map((m) => (
              <option key={m.id} value={m.id}>
                {m.nom}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="tc-form-actions">
        <button type="submit" className="tc-btn tc-btn-plein" disabled={envoi}>
          {envoi ? "On enregistre" : "Ajouter"}
        </button>
        <button type="button" className="tc-btn" onClick={onFini}>
          Fermer
        </button>
      </div>
      <p className="tc-erreur" role="alert">
        {erreur}
      </p>
    </form>
  );
}

/** Le même formulaire dans une fenêtre, pour l'ouvrir depuis n'importe où. */
export function FenetreTache({ titre, children, onFermer }: { titre: string; children: React.ReactNode; onFermer: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog ref={ref} className="tc tc-fenetre" aria-labelledby={id} onClose={onFermer} {...({ closedby: "any" } as Record<string, string>)}>
      <header>
        <h2 id={id}>{titre}</h2>
        <button type="button" className="tc-icone" aria-label="Fermer" onClick={() => ref.current?.close()}>
          <CloseCircleIcon aria-hidden="true" />
        </button>
      </header>
      {children}
    </dialog>
  );
}
