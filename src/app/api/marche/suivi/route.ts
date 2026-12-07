// GET /api/marche/suivi : suivi public sécurisé d'une commande par référence + téléphone/e-mail.
import { COMMANDES_SUIVI_DEMO } from "@/lib/demo/marche-catalogue";
import { json } from "@/modules/cultiplan/http";
import { creerClientMarchePublic } from "@/lib/marche/serveur";

export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const reference = params.get("reference")?.trim();
  const contact = params.get("contact")?.trim();

  if (!reference || !contact) {
    return json({ error: "Paramètres reference et contact requis." }, 400);
  }

  const supa = creerClientMarchePublic();
  if (supa) {
    const { data, error } = await supa
      .schema("marche")
      .rpc("suivre_commande_publique", { p_reference: reference, p_contact: contact });

    if (!error && Array.isArray(data) && data.length > 0) {
      return json({ source: "supabase", commande: data[0] });
    }
  }

  const demo = COMMANDES_SUIVI_DEMO.find(
    (c) => c.reference.replace(/^#/, "").toLowerCase() === reference.replace(/^#/, "").toLowerCase(),
  );
  if (demo) {
    return json({
      source: "reference",
      commande: {
        reference: demo.reference,
        statut_paiement: demo.modePaiement,
        mode_logistique: demo.suivi.vehicule,
        total_fcfa: demo.totalFcfa,
        ville_depart: demo.suivi.depart,
        destination: demo.suivi.destination,
        progression_pct: demo.suivi.progressionPct,
        eta_minutes: demo.suivi.etaMinutes,
        derniere_position: demo.suivi.dernierePosition,
        etapes: [{ reference_lot: demo.reference, statut: demo.statut, livree_le: null }],
      },
    });
  }

  return json({ error: "Aucune commande trouvée pour cette référence et ce contact." }, 404);
}
