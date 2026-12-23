"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Alerte, Badge, Bouton, ChampTexte } from "@/components/ds/Composants";
import type { MembreEquipe } from "@/lib/site/types";
import { Attente, TetePage, useAdmin } from "./CadreAdmin";
import { base, direErreur, formaterMoment } from "./donnees";

const ROLES: Record<string, string> = { super_admin: "Super admin", admin: "Admin", redaction: "Rédaction" };

export function Equipe() {
  const { userId, estAdmin, estSuperAdmin, annoncer, confirmer } = useAdmin();
  const [lignes, setLignes] = useState<MembreEquipe[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [envoi, setEnvoi] = useState(false);

  const charger = useCallback(async () => {
    const { data, error } = await base().from("equipe").select("*").order("cree_le");
    if (error) return setErreur(direErreur(error));
    setErreur("");
    setLignes(data);
  }, []);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);

  async function ajouter(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulaire = e.currentTarget;
    const d = new FormData(formulaire);
    setEnvoi(true);
    const { error } = await base().rpc("ajouter_membre", { p_email: String(d.get("email")), p_nom: String(d.get("nom")).trim(), p_role: String(d.get("role")) });
    setEnvoi(false);
    if (error) return annoncer(direErreur(error), "error");
    annoncer("Accès donné. La personne ouvre /admin avec son compte habituel.");
    formulaire.reset();
    void charger();
  }
  async function retirer(m: MembreEquipe) {
    if (!(await confirmer({ titre: `Retirer l'accès de ${m.nom} ?`, texte: "Son compte Cultiso reste ouvert, mais l'administration lui sera fermée tout de suite.", bouton: "Retirer l'accès", danger: true }))) return;
    const { error } = await base().from("equipe").delete().eq("user_id", m.user_id);
    if (error) return annoncer(direErreur(error), "error");
    annoncer("Accès retiré.");
    void charger();
  }

  return (
    <>
      <TetePage titre="Équipe du site" texte="La rédaction écrit, publie et suit les demandes. Un admin gère en plus les catégories, les suppressions et la rédaction. Le super admin nomme aussi les admins." />
      {erreur ? <Alerte variant="error" title="L'équipe ne s'affiche pas">{erreur}</Alerte> : null}
      {!lignes && !erreur ? <Attente lignes={2} /> : null}
      <ul className="ad-lignes ad-grandes">{lignes?.map((m) => (
        <li key={m.user_id}><span><b>{m.nom}{m.user_id === userId ? " (toi)" : ""}</b><small>Depuis le {formaterMoment(m.cree_le)}</small></span><Badge tone={m.role !== "redaction" ? "vert" : "neutre"}>{ROLES[m.role] ?? m.role}</Badge>{m.user_id !== userId && (m.role === "redaction" ? estAdmin : m.role === "admin" && estSuperAdmin) ? <Bouton size="sm" variant="text" onClick={() => retirer(m)}>Retirer l&apos;accès</Bouton> : null}</li>
      ))}</ul>
      {estAdmin ? (
        <form className="ad-form" onSubmit={ajouter}>
          <h2>Donner un accès</h2>
          <ChampTexte id="m-email" name="email" type="email" label="Adresse du compte Cultiso" help="La personne doit déjà avoir un compte." required />
          <ChampTexte id="m-nom" name="nom" label="Nom affiché" required minLength={2} maxLength={80} />
          <label className="ad-liste">Rôle<select name="role" defaultValue="redaction"><option value="redaction">Rédaction</option>{estSuperAdmin ? <option value="admin">Admin</option> : null}</select></label>
          <div><Bouton type="submit" loading={envoi}>Donner l&apos;accès</Bouton></div>
        </form>
      ) : null}
    </>
  );
}
