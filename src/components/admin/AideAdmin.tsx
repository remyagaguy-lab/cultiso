"use client";

import { useCallback, useEffect, useState } from "react";
import { Alerte, Badge, Bouton, ChampTexte } from "@/components/ds/Composants";
import { AIDE, RUBRIQUES_AIDE } from "@/contenu/aide";
import type { LignesSite } from "@/lib/site/base/lignes";
import { contenu } from "@/lib/site/base/client";
import { Attente, TetePage, useAdmin, Vide } from "./CadreAdmin";
import { direErreur, rafraichirSite } from "./donnees";

type Question = LignesSite["aide"];
const NEUVE = { id: "", rubrique: RUBRIQUES_AIDE[0] as string, question: "", reponse: "", ordre: 100, publie: true };
type Saisie = typeof NEUVE;

export function AideAdmin() {
  const { annoncer, confirmer } = useAdmin();
  const [lignes, setLignes] = useState<Question[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [s, setS] = useState<Saisie | null>(null);
  const [occupe, setOccupe] = useState(false);
  const charger = useCallback(async () => {
    const { data, error } = await contenu("aide").select("*").order("ordre").order("question");
    if (error) return setErreur(direErreur(error));
    setErreur(""); setLignes(data);
  }, []);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);

  async function fini(error: { code?: string; message: string } | null, texte: string) {
    setOccupe(false);
    if (error) return annoncer(error.code === "23505" ? "Cette question existe déjà." : direErreur(error), "error");
    setS(null); annoncer(texte); void rafraichirSite(); void charger();
  }
  async function importer() { setOccupe(true); const { error } = await contenu("aide").insert(AIDE.map((q, i) => ({ ...q, ordre: (i + 1) * 10 }))); void fini(error, `${AIDE.length} réponses importées. Tu peux maintenant les modifier.`); }
  async function garder() {
    if (!s) return;
    if (s.question.trim().length < 5 || s.reponse.trim().length < 5 || s.rubrique.trim().length < 2) return annoncer("Écris la rubrique, la question et la réponse.", "error");
    setOccupe(true);
    const { id, ...champs } = { ...s, question: s.question.trim(), reponse: s.reponse.trim(), rubrique: s.rubrique.trim() };
    const { error } = id ? await contenu("aide").update(champs).eq("id", id) : await contenu("aide").insert(champs);
    void fini(error, "Réponse enregistrée.");
  }
  async function retirer(q: Saisie) {
    if (!(await confirmer({ titre: "Supprimer cette question ?", texte: `« ${q.question} » sera effacée pour de bon. Pour la garder sans la montrer, décoche plutôt « Visible sur le site ».`, bouton: "Supprimer", danger: true }))) return;
    void fini((await contenu("aide").delete().eq("id", q.id)).error, "Question supprimée.");
  }
  const rubriques = [...new Set([...RUBRIQUES_AIDE, ...(lignes ?? []).map((l) => l.rubrique)])];

  return (
    <>
      <TetePage titre="Centre d'aide" texte="Les questions et réponses de la page d'aide.">{lignes?.length ? <Bouton onClick={() => setS(NEUVE)}>Ajouter une question</Bouton> : null}</TetePage>
      {erreur ? <Alerte variant="error" title="L'aide ne s'affiche pas" action={<Bouton size="sm" variant="outline" onClick={charger}>Réessayer</Bouton>}>{erreur}</Alerte> : null}
      {!lignes && !erreur ? <Attente /> : null}
      {lignes && !lignes.length ? <Vide titre="L'aide affiche les réponses livrées avec le site" texte={`Importe ces ${AIDE.length} réponses pour les modifier ici. Dès la première question enregistrée, c'est cette liste qui commande la page.`}><Bouton loading={occupe} onClick={importer}>Importer les réponses</Bouton></Vide> : null}
      {s ? (
        <form className="ad-form" onSubmit={(e) => { e.preventDefault(); void garder(); }}>
          <h2>{s.id ? "Modifier la question" : "Nouvelle question"}</h2>
          <label className="ad-liste">Rubrique<input list="ad-rubriques" maxLength={60} value={s.rubrique} onChange={(e) => setS({ ...s, rubrique: e.target.value })} /></label>
          <datalist id="ad-rubriques">{rubriques.map((r) => <option key={r} value={r} />)}</datalist>
          <ChampTexte id="q-question" label="Question" help="Avec les mots de la personne qui cherche." maxLength={200} value={s.question} onChange={(e) => setS({ ...s, question: e.target.value })} />
          <label className="ad-liste">Réponse<textarea className="ad-zone" maxLength={4000} value={s.reponse} onChange={(e) => setS({ ...s, reponse: e.target.value })} /></label>
          <p className="ad-aide">Pour un lien, écris [Voir les prix](/cours-des-prix). Pour du gras, **mot**.</p>
          <ChampTexte id="q-ordre" label="Place dans la rubrique" help="Le plus petit nombre passe en premier." type="number" min={0} max={9999} value={s.ordre} onChange={(e) => setS({ ...s, ordre: Number(e.target.value) || 0 })} />
          <label className="ad-case"><input type="checkbox" checked={s.publie} onChange={(e) => setS({ ...s, publie: e.target.checked })} />Visible sur le site</label>
          <div className="ad-rang"><Bouton type="submit" loading={occupe}>Enregistrer</Bouton><Bouton variant="outline" onClick={() => setS(null)}>Annuler</Bouton>{s.id ? <Bouton variant="text" onClick={() => retirer(s)}>Supprimer</Bouton> : null}</div>
        </form>
      ) : null}
      {lignes?.length ? rubriques.map((r) => {
        const items = lignes.filter((l) => l.rubrique === r);
        return items.length ? <section key={r} className="ad-bloc"><h2>{r}</h2><ul className="ad-lignes">{items.map((q) => <li key={q.id}><span><button type="button" className="ad-ouvrir" onClick={() => { setS({ id: q.id, rubrique: q.rubrique, question: q.question, reponse: q.reponse, ordre: q.ordre, publie: q.publie }); window.scrollTo({ top: 0 }); }}>{q.question}</button></span>{q.publie ? null : <Badge tone="neutre">Cachée</Badge>}</li>)}</ul></section> : null;
      }) : null}
    </>
  );
}
