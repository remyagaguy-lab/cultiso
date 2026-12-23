import { Suspense } from 'react';
import PriceDashboard from '@/components/cours-des-prix/PriceDashboard';
import MarketTicker from '@/components/cours-des-prix/MarketTicker';
import { chargerDonneesCoursDesPrix } from '@/components/cours-des-prix/donneesPrix';
import { LienFleche, Section } from "@/components/site/Blocs";
import { Fin } from "@/components/site/Compositions";
// Cache la page (ISR) pendant 60 secondes au lieu de forcer le rendu dynamique à chaque visite
export const revalidate = 60;

export const metadata = {
  title: 'Cours des prix agricoles | Cultiso',
  description: 'Les prix relevés sur les marchés, par produit et par ville, avec leur date. En accès libre.',
  alternates: { canonical: '/cours-des-prix' },
};

export default async function CoursDesPrixPage() {
  const { products, locations, initialData } = await chargerDonneesCoursDesPrix();

  return (
    <div className="flex-grow flex flex-col bg-background text-foreground min-h-[calc(100vh-80px)]">
      <MarketTicker data={initialData} />
      <div className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        <header className="sp-bandeau-texte mb-10">
          <h1 className="sp-titre-2">Les prix relevés sur les marchés.</h1>
          <p>Compare par produit et par ville. Chaque prix porte sa date : plus elle est ancienne, plus il faut vérifier sur place.</p>
        </header>

        <Suspense fallback={<div className="h-64 flex items-center justify-center text-muted">Chargement des données du marché...</div>}>
          <PriceDashboard 
            initialProducts={products}
            initialLocations={locations}
            initialData={initialData}
          />
        </Suspense>
      </div>
      <Section ton="creux" titre="Un prix ne dit pas tout." texte="Compte le transport, les pertes et ton prix minimum avant de choisir un marché.">
        <div className="sp-actions"><LienFleche href="/blog/lire-un-prix-de-marche">Lire un prix de marché</LienFleche><LienFleche href="/blog/calculer-son-prix-minimum">Calculer son prix minimum</LienFleche></div>
      </Section>
      <Fin photo="vendeuse-ignames" position="60% 50%" titre="Arrive au marché avec ton prix en tête." />
    </div>
  );
}
