import type { Metadata } from "next";
import Link from "next/link";
import { PageEditoriale } from "@/components/marketing/PageEditoriale";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Confidentialité | Cultiso", description: "Quelles données Cultiso garde, à quoi elles servent, et comment demander leur suppression.", alternates: { canonical: "/confidentialite" } };

export default function Page() {
  return (
    <PageEditoriale titre="Confidentialité" sousTitre="Ce que nous gardons, pourquoi, et comment le faire effacer.">
      <div className="sp-prose">
        <section><h2>Ce que nous gardons</h2><p>À la création du compte : ton nom, ton adresse e-mail et un mot de passe, conservé sous une forme que personne ne peut lire. Ensuite : ce que tu notes toi-même sur ton activité. Si tu nous écris ou demandes une démo : ton message et le contact que tu as laissé.</p></section>
        <section><h2>Ce qui reste sur ton appareil</h2><p>Tes préférences d’affichage et certaines saisies en cours sont gardées par ton navigateur, sur ton téléphone ou ton ordinateur.</p></section>
        <section><h2>À quoi ça sert</h2><p>À faire fonctionner ton espace, à te répondre et à protéger le service. Tes données d’exploitation ne sont ni vendues ni rendues publiques sans une action de ta part.</p></section>
        <section><h2>Où elles se trouvent</h2><p>Les comptes et les données de ton activité sont hébergés par Supabase. Le site, ses articles et les messages de la page Contact le sont par Cloudflare. Chaque entreprise est séparée des autres dans la base elle-même. Cloudflare vérifie aussi que le formulaire d’inscription n’est pas rempli par un robot.</p></section>
        <section><h2>Tes droits</h2><p>Tu peux demander à voir, corriger ou supprimer tes informations. <Link href="/contact">Écris-nous</Link> en choisissant le sujet « Mes données personnelles ». Nous vérifions d’abord que la demande vient de toi.</p></section>
      </div>
    </PageEditoriale>
  );
}
