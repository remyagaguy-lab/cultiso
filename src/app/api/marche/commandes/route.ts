// GET / POST /api/marche/commandes : création panier multi-vendeurs, split sous-commandes, séquestre & lien Mobile Money.
import crypto from "node:crypto";
import { json, lireCorps } from "@/modules/cultiplan/http";
import { initialiserLienPaiementUemoa } from "@/lib/marche/paiement-agregateur";
import {
  calculerFraisLivraison,
  calculerRepartitionSequestre,
  genererOtpReception,
} from "@/lib/marche/sequestre";
import {
  authentifierRequeteMarche,
  creerClientMarcheService,
  schemaCreationCommande,
} from "@/lib/marche/serveur";

export async function GET(req: Request): Promise<Response> {
  const auth = await authentifierRequeteMarche(req);
  if (auth instanceof Response) return auth;

  const { data, error } = await auth.client
    .schema("marche")
    .from("commandes")
    .select("*, sous_commandes(*)")
    .order("created_at", { ascending: false })
    .limit(50);

  if (error) return json({ source: "reference", commandes: [] });
  return json({ source: "supabase", commandes: data ?? [] });
}

export async function POST(req: Request): Promise<Response> {
  const corps = await lireCorps(req);
  const parsed = schemaCreationCommande.safeParse(corps);
  if (!parsed.success) {
    return json({ error: "Panier de commande invalide.", details: parsed.error.flatten() }, 400);
  }

  const d = parsed.data;
  const reference = `#CLT-${new Date().getFullYear()}-${crypto.randomInt(1000, 9999)}`;

  // Regroupement automatique par boutique vendeuse (architecture multi-vendeurs)
  const parBoutique = new Map<string, typeof d.lignes>();
  for (const l of d.lignes) {
    const existant = parBoutique.get(l.boutiqueId) ?? [];
    existant.push(l);
    parBoutique.set(l.boutiqueId, existant);
  }

  let sousTotalProduits = 0;
  let totalFraisLivraison = 0;
  let totalConsignes = 0;

  const sousCommandesCalculees = Array.from(parBoutique.entries()).map(([boutiqueId, lignes], idx) => {
    const produitsBoutique = lignes.reduce(
      (acc, l) => acc + Math.round(l.quantite * l.prixUnitaireFcfa),
      0,
    );
    const consignesBoutique = lignes.reduce((acc, l) => acc + l.consigneMontantFcfa, 0);
    const poidsBoutique = lignes.reduce((acc, l) => acc + l.poidsTotalKg * l.quantite, 0);
    const livraison = calculerFraisLivraison({
      pays: d.pays,
      modeLogistique: d.modeLogistique,
      poidsTotalKg: poidsBoutique,
      chaineFroidRequise: lignes.some((l) => l.chaineFroidRequise),
      animauxVifs: lignes.some((l) => l.animauxVifs),
    });

    const tauxAcompte = d.modePaiement === "acompte_30_solde" ? 30 : 100;
    const repartition = calculerRepartitionSequestre({
      sousTotalProduitsFcfa: produitsBoutique,
      fraisLivraisonFcfa: livraison.fraisFcfa,
      consignesFcfa: consignesBoutique,
      tauxAcomptePct: tauxAcompte,
    });

    sousTotalProduits += produitsBoutique;
    totalFraisLivraison += livraison.fraisFcfa;
    totalConsignes += consignesBoutique;

    const referenceLot = `${reference}-B${idx + 1}`;
    const otp = genererOtpReception(referenceLot);

    return {
      boutiqueId,
      referenceLot,
      lignes,
      livraison,
      repartition,
      otp,
    };
  });

  const totalFcfa = sousTotalProduits + totalFraisLivraison + totalConsignes;
  const acompteFcfa =
    d.modePaiement === "acompte_30_solde" ? Math.round((totalFcfa * 30) / 100) : totalFcfa;

  const paiement =
    d.modePaiement === "mobile_money_total" || d.modePaiement === "acompte_30_solde"
      ? await initialiserLienPaiementUemoa({
          referenceCommande: reference,
          montantFcfa: acompteFcfa,
          pays: d.pays,
          clientNom: d.clientNom,
          clientTelephone: d.clientTelephone,
          clientEmail: d.clientEmail,
          description: `Commande Cultiso ${reference} (${sousCommandesCalculees.length} vendeur(s))`,
          callbackUrl: `${new URL(req.url).origin}/marche/suivi?ref=${encodeURIComponent(reference)}`,
        })
      : null;

  const service = creerClientMarcheService();
  let persiste = false;
  if (service) {
    const suiviTokenHash = crypto
      .createHash("sha256")
      .update(`${reference}:${d.clientTelephone}`)
      .digest("hex");

    const { data: cmd, error: errCmd } = await service
      .schema("marche")
      .from("commandes")
      .insert({
        reference,
        client_nom: d.clientNom,
        client_telephone: d.clientTelephone,
        client_email: d.clientEmail ?? null,
        pays: d.pays,
        adresse_livraison: d.adresseLivraison,
        mode_logistique: d.modeLogistique,
        mode_paiement: d.modePaiement,
        operateur_mobile_money: d.operateurMobileMoney ?? null,
        agregateur_paiement: paiement?.agregateur ?? "manuel",
        agregateur_reference: paiement?.transactionReference ?? null,
        lien_paiement_url: paiement?.lienPaiementUrl ?? null,
        sous_total_fcfa: sousTotalProduits,
        frais_livraison_fcfa: totalFraisLivraison,
        consignes_fcfa: totalConsignes,
        total_fcfa: totalFcfa,
        acompte_fcfa: acompteFcfa,
        statut_paiement: "en_attente",
        suivi_token_hash: suiviTokenHash,
      })
      .select("id")
      .single();

    if (!errCmd && cmd?.id) {
      const lignesSousCmd = sousCommandesCalculees.map((sc) => ({
        commande_id: cmd.id,
        boutique_id: sc.boutiqueId,
        reference_lot: sc.referenceLot,
        lignes_json: sc.lignes,
        montant_initial_fcfa: sc.repartition.montantBrutFcfa,
        montant_final_fcfa: sc.repartition.montantBrutFcfa,
        commission_plateforme_fcfa: sc.repartition.commissionPlateformeFcfa,
        part_livreur_fcfa: sc.repartition.partLivreurFcfa,
        net_vendeur_fcfa: sc.repartition.netVendeurFcfa,
        code_otp_hash: sc.otp.codeHash,
      }));
      const { error: errSc } = await service.schema("marche").from("sous_commandes").insert(lignesSousCmd);
      persiste = !errSc;
    }
  }

  return json(
    {
      reference,
      totalFcfa,
      sousTotalProduitsFcfa: sousTotalProduits,
      fraisLivraisonFcfa: totalFraisLivraison,
      consignesFcfa: totalConsignes,
      acompteFcfa,
      paiement,
      sousCommandes: sousCommandesCalculees.map((sc) => ({
        referenceLot: sc.referenceLot,
        boutiqueId: sc.boutiqueId,
        repartition: sc.repartition,
        enginRecommande: sc.livraison.enginRecommande,
        delaiEstime: sc.livraison.delaiEstime,
        codeOtpReception: sc.otp.codeClair,
      })),
      persiste,
    },
    201,
  );
}
