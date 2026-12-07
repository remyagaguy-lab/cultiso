/**
 * Client du service de perception (services/perception), côté serveur uniquement.
 * Adresse : PERCEPTION_URL ; clé partagée : PERCEPTION_CLE (absente seulement en développement).
 */
import type { z } from "zod";
import {
  schemaClimat,
  schemaContour,
  schemaDrone,
  schemaFiche,
  schemaImage,
  schemaMeteo,
  schemaRendement,
  schemaSerieRadar,
  schemaSerieVegetation,
  schemaSol,
  type AnalyseDrone,
  type ClimatMesure,
  type ContourPropose,
  type CultureModelisee,
  type FicheMesuree,
  type GeometrieParcelle,
  type ImageSatellite,
  type Previsions,
  type RendementModele,
  type SerieRadar,
  type SerieVegetation,
  type SolMesure,
} from "./types";

export type CodeErreurPerception = "indisponible" | "invalide" | "introuvable" | "non_configure";

export class ErreurPerception extends Error {
  constructor(message: string, readonly code: CodeErreurPerception, readonly statut?: number) {
    super(message);
    this.name = "ErreurPerception";
  }
}

export type ZoneParcelle = GeometrieParcelle | { type: "Point"; coordinates: [number, number] };

export interface OptionsClient {
  url?: string;
  cle?: string;
  fetch?: typeof fetch;
  /** Délai par défaut (ms) ; les calculs longs (satellite, rendement) ont le leur. */
  delaiMs?: number;
}

export class ClientPerception {
  private readonly url: string;
  private readonly cle?: string;
  private readonly fetcher: typeof fetch;
  private readonly delaiMs: number;

  constructor(options: OptionsClient = {}) {
    const url = options.url ?? process.env.PERCEPTION_URL;
    if (!url) throw new ErreurPerception("Le service de perception n'est pas configuré (PERCEPTION_URL).", "non_configure");
    this.url = url.replace(/\/$/, "");
    this.cle = options.cle ?? process.env.PERCEPTION_CLE ?? undefined;
    this.fetcher = options.fetch ?? fetch;
    this.delaiMs = options.delaiMs ?? 90_000;
  }

  private async appeler<S extends z.ZodType>(chemin: string, corps: unknown, schema: S, delaiMs = this.delaiMs): Promise<z.infer<S>> {
    const controleur = new AbortController();
    const minuterie = setTimeout(() => controleur.abort(), delaiMs);
    let reponse: Response;
    try {
      const entetes: Record<string, string> = {};
      if (!(corps instanceof FormData)) entetes["Content-Type"] = "application/json";
      if (this.cle) entetes["x-cle-perception"] = this.cle;
      reponse = await this.fetcher(`${this.url}${chemin}`, {
        method: "POST",
        headers: entetes,
        body: corps instanceof FormData ? corps : JSON.stringify(corps),
        signal: controleur.signal,
        cache: "no-store",
      });
    } catch (erreur) {
      const delai = erreur instanceof Error && erreur.name === "AbortError";
      throw new ErreurPerception(
        delai ? "Les données du terrain mettent trop de temps à venir : réessaie dans un instant." : "Le service des données du terrain ne répond pas.",
        "indisponible",
      );
    } finally {
      clearTimeout(minuterie);
    }
    const texte = await reponse.text();
    let donnees: unknown = null;
    try {
      donnees = texte ? JSON.parse(texte) : null;
    } catch {
      donnees = null;
    }
    if (!reponse.ok) {
      const detail = typeof donnees === "object" && donnees && "detail" in donnees ? (donnees as { detail: unknown }).detail : null;
      const message = typeof detail === "string" ? detail : "Les données du terrain sont momentanément indisponibles.";
      const code: CodeErreurPerception = reponse.status === 422 ? "invalide" : reponse.status === 404 ? "introuvable" : "indisponible";
      throw new ErreurPerception(message, code, reponse.status);
    }
    const lu = schema.safeParse(donnees);
    if (!lu.success) {
      console.error("[terrain] réponse inattendue du service de perception", chemin, lu.error.issues.slice(0, 3));
      throw new ErreurPerception("Réponse inattendue du service des données du terrain.", "indisponible");
    }
    return lu.data;
  }

  fiche(zone: ZoneParcelle): Promise<FicheMesuree> {
    return this.appeler("/fiche", { geometrie: zone }, schemaFiche, 240_000);
  }

  sol(zone: ZoneParcelle): Promise<SolMesure> {
    return this.appeler("/sol", { geometrie: zone }, schemaSol, 120_000);
  }

  climat(zone: ZoneParcelle): Promise<ClimatMesure> {
    return this.appeler("/climat", { geometrie: zone }, schemaClimat, 120_000);
  }

  meteo(zone: ZoneParcelle, fournisseur: "auto" | "open_meteo" | "ecmwf" | "metno" = "auto"): Promise<Previsions> {
    return this.appeler("/meteo", { geometrie: zone, fournisseur }, schemaMeteo, 30_000);
  }

  serieSatellite(zone: ZoneParcelle, options: { debut?: string; fin?: string; maxScenes?: number } = {}): Promise<SerieVegetation> {
    return this.appeler(
      "/satellite/serie",
      { geometrie: zone, debut: options.debut, fin: options.fin, max_scenes: options.maxScenes ?? 36 },
      schemaSerieVegetation,
      300_000,
    );
  }

  imageSatellite(zone: ZoneParcelle, genre: "ndvi" | "couleur"): Promise<ImageSatellite> {
    return this.appeler("/satellite/image", { geometrie: zone, genre }, schemaImage, 180_000);
  }

  radar(zone: ZoneParcelle, options: { debut?: string; fin?: string } = {}): Promise<SerieRadar> {
    return this.appeler("/radar/serie", { geometrie: zone, debut: options.debut, fin: options.fin, max_scenes: 30 }, schemaSerieRadar, 240_000);
  }

  proposerContour(longitude: number, latitude: number): Promise<ContourPropose> {
    return this.appeler("/contour/proposer", { longitude, latitude }, schemaContour, 240_000);
  }

  rendement(zone: ZoneParcelle, culture: CultureModelisee, moisSemis: number, irrigue: boolean, sol?: { sablePct: number; argilePct: number }): Promise<RendementModele> {
    return this.appeler(
      "/rendement",
      { geometrie: zone, culture, mois_semis: moisSemis, irrigue, sable_pct: sol?.sablePct, argile_pct: sol?.argilePct },
      schemaRendement,
      300_000,
    );
  }

  analyserDrone(fichier: Blob, nom: string, zone?: GeometrieParcelle, bandePir?: number): Promise<AnalyseDrone> {
    const formulaire = new FormData();
    formulaire.append("fichier", fichier, nom);
    if (zone) formulaire.append("geometrie", JSON.stringify(zone));
    if (bandePir) formulaire.append("bande_pir", String(bandePir));
    return this.appeler("/drone/analyser", formulaire, schemaDrone, 300_000);
  }
}
