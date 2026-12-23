"use client";

import React from "react";
import { aUnAcces } from "@/lib/demo/equipe";
import { usePathname, useRouter } from "next/navigation";
import { activite, activitesVisibles, cyclesEnCours, type Cycle, type Membre } from "@/lib/demo";
import { useDemo } from "./DemoContext";

/** Les cycles en cours des activités que le membre voit, avec le nom de l'activité. Fonction pure, testable. */
export function cyclesDuSelecteur(membre: Membre): { id: string; libelle: string }[] {
  const ids = new Set(activitesVisibles(membre).map((a) => a.id));
  return cyclesEnCours()
    .filter((c: Cycle) => ids.has(c.activite_id))
    .map((c) => ({ id: c.id, libelle: `${activite(c.activite_id)?.nom ?? "Activité"} : ${c.nom}` }));
}

/** Cycle affiché par la route, ou chaîne vide. */
export function cycleDeRoute(chemin: string | null | undefined): string {
  const m = /^\/gestion\/cycles\/([^/]+)/.exec(chemin ?? "");
  return m ? decodeURIComponent(m[1]) : "";
}

/**
 * Sélecteur de cycle en haut de l'écran, sur téléphone seulement : l'arbre Site > Activité > Cycle est dans le menu latéral,
 * qui n'est pas affiché sur petit écran. Élément natif : liste du système, grande cible tactile, lecteur d'écran.
 */
export function SelecteurCycle() {
  const { estDemo, membreActif, etatLocal } = useDemo();
  const chemin = usePathname();
  const router = useRouter();
  if (!estDemo) return null;
  // Pas d'accès (pause, invitation en attente, poste non activé) : aucun cycle à proposer.
  if (membreActif.role !== "conseiller" && !aUnAcces(membreActif.id, etatLocal.equipe ?? undefined)) return null;

  // etatLocal : les cycles lancés sur l'appareil apparaissent aussitôt.
  void etatLocal;
  const options = cyclesDuSelecteur(membreActif);
  if (options.length === 0) return null;
  const valeur = cycleDeRoute(chemin);
  const connu = options.some((o) => o.id === valeur);

  return (
    <div className="md:hidden bg-surface border-b border-border px-3 py-2">
      <label htmlFor="selecteur-cycle" className="block text-[12px] leading-4 font-semibold text-muted mb-1">
        Cycle en cours
      </label>
      <select
        id="selecteur-cycle"
        value={connu ? valeur : ""}
        onChange={(e) => router.push(e.target.value ? `/gestion/cycles/${e.target.value}` : "/gestion")}
        className="cul-focus w-full min-h-(--cible-tactile) px-3 rounded-[var(--ork-use-radius-control)] border border-border-strong bg-surface text-foreground text-[15px]"
      >
        <option value="">Tous les cycles</option>
        {options.map((o) => (
          <option key={o.id} value={o.id}>
            {o.libelle}
          </option>
        ))}
      </select>
    </div>
  );
}
