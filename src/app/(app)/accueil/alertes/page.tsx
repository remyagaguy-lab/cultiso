"use client";

import Link from "next/link";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, PageEspace, EtatVide } from "@/components/espaces/Structure";
import { FeuPastille, OrigineBadge } from "@/components/espaces/Pastilles";
import { alertesPour, jourRelatif } from "@/lib/demo";

const CIBLE: Record<string, (c: string) => string> = {
  tache: (c) => `/gestion/taches/${c}`,
  stock: () => "/gestion/ressources",
  finances: () => "/gestion/finances",
  meteo: () => "/gestion/terrain",
};

export default function PageAlertes() {
  return (
    <SiDemo>
      {(membre) => {
        const alertes = alertesPour(membre);
        return (
          <PageEspace>
            <EnTeteEcran
              titre="Alertes"
              etat={alertes.length === 0 ? "Aucune alerte pour toi." : `${alertes.length} alerte${alertes.length > 1 ? "s" : ""} pour toi, les plus importantes d'abord.`}
            />
            {alertes.length === 0 ? (
              <EtatVide pourquoi="Aucune alerte. Cultisia te prévient dès qu'un retard, un stock bas ou un écart de budget apparaît." action={{ libelle: "Retour à l'accueil", href: "/accueil" }} />
            ) : (
              <ul className="m-0 p-0 list-none space-y-3">
                {alertes.map((a) => (
                  <Carte as="li" key={a.id} className="flex items-start gap-3">
                    <FeuPastille feu={a.niveau === "important" ? "orange" : "vert"} libelle={a.niveau === "important" ? "À traiter" : "Info"} className="mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="m-0 text-[16px] leading-6 text-foreground">{a.message}</p>
                      <p className="m-0 mt-1 text-[13px] leading-5 text-muted flex flex-wrap items-center gap-2">
                        {jourRelatif(a.jour)}
                        <OrigineBadge origine={a.source === "meteo" ? "mesure" : "calcule"} />
                      </p>
                    </div>
                    <Link href={(CIBLE[a.source] ?? (() => "/accueil"))(a.cible)} className="cul-focus text-[14px] font-semibold text-t-brand no-underline shrink-0 min-h-11 min-w-11 flex items-center justify-center">
                      Ouvrir
                    </Link>
                  </Carte>
                ))}
              </ul>
            )}
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
