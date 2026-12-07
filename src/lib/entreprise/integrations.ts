// Centre d'applications & Intégrations multi-outils pour Cultiso (inspiré de l'App Center de ClickUp).
// Architecture Connecteur/Adaptateur extensible : agenda, tableurs, docs, messagerie terrain, météo/IoT, webhooks, finance.

export type CategorieConnecteur =
  | "agenda"
  | "tableur_docs"
  | "messagerie"
  | "terrain_iot"
  | "automatisation"
  | "finance";

export type NiveauEmplacementSync = "entreprise" | "site" | "activite" | "cycle";

export type CodeConnecteur =
  | "google_calendar"
  | "google_sheets"
  | "google_drive"
  | "whatsapp_business"
  | "telegram_bot"
  | "meteo_iot"
  | "webhooks_n8n"
  | "mobile_money_ohada";

export interface ChampConfigConnecteur {
  cle: string;
  libelle: string;
  type: "texte" | "url" | "booleen" | "liste";
  placeholder?: string;
  options?: string[];
  requis?: boolean;
}

export interface DefinitionConnecteur {
  code: CodeConnecteur;
  nom: string;
  categorie: CategorieConnecteur;
  resume: string;
  casUsageAgri: string;
  niveauxSupportes: NiveauEmplacementSync[];
  bidirectionnelPossible: boolean;
  champsConfig: ChampConfigConnecteur[];
  evenementsDisponibles: string[];
}

export interface RegleSyncIntegration {
  id: string;
  connecteurCode: CodeConnecteur;
  emplacementType: NiveauEmplacementSync;
  emplacementId?: string;
  emplacementLibelle: string;
  compteExterne: string;
  uniquementMesTaches: boolean;
  conserverTerminees: boolean;
  bidirectionnel: boolean;
  parametres: Record<string, string | boolean>;
  actif: boolean;
  creeLe: string;
}

export const LIBELLES_CATEGORIE_CONNECTEUR: Record<CategorieConnecteur, string> = {
  agenda: "Agenda & Rappels",
  tableur_docs: "Tableurs & Documents",
  messagerie: "Messagerie terrain",
  terrain_iot: "Météo & Capteurs",
  automatisation: "Webhooks & Workflows",
  finance: "Paiements & Comptabilité",
};

export const CATALOGUE_CONNECTEURS: DefinitionConnecteur[] = [
  {
    code: "google_calendar",
    nom: "Google Calendar",
    categorie: "agenda",
    resume: "Synchronise les tâches datées, rappels vaccinaux et échéances de crédit avec ton agenda Google.",
    casUsageAgri: "Recevoir sur son téléphone les rappels J+14 vaccination, retournement compost J+15 et tours d'eau.",
    niveauxSupportes: ["entreprise", "activite", "cycle"],
    bidirectionnelPossible: true,
    champsConfig: [
      { cle: "calendarId", libelle: "Agenda cible", type: "texte", placeholder: "Agenda Exploitation / Principal", requis: true },
      { cle: "modeDisponibilite", libelle: "Affichage créneau", type: "liste", options: ["Toute la journée (Libre)", "Créneau horaire (Occupé)"] },
    ],
    evenementsDisponibles: ["tache.planifiee", "tache.echeance", "credit.echeance"],
  },
  {
    code: "google_sheets",
    nom: "Google Sheets",
    categorie: "tableur_docs",
    resume: "Exporte et met à jour automatiquement tes journaux, stocks et suivis Plan vs Réel dans un classeur.",
    casUsageAgri: "Partager le reporting mensuel avec un associé, un comptable ou une IMF sans ressaisie.",
    niveauxSupportes: ["entreprise", "activite", "cycle"],
    bidirectionnelPossible: false,
    champsConfig: [
      { cle: "spreadsheetUrl", libelle: "Lien ou ID du classeur", type: "url", placeholder: "https://docs.google.com/spreadsheets/d/...", requis: true },
      { cle: "feuilleCible", libelle: "Onglet cible", type: "texte", placeholder: "Journal_Operations" },
    ],
    evenementsDisponibles: ["operation.creee", "cycle.cloture", "stock.mouvement"],
  },
  {
    code: "google_drive",
    nom: "Google Drive",
    categorie: "tableur_docs",
    resume: "Classe automatiquement tes dossiers bancaires (ANPGF), factures et fiches parcellaires par activité.",
    casUsageAgri: "Archiver les pièces justificatives (bail foncier, reçus intrants, certificats) prêtes pour la banque.",
    niveauxSupportes: ["entreprise", "activite"],
    bidirectionnelPossible: false,
    champsConfig: [
      { cle: "dossierDrive", libelle: "Dossier Drive racine", type: "texte", placeholder: "Cultiso / Domaine de Kloto", requis: true },
    ],
    evenementsDisponibles: ["export.genere", "piece.ajoutee"],
  },
  {
    code: "whatsapp_business",
    nom: "WhatsApp Business",
    categorie: "messagerie",
    resume: "Envoie les alertes critiques (max 3/jour) et capte les saisies rapides des chefs d'équipe sur le terrain.",
    casUsageAgri: "Un chef d'équipe signale « 3 sacs aliment achetés 45 000 » ou une mortalité directement depuis le poulailler.",
    niveauxSupportes: ["entreprise", "activite"],
    bidirectionnelPossible: true,
    champsConfig: [
      { cle: "numeroWhatsApp", libelle: "Numéro WhatsApp Business", type: "texte", placeholder: "+228 90 00 00 00", requis: true },
    ],
    evenementsDisponibles: ["alerte.critique", "tache.retard", "saisie.terrain"],
  },
  {
    code: "telegram_bot",
    nom: "Telegram Équipe",
    categorie: "messagerie",
    resume: "Canal d'alertes gratuit pour l'équipe et remontée quotidienne des relevés (ponte, T° eau, pluie).",
    casUsageAgri: "Groupe d'équipe recevant chaque matin les 3 tâches du jour et remontant le ramassage d'œufs.",
    niveauxSupportes: ["entreprise", "activite", "cycle"],
    bidirectionnelPossible: true,
    champsConfig: [
      { cle: "canalTelegram", libelle: "Nom ou ID du groupe", type: "texte", placeholder: "@Ferme_Kloto_Equipe", requis: true },
    ],
    evenementsDisponibles: ["tache.jour", "alerte.critique", "releve.quotidien"],
  },
  {
    code: "meteo_iot",
    nom: "Météo Locale & Capteurs IoT",
    categorie: "terrain_iot",
    resume: "Branche les prévisions de pluie, ET₀ ou tes capteurs terrain sur chaque site pour piloter semis et arrosage.",
    casUsageAgri: "Déclencher le rappel « Semis maïs » dès cumul pluie ≥ 20 mm ou alerter si T° poulailler dérive.",
    niveauxSupportes: ["site", "activite"],
    bidirectionnelPossible: false,
    champsConfig: [
      { cle: "sourceMeteo", libelle: "Source / Station", type: "liste", options: ["Météo satellite du site", "Capteur LoRaWAN / MQTT", "Station locale manuelle"] },
    ],
    evenementsDisponibles: ["pluie.seuil", "temperature.derive", "humidite.seuil"],
  },
  {
    code: "webhooks_n8n",
    nom: "Webhooks, n8n & Zapier",
    categorie: "automatisation",
    resume: "Connecte Cultiso à n'importe quel outil externe (ERP, CRM, Notion, e-mail) via requêtes JSON signées.",
    casUsageAgri: "Notifier automatiquement un acheteur sous contrat quand un lot de gari ou de tomate est prêt.",
    niveauxSupportes: ["entreprise", "activite", "cycle"],
    bidirectionnelPossible: true,
    champsConfig: [
      { cle: "webhookUrl", libelle: "URL du Webhook (HTTPS)", type: "url", placeholder: "https://n8n.mon-domaine.com/webhook/cultiso", requis: true },
    ],
    evenementsDisponibles: ["tache.terminee", "cycle.lance", "stock.critique", "operation.creee"],
  },
  {
    code: "mobile_money_ohada",
    nom: "Mobile Money & Export OHADA",
    categorie: "finance",
    resume: "Rapproche les paiements Flooz / TMoney / Orange Money / Wave et génère les écritures SYSCOHADA.",
    casUsageAgri: "Pointer les ventes boutique ou achats d'intrants payés par Mobile Money sans erreur de caisse.",
    niveauxSupportes: ["entreprise"],
    bidirectionnelPossible: false,
    champsConfig: [
      { cle: "operateur", libelle: "Opérateur / Format", type: "liste", options: ["Flooz (Moov)", "TMoney (Togocom)", "Orange Money / Wave", "Export CSV SYSCOHADA"] },
    ],
    evenementsDisponibles: ["operation.creee", "vente.encaissee"],
  },
];

export function trouverConnecteur(code: CodeConnecteur): DefinitionConnecteur | undefined {
  return CATALOGUE_CONNECTEURS.find((c) => c.code === code);
}

export function formulerSyncEnFrancais(r: RegleSyncIntegration): string {
  const def = trouverConnecteur(r.connecteurCode);
  const nom = def?.nom ?? r.connecteurCode;
  const sens = r.bidirectionnel ? "Synchronisation bidirectionnelle" : "Synchronisation Cultiso → externe";
  const filtre = r.uniquementMesTaches ? " · Mes tâches uniquement" : "";
  return `${nom} (${r.compteExterne || "Compte connecté"}) · ${r.emplacementLibelle} · ${sens}${filtre}`;
}
