import { Suspense } from "react";
import { EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { MesProduitsMarche } from "@/components/espaces/accueil/MesProduitsMarche";
import type { PriceRecord, Product } from "@/types/prices";
import PriceDashboard from "./PriceDashboard";

interface VueCoursDesPrixProps {
  initialProducts: Product[];
  initialLocations: string[];
  initialData: PriceRecord[];
  avecComparatifBoutique?: boolean;
}

export function VueCoursDesPrix({
  initialProducts,
  initialLocations,
  initialData,
  avecComparatifBoutique = false,
}: VueCoursDesPrixProps) {
  return (
    <PageEspace large>
      <EnTeteEcran
        signature="Marché · Observatoire national"
        titre="Cours des prix agricoles"
        etat="Comparez vos tarifs aux relevés des marchés locaux pour ajuster vos ventes et marges."
        action={
          avecComparatifBoutique
            ? { libelle: "Proposer un prix", href: "/marche/prix/proposer" }
            : undefined
        }
      />

      {avecComparatifBoutique && <MesProduitsMarche integre />}

      <Suspense
        fallback={
          <div className="h-64 rounded-[var(--ork-use-radius-card)] bg-surface border border-border flex items-center justify-center text-sm text-muted">
            Chargement des données du marché...
          </div>
        }
      >
        <PriceDashboard
          initialProducts={initialProducts}
          initialLocations={initialLocations}
          initialData={initialData}
        />
      </Suspense>
    </PageEspace>
  );
}
