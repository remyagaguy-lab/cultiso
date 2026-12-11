/**
 * Accès au terrain pour Cultisia : sites de l'exploitation (droits de l'utilisateur), service de perception, référentiel.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { lireMeteo, lireRendement } from "@/domaines/terrain/interpretation";
import { ClientPerception } from "@/domaines/terrain/perception";
import { clientService, lireSite, referenceRendement, zoneDuSite } from "@/domaines/terrain/service";
import { CULTURES_MODELISEES, type CultureModelisee } from "@/domaines/terrain/types";
import type { AccesTerrain, AlerteTerrain, ParcelleResumee } from "../donnees";

export class TerrainSupabase implements AccesTerrain {
  constructor(
    private readonly client: SupabaseClient,
    private readonly perception: () => ClientPerception = () => new ClientPerception(),
  ) {}

  async listerParcelles(exploitationId: string): Promise<ParcelleResumee[]> {
    const { data: sites, error } = await this.client
      .schema("exploitation")
      .from("sites")
      .select("id, nom, type_site, surface_ha")
      .eq("entreprise_id", exploitationId)
      .order("nom")
      .limit(100);
    if (error) throw error;
    const ids = (sites ?? []).map((s) => s.id);
    // « Dessinée » : le site porte un contour. On ne ramène que les identifiants, jamais les polygones.
    const { data: contours, error: e1 } = ids.length
      ? await this.client.schema("exploitation").from("sites").select("id").in("id", ids).not("contour", "is", null)
      : { data: [], error: null };
    if (e1) throw e1;
    const dessines = new Set((contours ?? []).map((c) => c.id));
    const { data: fiches, error: e2 } = ids.length
      ? await this.client.schema("terrain").from("fiches_site").select("site_id, resume, calculee_le").in("site_id", ids)
      : { data: [], error: null };
    if (e2) throw e2;
    const parSite = new Map((fiches ?? []).map((f) => [f.site_id, f]));
    return (sites ?? []).map((s) => ({
      id: s.id,
      nom: s.nom,
      type: s.type_site,
      surfaceHa: s.surface_ha === null ? null : Number(s.surface_ha),
      dessinee: dessines.has(s.id),
      resume: parSite.get(s.id)?.resume ?? null,
      calculeeLe: parSite.get(s.id)?.calculee_le ?? null,
    }));
  }

  async meteo(siteId: string) {
    const site = await lireSite(this.client, siteId);
    const previsions = await this.perception().meteo(zoneDuSite(site));
    const lecture = lireMeteo(previsions);
    return {
      jours: previsions.jours.map((j) => ({ date: j.date, pluieMm: j.pluie_mm, tmaxC: j.temperature_max_c, tminC: j.temperature_min_c })),
      conseils: (lecture?.conseils ?? []).map((c) => ({ titre: c.titre, phrase: c.phrase, valeur: c.valeur })),
      source: previsions.source.nom,
    };
  }

  async alertes(exploitationId: string): Promise<AlerteTerrain[]> {
    const { data, error } = await this.client
      .schema("terrain")
      .from("alertes")
      .select("titre, message, conseil, gravite, declenchee_le, site_id")
      .eq("entreprise_id", exploitationId)
      .in("statut", ["ouverte", "vue"])
      .order("declenchee_le", { ascending: false })
      .limit(20);
    if (error) throw error;
    const ids = [...new Set((data ?? []).map((a) => a.site_id).filter(Boolean))];
    const { data: sites } = ids.length ? await this.client.schema("exploitation").from("sites").select("id, nom").in("id", ids) : { data: [] };
    const noms = new Map((sites ?? []).map((s) => [s.id, s.nom]));
    return (data ?? []).map((a) => ({
      titre: a.titre,
      message: a.message,
      conseil: a.conseil,
      gravite: a.gravite,
      site: a.site_id ? (noms.get(a.site_id) ?? null) : null,
      date: a.declenchee_le,
    }));
  }

  async rendement(siteId: string, culture: string, moisSemis: number, irrigue: boolean) {
    if (!(CULTURES_MODELISEES as readonly string[]).includes(culture)) {
      return { attenduKgHa: null, constats: [{ titre: "Culture non modélisée", phrase: `Le modèle ne sait pas encore simuler « ${culture} ».` }], sources: [] };
    }
    const site = await lireSite(this.client, siteId);
    const modele = await this.perception().rendement(zoneDuSite(site), culture as CultureModelisee, moisSemis, irrigue);
    const reference = await referenceRendement(clientService(), culture).catch(() => null);
    const lecture = lireRendement(modele, reference);
    return {
      attenduKgHa: lecture.attendu,
      constats: lecture.constats.map((c) => ({ titre: c.titre, phrase: c.phrase, valeur: c.valeur })),
      sources: [modele.source.nom, modele.meteo_source.nom, ...(reference ? [reference.source] : [])],
    };
  }
}
