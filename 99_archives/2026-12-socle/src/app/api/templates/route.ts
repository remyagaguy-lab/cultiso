// GET / POST /api/templates : modèles officiels, modèles personnalisés (core.modeles_personnalises) et remappage de cycle.
import { z } from "zod";
import { MODELES_ENTREPRISE } from "@/lib/entreprise/modeles";
import { previsualiserModeleCycle, remapperCalendrierModele } from "@/moteurs/templates";
import type { Cycle } from "@/lib/demo/types";
import { json, lireCorps, traiter } from "@/modules/cultiplan/http";

const schemaRemappage = z.object({
  cycleModele: z.custom<Cycle>((v) => typeof v === "object" && v !== null && "id" in v),
  activiteId: z.string().min(1),
  nouveauCycleId: z.string().min(1),
  options: z.object({
    nouveauNom: z.string().optional(),
    decalageJ0: z.number().int().default(0),
    importerTaches: z.boolean().default(true),
    importerFiches: z.boolean().default(true),
    importerBudget: z.boolean().default(true),
    remettreToutAFaire: z.boolean().default(true),
    ignorerWeekEnds: z.boolean().optional(),
    dateReferenceIso: z.string().optional(),
  }),
});

export async function GET(req: Request): Promise<Response> {
  const entrepriseId = new URL(req.url).searchParams.get("entreprise_id");
  return traiter(req, async (client) => {
    if (!entrepriseId) {
      return { modelesEntreprise: MODELES_ENTREPRISE, modelesPersonnalises: [] };
    }
    const { data, error } = await client
      .schema("core" as "public")
      .from("modeles_personnalises" as never)
      .select("*")
      .eq("entreprise_id", entrepriseId)
      .order("created_at", { ascending: false });

    return {
      modelesEntreprise: MODELES_ENTREPRISE,
      modelesPersonnalises: error ? [] : data ?? [],
    };
  });
}

export async function POST(req: Request): Promise<Response> {
  const corps = await lireCorps(req);
  const parsed = schemaRemappage.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Paramètres de modèle invalides.", details: parsed.error.flatten() }, 400);
  }
  return traiter(req, async () => {
    const apercu = previsualiserModeleCycle(parsed.data.cycleModele);
    const cycle = remapperCalendrierModele(
      parsed.data.cycleModele,
      parsed.data.activiteId,
      parsed.data.nouveauCycleId,
      parsed.data.options,
    );
    return { apercu, cycle };
  }, 201);
}
