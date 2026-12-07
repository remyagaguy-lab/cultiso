// Moteur pur Point B WhatsApp, Prompts Affiche Pro (ChatGPT / Gemini) & règles multi-pays UEMOA + Guinée.
import type { CategorieMarcheId, PaysUemoa, RoleActeurMarche } from "@/lib/demo/marche-catalogue";

export type FormatAffichePro = "statut_9_16" | "groupe_1_1" | "catalogue_4_5";
export type StyleAffichePro = "marche_terroir" | "studio_horeca" | "promo_flash";
export type CanalFinalisationCommande = "mobile_money_lien" | "acompte_30" | "whatsapp_direct";
export type ModeLivraisonMarche = "retrait_ferme" | "tournee_cluster" | "express_24h";

export interface PaysUemoaConfig {
  code: PaysUemoa;
  nom: string;
  indicatif: string;
  operateursMobileMoney: readonly string[];
  agregateursSansRccm: readonly string[];
  zonesCluster: readonly string[];
  fraisBaseFcfa: number;
}

export const PAYS_UEMOA_CONFIG: Record<PaysUemoa, PaysUemoaConfig> = {
  TG: {
    code: "TG",
    nom: "Togo",
    indicatif: "+228",
    operateursMobileMoney: ["Mixx by Yas (T-Money)", "Flooz (Moov Africa)"],
    agregateursSansRccm: ["FedaPay (Sandbox / Individuel)", "PayGate Global"],
    zonesCluster: ["Lomé · Agoè · Baguida", "Kpalimé · Kloto", "Atakpamé · Plateaux", "Tsévié · Maritime"],
    fraisBaseFcfa: 2000,
  },
  BJ: {
    code: "BJ",
    nom: "Bénin",
    indicatif: "+229",
    operateursMobileMoney: ["MTN MoMo Bénin", "Moov Money Bénin", "Celtiis Cash"],
    agregateursSansRccm: ["FedaPay (Bénin)", "KKiaPay"],
    zonesCluster: ["Cotonou · Calavi", "Porto-Novo · Ouémé", "Parakou · Borgou"],
    fraisBaseFcfa: 2500,
  },
  CI: {
    code: "CI",
    nom: "Côte d'Ivoire",
    indicatif: "+225",
    operateursMobileMoney: ["Wave CI", "Orange Money CI", "MTN MoMo CI"],
    agregateursSansRccm: ["PayDunya", "CinetPay"],
    zonesCluster: ["Abidjan · Yopougon · Cocody", "Bouaké · Gbêkê", "Korhogo · Savanes"],
    fraisBaseFcfa: 3000,
  },
  SN: {
    code: "SN",
    nom: "Sénégal",
    indicatif: "+221",
    operateursMobileMoney: ["Wave Sénégal", "Orange Money Sénégal", "Free Money"],
    agregateursSansRccm: ["PayDunya", "Wave Business"],
    zonesCluster: ["Dakar · Pikine · Rufisque", "Thiès · Niayes", "Saint-Louis · Vallée"],
    fraisBaseFcfa: 3000,
  },
  GN: {
    code: "GN",
    nom: "Guinée",
    indicatif: "+224",
    operateursMobileMoney: ["Orange Money Guinée", "MTN MoMo Guinée"],
    agregateursSansRccm: ["Lien Mobile Money & Validation WhatsApp"],
    zonesCluster: ["Conakry · Coyah", "Kindia · Basse-Guinée", "Kankan · Haute-Guinée"],
    fraisBaseFcfa: 3500,
  },
};

export const LISTE_PAYS_UEMOA: readonly PaysUemoaConfig[] = [
  PAYS_UEMOA_CONFIG.TG,
  PAYS_UEMOA_CONFIG.BJ,
  PAYS_UEMOA_CONFIG.CI,
  PAYS_UEMOA_CONFIG.SN,
  PAYS_UEMOA_CONFIG.GN,
];

export const COMMUNAUTES_WHATSAPP_DEFAUT = {
  partenaireBifera: {
    nom: "BIFERA · Marché des Produits Agricoles",
    relation: "Partenaire fondateur (> 500 membres sous-régionaux)",
    lienInvitation: "https://chat.whatsapp.com/HHin0EAig7XBL3oM0RUOMa",
    noteGouvernance: "Marques partenaires distinctes — aucun fusionnement, prospection & flux partagés.",
  },
  cultisoCommunaute: {
    nom: "Marché Agricole · Communauté Cultiso",
    relation: "Espace d'échanges directs (#Vends, #JeCherche, commandes)",
    lienInvitation: "https://chat.whatsapp.com/FCi0cFFFSBj6Tx8mHCIxbI?s=cl&p=a&iam=2",
    noteGouvernance: "Groupe interactif d'annonces produits et mises en relation (Point B).",
  },
  chaineOfficielle: {
    nom: "Chaîne WhatsApp officielle Cultiso",
    relation: "Diffusion unidirectionnelle (mercuriales, alertes & annonces)",
    lienInvitation: "https://whatsapp.com/channel/0029VaB5rz57oQhm5fFmdi3h",
    noteGouvernance: "Suivi des cours des prix agricoles, campagnes et actualités officielles.",
  },
} as const;

export const FORMATS_AFFICHE_PRO: Record<
  FormatAffichePro,
  { libelle: string; ratio: string; usage: string; zoneSecurite: string }
> = {
  statut_9_16: {
    libelle: "Statut WhatsApp (9:16)",
    ratio: "9:16 vertical (1080×1920 px)",
    usage: "Statuts WhatsApp Business & Stories",
    zoneSecurite: "Laisser les 20 % inférieurs épurés pour le sticker de lien ou la barre de réponse WhatsApp.",
  },
  groupe_1_1: {
    libelle: "Post Groupe WhatsApp (1:1)",
    ratio: "1:1 carré (1080×1080 px)",
    usage: "Partage direct dans BIFERA & groupes pros",
    zoneSecurite: "Garder le produit centré dans un carré net, prix lisible même en vignette compressée sur 3G.",
  },
  catalogue_4_5: {
    libelle: "Fiche Catalogue (4:5)",
    ratio: "4:5 portrait (1080×1350 px)",
    usage: "Catalogue WhatsApp Business & réseaux",
    zoneSecurite: "Bloc prix + badge de disponibilité dans le tiers supérieur droit sans masquer le produit.",
  },
};

export const STYLES_AFFICHE_PRO: Record<
  StyleAffichePro,
  { libelle: string; directionArtistique: string; paletteTypo: string }
> = {
  marche_terroir: {
    libelle: "Terroir Authentique",
    directionArtistique:
      "Photographie éditoriale chaleureuse en lumière du matin naturelle, cagette en bois brut ou sac toile jute sur table de marché propre, arrière-plan flou f/2.8.",
    paletteTypo:
      "Fond lin minéral clair (#FAF9F6), titre bold vert forêt (#0F4D3F), pastille prix jaune ambre (#E8A825), typographie géométrique très lisible.",
  },
  studio_horeca: {
    libelle: "Studio Pro HORECA & Export",
    directionArtistique:
      "Mise en scène studio propre sur pierre ardoise ou bois clair, éclairage latéral doux mettant en valeur calibre, fraîcheur et hygiène alimentaire B2B.",
    paletteTypo:
      "Contraste élevé blanc cassé & vert profond (#113B30), tableau de tarifs dégressifs épuré pour chefs, hôtels et acheteurs gros.",
  },
  promo_flash: {
    libelle: "Récolte / Lot Urgent Flash",
    directionArtistique:
      "Plan rapproché dynamique du lot prêt au départ, badges d'urgence mesurés sans surcharge visuelle, lisibilité immédiate sur écran smartphone.",
    paletteTypo:
      "Accent terracotta / ambre net pour le bandeau disponibilité + prix barré et tarif direct mis en avant.",
  },
};

export interface EntreePromptAffichePro {
  titreProduit: string;
  prixFcfa: number;
  unite: string;
  prixHorecaFcfa?: number;
  prixGrosFcfa?: number;
  quantiteDisponible: string;
  ville: string;
  pays: PaysUemoa;
  vendeurNom: string;
  roleActeur?: RoleActeurMarche | string;
  poidsVariable?: boolean;
  preventeJours?: number;
  format: FormatAffichePro;
  style: StyleAffichePro;
  referenceBoutique?: string;
}

export function formatFcfaEntier(montant: number): string {
  const arrondi = Math.round(Number.isFinite(montant) ? montant : 0);
  return `${arrondi.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} FCFA`;
}

export function genererPromptAffichePro(entree: EntreePromptAffichePro): string {
  const fmt = FORMATS_AFFICHE_PRO[entree.format];
  const sty = STYLES_AFFICHE_PRO[entree.style];
  const paysInfo = PAYS_UEMOA_CONFIG[entree.pays];
  const prixPrincipal = `${formatFcfaEntier(entree.prixFcfa)} / ${entree.unite}`;

  const lignesPrix: string[] = [`- Tarif principal : "${prixPrincipal}"`];
  if (entree.prixHorecaFcfa && entree.prixHorecaFcfa > 0) {
    lignesPrix.push(`- Tarif HORECA récurrent : "${formatFcfaEntier(entree.prixHorecaFcfa)} / ${entree.unite}"`);
  }
  if (entree.prixGrosFcfa && entree.prixGrosFcfa > 0) {
    lignesPrix.push(`- Tarif Gros / Lot : "${formatFcfaEntier(entree.prixGrosFcfa)} / ${entree.unite}"`);
  }

  const mentionsSpecifiques: string[] = [
    entree.preventeJours && entree.preventeJours > 0
      ? `Badge haut : "PRÉ-VENTE J-${entree.preventeJours} · RÉSERVATION OUVERTE"`
      : `Badge haut : "DISPONIBLE · ${entree.quantiteDisponible.toUpperCase()}"`,
  ];
  if (entree.poidsVariable) {
    mentionsSpecifiques.push(`Note discrète : "Pesée exacte confirmée avant lien Mobile Money"`);
  }

  return [
    `[À coller dans ChatGPT Images / Gemini · Génération d'affiche Design Pro]`,
    ``,
    `Créer une affiche publicitaire agricole professionnelle ultra-lisible au format ${fmt.ratio} (${fmt.usage}).`,
    ``,
    `SUJET & SCÈNE :`,
    `- Produit central mis en valeur : ${entree.titreProduit}.`,
    `- Rôle & vendeur : ${entree.vendeurNom} (${entree.ville}, ${paysInfo.nom}).`,
    `- Direction photo : ${sty.directionArtistique}`,
    `- Palette & hiérarchie : ${sty.paletteTypo}`,
    `- Contrainte mobile Afrique de l'Ouest : ${fmt.zoneSecurite}`,
    ``,
    `TEXTES EXACTS À AFFICHER EN FRANÇAIS (ORTHOGRAPHE STRICTE, ZÉRO FAUTE) :`,
    `- ${mentionsSpecifiques.join("\n- ")}`,
    `- Titre principal : "${entree.titreProduit}"`,
    ...lignesPrix,
    `- Localisation & livraison : "${entree.ville} (${paysInfo.nom}) · Livraison Express ou Tournée Cluster"`,
    `- Bouton CTA en bas : "Commander sur WhatsApp · ${paysInfo.operateursMobileMoney[0]}"`,
    entree.referenceBoutique ? `- Signature sobre : "${entree.referenceBoutique} · Cultiso Marché"` : `- Signature sobre : "Cultiso Marché × Réseau BIFERA"`,
    ``,
    `GARDE-FOUS VISUELS :`,
    `- Aucune faute d'orthographe, aucun faux texte illisible ni filigrane IA.`,
    `- Visuel sobre, réaliste et crédible pour acheteurs professionnels (restaurants, grossistes, éleveurs, ménages).`,
  ].join("\n");
}

export interface EntreeMessageWhatsAppProduit {
  titreProduit: string;
  categorie?: CategorieMarcheId;
  prixFcfa: number;
  unite: string;
  prixHorecaFcfa?: number;
  prixGrosFcfa?: number;
  quantiteDisponible: string;
  ville: string;
  pays: PaysUemoa;
  vendeurNom: string;
  delaiLivraison: string;
  poidsVariable?: boolean;
  preventeJours?: number;
  lienProduitCultiso?: string;
}

export function genererMessageWhatsAppProduit(entree: EntreeMessageWhatsAppProduit): string {
  const paysInfo = PAYS_UEMOA_CONFIG[entree.pays];
  const entete =
    entree.preventeJours && entree.preventeJours > 0
      ? `*PRÉ-VENTE J-${entree.preventeJours} · ${entree.titreProduit}*`
      : `*DISPONIBLE · ${entree.titreProduit}*`;

  const tarifs = [`- Tarif direct : ${formatFcfaEntier(entree.prixFcfa)} / ${entree.unite}`];
  if (entree.prixHorecaFcfa && entree.prixHorecaFcfa > 0) {
    tarifs.push(`- Tarif HORECA récurrent : ${formatFcfaEntier(entree.prixHorecaFcfa)} / ${entree.unite}`);
  }
  if (entree.prixGrosFcfa && entree.prixGrosFcfa > 0) {
    tarifs.push(`- Tarif Gros / Enlèvement : ${formatFcfaEntier(entree.prixGrosFcfa)} / ${entree.unite}`);
  }

  const lignes = [
    entete,
    `Vendeur : ${entree.vendeurNom} (${entree.ville}, ${paysInfo.nom})`,
    `Volume disponible : ${entree.quantiteDisponible}`,
    ...tarifs,
    `Livraison / Retrait : ${entree.delaiLivraison}`,
    `Paiement accepté : ${paysInfo.operateursMobileMoney.join(", ")} (ou acompte 30 %)`,
  ];

  if (entree.poidsVariable) {
    lignes.push(`Note pesée : Confirmation du poids exact sur balance avant envoi du lien Mobile Money.`);
  }
  if (entree.lienProduitCultiso) {
    lignes.push(`Fiche complète Cultiso : ${entree.lienProduitCultiso}`);
  }
  lignes.push(`Répondez avec votre quantité et votre quartier pour bloquer votre lot.`);

  return lignes.join("\n");
}

export function construireLienWaMe(params: { telephone?: string; message: string }): string {
  const digits = (params.telephone ?? "").replace(/\D+/g, "");
  const texteEncode = encodeURIComponent(params.message);
  return digits.length >= 6 ? `https://wa.me/${digits}?text=${texteEncode}` : `https://wa.me/?text=${texteEncode}`;
}

export function genererMessageReponseDemande(params: {
  demandeTitre: string;
  acheteurNom: string;
  villeAcheteur: string;
  paysAcheteur: PaysUemoa;
  vendeurNom: string;
  prixProposeFcfaKg?: number;
  volumeDisponible?: string;
}): string {
  const paysInfo = PAYS_UEMOA_CONFIG[params.paysAcheteur];
  const lignes = [
    `Bonjour ${params.acheteurNom},`,
    `Suite à votre demande #JeCherche sur Cultiso Marché ("${params.demandeTitre}" à ${params.villeAcheteur}, ${paysInfo.nom}) :`,
    `- Fournisseur : ${params.vendeurNom}`,
  ];
  if (params.volumeDisponible) {
    lignes.push(`- Volume disponible : ${params.volumeDisponible}`);
  }
  if (params.prixProposeFcfaKg && params.prixProposeFcfaKg > 0) {
    lignes.push(`- Proposition tarifaire : ${formatFcfaEntier(params.prixProposeFcfaKg)} / kg`);
  }
  lignes.push(`- Paiement possible via ${paysInfo.operateursMobileMoney[0]} / lien FedaPay-PayDunya ou acompte 30 %.`);
  lignes.push(`Pouvons-nous valider la disponibilité et le créneau de livraison ?`);
  return lignes.join("\n");
}

export function genererMessageCommandeWhatsApp(params: {
  reference: string;
  articles: readonly { titre: string; varianteLibelle: string; quantite: number; sousTotalFcfa: number }[];
  pays: PaysUemoa;
  destination: string;
  modePaiement: string;
  modeLivraison: ModeLivraisonMarche;
  totalFcfa: number;
  acompteFcfa?: number;
  poidsAConfirmer?: boolean;
}): string {
  const paysInfo = PAYS_UEMOA_CONFIG[params.pays];
  const libelleLivraison =
    params.modeLivraison === "tournee_cluster"
      ? "Tournée Cluster quartier (Mar/Ven · frais réduits)"
      : params.modeLivraison === "express_24h"
        ? "Livraison Express 24 h"
        : "Retrait / Point relais partenaire";

  const lignes = [
    `*COMMANDE CULTISO MARCHÉ ${params.reference}*`,
    `Pays : ${paysInfo.nom} · Destination : ${params.destination}`,
    `Mode de livraison : ${libelleLivraison}`,
    ``,
    `Articles :`,
    ...params.articles.map(
      (a) => `- ${a.quantite}× ${a.titre} (${a.varianteLibelle}) = ${formatFcfaEntier(a.sousTotalFcfa)}`,
    ),
    ``,
    `Total : ${formatFcfaEntier(params.totalFcfa)}`,
    `Paiement choisi : ${params.modePaiement}`,
  ];

  if (params.acompteFcfa && params.acompteFcfa > 0) {
    const solde = Math.max(0, params.totalFcfa - params.acompteFcfa);
    lignes.push(`Échéancier : Acompte 30 % (${formatFcfaEntier(params.acompteFcfa)}) + Solde livraison (${formatFcfaEntier(solde)})`);
  }
  if (params.poidsAConfirmer) {
    lignes.push(`Validation préalable : Lot à poids variable — merci de confirmer le poids exact et le stock avant génération du lien Mobile Money.`);
  }
  return lignes.join("\n");
}

export function calculerAcompteEtSolde(
  totalFcfa: number,
  tauxAcomptePct = 30,
): { acompteFcfa: number; soldeFcfa: number } {
  const net = Math.max(0, Math.round(Number.isFinite(totalFcfa) ? totalFcfa : 0));
  const taux = Math.min(90, Math.max(5, tauxAcomptePct));
  const acompteFcfa = Math.round((net * taux) / 100);
  return { acompteFcfa, soldeFcfa: Math.max(0, net - acompteFcfa) };
}

export interface ResultatNoteRapideProduit {
  libelle: string;
  categorie: Exclude<CategorieMarcheId, "toutes">;
  stockKg: number;
  prixFcfaKg: number;
  delaiLivraison: string;
  ville: string;
  pays: PaysUemoa;
  poidsVariable: boolean;
  resumeAnalyse: string;
}

/**
 * Analyse une note rapide (dictée vocale ou message WhatsApp) du type :
 * « 120 poulets prêts vendredi à Agoè, 3500 FCFA »
 */
export function parserNoteRapideProduit(texteBrut: string): ResultatNoteRapideProduit {
  const propre = texteBrut.trim();
  const s = propre
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

  // Catégorie & indicateur poids variable
  let categorie: Exclude<CategorieMarcheId, "toutes"> = "legumes";
  let poidsVariable = false;
  if (/poulet|volaille|pintade|canard|poussin|tilapia|clarias|poisson|porc|lapin|oeuf/.test(s)) {
    categorie = "elevage";
    poidsVariable = !/oeuf/.test(s);
  } else if (/npk|uree|engrais|semence|aliment|ponte|provende|veto|vaccin|phyto/.test(s)) {
    categorie = "intrants";
  } else if (/gari|huile|farine|jus|soja|tapioca|beurre|pate/.test(s)) {
    categorie = "transformation";
  } else if (/mais|riz|mil|sorgho|manioc|igname|ni[e]be/.test(s)) {
    categorie = "cereales";
  } else if (/ananas|mangue|papaye|banane|pasteque|avocat/.test(s)) {
    categorie = "fruits";
  } else if (/chambre froide|isotherme|frigo|motoculteur|broyeur|tricycle|camion|location|transport/.test(s)) {
    categorie = "machines_froid";
  } else if (/bsf|larve|compost|fiente|biochar|organique/.test(s)) {
    categorie = "economie_circulaire";
  }

  // Pays & ville détectés
  let pays: PaysUemoa = "TG";
  let ville = "Lomé";
  if (/cotonou|calavi|parakou|porto-novo|benin/.test(s)) {
    pays = "BJ";
    ville = /parakou/.test(s) ? "Parakou" : /calavi/.test(s) ? "Abomey-Calavi" : "Cotonou";
  } else if (/abidjan|bouake|korhogo|yopougon|cote d'ivoire/.test(s)) {
    pays = "CI";
    ville = /bouake/.test(s) ? "Bouaké" : /korhogo/.test(s) ? "Korhogo" : "Abidjan";
  } else if (/dakar|thies|saint-louis|senegal/.test(s)) {
    pays = "SN";
    ville = /thies/.test(s) ? "Thiès" : "Dakar";
  } else if (/conakry|kindia|kankan|guinee/.test(s)) {
    pays = "GN";
    ville = /kindia/.test(s) ? "Kindia" : "Conakry";
  } else if (/agoe/.test(s)) {
    ville = "Lomé · Agoè";
  } else if (/kpalime|kloto/.test(s)) {
    ville = "Kpalimé";
  } else if (/atakpame/.test(s)) {
    ville = "Atakpamé";
  } else if (/tsevie/.test(s)) {
    ville = "Tsévié";
  }

  // Extraction prix (ex. "3500 FCFA", "280 F/kg", "24 500 F")
  const matchPrix = propre.match(/(\d[\d\s]{1,7})\s*(?:fcfa|cfa|f\b|fr)/i);
  const prixBrut = matchPrix ? Number(matchPrix[1].replace(/\s+/g, "")) : 0;
  const prixFcfaKg = Number.isFinite(prixBrut) && prixBrut >= 50 ? prixBrut : 1500;

  // Extraction volume / quantité (tonnes, kg, sujets/poulets, sacs)
  let stockKg = 100;
  const matchTonnes = propre.match(/(\d+(?:[.,]\d+)?)\s*(?:t\b|tonnes?)/i);
  const matchKg = propre.match(/(\d+(?:[.,]\d+)?)\s*kg/i);
  const matchSacs = propre.match(/(\d+)\s*sacs?/i);
  const matchUnites = propre.match(/^(\d+)\s+([a-zà-ÿ]+)/i) ?? propre.match(/(\d+)\s+(?:poulets?|sujets?|plateaux?|caisses?|bidons?)/i);

  if (matchTonnes) {
    stockKg = Math.max(10, Math.round(Number(matchTonnes[1].replace(",", ".")) * 1000));
  } else if (matchKg) {
    stockKg = Math.max(1, Math.round(Number(matchKg[1].replace(",", "."))));
  } else if (matchSacs) {
    stockKg = Math.max(25, Number(matchSacs[1]) * 50);
  } else if (matchUnites) {
    const n = Number(matchUnites[1]);
    stockKg = /poulet|sujet|canard|pintade/.test(s) ? Math.max(2, n * 2) : Math.max(10, n);
  }

  // Délai
  let delaiLivraison = "Livraison 24–48 h";
  if (/aujourd'hui|ce soir|immediat|urgent/.test(s)) {
    delaiLivraison = "Livraison 24 h";
  } else if (/vendredi|jeudi|mercredi|samedi|demain|lundi|mardi/.test(s)) {
    const matchJour = s.match(/(aujourd'hui|demain|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche)/);
    delaiLivraison = matchJour ? `Prêt ${matchJour[1]}` : "Expédition sous 48 h";
  }

  // Libellé propre
  const premierSegment = propre.split(/[,.;]/)[0]?.trim() || "Lot agricole";
  const libelle =
    premierSegment.length > 68
      ? `${premierSegment.slice(0, 65).trim()}…`
      : premierSegment.charAt(0).toUpperCase() + premierSegment.slice(1);

  return {
    libelle,
    categorie,
    stockKg,
    prixFcfaKg,
    delaiLivraison,
    ville,
    pays,
    poidsVariable,
    resumeAnalyse: `Détecté : ${libelle} · ${stockKg} kg estimés · ${formatFcfaEntier(prixFcfaKg)} · ${ville} (${PAYS_UEMOA_CONFIG[pays].nom})`,
  };
}
