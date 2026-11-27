// INTRANTS_ECART_ITINERAIRE : quantité attendue d'après la fiche technique du référentiel, seulement si un lien (ref.lien_modele_intrant)
// dit que le modèle de charge et l'intrant de la fiche sont dans une unité comparable. Aucun lien aujourd'hui (modèles de l'oignon en « forfait »).
// Fichier sans dépendance du service de plan : il est appelé par `genererPlan`.
import type { ClientBase } from "@/core/exploitation";
import type { LigneChargeBudget } from "@/moteurs/budget";
import { lireFichesTechniques, type FicheTechnique } from "@/referentiel/calendrier";
import { lireLiensIntrants, type LienIntrant } from "@/referentiel/controles";

export interface AtelierIntrants {
  atelierId: string;
  speculationCode: string;
  /** Taille de l'atelier dans l'unité d'échelle de la spéculation (hectares pour une culture). */
  taille: number;
}

const milieu = (min: number, max?: number) => (max === undefined ? min : (min + max) / 2);
const meme = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Pose `referenceItineraire` sur les lignes d'intrants qui ont un lien vers la fiche technique (lignes modifiées sur place) ; renvoie les phrases
 * sur ce qui a été fait ou refusé. Une fourchette de la fiche donne son milieu (dit dans la source) ; plusieurs apports datés du même intrant
 * (fumure de couverture) s'additionnent. Unité de la fiche ou du modèle différente du lien : la ligne n'est pas alimentée.
 */
export function appliquerReferenceItineraire(
  charges: LigneChargeBudget[],
  ateliers: AtelierIntrants[],
  liens: LienIntrant[],
  fiches: Record<string, FicheTechnique[]>,
): string[] {
  const notes: string[] = [];
  for (const c of charges) {
    if (c.typeCharge !== "intrants" || !c.modeleId || c.referenceItineraire) continue;
    const liensDuModele = liens.filter((l) => l.modeleChargeId === c.modeleId);
    if (liensDuModele.length === 0) continue;
    const atelier = ateliers.find((a) => a.atelierId === c.atelierId);
    if (!atelier) continue;
    let total = 0;
    let borneHaute = false;
    const sources: string[] = [];
    let complet = true;
    for (const l of liensDuModele) {
      const fiche = (fiches[atelier.speculationCode] ?? []).find((f) => f.variante === l.variante);
      const valeurs = fiche?.valeurs.filter((v) => v.code === l.codeFiche && v.intrant === l.intrant) ?? [];
      if (!fiche || valeurs.length === 0) {
        notes.push(`« ${c.libelle} » : le lien vers la fiche technique (${l.variante}, ${l.codeFiche}, ${l.intrant}) ne trouve aucune valeur : l'écart avec l'itinéraire n'est pas évalué.`);
        complet = false;
        break;
      }
      if (!meme(c.unite, l.uniteModele) || valeurs.some((v) => !meme(v.unite, l.uniteFiche))) {
        notes.push(`« ${c.libelle} » : l'unité du modèle (${c.unite}) ou de la fiche ne correspond pas au lien (${l.uniteModele}, ${l.uniteFiche}) : l'écart avec l'itinéraire n'est pas évalué.`);
        complet = false;
        break;
      }
      for (const v of valeurs) {
        total += milieu(v.min, v.max);
        borneHaute ||= v.max !== undefined;
      }
      sources.push(...(fiche?.sources ?? []));
    }
    if (!complet) continue;
    c.referenceItineraire = {
      quantite: total * atelier.taille,
      source: `ref.fiche_technique (${[...new Set(sources)].join(" ; ")})${borneHaute ? ", milieu de la fourchette de la source" : ""}`,
    };
    notes.push(`« ${c.libelle} » : quantité comparée à l'itinéraire du référentiel (${c.referenceItineraire.quantite} ${c.unite}).`);
  }
  return notes;
}


/**
 * Lit les liens et les fiches utiles (tolérant : table absente = rien) puis applique `appliquerReferenceItineraire`. Sans lien, aucune lecture de fiche.
 * Renvoie les phrases à ajouter aux notes de génération du plan.
 */
export async function lierIntrantsAuxItineraires(client: ClientBase, charges: LigneChargeBudget[], ateliers: AtelierIntrants[]): Promise<string[]> {
  const liens = await lireLiensIntrants(client);
  if (liens.length === 0) return [];
  const fiches: Record<string, FicheTechnique[]> = {};
  const notes: string[] = [];
  for (const code of [...new Set(ateliers.map((a) => a.speculationCode))]) {
    try {
      fiches[code] = await lireFichesTechniques(client, code);
    } catch (erreur) {
      notes.push(`Fiche technique de ${code} non lisible (${erreur instanceof Error ? erreur.message : String(erreur)}) : l'écart des intrants avec l'itinéraire n'est pas évalué.`);
    }
  }
  return [...notes, ...appliquerReferenceItineraire(charges, ateliers, liens, fiches)];
}
