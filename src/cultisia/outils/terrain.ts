/**
 * Outil « calculer_parametre_terrain » pour Cultisia et Cultima :
 * délègue tous les calculs terrain (sacs NPK, ration Tilapia, diagnostic poussinière,
 * bilan matière, durée goutte-à-goutte, contrôle HACCP pH) aux fonctions pures de src/moteurs/calculateurs/terrain.ts.
 */
import { z } from "zod";
import {
  calculerBilanMatiere,
  calculerDureeGoutteAGoutte,
  calculerRationTilapia,
  calculerSacsEngrais,
  diagnostiquerPoussiniere,
  verifierSecuriteAlimentaireLot,
} from "@/moteurs/calculateurs/terrain";
import { definirOutil, type ResultatOutil } from "./registre";

const schemaTerrain = z.discriminatedUnion("typeCalcul", [
  z.object({
    typeCalcul: z.literal("engrais"),
    surfaceHa: z.number().positive(),
    doseKgHa: z.number().nonnegative(),
    poidsSacKg: z.number().positive().optional(),
  }),
  z.object({
    typeCalcul: z.literal("tilapia"),
    biomasseKg: z.number().nonnegative(),
    poidsMoyenG: z.number().positive(),
    tempEauC: z.number(),
    oxygeneMgL: z.number().nonnegative().optional(),
  }),
  z.object({
    typeCalcul: z.literal("poussiniere"),
    comportement: z.enum(["repartis", "sous_eleveuse", "contre_bord", "en_coin"]),
  }),
  z.object({
    typeCalcul: z.literal("bilan_matiere"),
    poidsBrutKg: z.number().positive(),
    poidsFiniKg: z.number().nonnegative(),
    poidsSousProduitsKg: z.number().nonnegative().optional(),
  }),
  z.object({
    typeCalcul: z.literal("irrigation"),
    etoMmJ: z.number().nonnegative(),
    kc: z.number().positive(),
    efficiencePct: z.number().positive().optional(),
    besoinParPlantL: z.number().nonnegative().optional(),
    debitGoutteurLh: z.number().positive().optional(),
  }),
  z.object({
    typeCalcul: z.literal("haccp_ph"),
    ph: z.number(),
    tempTraitementC: z.number(),
    dureeMin: z.number().nonnegative(),
  }),
]);

export const calculerParametreTerrainOutil = definirOutil({
  nom: "calculer_parametre_terrain",
  description:
    "Calcule exactement un paramètre terrain (sacs d'engrais 50 kg, ration tilapia BHS selon T°/O₂, diagnostic poussinière, bilan matière transformation, durée irrigation goutte-à-goutte, sécurité HACCP pH/température). Ne jamais calculer de tête.",
  modules: ["gestion", "cultisia"],
  famille: "calcul",
  schema: schemaTerrain,
  executer: async (args): Promise<ResultatOutil> => {
    let contenu = "";
    switch (args.typeCalcul) {
      case "engrais": {
        const r = calculerSacsEngrais(args.surfaceHa, args.doseKgHa, args.poidsSacKg ?? 50);
        contenu = `Besoin total : ${r.quantiteTotaleKg} kg, soit ${r.nbSacs} sac(s) de ${r.poidsSacKg} kg.`;
        break;
      }
      case "tilapia": {
        const r = calculerRationTilapia(args.biomasseKg, args.poidsMoyenG, args.tempEauC, args.oxygeneMgL ?? 5);
        contenu = r.alerteCritique
          ? `ALERTE CRITIQUE : ${r.alerteCritique} (Ration : 0 g).`
          : `Ration du jour : ${r.rationJourG} g en ${r.nbRepasConseilles} repas (facteur T° : ${r.facteurTempPct} %).`;
        break;
      }
      case "poussiniere": {
        const r = diagnostiquerPoussiniere(args.comportement);
        contenu = `[${r.statut.toUpperCase()}] ${r.titre}. Action : ${r.actionImmediate}`;
        break;
      }
      case "bilan_matiere": {
        const r = calculerBilanMatiere(args.poidsBrutKg, args.poidsFiniKg, args.poidsSousProduitsKg ?? 0);
        contenu = `Rendement produit fini : ${r.rendementPct} % ; pertes : ${r.pertesKg} kg (${r.pertesPct} %).`;
        break;
      }
      case "irrigation": {
        const r = calculerDureeGoutteAGoutte(
          args.etoMmJ,
          args.kc,
          args.efficiencePct ?? 80,
          args.besoinParPlantL ?? 2.5,
          args.debitGoutteurLh ?? 2,
        );
        contenu = `Besoin net : ${r.besoinNetMmJ} mm/j, brut : ${r.besoinBrutMmJ} mm/j (${r.volumeM3HaJ} m³/ha/j). Durée d'arrosage : ${r.dureeMinutes} min.${r.alerte ? ` ALERTE : ${r.alerte}` : ""}`;
        break;
      }
      case "haccp_ph": {
        const r = verifierSecuriteAlimentaireLot(args.ph, args.tempTraitementC, args.dureeMin);
        contenu = `${r.conforme ? "CONFORME" : "NON CONFORME"} : ${r.message}`;
        break;
      }
    }

    return {
      contenu,
      sources: [{ file_name: "Moteur de calcul terrain Cultiso", origine: "referentiel" }],
    };
  },
});
