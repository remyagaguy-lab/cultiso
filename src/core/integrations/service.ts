// Couche service du Centre d'applications (Google Calendar, Sheets, Drive, WhatsApp, Telegram, Webhooks n8n).
// Fonctions pures de validation, formatage d'événements et construction de payloads sortants.

import { z } from "zod";
import { CATALOGUE_CONNECTEURS, trouverConnecteur, type CodeConnecteur } from "@/lib/entreprise/integrations";
import type { Tache } from "@/lib/demo/types";

export const schemaCreationSync = z.object({
  entrepriseId: z.string().min(1),
  connecteurCode: z.enum([
    "google_calendar",
    "google_sheets",
    "google_drive",
    "whatsapp_business",
    "telegram_bot",
    "meteo_iot",
    "webhooks_n8n",
    "mobile_money_ohada",
  ]),
  emplacementType: z.enum(["entreprise", "site", "activite", "cycle"]),
  emplacementId: z.string().optional(),
  compteExterne: z.string().min(1).max(200),
  uniquementMesTaches: z.boolean().default(false),
  conserverTerminees: z.boolean().default(true),
  bidirectionnel: z.boolean().default(false),
  parametres: z.record(z.string(), z.union([z.string(), z.boolean()])).default({}),
});

export type InputCreationSync = z.infer<typeof schemaCreationSync>;

export interface EvenementGoogleCalendar {
  summary: string;
  description: string;
  start: { date: string };
  end: { date: string };
  extendedProperties: {
    private: {
      cultisoTacheId: string;
      cultisoCycleNom: string;
      cultisoCategorie: string;
    };
  };
}

/** Formate une tâche Cultiso en événement Google Calendar (journée entière). */
export function formaterEvenementGoogleCalendar(
  tache: Pick<Tache, "id" | "titre" | "categorie" | "debut_jour" | "duree_jours" | "note" | "fiche">,
  cycleNom: string,
  dateJ0Iso: string,
): EvenementGoogleCalendar {
  const base = new Date(`${dateJ0Iso}T00:00:00Z`);
  const debutMs = base.getTime() + tache.debut_jour * 86_400_000;
  const finMs = debutMs + Math.max(1, tache.duree_jours) * 86_400_000;
  const iso = (ms: number) => new Date(ms).toISOString().slice(0, 10);

  const details: string[] = [`Cycle : ${cycleNom}`, `Catégorie : ${tache.categorie}`];
  if (tache.fiche?.action && !tache.fiche.produit_et_dose_bloques) {
    details.push(`Action : ${tache.fiche.action}`);
  }
  if (tache.note) {
    details.push(`Note : ${tache.note}`);
  }

  return {
    summary: `[Cultiso] ${tache.titre}`,
    description: details.join("\n"),
    start: { date: iso(debutMs) },
    end: { date: iso(finMs) },
    extendedProperties: {
      private: {
        cultisoTacheId: tache.id,
        cultisoCycleNom: cycleNom,
        cultisoCategorie: tache.categorie,
      },
    },
  };
}

export interface PayloadWebhookCultiso {
  event: string;
  timestamp: string;
  entrepriseId: string;
  source: "cultiso";
  data: Record<string, unknown>;
}

/** Construit un payload JSON normalisé pour n8n, Zapier ou un webhook personnalisé. */
export function construirePayloadWebhook(
  event: string,
  entrepriseId: string,
  data: Record<string, unknown>,
  nowIso = new Date().toISOString(),
): PayloadWebhookCultiso {
  return {
    event,
    timestamp: nowIso,
    entrepriseId,
    source: "cultiso",
    data,
  };
}

/** Construit l'URL OAuth2 Google si GOOGLE_CLIENT_ID est configuré ; sinon null. */
export function construireUrlOAuthGoogle(
  connecteur: Extract<CodeConnecteur, "google_calendar" | "google_sheets" | "google_drive">,
  redirectUri: string,
  state: string,
): string | null {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  if (!clientId) return null;

  const scopes: Record<typeof connecteur, string> = {
    google_calendar: "https://www.googleapis.com/auth/calendar.events",
    google_sheets: "https://www.googleapis.com/auth/spreadsheets",
    google_drive: "https://www.googleapis.com/auth/drive.file",
  };

  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", scopes[connecteur]);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("state", state);
  return url.toString();
}

export function listerCatalogueConnecteurs() {
  return CATALOGUE_CONNECTEURS;
}

export function validerConnecteur(code: CodeConnecteur) {
  return trouverConnecteur(code);
}
