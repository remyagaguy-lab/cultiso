// GET / PATCH /api/marche/livraisons : missions flotte livreur PWA, preuves photo/COD & signalement incidents.
import { COMMANDES_SUIVI_DEMO } from "@/lib/demo/marche-catalogue";
import { json, lireCorps } from "@/modules/cultiplan/http";
import {
  authentifierRequeteMarche,
  estSchemaMarcheAbsent,
  schemaMajLivraison,
} from "@/lib/marche/serveur";

export async function GET(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const { data, error } = await auth.client
    .schema("marche")
    .from("livraisons")
    .select(
      "*, sous_commande:sous_commandes(id, reference_lot, poids_estime_kg, montant_final_fcfa, statut), vehicule:vehicules(id, nom_chauffeur, type_engin, chaine_froid)",
    )
    .order("created_at", { ascending: false })
    .limit(40);

  if (!error && Array.isArray(data) && data.length > 0) {
    return json({ source: "supabase", livraisons: data });
  }

  const fallback = COMMANDES_SUIVI_DEMO.map((c) => ({
    sous_commande_id: c.id,
    reference_lot: c.reference,
    statut: c.statut === "livree" ? "livree" : "en_transit",
    depart: c.suivi.depart,
    destination: c.suivi.destination,
    vehicule: c.suivi.vehicule,
    tarif_course_fcfa: 4500,
    eta_minutes: c.suivi.etaMinutes,
  }));

  return json({ source: "reference", livraisons: fallback });
}

export async function PATCH(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const corps = await lireCorps(req);
  const parsed = schemaMajLivraison.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Mise à jour de livraison invalide.", details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const estUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
    d.sousCommandeId,
  );

  if (!estUuid) {
    return json({ source: "local_seulement", livraison: d });
  }

  const { data, error } = await auth.client
    .schema("marche")
    .from("livraisons")
    .upsert(
      {
        sous_commande_id: d.sousCommandeId,
        livreur_user_id: auth.userId,
        ...(d.vehiculeId ? { vehicule_id: d.vehiculeId } : {}),
        ...(d.modeTournee ? { mode_tournee: d.modeTournee } : {}),
        statut: d.statut,
        ...(d.incidentNote !== undefined ? { incident_note: d.incidentNote } : {}),
        ...(d.photoEnlevementUrl ? { photo_enlevement_url: d.photoEnlevementUrl } : {}),
        ...(d.photoLivraisonUrl ? { photo_livraison_url: d.photoLivraisonUrl } : {}),
        ...(d.signatureNom ? { signature_nom: d.signatureNom } : {}),
        ...(d.cashCodCollecteFcfa !== undefined
          ? { cash_cod_collecte_fcfa: d.cashCodCollecteFcfa }
          : {}),
        ...(d.etaMinutes !== undefined ? { eta_minutes: d.etaMinutes } : {}),
      },
      { onConflict: "sous_commande_id" },
    )
    .select("*")
    .single();

  if (error) {
    if (estSchemaMarcheAbsent(error)) {
      return json({ source: "local_seulement", livraison: d });
    }
    return json({ error: "Impossible de mettre à jour la livraison.", detail: error.message }, 500);
  }

  return json({ source: "supabase", livraison: data });
}
