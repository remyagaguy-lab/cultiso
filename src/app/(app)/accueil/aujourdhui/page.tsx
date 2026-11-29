"use client";

import { SiDemo } from "@/components/espaces/SiDemo";
import { AujourdhuiListe, InitiativeGuide } from "@/components/espaces/Aujourdhui";
import { EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { aujourdhuiPour } from "@/lib/demo";

export default function PageAujourdhui() {
  return (
    <SiDemo>
      {(membre) => {
        const n = aujourdhuiPour(membre).length;
        return (
          <PageEspace>
            <EnTeteEcran
              titre="Aujourd'hui"
              etat={n === 0 ? "Rien de prévu pour toi aujourd'hui." : `${n} chose${n > 1 ? "s" : ""} pour toi aujourd'hui.`}
            />
            {membre.role !== "ouvrier" && <InitiativeGuide />}
            <AujourdhuiListe membre={membre} />
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
