import { PageEditoriale } from "@/components/marketing/PageEditoriale";
import { WHATSAPP_CONTACT_URL } from "@/components/layout/marketing-nav";


// Contenu fixe : servi depuis le cache de Cloudflare et renouvelé toutes les heures.
export const revalidate = 3600;
export const metadata = {
  title: "Carrières & Réseau d'Experts | Cultiso",
  description:
    "Rejoignez l'équipe Orkedio / Cultiso ou intégrez notre réseau d'experts agronomes, zootechniciens et agroéconomistes.",
};

const PROFILS = [
  {
    titre: "Experts & Conseillers agricoles",
    description:
      "Agronomes, vétérinaires, zootechniciens et technologues agroalimentaires souhaitant relire des itinéraires techniques, valider des plans et accompagner des porteurs de projets dans l'espace Experts.",
  },
  {
    titre: "Enquêteurs & Relais marchés",
    description:
      "Collecte et vérification de relevés de prix locaux, suivi de la qualité des offres sur les bassins de production en Afrique de l'Ouest.",
  },
  {
    titre: "Ingénierie produit & Data agricole",
    description:
      "Développement logiciel, modélisation agroéconomique, corpus documentaires et outils terrain hors-ligne au sein du studio Orkedio (Lomé, Togo).",
  },
] as const;

export default function CarrieresPage() {
  return (
    <PageEditoriale
      badge="Orkedio · Talents & Experts"
      titre="Construire l'infrastructure agrobusiness avec nous"
      sousTitre="Cultiso est développé par Orkedio à Lomé (Togo). Nous accueillons en continu les candidatures spontanées d'experts métiers, relais terrain et bâtisseurs produit."
      actions={[
        { label: "Contacter via WhatsApp Cultiso", href: WHATSAPP_CONTACT_URL, variante: "primary", externe: true },
        { label: "Découvrir l'espace Experts", href: "/cultisia/experts", variante: "secondary" },
      ]}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PROFILS.map((profil) => (
          <section
            key={profil.titre}
            className="rounded-2xl border border-border bg-surface p-6 space-y-2.5"
          >
            <h2 className="font-title font-bold text-[18px] text-foreground m-0">
              {profil.titre}
            </h2>
            <p className="text-[14px] text-muted leading-relaxed m-0">
              {profil.description}
            </p>
          </section>
        ))}
      </div>
    </PageEditoriale>
  );
}
