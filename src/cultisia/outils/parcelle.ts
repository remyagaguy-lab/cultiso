/**
 * Outils « terrain » de Cultisia : parcelles et leur fiche, météo à 7 jours, alertes, effet de l'eau sur le rendement.
 * Lecture seule ; chaque réponse dit d'où viennent les chiffres. Sans accès terrain, l'outil le dit sans inventer.
 */
import { z } from "zod";
import { normaliser } from "../donnees";
import type { AccesTerrain, ParcelleResumee } from "../donnees";
import { definirOutil, type ContexteOutil, type ResultatOutil } from "./registre";

const SANS_TERRAIN = "DONNÉES DU TERRAIN INDISPONIBLES ici. Dis-le simplement à l'utilisateur, n'invente aucune mesure.";
const SANS_EXPLOITATION = "AUCUNE EXPLOITATION ACTIVE. Propose à l'utilisateur de choisir ou de créer son exploitation, puis de dessiner ses parcelles.";
const ERREUR = "DONNÉE MOMENTANÉMENT INDISPONIBLE. Dis-le à l'utilisateur, n'invente rien.";

async function avecTerrain(contexte: ContexteOutil, action: (t: AccesTerrain, exploitationId: string) => Promise<ResultatOutil>): Promise<ResultatOutil> {
  const terrain = contexte.donnees.terrain;
  if (!terrain) return { contenu: SANS_TERRAIN };
  if (!contexte.exploitationId) return { contenu: SANS_EXPLOITATION };
  try {
    return await action(terrain, contexte.exploitationId);
  } catch (erreur) {
    console.error("[cultisia] outil terrain en échec", erreur);
    return { contenu: ERREUR };
  }
}

/** Trouve une parcelle par son nom (tolérant) ; à défaut la seule parcelle dessinée. */
export function choisirParcelle(parcelles: ParcelleResumee[], nom?: string): ParcelleResumee | null {
  if (nom) {
    const cherche = normaliser(nom);
    return parcelles.find((p) => normaliser(p.nom) === cherche) ?? parcelles.find((p) => normaliser(p.nom).includes(cherche)) ?? null;
  }
  const dessinees = parcelles.filter((p) => p.dessinee);
  return dessinees.length === 1 ? dessinees[0] : null;
}

const parametreParcelle = z.string().min(1).max(120).optional().describe("Nom de la parcelle ou du site, si l'utilisateur en cite un");

export const lireParcelles = definirOutil({
  nom: "lire_parcelles",
  description:
    "Lit les parcelles et sites de l'exploitation active : surface mesurée, et pour chacune le résumé de sa fiche (type de sol, acidité, " +
    "matière organique, saisons des pluies, vigueur vue par satellite). À utiliser pour toute question sur le sol, le climat ou l'état d'une parcelle.",
  famille: "lecture",
  modules: "tous",
  schema: z.object({}),
  executer: (_args, contexte) =>
    avecTerrain(contexte, async (t, exploitationId) => {
      const parcelles = await t.listerParcelles(exploitationId);
      if (parcelles.length === 0) return { contenu: "AUCUN SITE ENREGISTRÉ. Propose de créer et dessiner les parcelles dans Gestion > Terrain." };
      const contenu = parcelles
        .map((p) =>
          [
            `- ${p.nom} (${p.type}) : ${p.surfaceHa !== null ? `${p.surfaceHa} ha mesurés` : p.dessinee ? "dessinée" : "pas encore dessinée"}`,
            p.resume ? `  Fiche du ${p.calculeeLe?.slice(0, 10)} :\n  ${p.resume.replace(/\n/g, "\n  ")}` : "  Pas de fiche calculée.",
          ].join("\n"),
        )
        .join("\n");
      return {
        contenu,
        sources: [{ file_name: "Fiches terrain Cultiso (iSDAsoil, NASA POWER, CHIRPS, Sentinel-2)", origine: "terrain" }],
      };
    }),
});

export const lireMeteoOutil = definirOutil({
  nom: "lire_meteo",
  description: "Prévisions météo à 7 jours d'une parcelle (pluie, températures) et conseils pratiques (arrosage, traitements, chaleur, vent).",
  famille: "lecture",
  modules: "tous",
  schema: z.object({ parcelle: parametreParcelle }),
  executer: (args, contexte) =>
    avecTerrain(contexte, async (t, exploitationId) => {
      const p = choisirParcelle(await t.listerParcelles(exploitationId), args.parcelle);
      if (!p) return { contenu: "PARCELLE À PRÉCISER : demande à l'utilisateur laquelle (ou de dessiner ses parcelles)." };
      const m = await t.meteo(p.id);
      const jours = m.jours.map((j) => `- ${j.date} : pluie ${j.pluieMm ?? "?"} mm, ${j.tminC ?? "?"} à ${j.tmaxC ?? "?"} °C`).join("\n");
      const conseils = m.conseils.map((c) => `- ${c.titre} : ${c.phrase}`).join("\n");
      return { contenu: `Parcelle : ${p.nom}\nPrévisions :\n${jours}\nConseils :\n${conseils || "- rien de particulier"}`, sources: [{ file_name: `Prévisions ${m.source}`, origine: "terrain" }] };
    }),
});

export const lireAlertesOutil = definirOutil({
  nom: "lire_alertes",
  description: "Alertes ouvertes de l'exploitation (capteurs, météo, satellite, règles) avec le conseil associé.",
  famille: "lecture",
  modules: "tous",
  schema: z.object({}),
  executer: (_args, contexte) =>
    avecTerrain(contexte, async (t, exploitationId) => {
      const alertes = await t.alertes(exploitationId);
      if (alertes.length === 0) return { contenu: "AUCUNE ALERTE OUVERTE." };
      return {
        contenu: alertes
          .map((a) => `- [${a.gravite}] ${a.titre}${a.site ? ` (${a.site})` : ""}, le ${a.date.slice(0, 10)} : ${a.message}${a.conseil ? ` Conseil : ${a.conseil}` : ""}`)
          .join("\n"),
        sources: [{ file_name: "Alertes Cultiso", origine: "terrain" }],
      };
    }),
});

export const estimerRendementLieu = definirOutil({
  nom: "estimer_rendement_lieu",
  description:
    "Estime, pour une parcelle, l'effet de la pluie sur le rendement d'une culture selon le mois de semis (15 années passées, modèle AquaCrop de la FAO), " +
    "le besoin d'arrosage et le rendement attendu à partir de la référence locale. À utiliser pour choisir la date de semis ou décider d'irriguer.",
  famille: "calcul",
  modules: ["cultisia", "cultiplan", "cultima"],
  schema: z.object({
    culture: z.string().min(2).max(40).describe("Code de culture : mais, riz, sorgho, soja, haricot, niebe, coton, tomate, pomme_de_terre..."),
    mois_semis: z.number().int().min(1).max(12),
    irrigue: z.boolean().default(false),
    parcelle: parametreParcelle,
  }),
  executer: (args, contexte) =>
    avecTerrain(contexte, async (t, exploitationId) => {
      const p = choisirParcelle(await t.listerParcelles(exploitationId), args.parcelle);
      if (!p) return { contenu: "PARCELLE À PRÉCISER : demande à l'utilisateur laquelle (ou de dessiner ses parcelles)." };
      const r = await t.rendement(p.id, normaliser(args.culture).replace(/[\s-]+/g, "_"), args.mois_semis, args.irrigue ?? false);
      const lignes = r.constats.map((c) => `- ${c.titre} : ${c.phrase}${c.valeur ? ` (${c.valeur})` : ""}`);
      if (r.attenduKgHa) lignes.push(`- Rendement attendu (kg/ha) : 1 année sur 10 sous ${r.attenduKgHa.p10}, médiane ${r.attenduKgHa.p50}, 1 année sur 10 au-dessus de ${r.attenduKgHa.p90}.`);
      return { contenu: `Parcelle : ${p.nom}\n${lignes.join("\n")}`, sources: r.sources.map((s) => ({ file_name: s, origine: "moteur" })) };
    }),
});

export const OUTILS_PARCELLE = [lireParcelles, lireMeteoOutil, lireAlertesOutil, estimerRendementLieu];
