import { z } from "zod";
import { definirOutil } from "./registre";

/** Ancien `route_to_tool` : propose d'ouvrir un autre espace de Cultiso. */
export const ouvrirModule = definirOutil({
  nom: "ouvrir_module",
  description:
    "Propose à l'utilisateur d'ouvrir un autre espace de Cultiso quand son besoin y correspond. " +
    "projets : concevoir et financer un projet (budget, dossier). " +
    "gestion : piloter une exploitation existante (opérations, trésorerie, suivi). " +
    "experts : diagnostic technique de terrain (maladie, sol).",
  famille: "orientation",
  modules: ["cultisia", "experts", "cours-des-prix"],
  schema: z.object({
    module: z.enum(["projets", "gestion", "experts"]).describe("Espace à ouvrir"),
    raison: z.string().min(1).max(300).describe("Phrase courte adressée à l'utilisateur pour expliquer pourquoi"),
  }),
  messagePropose: (args) => args.raison,
});
