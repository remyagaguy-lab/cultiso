"use client";

// Un seul formulaire pour « Contact » et « Demander une démo » : les deux arrivent dans l'administration, sans aucun envoi d'e-mail.
import { useMemo, useState } from "react";
import Link from "next/link";
import { CheckCircleIcon } from "@solar-icons/react/linear";
import { createClient } from "@/lib/supabase/client";
import { SUJETS_CONTACT } from "@/lib/site/types";

type Champ = "nom" | "contact" | "message";
const joignable = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || v.replace(/\D/g, "").length >= 8;

/** Le message part au site lui-même ; aucun compte n'est nécessaire. */
async function ecrire(corps: Record<string, string>): Promise<{ error: null | { trop?: true } }> {
  try {
    const r = await fetch("/api/site/message", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corps) });
    return { error: r.ok ? null : r.status === 429 ? { trop: true } : {} };
  } catch {
    return { error: {} };
  }
}

export function FormulaireContact({ demo, sujetDepart = "question", messageDepart }: { demo?: boolean; sujetDepart?: string; messageDepart?: string }) {
  const supabase = useMemo(() => createClient(), []);
  const [etat, setEtat] = useState<"saisie" | "envoi" | "fait">("saisie");
  const [erreurs, setErreurs] = useState<Partial<Record<Champ | "envoi", string>>>({});

  async function envoyer(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formulaire = e.currentTarget;
    const f = new FormData(formulaire);
    const lire = (c: string) => String(f.get(c) ?? "").trim();
    // Champ invisible : seul un robot le remplit.
    if (lire("site_web")) return setEtat("fait");
    const [nom, contact, message] = [lire("nom"), lire("contact"), lire("message")];
    const v: typeof erreurs = {};
    if (nom.length < 2) v.nom = "Écris ton nom.";
    if (!joignable(contact)) v.contact = "Il nous faut un numéro complet ou une adresse e-mail.";
    if (!demo && message.length < 10) v.message = "Dis-nous-en un peu plus, une phrase suffit.";
    setErreurs(v);
    const premiere = (["nom", "contact", "message"] as const).find((c) => v[c]);
    if (premiere) return (formulaire.elements.namedItem(premiere) as HTMLElement | null)?.focus();
    setEtat("envoi");
    // Pas de lecture en retour : ces tables ne se lisent pas depuis le site.
    const { error } = demo
      ? await supabase.schema("compte").from("demandes_demo").insert({ nom, contact, entreprise: lire("entreprise") || null, message: message || null })
      : await ecrire({ nom, contact, sujet: lire("sujet"), message });
    if (error) {
      setEtat("saisie");
      return setErreurs({ envoi: "trop" in error ? "Tu nous as déjà écrit plusieurs fois aujourd'hui. Nous avons bien tes messages." : "L'envoi n'a pas abouti. Vérifie ta connexion, ton texte est toujours là, puis réessaie." });
    }
    setEtat("fait");
  }

  if (etat === "fait") return (
    <div className="sp-form sp-form-fait" role="status">
      <CheckCircleIcon aria-hidden="true" />
      <h2>{demo ? "Ta demande est enregistrée." : "Ton message est arrivé."}</h2>
      <p>{demo ? "Nous te contactons pour fixer un jour. En attendant, la visite guidée te montre l'essentiel." : "Une personne le lira et te répondra au contact que tu as laissé."}</p>
      <Link href={demo ? "/visite-guidee" : "/centre-daide"} className="cs-btn cs-btn-outline">{demo ? "Faire la visite guidée" : "Voir le centre d'aide"}</Link>
    </div>
  );

  const aide = (c: Champ) => ({ "aria-invalid": erreurs[c] ? true : undefined, "aria-describedby": erreurs[c] ? `err-${c}` : undefined });
  const dire = (c: Champ) => (erreurs[c] ? <span id={`err-${c}`} role="alert">{erreurs[c]}</span> : null);
  return (
    <form onSubmit={envoyer} noValidate className="sp-form">
      <label>Ton nom<input name="nom" autoComplete="name" maxLength={120} {...aide("nom")} />{dire("nom")}</label>
      <label>Où te répondre<small>WhatsApp, téléphone ou adresse e-mail</small><input name="contact" maxLength={160} {...aide("contact")} />{dire("contact")}</label>
      {demo
        ? <label>Ton activité<small>Facultatif. Par exemple : élevage de pondeuses à Tsévié</small><input name="entreprise" autoComplete="organization" maxLength={160} /></label>
        : <label>Sujet<select name="sujet" defaultValue={sujetDepart}>{SUJETS_CONTACT.map((s) => <option key={s.cle} value={s.cle}>{s.label}</option>)}</select></label>}
      <label>{demo ? "Ce que tu veux voir" : "Ton message"}{demo ? <small>Facultatif</small> : null}<textarea name="message" defaultValue={messageDepart} maxLength={demo ? 1000 : 3000} {...aide("message")} />{dire("message")}</label>
      <input name="site_web" tabIndex={-1} autoComplete="off" aria-hidden="true" className="sp-piege" />
      {erreurs.envoi ? <p role="alert">{erreurs.envoi}</p> : null}
      <button type="submit" disabled={etat === "envoi"} className="cs-btn cs-btn-primary sp-btn-grand">{etat === "envoi" ? "Envoi en cours" : demo ? "Demander une démo" : "Envoyer le message"}</button>
      <p className="sp-note">Tes coordonnées servent à te répondre, rien d&apos;autre. <Link href="/confidentialite">Confidentialité</Link></p>
    </form>
  );
}
