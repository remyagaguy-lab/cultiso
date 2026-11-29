"use client";

import { SiDemo } from "@/components/espaces/SiDemo";
import { BarrePrevuReel, Carte, ChiffreCle, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { DEMO, LIBELLE_ROLE, jourRelatif } from "@/lib/demo";

export default function PageCompte() {
  return (
    <SiDemo>
      {(membre) => {
        const c = DEMO.compte.credits_cultisia;
        const total = c.solde + c.consommes_ce_mois;
        return (
          <PageEspace>
            <EnTeteEcran titre="Compte et abonnement" etat={`${membre.nom} · ${LIBELLE_ROLE[membre.role]}`} />
            <Carte className="space-y-1">
              <p className="m-0 text-[14px] leading-5 text-muted">Formule</p>
              <p className="m-0 text-[18px] leading-[26px] font-bold text-foreground">Abonnement entrepreneur</p>
              <p className="m-0 text-[14px] leading-5 text-muted">Se renouvelle {jourRelatif(DEMO.compte.abonnement.renouvellement_jour)}.</p>
            </Carte>
            <Carte className="space-y-3">
              <ChiffreCle valeur={`${c.solde} crédits`} legende="Disponibles pour Cultisia et les exports" />
              <BarrePrevuReel pct={(c.consommes_ce_mois / total) * 100} libelle="Crédits consommés ce mois" teinte="vert" />
              <p className="m-0 text-[14px] leading-5 text-muted">
                {c.consommes_ce_mois} crédits consommés ce mois : 61 en conversations, 24 en exports PDF.
              </p>
            </Carte>
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
