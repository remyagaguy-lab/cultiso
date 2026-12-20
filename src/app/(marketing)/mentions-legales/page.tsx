import { PageEditoriale } from "@/components/marketing/PageEditoriale";
import { WHATSAPP_CONTACT_URL } from "@/components/layout/marketing-nav";


// Contenu fixe : servi depuis le cache de Cloudflare et renouvelé toutes les heures.
export const revalidate = 3600;
export const metadata = {
  title: "Mentions légales | Cultiso",
  description: "Informations légales relatives à la plateforme Cultiso, éditée par Orkedio (Lomé, Togo).",
};

export default function MentionsLegalesPage() {
  return (
    <PageEditoriale
      badge="Informations réglementaires"
      titre="Mentions légales"
      sousTitre="Informations relatives à l'édition, la responsabilité éditoriale et l'hébergement de la plateforme Cultiso."
    >
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-6 text-[14.5px] leading-relaxed text-foreground/90">
        <section className="space-y-2">
          <h2 className="font-title font-bold text-[18px] text-foreground m-0">1. Éditeur</h2>
          <p className="m-0 text-muted">
            La plateforme <strong className="text-foreground">Cultiso</strong> est un produit édité par{" "}
            <strong className="text-foreground">Orkedio</strong> (Startup Studio), basé à Lomé, Togo.
            <br />
            Direction de publication : Remyaga Guy.
            <br />
            Canal d&apos;information officiel :{" "}
            <a
              href={WHATSAPP_CONTACT_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="text-t-brand font-semibold hover:underline"
            >
              Chaîne officielle Cultiso sur WhatsApp
            </a>
            .
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-title font-bold text-[18px] text-foreground m-0">2. Propriété intellectuelle</h2>
          <p className="m-0 text-muted">
            Les marques Cultiso, Projets, Gestion, Cultisia, Stockage, Experts et Orkedio, ainsi que les modèles de calcul, interfaces, textes et éléments graphiques associés, sont la propriété exclusive d&apos;Orkedio. Toute reproduction sans autorisation préalable est interdite.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-title font-bold text-[18px] text-foreground m-0">3. Nature des simulations et contenus</h2>
          <p className="m-0 text-muted">
            Les simulations financières, relevés de prix et démonstrations (menées sur des exploitations fictives) sont fournis à titre d&apos;aide à la décision. Ils ne constituent ni un engagement de financement ni une prescription agronomique ou vétérinaire se substituant à l&apos;avis d&apos;un professionnel habilité.
          </p>
        </section>
      </div>
    </PageEditoriale>
  );
}
