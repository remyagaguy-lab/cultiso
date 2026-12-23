/**
 * Accès aux données de Cultisia via Supabase, avec le jeton de l'utilisateur : les droits (RLS) de la base s'appliquent.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { ErreurExploitation, lireExploitation, type ClientBase } from "@/core/exploitation";
import { schema, type LigneEntreprise, type LigneOperation } from "@/core/schema-core";
import type { EntreeBudget } from "@/moteurs";
import { chargerEtat, type EtatEntretien } from "@/modules/cultiplan/entretien";
import { lireVariantesElevage, type VarianteElevage } from "@/referentiel/elevage";
import { deduireDuProfil, lireProfil, type ApportDuProfil, type ProfilPorteur } from "@/modules/cultiplan/profil";
import { preparerEntreeBudget } from "@/modules/cultiplan/service";
import { lireEntretien, lireReglesFinanceurs as lireReglesFinanceursRef, lireSpeculations, type Entretien, type RegleFinanceurRef } from "@/referentiel";
import type { AccesDonnees, AtelierSimule, Culture, ExtraitSavoir, LignePrix, ResumeExploitation, Sol, SpeculationRef, Zone } from "../donnees";
import type { Embeddeur } from "./embeddings";

/** 5 extraits au plus, coupés à ~1 200 caractères : reste sous la limite par minute de Groq gratuit (RAG-CULTISIA.md §6). */
const NOMBRE_EXTRAITS = 5;
const LONGUEUR_EXTRAIT = 1200;

interface LigneSavoir {
  doc_id: string;
  titre: string;
  annee: number | null;
  section: string | null;
  contexte: string;
  texte: string;
  score: number;
}

/** Contexte (situe le morceau) + texte sans l'en-tête « Titre > Section » répété, coupé proprement. */
function extrait(contexte: string, texte: string): string {
  const corps = texte.replace(/^[^\n]*>[^\n]*\n+/, "").trim();
  const coupe = corps.length > LONGUEUR_EXTRAIT ? `${corps.slice(0, LONGUEUR_EXTRAIT).replace(/\s+\S*$/, "")} […]` : corps;
  return `${contexte}\n${coupe}`;
}

/** Ligne renvoyée par `prix.chercher` (schéma `prix`, relevés validés). */
interface LignePrixBase {
  produit: string;
  prix: number | string;
  devise: string | null;
  unite: string | null;
  lieu: string | null;
  date_releve: string;
  source: string | null;
}

function nombreOuNull(valeur: unknown): number | null {
  if (valeur === null || valeur === undefined || valeur === "") return null;
  const n = Number(valeur);
  return Number.isFinite(n) ? n : null;
}

/** Échappe les caractères spéciaux d'un motif `ilike`. */
function motif(terme: string): string {
  return `%${terme.replace(/[%_\\]/g, (c) => `\\${c}`)}%`;
}

export class DonneesSupabase implements AccesDonnees {
  constructor(
    private readonly client: SupabaseClient,
    private readonly embeddeur: Embeddeur,
  ) {}

  private get clientType(): ClientBase {
    return this.client as unknown as ClientBase;
  }

  async listerSpeculations(): Promise<SpeculationRef[]> {
    return (await lireSpeculations(this.clientType)).map((s) => ({
      code: s.code,
      nom: s.nom,
      secteur: s.secteur,
      uniteEchelle: s.uniteEchelle,
      statut: s.statut,
    }));
  }

  async lireReglesFinanceurs(filtre: { organisme?: string; produit?: string } = {}): Promise<RegleFinanceurRef[]> {
    return lireReglesFinanceursRef(this.clientType, filtre);
  }

  async preparerBudget(entree: { ateliers: AtelierSimule[]; contexte: Record<string, string> }): Promise<EntreeBudget> {
    return preparerEntreeBudget(this.clientType, entree);
  }

  async lireAteliersEtContexte(exploitationId: string): Promise<{ ateliers: AtelierSimule[]; contexte: Record<string, string> } | null> {
    try {
      const e = await lireExploitation(this.clientType, exploitationId);
      return { ateliers: e.ateliers.map((a) => ({ id: a.id, speculationCode: a.speculationCode, taille: a.taille })), contexte: e.contexte };
    } catch (erreur) {
      if (erreur instanceof ErreurExploitation && erreur.code === "introuvable") return null;
      throw erreur;
    }
  }

  async lireProfil(exploitationId: string): Promise<ProfilPorteur | null> {
    try {
      await lireExploitation(this.clientType, exploitationId);
    } catch (erreur) {
      if (erreur instanceof ErreurExploitation && erreur.code === "introuvable") return null;
      throw erreur;
    }
    return lireProfil(this.clientType, exploitationId, { tolerant: true });
  }

  async lireVariantesElevage(speculationCode: string): Promise<VarianteElevage[]> {
    return lireVariantesElevage(this.clientType, speculationCode);
  }

  async lireProfilPorteur(exploitationId: string): Promise<ApportDuProfil | null> {
    // Base pas encore migrée : pas de profil, les outils retombent sur ce que dit l'utilisateur.
    return deduireDuProfil(await lireProfil(this.clientType, exploitationId, { tolerant: true }));
  }

  async lireConsultation(
    exploitationId: string,
    options: { secteurs?: string[]; reportees?: string[] } = {},
  ): Promise<{ entretien: Entretien; etat: EtatEntretien } | null> {
    try {
      const [entretien, etat] = await Promise.all([lireEntretien(this.clientType), chargerEtat(this.clientType, exploitationId, options)]);
      return { entretien, etat };
    } catch (erreur) {
      if (erreur instanceof ErreurExploitation && erreur.code === "introuvable") return null;
      throw erreur;
    }
  }

  async chercherPrix(terme: string): Promise<LignePrix[]> {
    const { data, error } = await schema(this.client, "prix").rpc("chercher", { p_terme: terme });
    if (error) throw error;
    return ((data ?? []) as LignePrixBase[]).map((l) => ({
      produit: l.produit,
      prix: Number(l.prix),
      // La base garde le code ISO (XOF) ; Cultisia et les utilisateurs parlent en FCFA.
      devise: !l.devise || l.devise === "XOF" ? "FCFA" : l.devise,
      unite: l.unite,
      lieu: l.lieu,
      date: l.date_releve,
      source: l.source,
    }));
  }

  async lireExploitation(id: string): Promise<ResumeExploitation | null> {
    const { data: e, error } = await schema(this.client, "org")
      .from("entreprises")
      .select("id, nom, statut, region, ville")
      .eq("id", id)
      .maybeSingle<LigneEntreprise>();
    if (error) throw error;
    if (!e) return null;

    const [plans, operations, sites, activites] = await Promise.all([
      schema(this.client, "plan").from("projets").select("titre, maj_le").eq("entreprise_id", id).order("maj_le", { ascending: false }).limit(5),
      schema(this.client, "ops")
        .from("operations")
        .select("date_operation, type_operation, libelle, montant, note")
        .eq("entreprise_id", id)
        .in("type_operation", ["depense", "recette"])
        .order("date_operation", { ascending: false })
        .limit(10)
        .returns<LigneOperation[]>(),
      schema(this.client, "exploitation").from("sites").select("surface_ha").eq("entreprise_id", id).eq("unite_production", true).limit(500),
      schema(this.client, "exploitation").from("activites").select("type_activite").eq("entreprise_id", id).limit(100),
    ]);
    if (plans.error) throw plans.error;
    if (operations.error) throw operations.error;
    if (sites.error) throw sites.error;
    if (activites.error) throw activites.error;

    // La surface est celle des unités de production (parcelles, serres, bâtiments) ; le domaine, la liste des types d'activité.
    const surfaces = (sites.data ?? []).map((s) => nombreOuNull(s.surface_ha)).filter((n): n is number => n !== null);
    const types = [...new Set((activites.data ?? []).map((a) => a.type_activite as string))];
    return {
      id: e.id,
      nom: e.nom,
      domaine: types.length ? types.join(", ") : null,
      statut: e.statut ?? null,
      surface: surfaces.length ? surfaces.reduce((a, b) => a + b, 0) : null,
      uniteSurface: surfaces.length ? "ha" : null,
      localisation: [e.ville, e.region].filter(Boolean).join(", ") || null,
      plans: (plans.data ?? []).map((p) => ({ titre: p.titre as string, misAJour: String(p.maj_le).slice(0, 10) })),
      operations: (operations.data ?? []).map((o) => ({
        date: String(o.date_operation),
        type: o.type_operation === "recette" ? ("income" as const) : ("expense" as const),
        categorie: o.libelle,
        montant: Number(o.montant ?? 0),
        description: o.note ?? null,
      })),
    };
  }

  async chercherCultures(terme: string): Promise<Culture[]> {
    const { data, error } = await schema(this.client, "ref")
      .from("cultiplan_crops")
      .select("slug, name, base_temperature_c, upper_temperature_c, reference_harvest_index_pct")
      .or(`name.ilike.${motif(terme)},slug.ilike.${motif(terme)}`)
      .limit(5);
    if (error) throw error;
    return (data ?? []).map((c) => ({
      slug: c.slug as string,
      nom: c.name as string,
      temperatureBaseC: nombreOuNull(c.base_temperature_c),
      temperatureMaxC: nombreOuNull(c.upper_temperature_c),
      indiceRecoltePct: nombreOuNull(c.reference_harvest_index_pct),
    }));
  }

  async chercherSols(terme: string): Promise<Sol[]> {
    const { data, error } = await schema(this.client, "ref")
      .from("cultiplan_soils")
      .select("slug, name, field_capacity_vol_pct, wilting_point_vol_pct, ksat_mm_day")
      .or(`name.ilike.${motif(terme)},slug.ilike.${motif(terme)}`)
      .limit(5);
    if (error) throw error;
    return (data ?? []).map((s) => ({
      slug: s.slug as string,
      nom: s.name as string,
      capaciteChampPct: nombreOuNull(s.field_capacity_vol_pct),
      pointFletrissementPct: nombreOuNull(s.wilting_point_vol_pct),
      ksatMmJour: nombreOuNull(s.ksat_mm_day),
    }));
  }

  async listerZones(): Promise<Zone[]> {
    const { data, error } = await schema(this.client, "ref")
      .from("cultiplan_zae_togo")
      .select("zone_id, name, description, rainfall_min_mm, rainfall_max_mm")
      .order("zone_id");
    if (error) throw error;
    return (data ?? []).map((z) => ({
      code: z.zone_id as string,
      nom: z.name as string,
      description: (z.description as string | null) ?? null,
      pluieMinMm: nombreOuNull(z.rainfall_min_mm),
      pluieMaxMm: nombreOuNull(z.rainfall_max_mm),
    }));
  }

  /**
   * Recherche hybride dans le corpus (fonction `ia.chercher_savoir`) : mots-clés en français + vecteurs.
   * Sans vecteur (service indisponible), les mots-clés seuls répondent : Cultisia garde des sources.
   */
  async chercherSavoir(question: string): Promise<ExtraitSavoir[]> {
    const vecteur = await this.embeddeur.requete(question);
    const chercher = () =>
      schema(this.client, "ia").rpc("chercher_savoir", {
        p_question: question,
        p_embedding: vecteur ? `[${vecteur.join(",")}]` : null,
        p_nombre: NOMBRE_EXTRAITS,
      });
    let { data, error } = await chercher();
    // Après une longue pause, la première recherche peut dépasser le délai de la base (57014) ; la suivante répond vite.
    if (error?.code === "57014") ({ data, error } = await chercher());
    if (error) throw error;
    return ((data ?? []) as LigneSavoir[]).map((d) => ({
      document: `${d.titre} (${d.annee ?? "année inconnue"})`,
      contenu: extrait(d.contexte, d.texte),
      similarite: d.score,
    }));
  }
}
