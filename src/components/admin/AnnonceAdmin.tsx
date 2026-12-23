"use client";

import { useEffect, useState } from "react";
import { Alerte, Bouton, ChampTexte } from "@/components/ds/Composants";
import type { ReglageAnnonce } from "@/components/site/Annonce";
import { lienSur } from "@/lib/site/texte";
import { fr } from "@/lib/site/typo";
import { contenu } from "@/lib/site/base/client";
import { Attente, TetePage, useAdmin } from "./CadreAdmin";
import { direErreur, rafraichirSite } from "./donnees";

export function AnnonceAdmin() {
  const { annoncer } = useAdmin();
  const [a, setA] = useState<ReglageAnnonce | null>(null);
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);
  useEffect(() => {
    void contenu("reglages").select("valeur").eq("cle", "annonce").maybeSingle().then(({ data, error }) => {
      if (error) return setErreur(direErreur(error));
      const v = (data?.valeur ?? {}) as Partial<ReglageAnnonce>;
      setA({ actif: v.actif === true, texte: v.texte ?? "", lien: v.lien ?? "", label: v.label ?? "" });
    });
  }, []);
  if (erreur) return <Alerte variant="error" title="L'annonce ne s'affiche pas">{erreur}</Alerte>;
  if (!a) return <Attente lignes={3} />;
  async function garder(actif: boolean) {
    if (!a) return;
    const lien = a.lien.trim();
    if (actif && a.texte.trim().length < 5) return annoncer("Écris d'abord le texte de l'annonce.", "error");
    if (lien && !lienSur(lien)) return annoncer("Le lien doit commencer par / ou par https://.", "error");
    const valeur = { actif, texte: a.texte.trim(), lien, label: a.label.trim() };
    setOccupe(true);
    const { error } = await contenu("reglages").upsert({ cle: "annonce", valeur });
    setOccupe(false);
    if (error) return annoncer(direErreur(error), "error");
    setA(valeur);
    const vite = await rafraichirSite();
    annoncer(actif ? (vite ? "L'annonce est en ligne." : "Enregistré. L'annonce paraît dans les cinq minutes.") : "L'annonce n'est plus visible.");
  }
  return (
    <>
      <TetePage titre="Annonce du site" texte={a.actif ? "Elle est visible en haut de toutes les pages." : "Une ligne en haut de toutes les pages. Rien n'est visible pour l'instant."} />
      <aside className="sp-annonce" aria-label="Aperçu de l'annonce"><div><p>{fr(a.texte || "Le texte de ton annonce")}</p>{a.lien ? <a href={a.lien} target="_blank" rel="noopener noreferrer">{a.label || "En savoir plus"}</a> : null}</div></aside>
      <form className="ad-form" onSubmit={(e) => { e.preventDefault(); void garder(true); }}>
        <ChampTexte id="a-texte" label="Texte" help="Une phrase courte, lisible sur un téléphone." maxLength={140} value={a.texte} onChange={(e) => setA({ ...a, texte: e.target.value })} />
        <ChampTexte id="a-lien" label="Lien (facultatif)" placeholder="/cours-des-prix" maxLength={300} value={a.lien} onChange={(e) => setA({ ...a, lien: e.target.value })} />
        <ChampTexte id="a-label" label="Mots du lien" placeholder="Voir les prix" maxLength={40} value={a.label} onChange={(e) => setA({ ...a, label: e.target.value })} />
        <div className="ad-rang"><Bouton type="submit" loading={occupe}>{a.actif ? "Mettre à jour" : "Afficher sur le site"}</Bouton>{a.actif ? <Bouton variant="outline" onClick={() => garder(false)}>Retirer du site</Bouton> : null}</div>
      </form>
    </>
  );
}
