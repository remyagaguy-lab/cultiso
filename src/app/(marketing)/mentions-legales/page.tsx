import type { Metadata } from "next";
import Link from "next/link";
import { PageEditoriale } from "@/components/marketing/PageEditoriale";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Mentions légales | Cultiso", description: "Informations légales sur le site Cultiso, édité par Orkedio à Lomé, au Togo.", alternates: { canonical: "/mentions-legales" } };

export default function Page() {
  return (
    <PageEditoriale titre="Mentions légales" sousTitre="Qui édite ce site, et qui en répond.">
      <div className="sp-prose">
        <section><h2>Éditeur</h2><p>Cultiso est édité par Orkedio, un studio basé à Lomé, au Togo. Direction de la publication : Remyaga Guy. <Link href="/contact">Écris-nous</Link>.</p></section>
        <section><h2>Hébergement</h2><p>Le site, ses textes et les messages reçus sont hébergés par Cloudflare. Les données des comptes le sont par Supabase.</p></section>
        <section><h2>Propriété</h2><p>Les marques Cultiso, Cultisia et Orkedio, les modèles de calcul, les écrans et les textes appartiennent à Orkedio. Ne les reproduis pas sans notre accord. Les photos appartiennent à leurs auteurs, cités dans les <Link href="/credits-photos">crédits photos</Link>.</p></section>
        <section><h2>Simulations et contenus</h2><p>Les simulations, les prix et les articles aident à décider. Ils ne sont ni une promesse de résultat, ni un accord de financement, ni une prescription. Pour un traitement, demande l’avis d’un professionnel.</p></section>
      </div>
    </PageEditoriale>
  );
}
