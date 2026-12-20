import { PageEditoriale } from "@/components/marketing/PageEditoriale";


// Contenu fixe : servi depuis le cache de Cloudflare et renouvelé toutes les heures.
export const revalidate = 3600;
export const metadata = {
  title: "Conditions Générales d'Utilisation et de Vente | Cultiso",
  description: "Cadre d'utilisation de la plateforme Cultiso, du simulateur et de la Place du Marché.",
};

export default function CgvPage() {
  return (
    <PageEditoriale
      badge="Cadre d'utilisation"
      titre="Conditions Générales d'Utilisation et de Vente (CGU / CGV)"
      sousTitre="Règles applicables à l'utilisation du site public, des outils en accès libre et des comptes Cultiso."
    >
      <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-6 text-[14.5px] leading-relaxed text-foreground/90">
        <section className="space-y-2">
          <h2 className="font-title font-bold text-[18px] text-foreground m-0">1. Objet et accès Bêta</h2>
          <p className="m-0 text-muted">
            Cultiso fournit des outils numériques de simulation financière, de suivi d&apos;exploitation et d&apos;information sur les marchés agricoles. La création d&apos;un compte est ouverte avec une adresse e-mail et un mot de passe. Le simulateur demande un compte ; les cours des prix et la vitrine Place du Marché sont ouverts à la consultation.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-title font-bold text-[18px] text-foreground m-0">2. Responsabilité sur les calculs et conseils</h2>
          <p className="m-0 text-muted">
            Les estimations issues du référentiel constituent des bases de travail qui doivent être adaptées aux conditions réelles de votre site et validées avant tout engagement financier ou sanitaire. Les prescriptions phytosanitaires ou vétérinaires relèvent exclusivement de professionnels qualifiés.
          </p>
        </section>

        <section className="space-y-2">
          <h2 className="font-title font-bold text-[18px] text-foreground m-0">3. Place du Marché et Cours des prix</h2>
          <p className="m-0 text-muted">
            Les offres publiées sur la Place du Marché engagent les vendeurs et acheteurs concernés sur la conformité des lots, les prix et les conditions de livraison indiqués. Les cours des prix sont publiés à titre indicatif selon les relevés disponibles.
          </p>
        </section>
      </div>
    </PageEditoriale>
  );
}
