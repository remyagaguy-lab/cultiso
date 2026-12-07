// GET / POST /api/marche/whatsapp-cloud : connecteur Point A WhatsApp Business Cloud API & Cultisia OrderAgent.
import { json } from "@/modules/cultiplan/http";
import { parserNoteRapideProduit } from "@/lib/marche/whatsapp-kit";

export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const mode = params.get("hub.mode");
  const token = params.get("hub.verify_token");
  const challenge = params.get("hub.challenge");
  const attendu = process.env.WHATSAPP_VERIFY_TOKEN;

  if (attendu && mode === "subscribe" && token === attendu && challenge) {
    return new Response(challenge, { status: 200, headers: { "Content-Type": "text/plain" } });
  }
  return json({ error: "Vérification webhook WhatsApp refusée." }, 403);
}

export async function POST(req: Request): Promise<Response> {
  let corps: {
    entry?: Array<{
      changes?: Array<{
        value?: {
          messages?: Array<{ from?: string; text?: { body?: string }; type?: string }>;
        };
      }>;
    }>;
    messageTexte?: string;
    langue?: string;
  };

  try {
    corps = (await req.json()) as typeof corps;
  } catch {
    return json({ error: "Payload JSON invalide." }, 400);
  }

  const texteCloud = corps.entry?.[0]?.changes?.[0]?.value?.messages?.[0]?.text?.body;
  const texte = (texteCloud ?? corps.messageTexte ?? "").trim();

  if (!texte) {
    return json({ ok: true, traite: false, raison: "Aucun texte exploitable dans l'événement." });
  }

  const fiche = parserNoteRapideProduit(texte);
  return json({
    ok: true,
    traite: true,
    langue: corps.langue ?? "fr",
    ficheExtraite: fiche,
  });
}
