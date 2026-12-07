// GET / POST /api/marche/stockage : entrepôts Cultistock, chambres froides solaires, réservations machines & récépissés warrantage.
import crypto from "node:crypto";
import { json, lireCorps } from "@/modules/cultiplan/http";
import {
  authentifierRequeteMarche,
  creerClientMarchePublic,
  estSchemaMarcheAbsent,
  schemaReservationStockage,
} from "@/lib/marche/serveur";

const ENTREPOTS_REFERENCE = [
  {
    id: "ent-kara-froid",
    nom: "Hub Froid Solaire Kara",
    type_installation: "chambre_froide_solaire",
    ville: "Kara",
    capacite_totale: 120,
    capacite_occupee: 48,
    unite: "caisses",
    tarif_jour_fcfa: 850,
    temp_cible_c: 4,
    warrantage_eligible: true,
  },
  {
    id: "ent-lome-grains",
    nom: "Entrepôt Silo Portuaire Lomé",
    type_installation: "silo_grains",
    ville: "Lomé",
    capacite_totale: 200,
    capacite_occupee: 112,
    unite: "tonnes",
    tarif_jour_fcfa: 600,
    temp_cible_c: 20,
    warrantage_eligible: true,
  },
];

export async function GET(): Promise<Response> {
  const supa = creerClientMarchePublic();
  if (supa) {
    const { data, error } = await supa
      .schema("marche")
      .from("entrepots_stockage")
      .select("*")
      .eq("actif", true)
      .order("nom", { ascending: true });

    if (!error && Array.isArray(data) && data.length > 0) {
      return json({ source: "supabase", entrepots: data });
    }
  }

  return json({ source: "reference", entrepots: ENTREPOTS_REFERENCE });
}

export async function POST(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const corps = await lireCorps(req);
  const parsed = schemaReservationStockage.safeParse(corps);
  if (!parsed.success) {
    return json(
      { error: "Paramètres de réservation invalides.", details: parsed.error.flatten() },
      400,
    );
  }

  const d = parsed.data;
  if (new Date(d.dateFin).getTime() < new Date(d.dateDebut).getTime()) {
    return json({ error: "La date de fin doit être postérieure ou égale à la date de début." }, 400);
  }

  const recepisseCode = d.warrantageDemande
    ? `WAR-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`
    : null;

  const estUuidBoutique = Boolean(
    d.boutiqueId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d.boutiqueId),
  );

  if (!estUuidBoutique || !d.boutiqueId) {
    return json(
      {
        source: "local_seulement",
        reservation: {
          id: `res-${crypto.randomUUID().slice(0, 8)}`,
          ...d,
          warrantage_recepisse_code: recepisseCode,
          statut: "confirmee",
          created_at: new Date().toISOString(),
        },
      },
      201,
    );
  }

  const { data, error } = await auth.client
    .schema("marche")
    .from("reservations_capacites")
    .insert({
      client_user_id: auth.userId,
      boutique_id: d.boutiqueId,
      offre_id: d.offreId ?? null,
      entrepot_id:
        d.entrepotId &&
        /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(d.entrepotId)
          ? d.entrepotId
          : null,
      type_reservation: d.typeReservation,
      date_debut: d.dateDebut,
      date_fin: d.dateFin,
      quantite: d.quantite,
      unite: d.unite,
      parcelle_gps: d.parcelleGps ?? null,
      montant_fcfa: d.montantFcfa,
      warrantage_recepisse_code: recepisseCode,
      statut: "demandee",
    })
    .select("*")
    .single();

  if (error) {
    if (estSchemaMarcheAbsent(error)) {
      return json(
        {
          source: "local_seulement",
          reservation: {
            id: `res-${crypto.randomUUID().slice(0, 8)}`,
            ...d,
            warrantage_recepisse_code: recepisseCode,
            statut: "confirmee",
          },
        },
        201,
      );
    }
    return json({ error: "Réservation de capacité impossible.", detail: error.message }, 500);
  }

  return json({ source: "supabase", reservation: data }, 201);
}
