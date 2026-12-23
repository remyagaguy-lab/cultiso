"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon } from "@solar-icons/react/linear";
import { createClient } from "@/lib/supabase/client";
import { avecSuite } from "@/lib/auth/suite";
import { garderQuestion } from "@/lib/question-en-attente";

const IDEES = [
  "Mes feuilles de tomate jaunissent par le bas, que faire ?",
  "Combien faut-il pour démarrer 500 poulets de chair ?",
  "Quand vendre mon maïs pour avoir un meilleur prix ?",
  "Comment transformer mon manioc en gari et le vendre ?",
];

/** Le visiteur écrit d'abord, crée son compte ensuite : sa question l'attend dans Cultisia. */
export function Discuter() {
  const router = useRouter();
  const [question, setQuestion] = useState("");
  const [enCours, setEnCours] = useState(false);

  async function envoyer(e: FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    setEnCours(true);
    garderQuestion(question);
    const { data } = await createClient().auth.getSession().catch(() => ({ data: { session: null } }));
    router.push(data.session ? "/cultisia" : avecSuite("/register", "/cultisia"));
  }

  return (
    <>
      <form className="sp-discuter-champ" onSubmit={envoyer}>
        <label htmlFor="question-cultisia" className="sr-only">Ta question</label>
        <textarea id="question-cultisia" rows={3} maxLength={1000} value={question} placeholder="Écris ta question ici" onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} />
        <div><small>La réponse s&apos;ouvre dans ton espace. Le compte est gratuit.</small>
          <button type="submit" className="cs-btn cs-btn-primary" disabled={!question.trim() || enCours}>Envoyer<ArrowRightIcon size={18} aria-hidden="true" /></button></div>
      </form>
      <ul className="sp-discuter-idees">
        {IDEES.map((i) => <li key={i}><button type="button" onClick={() => { setQuestion(i); document.getElementById("question-cultisia")?.focus(); }}>{i}</button></li>)}
      </ul>
    </>
  );
}
