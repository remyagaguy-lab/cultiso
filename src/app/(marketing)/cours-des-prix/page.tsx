import { Suspense } from 'react';
import Link from 'next/link';
import PriceDashboard from '@/components/cours-des-prix/PriceDashboard';
import MarketTicker from '@/components/cours-des-prix/MarketTicker';
import { COMMUNAUTES_WHATSAPP_DEFAUT } from '@/lib/marche/whatsapp-kit';
import { chargerDonneesCoursDesPrix } from '@/components/cours-des-prix/donneesPrix';
import { SiRubriqueOuverte } from "@/components/ui/Rubriques";
// Cache la page (ISR) pendant 60 secondes au lieu de forcer le rendu dynamique à chaque visite
export const revalidate = 60;

export const metadata = {
  title: 'Cours des prix | Cultiso',
  description: 'Suivez les cours des prix des céréales et intrants sur les marchés agricoles.',
};

export default async function CoursDesPrixPage() {
  const { products, locations, initialData } = await chargerDonneesCoursDesPrix();

  return (
    <div className="flex-grow flex flex-col bg-background text-foreground min-h-[calc(100vh-80px)]">
      <MarketTicker data={initialData} />
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <div className="mb-10 text-center">
          <h1 className="text-4xl lg:text-5xl font-bold text-foreground tracking-tight font-title">
            Cours des prix agricoles
          </h1>
          <p className="mt-4 text-lg text-muted max-w-3xl mx-auto">
            Consultez les derniers relevés de prix sur les marchés pour mieux piloter la rentabilité de votre exploitation.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <SiRubriqueOuverte href="/place-du-marche">
              <Link
              href="/place-du-marche"
              className="cul-focus cul-btn-secondary cul-btn-pill no-underline"
            >
              Explorer la Place du Marché
            </Link>
            </SiRubriqueOuverte>
            <a
              href={COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.lienInvitation}
              target="_blank"
              rel="noopener noreferrer"
              className="cul-focus cul-btn-primary cul-btn-pill no-underline"
            >
              Rejoindre l&apos;espace Marché Agricole (WhatsApp)
            </a>
            <a
              href={COMMUNAUTES_WHATSAPP_DEFAUT.chaineOfficielle.lienInvitation}
              target="_blank"
              rel="noopener noreferrer"
              className="cul-focus cul-btn-secondary cul-btn-pill no-underline"
            >
              Suivre les alertes prix sur la Chaîne Cultiso
            </a>
          </div>
        </div>

        <Suspense fallback={<div className="h-64 flex items-center justify-center text-muted">Chargement des données du marché...</div>}>
          <PriceDashboard 
            initialProducts={products}
            initialLocations={locations}
            initialData={initialData}
          />
        </Suspense>
      </div>
    </div>
  );
}
