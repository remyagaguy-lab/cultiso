"use client";

// « Demander une démo » : la demande est enregistrée en base (compte.demandes_demo), rien n'est envoyé.
// La réunion de présentation se prend ensuite, à la main.
import React, { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const CHAMP = "cul-focus w-full min-h-11 px-3 py-2 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-foreground text-[15px]";

export function DemandeDemo() {
  const supabase = useMemo(() => createClient(), []);
  const [etat, setEtat] = useState<"saisie" | "envoi" | "enregistree">("saisie");
  const [erreur, setErreur] = useState<string | null>(null);

  async function enregistrer(evenement: React.FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const f = new FormData(evenement.currentTarget);
    const texte = (cle: string) => String(f.get(cle) ?? "").trim();
    const nom = texte("nom");
    const contact = texte("contact");
    if (nom.length < 2) return setErreur("Indique ton nom.");
    if (contact.length < 6) return setErreur("Indique un numéro ou une adresse e-mail où te joindre.");
    setErreur(null);
    setEtat("envoi");
    // Pas de lecture en retour : la table ne se lit pas depuis le site.
    const { error } = await supabase
      .schema("compte")
      .from("demandes_demo")
      .insert({ nom, contact, entreprise: texte("entreprise") || null, message: texte("message") || null });
    if (error) {
      setEtat("saisie");
      return setErreur("La demande n'a pas pu être enregistrée. Vérifie ta connexion et réessaie.");
    }
    setEtat("enregistree");
  }

  if (etat === "enregistree") {
    return (
      <p role="status" className="m-0 text-[16px] leading-6 text-foreground">
        Ta demande est enregistrée. Nous te recontactons pour fixer la réunion de présentation.
      </p>
    );
  }

  return (
    <form onSubmit={enregistrer} noValidate className="space-y-4 max-w-[520px]">
      <label className="block text-[14px] font-semibold text-foreground">
        Ton nom
        <input name="nom" autoComplete="name" maxLength={120} required className={CHAMP} />
      </label>
      <label className="block text-[14px] font-semibold text-foreground">
        Où te joindre (WhatsApp, téléphone ou e-mail)
        <input name="contact" maxLength={160} required className={CHAMP} />
      </label>
      <label className="block text-[14px] font-semibold text-foreground">
        Ton entreprise ou ton projet (facultatif)
        <input name="entreprise" autoComplete="organization" maxLength={160} className={CHAMP} />
      </label>
      <label className="block text-[14px] font-semibold text-foreground">
        Ce que tu veux voir (facultatif)
        <textarea name="message" rows={4} maxLength={1000} className={CHAMP} />
      </label>
      {erreur && (
        <p role="alert" className="m-0 text-[14px] text-t-action">
          {erreur}
        </p>
      )}
      <button type="submit" disabled={etat === "envoi"} className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill">
        {etat === "envoi" ? "Enregistrement…" : "Demander une démo"}
      </button>
    </form>
  );
}
