import { PageEditoriale } from "@/components/marketing/PageEditoriale";
import { WHATSAPP_CONTACT_URL } from "@/components/layout/marketing-nav";


// Contenu fixe : servi depuis le cache de Cloudflare et renouvelé toutes les heures.
export const revalidate = 3600;
export const metadata = {
  title: "Politique de confidentialité | Cultiso",
  description: "Traitement des données personnelles, stockage local et sécurité des comptes sur Cultiso.",
};

export default function ConfidentialitePage() {
  return (
    <PageEditoriale
      badge="Protection des données"
      titre="Politique de confidentialité"
      sousTitre="Cultiso applique un principe de confidentialité stricte : vos données d'exploitation, simulations et budgets restent privés."
    >
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-6 text-[14.5px] leading-relaxed text-foreground/90">
        <section className="space-y-2">
          <h2 className="font-title font-bold text-[18px] text-foreground m-0">1. Données collectées</h2>
          <p className="m-0 text-muted">
            Vos préférences d&apos;affichage et certaines saisies sont enregistrées localement dans votre navigateur (<code>localStorage</code>). Lors de la création d&apos;un compte, nous collectons les informations saisies dans le formulaire (nom, adresse e-mail) et un mot de passe, conservé uniquement sous forme chiffrée ; une vérification anti-robot Cloudflare Turnstile protège le formulaire.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-title font-bold text-[18px] text-foreground m-0">2. Cloisonnement et sécurité</h2>
          <p className="m-0 text-muted">
            Les données des espaces connectés sont hébergées sur Supabase avec isolation au niveau des lignes (Row Level Security). Aucune donnée d&apos;exploitation privée n&apos;est vendue ni rendue publique sans action explicite de votre part (par exemple la publication volontaire d&apos;une offre sur la Place du Marché).
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-title font-bold text-[18px] text-foreground m-0">3. Vos droits</h2>
          <p className="m-0 text-muted">
            Vous pouvez demander la consultation, la rectification ou la suppression de vos informations en contactant l&apos;équipe via la{" "}
            <a
              href={WHATSAPP_CONTACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-t-brand font-semibold hover:underline"
            >
              Chaîne officielle Cultiso
            </a>
            .
          </p>
        </section>
      </div>
    </PageEditoriale>
  );
}
