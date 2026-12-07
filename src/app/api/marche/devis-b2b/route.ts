// GET / POST / PATCH /api/marche/devis-b2b : devis ponctuels, contrats récurrents & contre-offres HORECA / Transformateurs.
import crypto from "node:crypto";
import { json, lireCorps } from "@/modules/cultiplan/http";
import {
  authentifierRequeteMarche,
  estSchemaMarcheAbsent,
  schemaDevisB2b,
  schemaPatchDevisB2b,
} from "@/lib/marche/serveur";

export async function GET(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const { data, error } = await auth.client
    .schema("marche")
    .from("devis_contrats_b2b")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) {
    if (estSchemaMarcheAbsent(error)) {
      return json({ source: "reference", devis: [] });
    }
    return json({ error: "Lecture des devis B2B impossible.", detail: error.message }, 500);
  }

  return json({ source: "supabase", devis: data ?? [] });
}

export async function POST(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const corps = await lireCorps(req);
  const parsed = schemaDevisB2b.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Données de devis B2B invalides.", details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const estUuidBoutique = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d.boutiqueId);

  if (!estUuidBoutique) {
    return json(
      {
        source: "local_seulement",
        devis: {
          id: `b2b-${crypto.randomUUID().slice(0, 8)}`,
          ...d,
          statut: "envoyee",
          created_at: new Date().toISOString(),
        },
      },
      201,
    );
  }

  const { data, error } = await auth.client
    .schema("marche")
    .from("devis_contrats_b2b")
    .insert({
      acheteur_entreprise_id: d.entrepriseId ?? null,
      acheteur_user_id: auth.userId,
      boutique_id: d.boutiqueId,
      offre_id: d.offreId ?? null,
      type_demande: d.typeDemande,
      produit_libelle: d.produitLibelle,
      quantite_par_echeance: d.quantiteParEcheance,
      unite: d.unite,
      frequence: d.frequence ?? "ponctuel",
      prix_propose_fcfa: d.prixProposeFcfa ?? null,
      notes: d.notes ?? null,
      statut: "envoyee",
    })
    .select("*")
    .single();

  if (error) {
    if (estSchemaMarcheAbsent(error)) {
      return json(
        {
          source: "local_seulement",
          devis: {
            id: `b2b-${crypto.randomUUID().slice(0, 8)}`,
            ...d,
            statut: "envoyee",
            created_at: new Date().toISOString(),
          },
        },
        201,
      );
    }
    return json({ error: "Création du devis B2B impossible.", detail: error.message }, 500);
  }

  return json({ source: "supabase", devis: data }, 201);
}

export async function PATCH(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const corps = await lireCorps(req);
  const parsed = schemaPatchDevisB2b.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Mise à jour du devis invalide.", details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const estUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d.id);
  if (!estUuid) {
    return json({ source: "local_seulement", devis: d });
  }

  const { data, error } = await auth.client
    .schema("marche")
    .from("devis_contrats_b2b")
    .update({
      statut: d.statut,
      ...(d.prixContreOffreFcfa !== undefined ? { prix_contre_offre_fcfa: d.prixContreOffreFcfa } : {}),
      ...(d.notes !== undefined ? { notes: d.notes } : {}),
    })
    .eq("id", d.id)
    .select("*")
    .single();

  if (error) {
    if (estSchemaMarcheAbsent(error)) {
      return json({ source: "local_seulement", devis: d });
    }
    return json({ error: "Mise à jour du devis B2B impossible.", detail: error.message }, 500);
  }

  return json({ source: "supabase", devis: data });
}
