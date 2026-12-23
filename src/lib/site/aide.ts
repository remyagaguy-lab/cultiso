import { AIDE, RUBRIQUES_AIDE, type QuestionAide } from "@/contenu/aide";
import { lireSite } from "./lecture";

/** Dès qu'une question existe en base, l'administration commande toute la page ; sinon, les réponses livrées servent. */
export async function lireAide(): Promise<{ questions: QuestionAide[]; rubriques: string[] }> {
  const base = await lireSite<"aide", QuestionAide>("aide", "SELECT rubrique, question, reponse FROM aide WHERE publie = 1 ORDER BY ordre, question");
  const questions = base?.length ? base : AIDE;
  return { questions, rubriques: [...new Set([...RUBRIQUES_AIDE, ...questions.map((q) => q.rubrique)])] };
}
