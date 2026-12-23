"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Alerte, Bouton, ChampTexte } from "@/components/ds/Composants";
import { versSlug, type Categorie } from "@/lib/site/types";
import { contenu } from "@/lib/site/base/client";
import { Attente, TetePage, useAdmin } from "./CadreAdmin";
import { direErreur, rafraichirSite } from "./donnees";

export function Categories() {
  const { estAdmin, annoncer, confirmer } = useAdmin();
  const [lignes, setLignes] = useState<(Categorie & { nombre: number })[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [ouverte, setOuverte] = useState<string | null>(null);

  const charger = useCallback(async () => {
    const [c, a] = await Promise.all([contenu("categories").select("*").order("ordre"), contenu("articles").select("categorie")]);
    const e = c.error ?? a.error;
    if (e) return setErreur(direErreur(e));
    setErreur("");
    setLignes((c.data ?? []).map((x) => ({ ...x, nombre: (a.data ?? []).filter((y) => y.categorie === x.cle).length })));
  }, []);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);

  async function fini(error: { code?: string; message: string } | null, texte: string) {
    if (error) return annoncer(direErreur(error), "error");
    annoncer(texte);
    setOuverte(null);
    void rafraichirSite();
    void charger();
  }
  async function ecrire(e: FormEvent<HTMLFormElement>, cle: string | null) {
    e.preventDefault();
    const d = new FormData(e.currentTarget);
    const nom = String(d.get("nom") ?? "").trim();
    if (nom.length < 2) return annoncer("Donne un nom à la catégorie.", "error");
    const champs = { nom, description: String(d.get("description") ?? "").trim(), ordre: Math.min(999, Math.max(0, Number(d.get("ordre")) || 0)) };
    const { error } = cle ? await contenu("categories").update(champs).eq("cle", cle) : await contenu("categories").insert({ ...champs, cle: versSlug(nom) });
    await fini(error, cle ? "Catégorie modifiée." : "Catégorie ajoutée.");
  }
  async function supprimer(c: Categorie) {
    if (!(await confirmer({ titre: "Supprimer cette catégorie ?", texte: `« ${c.nom} » ne contient aucun texte. Elle disparaîtra du blog.`, bouton: "Supprimer", danger: true }))) return;
    const { error } = await contenu("categories").delete().eq("cle", c.cle);
    await fini(error, "Catégorie supprimée.");
  }

  const formulaire = (c: Categorie | null) => (
    <form className="ad-form" onSubmit={(e) => void ecrire(e, c?.cle ?? null)}>
      <ChampTexte id={`nom-${c?.cle ?? "n"}`} name="nom" label="Nom" required maxLength={60} defaultValue={c?.nom} autoFocus />
      <ChampTexte id={`desc-${c?.cle ?? "n"}`} name="description" label="Phrase d'introduction" help="Paraît en haut de la page de la catégorie." maxLength={240} defaultValue={c?.description} />
      <ChampTexte id={`ordre-${c?.cle ?? "n"}`} name="ordre" label="Rang" help="Le plus petit s'affiche en premier." numeric maxLength={3} defaultValue={String(c?.ordre ?? ((lignes?.at(-1)?.ordre ?? 0) + 10))} />
      <div className="ad-rang"><Bouton type="submit">{c ? "Enregistrer" : "Ajouter"}</Bouton><Bouton variant="text" onClick={() => setOuverte(null)}>Annuler</Bouton></div>
    </form>
  );

  return (
    <>
      <TetePage titre="Catégories" texte={estAdmin ? "Elles rangent le blog et donnent chacune une page." : "Elles rangent le blog. Seul un admin peut les changer."}>{estAdmin && ouverte !== "nouvelle" ? <Bouton onClick={() => setOuverte("nouvelle")}>Ajouter une catégorie</Bouton> : null}</TetePage>
      {erreur ? <Alerte variant="error" title="Les catégories ne s'affichent pas">{erreur}</Alerte> : null}
      {!lignes && !erreur ? <Attente /> : null}
      {ouverte === "nouvelle" ? formulaire(null) : null}
      <ul className="ad-lignes ad-grandes">{lignes?.map((c) => (
        <li key={c.cle}>{ouverte === c.cle ? formulaire(c) : (
          <>
            <span><b>{c.nom}</b><small>{c.description}</small></span>
            <small className="ad-nb">{c.nombre} texte{c.nombre > 1 ? "s" : ""}</small>
            {estAdmin ? <div className="ad-rang"><Bouton size="sm" variant="outline" onClick={() => setOuverte(c.cle)}>Modifier</Bouton>{c.nombre === 0 ? <Bouton size="sm" variant="text" onClick={() => supprimer(c)}>Supprimer</Bouton> : null}</div> : null}
          </>
        )}</li>
      ))}</ul>
    </>
  );
}
