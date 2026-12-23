import type { Metadata } from "next";
import { PageEditoriale } from "@/components/marketing/PageEditoriale";
import { adressePhoto, PHOTOS, type ClePhoto } from "@/contenu/photos";

export const metadata: Metadata = { title: "Crédits photos | Cultiso", description: "Les auteurs et les banques d'images des photos utilisées sur le site de Cultiso.", alternates: { canonical: "/credits-photos" } };

export default function PageCredits() {
  return (
    <PageEditoriale titre="Crédits photos" sousTitre="Ces personnes ne sont pas des clients de Cultiso. Elles ont été photographiées par les auteurs cités ici, que nous remercions.">
      <ul className="sp-credits">
        {(Object.keys(PHOTOS) as ClePhoto[]).map((c) => (
          // eslint-disable-next-line @next/next/no-img-element
          <li key={c}><img src={adressePhoto(c, 640)} alt="" loading="lazy" /><span>{PHOTOS[c].alt}<small>{PHOTOS[c].credit}</small></span></li>
        ))}
      </ul>
    </PageEditoriale>
  );
}
