import { Suspense } from "react";
import { Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { MesProduitsMarche } from "@/components/espaces/accueil/MesProduitsMarche";
import { COMMUNAUTES_WHATSAPP_DEFAUT } from "@/lib/marche/whatsapp-kit";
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

      <Carte className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <div className="text-[12.5px] font-semibold text-foreground">
            {COMMUNAUTES_WHATSAPP_DEFAUT.chaineOfficielle.nom}
          </div>
          <p className="text-[12px] text-muted m-0">
            Recevez les mercuriales, tendances de prix hebdomadaires et alertes marchés sans bruit de
            discussion, ou échangez sur vos lots dans le Groupe Marché Agricole.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <a
            href={COMMUNAUTES_WHATSAPP_DEFAUT.chaineOfficielle.lienInvitation}
            target="_blank"
            rel="noopener noreferrer"
            className="cul-focus cul-btn-secondary no-underline"
          >
            Suivre la chaîne WhatsApp
          </a>
          <a
            href={COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.lienInvitation}
            target="_blank"
            rel="noopener noreferrer"
            className="cul-focus cul-btn-secondary no-underline"
          >
            Groupe Marché Agricole
          </a>
        </div>
      </Carte>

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
