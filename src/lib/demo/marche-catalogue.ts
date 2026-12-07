// Données et types de la Place de marché Cultiso (côté acheteur, catalogue visuel, variantes, suivi en direct).
import type { ProduitBoutique } from "./types";

export type CategorieMarcheId =
  | "toutes"
  | "elevage"
  | "intrants"
  | "transformation"
  | "legumes"
  | "cereales"
  | "fruits"
  | "machines_froid"
  | "economie_circulaire";

export type PaysUemoa = "TG" | "BJ" | "CI" | "SN" | "GN";

export type RoleActeurMarche =
  | "agro_fournisseur"
  | "producteur_animal"
  | "producteur_vegetal"
  | "transformateur"
  | "horeca"
  | "logistique_froid"
  | "economie_circulaire";

export const ROLES_ACTEURS_MARCHE: Record<RoleActeurMarche, string> = {
  agro_fournisseur: "Agro-fournisseur & Véto",
  producteur_animal: "Élevage & Pisciculture",
  producteur_vegetal: "Producteur végétal",
  transformateur: "Agro-transformateur",
  horeca: "HORECA & Restauration",
  logistique_froid: "Machines, Froid & Transport",
  economie_circulaire: "Économie circulaire (BSF & Compost)",
};

export interface CategorieMarche {
  id: CategorieMarcheId;
  libelle: string;
  image: string;
}

export const CATEGORIES_MARCHE: readonly CategorieMarche[] = [
  { id: "toutes", libelle: "Tout voir", image: "/images/marche/legumes.jpg" },
  { id: "elevage", libelle: "Élevage & Pisciculture", image: "/images/marche/poulet.jpg" },
  { id: "intrants", libelle: "Intrants, Aliments & Véto", image: "/images/marche/engrais.jpg" },
  { id: "transformation", libelle: "Agro-transformation", image: "/images/marche/gari.jpg" },
  { id: "legumes", libelle: "Légumes & Maraîchage", image: "/images/marche/tomate.jpg" },
  { id: "cereales", libelle: "Céréales & Tubercules", image: "/images/marche/mais.jpg" },
  { id: "fruits", libelle: "Fruits frais", image: "/images/marche/ananas.jpg" },
  { id: "machines_froid", libelle: "Machines, Froid & Logistique", image: "/images/marche/engrais.jpg" },
  { id: "economie_circulaire", libelle: "Compost, BSF & Bio-intrants", image: "/images/marche/manioc.jpg" },
];

export type SegmentTarif = "detail" | "horeca" | "gros";

export interface PalierPrixOffre {
  segment: SegmentTarif;
  libelle: string;
  prixFcfa: number;
  minQuantiteLabel: string;
}

export interface VarianteOffre {
  id: string;
  libelle: string;
  poidsKg: number;
  prixFcfa: number;
  prixBarreFcfa?: number;
}

export interface AvisOffre {
  id: string;
  auteur: string;
  ville: string;
  note: number;
  date: string;
  commentaire: string;
}

export interface OffreMarche {
  id: string;
  produitBoutiqueId?: string;
  titre: string;
  categorie: Exclude<CategorieMarcheId, "toutes">;
  roleActeur?: RoleActeurMarche;
  pays?: PaysUemoa;
  description: string;
  image: string;
  galerie: string[];
  vendeur: {
    id: string;
    nom: string;
    ville: string;
    region: string;
    pays?: PaysUemoa;
    verifie: boolean;
    note: number;
    nbAvis: number;
    estMonEntreprise?: boolean;
  };
  variantes: VarianteOffre[];
  paliersPrix?: PalierPrixOffre[];
  poidsVariable?: boolean;
  preventeJours?: number;
  besoinCultiplanCles?: string[];
  prixUnitaireRefFcfaKg?: number;
  remisePct?: number;
  stockDisponibleKg: number;
  statutStock: "en_stock" | "stock_bas" | "a_venir" | "epuise";
  disponibleDansJours?: number;
  delaiLivraison: string;
  specs: { label: string; valeur: string }[];
  avis: AvisOffre[];
  substitutionId?: string;
  originePrix: "saisie" | "reference" | "estimation";
}

export const GALERIE_IMAGES_DISPONIBLES = [
  { label: "Gari / Farine de manioc", value: "/images/marche/gari.jpg" },
  { label: "Tomates fraîches", value: "/images/marche/tomate.jpg" },
  { label: "Poulets de chair", value: "/images/marche/poulet.jpg" },
  { label: "Maïs grain jaune", value: "/images/marche/mais.jpg" },
  { label: "Œufs en plateaux", value: "/images/marche/oeufs.jpg" },
  { label: "Ananas frais", value: "/images/marche/ananas.jpg" },
  { label: "Mangues & bananes", value: "/images/marche/mangue.jpg" },
  { label: "Piments rouges", value: "/images/marche/piment.jpg" },
  { label: "Oignons & poivrons", value: "/images/marche/oignon.jpg" },
  { label: "Huile rouge artisanale", value: "/images/marche/huile.jpg" },
  { label: "Choux & légumes verts", value: "/images/marche/chou.jpg" },
  { label: "Manioc, compost & biomasse", value: "/images/marche/manioc.jpg" },
  { label: "Engrais, aliments & froid", value: "/images/marche/engrais.jpg" },
];

export function imagePourProduit(libelle: string, imagePersonnalisee?: string): string {
  if (imagePersonnalisee) return imagePersonnalisee;
  const s = libelle.toLowerCase();
  if (s.includes("gari") || s.includes("farine") || s.includes("soja")) return "/images/marche/gari.jpg";
  if (s.includes("tomate")) return "/images/marche/tomate.jpg";
  if (s.includes("poulet") || s.includes("volaille") || s.includes("tilapia") || s.includes("poisson")) return "/images/marche/poulet.jpg";
  if (s.includes("maïs") || s.includes("mais")) return "/images/marche/mais.jpg";
  if (s.includes("oeuf") || s.includes("œuf")) return "/images/marche/oeufs.jpg";
  if (s.includes("ananas")) return "/images/marche/ananas.jpg";
  if (s.includes("mangue")) return "/images/marche/mangue.jpg";
  if (s.includes("piment")) return "/images/marche/piment.jpg";
  if (s.includes("oignon")) return "/images/marche/oignon.jpg";
  if (s.includes("huile")) return "/images/marche/huile.jpg";
  if (s.includes("chou")) return "/images/marche/chou.jpg";
  if (s.includes("manioc") || s.includes("compost") || s.includes("bsf")) return "/images/marche/manioc.jpg";
  if (s.includes("engrais") || s.includes("npk") || s.includes("veto") || s.includes("aliment") || s.includes("froide") || s.includes("isotherme")) {
    return "/images/marche/engrais.jpg";
  }
  return "/images/marche/legumes.jpg";
}

export function categoriePourProduit(p: ProduitBoutique): Exclude<CategorieMarcheId, "toutes"> {
  const s = p.libelle.toLowerCase();
  if (s.includes("gari") || s.includes("huile") || s.includes("farine") || s.includes("jus")) return "transformation";
  if (s.includes("poulet") || s.includes("oeuf") || s.includes("œuf") || s.includes("poisson") || s.includes("tilapia")) return "elevage";
  if (s.includes("tomate") || s.includes("piment") || s.includes("oignon") || s.includes("chou")) return "legumes";
  if (s.includes("ananas") || s.includes("mangue")) return "fruits";
  if (s.includes("engrais") || s.includes("semence") || s.includes("aliment") || s.includes("véto")) return "intrants";
  if (s.includes("froide") || s.includes("isotherme") || s.includes("tricycle") || s.includes("machine")) return "machines_froid";
  if (s.includes("compost") || s.includes("bsf") || s.includes("larve") || s.includes("fiente")) return "economie_circulaire";
  return "cereales";
}

export const OFFRES_CATALOGUE_MARCHE: readonly OffreMarche[] = [
  {
    id: "off-gari-kloto",
    produitBoutiqueId: "bo-gari",
    titre: "Gari blanc fin de Kpalimé",
    categorie: "transformation",
    roleActeur: "transformateur",
    pays: "TG",
    description:
      "Gari blanc tamisé, séché au feu doux dans notre atelier de transformation de Kpalimé. Idéal pour la restauration collective, les ménages et la revente en gros.",
    image: "/images/marche/gari.jpg",
    galerie: ["/images/marche/gari.jpg", "/images/marche/manioc.jpg"],
    vendeur: {
      id: "ent-kloto",
      nom: "Domaine de Kloto",
      ville: "Kpalimé",
      region: "Plateaux",
      verifie: true,
      note: 4.9,
      nbAvis: 38,
      estMonEntreprise: true,
    },
    variantes: [
      { id: "var-gari-5", libelle: "Sachet 5 kg", poidsKg: 5, prixFcfa: 2350 },
      { id: "var-gari-25", libelle: "Sac 25 kg", poidsKg: 25, prixFcfa: 11250, prixBarreFcfa: 12500 },
      { id: "var-gari-50", libelle: "Sac 50 kg", poidsKg: 50, prixFcfa: 21500, prixBarreFcfa: 24000 },
    ],
    prixUnitaireRefFcfaKg: 275,
    remisePct: 10,
    stockDisponibleKg: 120,
    statutStock: "en_stock",
    delaiLivraison: "Livraison 24–48 h",
    specs: [
      { label: "Origine", valeur: "Kpalimé, Plateaux (Togo)" },
      { label: "Conditionnement", valeur: "Sac polypropylène doublé" },
      { label: "Taux d'humidité", valeur: "< 10 % (conservation 6 mois)" },
      { label: "Traçabilité", valeur: "Lot atelier gari · Domaine de Kloto" },
    ],
    avis: [
      {
        id: "av-1",
        auteur: "Kossi Mensah",
        ville: "Lomé",
        note: 5,
        date: "Il y a 4 jours",
        commentaire: "Grain fin, zéro sable, conditionnement propre pour notre cantine.",
      },
      {
        id: "av-2",
        auteur: "Restaurant de la colline",
        ville: "Kpalimé",
        note: 5,
        date: "Il y a 2 semaines",
        commentaire: "Livraison ponctuelle, qualité constante sur nos 3 dernières commandes.",
      },
    ],
    originePrix: "saisie",
  },
  {
    id: "off-tomate-kloto",
    produitBoutiqueId: "bo-tomate",
    titre: "Tomates fraîches récolte plein champ",
    categorie: "legumes",
    roleActeur: "producteur_vegetal",
    pays: "TG",
    description:
      "Tomates fermes récoltées à maturité optimale en caisse aérée pour limiter les pertes au transport.",
    image: "/images/marche/tomate.jpg",
    galerie: ["/images/marche/tomate.jpg", "/images/marche/legumes.jpg"],
    vendeur: {
      id: "ent-kloto",
      nom: "Domaine de Kloto",
      ville: "Kpalimé",
      region: "Plateaux",
      verifie: true,
      note: 4.7,
      nbAvis: 19,
      estMonEntreprise: true,
    },
    variantes: [
      { id: "var-tom-10", libelle: "Caisse 10 kg", poidsKg: 10, prixFcfa: 1500 },
      { id: "var-tom-25", libelle: "Panier 25 kg", poidsKg: 25, prixFcfa: 3750 },
    ],
    prixUnitaireRefFcfaKg: 150,
    stockDisponibleKg: 0,
    statutStock: "a_venir",
    disponibleDansJours: 28,
    delaiLivraison: "Précommande · Récolte J+28",
    specs: [
      { label: "Origine", valeur: "Parcelle P1, Kpalimé" },
      { label: "Calibre", valeur: "Moyen à gros, ferme" },
      { label: "Conditionnement", valeur: "Caisse bois ou panier tressé" },
      { label: "Traçabilité", valeur: "Cycle contre-saison en cours" },
    ],
    avis: [
      {
        id: "av-3",
        auteur: "Adjoavi D.",
        ville: "Atakpamé",
        note: 5,
        date: "Cycle précédent",
        commentaire: "Très bonne tenue à la cuisson, peu de fruits abîmés.",
      },
    ],
    substitutionId: "off-piment-tsevie",
    originePrix: "estimation",
  },
  {
    id: "off-poulet-kloto",
    produitBoutiqueId: "bo-poulet",
    titre: "Poulet de chair vif (lot ferme · pré-vente bande J-15)",
    categorie: "elevage",
    roleActeur: "producteur_animal",
    pays: "TG",
    description:
      "Poulets de chair élevés en bâtiment ventilé avec suivi sanitaire strict. Poids moyen vif de 1,8 à 2,1 kg. Pesée exacte confirmée sur balance avant validation Mobile Money.",
    image: "/images/marche/poulet.jpg",
    galerie: ["/images/marche/poulet.jpg", "/images/marche/oeufs.jpg"],
    vendeur: {
      id: "ent-kloto",
      nom: "Domaine de Kloto",
      ville: "Kpalimé",
      region: "Plateaux",
      pays: "TG",
      verifie: true,
      note: 4.8,
      nbAvis: 24,
      estMonEntreprise: true,
    },
    variantes: [
      { id: "var-pou-10", libelle: "Lot 10 kg (~5 sujets)", poidsKg: 10, prixFcfa: 20500 },
      { id: "var-pou-50", libelle: "Lot 50 kg (~25 sujets)", poidsKg: 50, prixFcfa: 99000, prixBarreFcfa: 102500 },
    ],
    paliersPrix: [
      { segment: "detail", libelle: "Détail", prixFcfa: 2050, minQuantiteLabel: "dès 10 kg" },
      { segment: "horeca", libelle: "HORECA récurrent", prixFcfa: 1950, minQuantiteLabel: "dès 50 kg/sem." },
      { segment: "gros", libelle: "Gros ferme", prixFcfa: 1850, minQuantiteLabel: "dès 150 kg" },
    ],
    poidsVariable: true,
    preventeJours: 15,
    prixUnitaireRefFcfaKg: 2050,
    stockDisponibleKg: 0,
    statutStock: "a_venir",
    disponibleDansJours: 15,
    delaiLivraison: "Pré-vente bande · Réservation J-15",
    specs: [
      { label: "Origine", valeur: "Poulailler 1, Kpalimé" },
      { label: "Âge à la vente", valeur: "42–45 jours" },
      { label: "Suivi sanitaire", valeur: "Calendrier vaccinal respecté" },
      { label: "Enlèvement", valeur: "Ferme ou livraison cage" },
    ],
    avis: [],
    substitutionId: "off-oeufs-atakpame",
    originePrix: "estimation",
  },
  {
    id: "off-mais-atakpame",
    titre: "Maïs grain jaune sec trié",
    categorie: "cereales",
    roleActeur: "producteur_vegetal",
    pays: "TG",
    description:
      "Maïs grain jaune nettoyé et séché, prêt pour la provenderie, la transformation ou la consommation humaine.",
    image: "/images/marche/mais.jpg",
    galerie: ["/images/marche/mais.jpg", "/images/marche/gari.jpg"],
    vendeur: {
      id: "ven-coop-plateaux",
      nom: "Coopérative Grain d'Or (fictive)",
      ville: "Atakpamé",
      region: "Plateaux",
      verifie: true,
      note: 4.8,
      nbAvis: 46,
    },
    variantes: [
      { id: "var-mais-50", libelle: "Sac 50 kg", poidsKg: 50, prixFcfa: 13500, prixBarreFcfa: 15000 },
      { id: "var-mais-100", libelle: "Sac 100 kg", poidsKg: 100, prixFcfa: 26000, prixBarreFcfa: 29000 },
    ],
    prixUnitaireRefFcfaKg: 270,
    remisePct: 10,
    stockDisponibleKg: 2400,
    statutStock: "en_stock",
    delaiLivraison: "Livraison 24–72 h",
    specs: [
      { label: "Origine", valeur: "Ogou, Plateaux" },
      { label: "Humidité", valeur: "12,5 % mesurée" },
      { label: "Impuretés", valeur: "< 1 % (tri mécanique)" },
      { label: "Usage", valeur: "Alimentation animale & farine" },
    ],
    avis: [
      {
        id: "av-4",
        auteur: "Provenderie de Kpalimé",
        ville: "Kpalimé",
        note: 5,
        date: "Il y a 6 jours",
        commentaire: "Maïs sec sans charançons, parfait pour nos formulations poulet de chair.",
      },
    ],
    originePrix: "reference",
  },
  {
    id: "off-oeufs-atakpame",
    titre: "Œufs frais de ferme (plateaux de 30)",
    categorie: "elevage",
    roleActeur: "producteur_animal",
    pays: "TG",
    description:
      "Œufs roux calibrés pondus du jour, emballés en plateaux alvéolés renforcés pour les hôtels, boulangeries et grossistes.",
    image: "/images/marche/oeufs.jpg",
    galerie: ["/images/marche/oeufs.jpg", "/images/marche/poulet.jpg"],
    vendeur: {
      id: "ven-avipole",
      nom: "Ferme Avicole des Plateaux (fictive)",
      ville: "Atakpamé",
      region: "Plateaux",
      verifie: true,
      note: 4.9,
      nbAvis: 62,
    },
    variantes: [
      { id: "var-oeuf-5", libelle: "5 plateaux (150 œufs)", poidsKg: 9, prixFcfa: 10500 },
      { id: "var-oeuf-10", libelle: "10 plateaux (300 œufs)", poidsKg: 18, prixFcfa: 20000, prixBarreFcfa: 21500 },
    ],
    remisePct: 7,
    stockDisponibleKg: 360,
    statutStock: "en_stock",
    delaiLivraison: "Livraison le jour même",
    specs: [
      { label: "Origine", valeur: "Atakpamé" },
      { label: "Calibre", valeur: "Moyen / Gros (58–65 g)" },
      { label: "Fraîcheur", valeur: "Collecte quotidienne" },
    ],
    avis: [],
    originePrix: "saisie",
  },
  {
    id: "off-ananas-tsevie",
    titre: "Ananas Pain de Sucre frais",
    categorie: "fruits",
    roleActeur: "producteur_vegetal",
    pays: "TG",
    description:
      "Ananas Pain de Sucre très sucrés récoltés dans la zone maritime, adaptés aux transformateurs de jus et aux marchés frais.",
    image: "/images/marche/ananas.jpg",
    galerie: ["/images/marche/ananas.jpg", "/images/marche/mangue.jpg"],
    vendeur: {
      id: "ven-zio",
      nom: "Verger du Zio (fictif)",
      ville: "Tsévié",
      region: "Maritime",
      verifie: true,
      note: 4.7,
      nbAvis: 31,
    },
    variantes: [
      { id: "var-ana-20", libelle: "Lot 20 kg (~15 fruits)", poidsKg: 20, prixFcfa: 7000 },
      { id: "var-ana-50", libelle: "Lot 50 kg (~38 fruits)", poidsKg: 50, prixFcfa: 16500, prixBarreFcfa: 18000 },
    ],
    remisePct: 8,
    stockDisponibleKg: 850,
    statutStock: "en_stock",
    delaiLivraison: "Livraison 24 h",
    specs: [
      { label: "Variété", valeur: "Pain de Sucre" },
      { label: "Brix moyen", valeur: "15–17 °Brix" },
      { label: "Récolte", valeur: "À la commande" },
    ],
    avis: [],
    originePrix: "saisie",
  },
  {
    id: "off-piment-tsevie",
    titre: "Piment rouge frais & oignons maraîchers",
    categorie: "legumes",
    roleActeur: "producteur_vegetal",
    pays: "TG",
    description:
      "Piment fort aromatique récolté en paniers ventilés pour la transformation en purée, le séchage ou la vente au détail.",
    image: "/images/marche/piment.jpg",
    galerie: ["/images/marche/piment.jpg", "/images/marche/oignon.jpg"],
    vendeur: {
      id: "ven-maraichers",
      nom: "Union Maraîchère de Notsè (fictive)",
      ville: "Notsè",
      region: "Plateaux",
      verifie: true,
      note: 4.6,
      nbAvis: 27,
    },
    variantes: [
      { id: "var-pim-10", libelle: "Panier 10 kg", poidsKg: 10, prixFcfa: 6500 },
      { id: "var-pim-25", libelle: "Sac filet 25 kg", poidsKg: 25, prixFcfa: 15000, prixBarreFcfa: 16500 },
    ],
    remisePct: 9,
    stockDisponibleKg: 240,
    statutStock: "en_stock",
    delaiLivraison: "Livraison 24–48 h",
    specs: [
      { label: "Origine", valeur: "Notsè, Plateaux" },
      { label: "Triage", valeur: "Fruits entiers sans taches" },
    ],
    avis: [],
    originePrix: "saisie",
  },
  {
    id: "off-huile-kpalime",
    titre: "Huile rouge de palme artisanale filtrée",
    categorie: "transformation",
    roleActeur: "transformateur",
    pays: "TG",
    description:
      "Huile de palme rouge pressée à chaud, filtrée et conditionnée en bidons neufs scellés pour restaurants et grossistes.",
    image: "/images/marche/huile.jpg",
    galerie: ["/images/marche/huile.jpg", "/images/marche/gari.jpg"],
    vendeur: {
      id: "ven-palmeraie",
      nom: "Huilerie de Kpélé (fictive)",
      ville: "Kpalimé",
      region: "Plateaux",
      verifie: false,
      note: 4.5,
      nbAvis: 14,
    },
    variantes: [
      { id: "var-huile-5", libelle: "Bidon 5 L", poidsKg: 5, prixFcfa: 5500 },
      { id: "var-huile-25", libelle: "Bidon 25 L", poidsKg: 25, prixFcfa: 26000 },
    ],
    stockDisponibleKg: 300,
    statutStock: "en_stock",
    delaiLivraison: "Livraison 48 h",
    specs: [
      { label: "Origine", valeur: "Kpélé, Plateaux" },
      { label: "Conditionnement", valeur: "Bidon scellé alimentaire" },
    ],
    avis: [],
    originePrix: "saisie",
  },
  {
    id: "off-npk-lome",
    titre: "Engrais NPK 15-15-15 (sac certifié 50 kg)",
    categorie: "intrants",
    roleActeur: "agro_fournisseur",
    pays: "TG",
    description:
      "Engrais granulé équilibré pour cultures maraîchères et vivrières (tomate, maïs, igname). Stock disponible en dépôt régional.",
    image: "/images/marche/engrais.jpg",
    galerie: ["/images/marche/engrais.jpg", "/images/marche/legumes.jpg"],
    vendeur: {
      id: "ven-intrants-lome",
      nom: "Agri-Intrants du Golfe (fictif)",
      ville: "Lomé",
      region: "Maritime",
      pays: "TG",
      verifie: true,
      note: 4.9,
      nbAvis: 54,
    },
    variantes: [
      { id: "var-npk-50", libelle: "Sac 50 kg", poidsKg: 50, prixFcfa: 24500 },
      { id: "var-npk-250", libelle: "Lot 5 sacs (250 kg)", poidsKg: 250, prixFcfa: 118000, prixBarreFcfa: 122500 },
    ],
    paliersPrix: [
      { segment: "detail", libelle: "Détail", prixFcfa: 490, minQuantiteLabel: "1 sac 50 kg" },
      { segment: "horeca", libelle: "Coopérative", prixFcfa: 472, minQuantiteLabel: "5 sacs+" },
      { segment: "gros", libelle: "Semi-gros", prixFcfa: 455, minQuantiteLabel: "20 sacs+" },
    ],
    besoinCultiplanCles: ["engrais_npk"],
    remisePct: 4,
    stockDisponibleKg: 4000,
    statutStock: "en_stock",
    delaiLivraison: "Livraison 24–48 h",
    specs: [
      { label: "Formule", valeur: "N 15 % · P2O5 15 % · K2O 15 %" },
      { label: "Conditionnement", valeur: "Sac étanche 50 kg" },
      { label: "Usage", valeur: "Fumure de fond & entretien" },
    ],
    avis: [],
    originePrix: "reference",
  },
  {
    id: "off-aliment-volaille-lome",
    titre: "Provende démarrage & finition volaille (sac 50 kg)",
    categorie: "intrants",
    roleActeur: "agro_fournisseur",
    pays: "TG",
    description:
      "Aliment complet granulé pour poulets de chair et pondeuses, formulé sans mycotoxines avec prémix vitaminé pour les fermes Cultima.",
    image: "/images/marche/mais.jpg",
    galerie: ["/images/marche/mais.jpg", "/images/marche/poulet.jpg"],
    vendeur: {
      id: "ven-provenderie-agoe",
      nom: "NutriFerme Agoè (fictive)",
      ville: "Lomé · Agoè",
      region: "Maritime",
      pays: "TG",
      verifie: true,
      note: 4.8,
      nbAvis: 41,
    },
    variantes: [
      { id: "var-ali-50", libelle: "Sac 50 kg", poidsKg: 50, prixFcfa: 19500 },
      { id: "var-ali-250", libelle: "Lot 5 sacs (250 kg)", poidsKg: 250, prixFcfa: 94000, prixBarreFcfa: 97500 },
    ],
    paliersPrix: [
      { segment: "detail", libelle: "Détail", prixFcfa: 390, minQuantiteLabel: "1 sac" },
      { segment: "horeca", libelle: "Éleveur suivi", prixFcfa: 376, minQuantiteLabel: "5 sacs+" },
      { segment: "gros", libelle: "Ferme / Gros", prixFcfa: 360, minQuantiteLabel: "20 sacs+" },
    ],
    besoinCultiplanCles: ["aliment_volaille"],
    remisePct: 4,
    stockDisponibleKg: 3500,
    statutStock: "en_stock",
    delaiLivraison: "Tournée Cluster Mar/Ven",
    specs: [
      { label: "Protéines brutes", valeur: "21 % (démarrage) / 19 % (finition)" },
      { label: "Origine", valeur: "Lomé · Agoè-Nyivé (Togo)" },
      { label: "Conditionnement", valeur: "Sac doublé 50 kg" },
    ],
    avis: [],
    originePrix: "saisie",
  },
  {
    id: "off-kit-veto-lome",
    titre: "Kit prophylaxie & vitamines démarrage bande (1 000 sujets)",
    categorie: "intrants",
    roleActeur: "agro_fournisseur",
    pays: "TG",
    description:
      "Pack complet anti-stress thermique, vitamine AD3E et électrolytes validé avec les vétérinaires partenaires pour les 21 premiers jours.",
    image: "/images/marche/engrais.jpg",
    galerie: ["/images/marche/engrais.jpg", "/images/marche/poulet.jpg"],
    vendeur: {
      id: "ven-veto-maritime",
      nom: "Pharmacie Véto du Plateau (fictive)",
      ville: "Lomé",
      region: "Maritime",
      pays: "TG",
      verifie: true,
      note: 4.9,
      nbAvis: 33,
    },
    variantes: [
      { id: "var-vet-1", libelle: "Pack 500 sujets (2 kg)", poidsKg: 2, prixFcfa: 14500 },
      { id: "var-vet-2", libelle: "Pack 1 000 sujets (4 kg)", poidsKg: 4, prixFcfa: 27000, prixBarreFcfa: 29000 },
    ],
    besoinCultiplanCles: ["soins_veto"],
    stockDisponibleKg: 120,
    statutStock: "en_stock",
    delaiLivraison: "Express 24 h (chaîne fraîche)",
    specs: [
      { label: "Protocole", valeur: "J1 à J21 · Démarrage bande" },
      { label: "Conservation", valeur: "Isotherme < 20 °C" },
    ],
    avis: [],
    originePrix: "saisie",
  },
  {
    id: "off-tilapia-benin",
    titre: "Tilapia & Clarias calibré (bacs fermiers · pré-vente J-15)",
    categorie: "elevage",
    roleActeur: "producteur_animal",
    pays: "BJ",
    description:
      "Poissons frais élevés en étangs et bacs hors-sol à Abomey-Calavi. Poids variable entre 350 g et 600 g pièce : pesée exacte sur balance avant lien de paiement Mobile Money.",
    image: "/images/marche/poulet.jpg",
    galerie: ["/images/marche/poulet.jpg", "/images/marche/huile.jpg"],
    vendeur: {
      id: "ven-aqua-calavi",
      nom: "AquaFerme de l'Ouémé (fictive)",
      ville: "Cotonou · Calavi",
      region: "Atlantique (Bénin)",
      pays: "BJ",
      verifie: true,
      note: 4.8,
      nbAvis: 29,
    },
    variantes: [
      { id: "var-til-10", libelle: "Caisse glacée 10 kg", poidsKg: 10, prixFcfa: 18500 },
      { id: "var-til-30", libelle: "Lot HORECA 30 kg", poidsKg: 30, prixFcfa: 52500, prixBarreFcfa: 55500 },
    ],
    paliersPrix: [
      { segment: "detail", libelle: "Détail", prixFcfa: 1850, minQuantiteLabel: "10 kg" },
      { segment: "horeca", libelle: "Maquis / Hôtels", prixFcfa: 1750, minQuantiteLabel: "30 kg+" },
      { segment: "gros", libelle: "Mareyeurs", prixFcfa: 1650, minQuantiteLabel: "100 kg+" },
    ],
    poidsVariable: true,
    preventeJours: 15,
    remisePct: 5,
    stockDisponibleKg: 420,
    statutStock: "en_stock",
    delaiLivraison: "Livraison sous glace 24 h",
    specs: [
      { label: "Origine", valeur: "Abomey-Calavi (Bénin)" },
      { label: "Calibre", valeur: "350–600 g / pièce" },
      { label: "Pesée", valeur: "Confirmation poids avant paiement" },
    ],
    avis: [],
    originePrix: "saisie",
  },
  {
    id: "off-soja-bouake",
    titre: "Soja torréfié & tourteau protéiné agro-alimentaire",
    categorie: "transformation",
    roleActeur: "transformateur",
    pays: "CI",
    description:
      "Soja décortiqué, torréfié et moulu pour ateliers alimentaires, cantines et fabricants d'aliments bétail/volaille en Côte d'Ivoire et corridor UEMOA.",
    image: "/images/marche/gari.jpg",
    galerie: ["/images/marche/gari.jpg", "/images/marche/mais.jpg"],
    vendeur: {
      id: "ven-soja-gbeke",
      nom: "Unité Agro-Transfo Gbêkê (fictive)",
      ville: "Bouaké",
      region: "Vallée du Bandama (CI)",
      pays: "CI",
      verifie: true,
      note: 4.7,
      nbAvis: 22,
    },
    variantes: [
      { id: "var-soj-25", libelle: "Sac 25 kg", poidsKg: 25, prixFcfa: 17500 },
      { id: "var-soj-100", libelle: "Lot 100 kg (4 sacs)", poidsKg: 100, prixFcfa: 66000, prixBarreFcfa: 70000 },
    ],
    paliersPrix: [
      { segment: "detail", libelle: "Atelier", prixFcfa: 700, minQuantiteLabel: "25 kg" },
      { segment: "horeca", libelle: "HORECA / Cantine", prixFcfa: 660, minQuantiteLabel: "100 kg+" },
      { segment: "gros", libelle: "Industrie", prixFcfa: 620, minQuantiteLabel: "1 tonne+" },
    ],
    remisePct: 6,
    stockDisponibleKg: 1800,
    statutStock: "en_stock",
    delaiLivraison: "Expédition corridor 48–72 h",
    specs: [
      { label: "Origine", valeur: "Bouaké (Côte d'Ivoire)" },
      { label: "Protéines", valeur: "42–44 % sur matière sèche" },
    ],
    avis: [],
    originePrix: "saisie",
  },
  {
    id: "off-froid-dakar",
    titre: "Location caisses isothermes & navette froide 24 h",
    categorie: "machines_froid",
    roleActeur: "logistique_froid",
    pays: "SN",
    description:
      "Service de transport sous température dirigée (+2 °C à +6 °C) et location de bacs isothermes 60 L pour maraîchers des Niayes, abattoirs et hôtels de Dakar.",
    image: "/images/marche/engrais.jpg",
    galerie: ["/images/marche/engrais.jpg", "/images/marche/tomate.jpg"],
    vendeur: {
      id: "ven-froid-niayes",
      nom: "Froid & Chaîne Niayes (fictive)",
      ville: "Dakar",
      region: "Dakar · Niayes (Sénégal)",
      pays: "SN",
      verifie: true,
      note: 4.9,
      nbAvis: 35,
    },
    variantes: [
      { id: "var-frd-1", libelle: "Pack 4 bacs 60 L / 24 h", poidsKg: 240, prixFcfa: 18000 },
      { id: "var-frd-2", libelle: "Navette utilitaire réfrigérée (1 course)", poidsKg: 600, prixFcfa: 35000 },
    ],
    stockDisponibleKg: 2400,
    statutStock: "en_stock",
    delaiLivraison: "Réservation créneau sous 4 h",
    specs: [
      { label: "Zone", valeur: "Dakar · Rufisque · Thiès" },
      { label: "Plage thermique", valeur: "+2 °C à +6 °C garantie" },
    ],
    avis: [],
    originePrix: "saisie",
  },
  {
    id: "off-bsf-kindia",
    titre: "Larves BSF séchées & compost organique criblé",
    categorie: "economie_circulaire",
    roleActeur: "economie_circulaire",
    pays: "GN",
    description:
      "Bio-protéines d'insectes (Mouche Soldat Noire) pour poissons/volailles et compost mûr tamisé issu du recyclage de sous-produits maraîchers et fruitiers.",
    image: "/images/marche/manioc.jpg",
    galerie: ["/images/marche/manioc.jpg", "/images/marche/engrais.jpg"],
    vendeur: {
      id: "ven-circ-kindia",
      nom: "BioCycle Kindia (fictive)",
      ville: "Kindia",
      region: "Basse-Guinée (Guinée)",
      pays: "GN",
      verifie: true,
      note: 4.8,
      nbAvis: 18,
    },
    variantes: [
      { id: "var-bsf-25", libelle: "Compost criblé sac 50 kg", poidsKg: 50, prixFcfa: 6500 },
      { id: "var-bsf-larve", libelle: "Larves BSF séchées 10 kg", poidsKg: 10, prixFcfa: 16000 },
    ],
    stockDisponibleKg: 1500,
    statutStock: "en_stock",
    delaiLivraison: "Livraison 48 h · Point relais",
    specs: [
      { label: "Origine", valeur: "Kindia (Guinée)" },
      { label: "Impact", valeur: "Économie circulaire zéro déchet" },
    ],
    avis: [],
    originePrix: "saisie",
  },
];

export interface BesoinPasserelleCultiplan {
  id: string;
  sourceModule: "Cultiplan" | "Cultima";
  cycleLibelle: string;
  besoinLibelle: string;
  offreIdRecommandee: string;
  varianteIdRecommandee: string;
  quantiteRecommandee: number;
  urgence: "haute" | "planifiee";
}

export const BESOINS_CULTIPLAN_PASSERELLE: readonly BesoinPasserelleCultiplan[] = [
  {
    id: "bes-npk",
    sourceModule: "Cultiplan",
    cycleLibelle: "Parcelle P1 · Tomates contre-saison",
    besoinLibelle: "Fumure NPK 15-15-15 (2 sacs de 50 kg pour repiquage J+12)",
    offreIdRecommandee: "off-npk-lome",
    varianteIdRecommandee: "var-npk-50",
    quantiteRecommandee: 2,
    urgence: "haute",
  },
  {
    id: "bes-provende",
    sourceModule: "Cultima",
    cycleLibelle: "Poulailler 1 · Bande chair 42 jours",
    besoinLibelle: "Provende finition volaille (2 sacs 50 kg avant sortie bande J-15)",
    offreIdRecommandee: "off-aliment-volaille-lome",
    varianteIdRecommandee: "var-ali-50",
    quantiteRecommandee: 2,
    urgence: "haute",
  },
  {
    id: "bes-veto",
    sourceModule: "Cultima",
    cycleLibelle: "Poulailler 1 · Prophylaxie démarrage",
    besoinLibelle: "Kit vitamines & électrolytes 500 sujets",
    offreIdRecommandee: "off-kit-veto-lome",
    varianteIdRecommandee: "var-vet-1",
    quantiteRecommandee: 1,
    urgence: "planifiee",
  },
];

export interface DemandeMarche {
  id: string;
  titre: string;
  categorie: Exclude<CategorieMarcheId, "toutes">;
  acheteurNom: string;
  typeAcheteur: "HORECA & Restauration" | "Agro-transformateur" | "Éleveur" | "Grossiste / Export";
  ville: string;
  pays: PaysUemoa;
  volumeCibleKg: number;
  engagementsKg: number;
  budgetPlafondFcfaKg?: number;
  delaiSouhaite: string;
  frequence: string;
  groupementEligible: boolean;
  notesQualite: string;
  publieeIlYa: string;
}

export const DEMANDES_MARCHE_DEMO: readonly DemandeMarche[] = [
  {
    id: "dem-horeca-lome",
    titre: "250 poulets plumés ou vifs calibrés 1,8 kg chaque semaine",
    categorie: "elevage",
    acheteurNom: "Collectif Hôtels & Traiteurs du Golfe",
    typeAcheteur: "HORECA & Restauration",
    ville: "Lomé",
    pays: "TG",
    volumeCibleKg: 450,
    engagementsKg: 260,
    budgetPlafondFcfaKg: 2150,
    delaiSouhaite: "Chaque vendredi matin",
    frequence: "Contrat récurrent hebdo",
    groupementEligible: true,
    notesQualite: "Pesée contradictoire à la livraison, certificat vaccinal bande exigé.",
    publieeIlYa: "Il y a 2 h (relais BIFERA)",
  },
  {
    id: "dem-mais-bouake",
    titre: "2 tonnes de maïs grain jaune sec (humidité < 13 %)",
    categorie: "cereales",
    acheteurNom: "Provenderie Centrale Gbêkê",
    typeAcheteur: "Éleveur",
    ville: "Bouaké",
    pays: "CI",
    volumeCibleKg: 2000,
    engagementsKg: 1100,
    budgetPlafondFcfaKg: 275,
    delaiSouhaite: "Sous 5 jours",
    frequence: "Mensuel",
    groupementEligible: true,
    notesQualite: "Sacs 50 ou 100 kg sans charançons. Paiement Mobile Money / PayDunya dès pesée pont-bascule.",
    publieeIlYa: "Il y a 5 h",
  },
  {
    id: "dem-tomate-cotonou",
    titre: "400 kg de tomates fermes en caisses aérées pour transformation purée",
    categorie: "legumes",
    acheteurNom: "Atelier Saveurs du Littoral",
    typeAcheteur: "Agro-transformateur",
    ville: "Cotonou",
    pays: "BJ",
    volumeCibleKg: 400,
    engagementsKg: 150,
    budgetPlafondFcfaKg: 320,
    delaiSouhaite: "Mardi ou vendredi (tournée Cluster)",
    frequence: "Bi-mensuel",
    groupementEligible: true,
    notesQualite: "Zéro panier écrasé : caisse plastique ou bois exigée.",
    publieeIlYa: "Hier",
  },
  {
    id: "dem-froid-dakar",
    titre: "Location utilitaire réfrigéré 3 jours/semaine Niayes → Dakar Plateau",
    categorie: "machines_froid",
    acheteurNom: "Coopérative Maraîchère de Sangalkam",
    typeAcheteur: "Grossiste / Export",
    ville: "Dakar",
    pays: "SN",
    volumeCibleKg: 1200,
    engagementsKg: 0,
    delaiSouhaite: "Démarrage semaine prochaine",
    frequence: "3 rotations / semaine",
    groupementEligible: false,
    notesQualite: "Température +4 °C constante pour laitues, poivrons et tomates cerises.",
    publieeIlYa: "Il y a 1 jour",
  },
  {
    id: "dem-compost-kindia",
    titre: "3 tonnes de compost organique mûr pour plantation ananas",
    categorie: "economie_circulaire",
    acheteurNom: "Verger Basse-Guinée",
    typeAcheteur: "Agro-transformateur",
    ville: "Kindia",
    pays: "GN",
    volumeCibleKg: 3000,
    engagementsKg: 900,
    budgetPlafondFcfaKg: 140,
    delaiSouhaite: "Sous 10 jours",
    frequence: "Trimestriel",
    groupementEligible: true,
    notesQualite: "Compost criblé sans plastiques, livré en sacs 50 kg.",
    publieeIlYa: "Il y a 2 jours",
  },
];


export type StatutSuiviCommande = "passee" | "confirmee" | "en_preparation" | "en_livraison" | "livree";

export interface ArticleCommandeSuivi {
  offreId: string;
  titre: string;
  image: string;
  varianteLibelle: string;
  quantite: number;
  sousTotalFcfa: number;
}

export interface SuiviLivraisonLive {
  depart: string;
  destination: string;
  distanceKm: number;
  etaMinutes: number;
  progressionPct: number;
  vehicule: string;
  livreur: string;
  dernierePosition: string;
  horodatagePosition: string;
}

export interface CommandeSuivi {
  id: string;
  reference: string;
  sens: "achat" | "vente";
  contrepartie: string;
  modePaiement: string;
  dateLabel: string;
  statut: StatutSuiviCommande;
  articles: ArticleCommandeSuivi[];
  sousTotalFcfa: number;
  fraisLivraisonFcfa: number;
  remiseFcfa: number;
  totalFcfa: number;
  suivi: SuiviLivraisonLive;
}

export const COMMANDES_SUIVI_DEMO: readonly CommandeSuivi[] = [
  {
    id: "suivi-1",
    reference: "#CLT-2026-084",
    sens: "achat",
    contrepartie: "Coopérative Grain d'Or (Atakpamé)",
    modePaiement: "Mobile Money (Flooz)",
    dateLabel: "Aujourd'hui, 08:15",
    statut: "en_livraison",
    articles: [
      {
        offreId: "off-mais-atakpame",
        titre: "Maïs grain jaune sec trié",
        image: "/images/marche/mais.jpg",
        varianteLibelle: "Sac 50 kg",
        quantite: 4,
        sousTotalFcfa: 54000,
      },
      {
        offreId: "off-oeufs-atakpame",
        titre: "Œufs frais de ferme (plateaux de 30)",
        image: "/images/marche/oeufs.jpg",
        varianteLibelle: "5 plateaux (150 œufs)",
        quantite: 1,
        sousTotalFcfa: 10500,
      },
    ],
    sousTotalFcfa: 64500,
    fraisLivraisonFcfa: 3500,
    remiseFcfa: 0,
    totalFcfa: 68000,
    suivi: {
      depart: "Entrepôt Atakpamé",
      destination: "Domaine de Kloto · Kpalimé",
      distanceKm: 42,
      etaMinutes: 28,
      progressionPct: 72,
      vehicule: "Camionnette plateau bâchée",
      livreur: "Koffi Transport (Annuaire)",
      dernierePosition: "Route nationale N5 · entrée de Kpalimé",
      horodatagePosition: "Mis à jour il y a 3 min",
    },
  },
  {
    id: "suivi-2",
    reference: "#CLT-2026-081",
    sens: "vente",
    contrepartie: "Restaurant de la colline (Kpalimé)",
    modePaiement: "Paiement à la livraison",
    dateLabel: "Hier, 14:30",
    statut: "en_preparation",
    articles: [
      {
        offreId: "off-gari-kloto",
        titre: "Gari blanc fin de Kpalimé",
        image: "/images/marche/gari.jpg",
        varianteLibelle: "Sac 25 kg",
        quantite: 2,
        sousTotalFcfa: 22500,
      },
    ],
    sousTotalFcfa: 22500,
    fraisLivraisonFcfa: 1500,
    remiseFcfa: 0,
    totalFcfa: 24000,
    suivi: {
      depart: "Atelier Gari · Domaine de Kloto",
      destination: "Centre-ville Kpalimé",
      distanceKm: 6.5,
      etaMinutes: 45,
      progressionPct: 35,
      vehicule: "Tricycle cargo réfrigéré",
      livreur: "Transporteur produits frais",
      dernierePosition: "En cours de chargement à l'atelier",
      horodatagePosition: "Mis à jour il y a 12 min",
    },
  },
  {
    id: "suivi-3",
    reference: "#CLT-2026-076",
    sens: "achat",
    contrepartie: "Agri-Intrants du Golfe (Lomé)",
    modePaiement: "Virement / Bon validé",
    dateLabel: "Il y a 4 jours",
    statut: "livree",
    articles: [
      {
        offreId: "off-npk-lome",
        titre: "Engrais NPK 15-15-15 (sac certifié 50 kg)",
        image: "/images/marche/engrais.jpg",
        varianteLibelle: "Sac 50 kg",
        quantite: 2,
        sousTotalFcfa: 49000,
      },
    ],
    sousTotalFcfa: 49000,
    fraisLivraisonFcfa: 4000,
    remiseFcfa: 0,
    totalFcfa: 53000,
    suivi: {
      depart: "Dépôt Portuaire · Lomé",
      destination: "Parcelle P1 · Domaine de Kloto",
      distanceKm: 118,
      etaMinutes: 0,
      progressionPct: 100,
      vehicule: "Camion 3,5 tonnes",
      livreur: "Logistique Maritime Express",
      dernierePosition: "Réceptionné et signé à la parcelle P1",
      horodatagePosition: "Livrée il y a 4 jours",
    },
  },
];
