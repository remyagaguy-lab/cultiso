"use client";

// Les écritures de Gestion vues des écrans : vers la base quand l'entreprise en vient, sur l'appareil sinon.
// Chaque fonction rend `null` quand c'est fait, ou la phrase à montrer à la personne quand ça n'a pas pu l'être.
import { useCallback } from "react";
import { useDemo } from "@/components/app/DemoContext";
import { nouvelId } from "@/lib/local/file-synchro";
import { appliquerTacheFaiteAvecAutomatismes, definirNote, enregistrerExecutionAutomatisation } from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import { etatTacheDemo, type Cycle, type Tache } from "@/lib/demo";
import type { EffetAutomatisation } from "@/lib/entreprise/options";

const PHRASE_APPAREIL = "Mémoire du navigateur saturée : impossible d'enregistrer.";

function phraseBase(erreur: unknown): string {
  const detail = erreur instanceof Error ? erreur.message : "";
  return `Ça n'a pas pu être enregistré${detail ? ` (${detail})` : ""}. Réessaie dans un instant.`;
}

/** Fait ou défait une tâche, et exécute les automatismes de l'entreprise (nouvelle tâche, note au journal). */
export function useBasculerTache() {
  const { ecriture, optionsEntreprise, membreActif } = useDemo();
  const modifier = useModifierEtat();
  return useCallback(
    async ({ tache, cycle, faite, effets }: { tache: Tache; cycle: Cycle | null; faite: boolean; effets: EffetAutomatisation[] }): Promise<string | null> => {
      const maintenant = new Date().toISOString();
      if (!ecriture) {
        const ok = modifier((e) =>
          appliquerTacheFaiteAvecAutomatismes(e, {
            tache,
            cycle,
            faite,
            etatDemo: etatTacheDemo(tache.id),
            membreId: membreActif.id,
            maintenant,
            effets,
            optionsCourantes: optionsEntreprise,
          }),
        );
        return ok ? null : PHRASE_APPAREIL;
      }
      try {
        await ecriture.basculerTache(tache.id, faite);
        for (const eff of effets) {
          if (eff.action === "creer_tache" && cycle) {
            await ecriture.ajouterTache(cycle.activite_id, cycle.id, {
              id: nouvelId("t-auto"),
              ordre: (cycle.taches?.length ?? 0) + 1,
              titre: eff.parametre?.trim() || `Suivi : ${tache.titre}`,
              categorie: tache.categorie,
              debut_jour: Math.max(0, tache.debut_jour + 1),
              duree_jours: 1,
              etat: "a_faire",
              assigne_a: tache.assigne_a,
            });
          } else if (eff.action === "note_cycle" && cycle) {
            await ecriture.ajouterOperation({
              activiteId: cycle.activite_id,
              cycleId: cycle.id,
              type: "observation",
              libelle: eff.parametre?.trim() || `Automatisme : « ${tache.titre} » terminée.`,
            });
          }
        }
      } catch (erreur) {
        return phraseBase(erreur);
      }
      // L'historique des automatismes reste un réglage de l'entreprise gardé sur l'appareil.
      for (const eff of effets) {
        modifier((e) =>
          enregistrerExecutionAutomatisation(e, { id: nouvelId("auto-exec"), regleId: eff.regle.id, regleNom: eff.regle.nom, resume: eff.resume, cibleId: tache.id, creeLe: maintenant }, optionsEntreprise),
        );
      }
      return null;
    },
    [ecriture, modifier, membreActif.id, optionsEntreprise],
  );
}

/** Garde la note d'une tâche. */
export function useNoterTache() {
  const { ecriture } = useDemo();
  const modifier = useModifierEtat();
  return useCallback(
    async (tacheId: string, note: string): Promise<string | null> => {
      if (!ecriture) return modifier((e) => definirNote(e, tacheId, note)) ? null : PHRASE_APPAREIL;
      try {
        await ecriture.noterTache(tacheId, note);
        return null;
      } catch (erreur) {
        return phraseBase(erreur);
      }
    },
    [ecriture, modifier],
  );
}
