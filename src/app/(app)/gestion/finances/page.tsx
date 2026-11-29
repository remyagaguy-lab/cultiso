"use client";

import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, ChiffreCle, EnTeteEcran, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { FeuPastille, OrigineBadge } from "@/components/espaces/Pastilles";
import { CALCULS, DEMO, formatFcfa, formatNombre, jourRelatif, tresorerieTotale } from "@/lib/demo";

export default function PageFinances() {
  return (
    <SiDemo>
      {(membre) => {
        if (membre.finances === "aucun" || membre.role === "ouvrier") {
          return (
            <PageEspace>
              <EtatVide pourquoi="Les finances de l'entreprise ne sont pas ouvertes à ton rôle. Demande à la propriétaire si tu en as besoin." action={{ libelle: "Retour à l'accueil", href: "/accueil" }} />
            </PageEspace>
          );
        }
        const credit = DEMO.finances.credits_en_cours[0];
        const calc = credit ? CALCULS.credits[credit.id] : undefined;
        const taux = calc ? Math.round(calc.tauxEndettement * 1000) / 10 : 0;

        return (
          <PageEspace large>
            <EnTeteEcran
              titre="Finances"
              etat={membre.finances === "lecture" ? "Lecture seule : tu vois les chiffres, tu ne peux pas les modifier." : `Tu as ${formatFcfa(tresorerieTotale())} disponibles.`}
            />
            {membre.finances === "lecture" && <Bandeau>Ton rôle de comptable donne un accès en lecture seule.</Bandeau>}

            <section aria-labelledby="titre-comptes" className="space-y-3">
              <TitreSection titre="Tes comptes" id="titre-comptes" />
              <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 sm:grid-cols-3">
                {DEMO.finances.comptes.map((c) => (
                  <Carte as="li" key={c.id} className="space-y-2">
                    <ChiffreCle valeur={formatFcfa(c.solde_fcfa)} legende={c.libelle} />
                    <OrigineBadge origine="saisie" simple />
                  </Carte>
                ))}
              </ul>
            </section>

            {credit && calc && (
              <section aria-labelledby="titre-credit" className="space-y-3">
                <TitreSection titre="Crédit en cours" id="titre-credit" />
                <Carte className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <p className="m-0 text-[16px] leading-6 font-bold text-foreground">{credit.libelle}</p>
                    <FeuPastille feu={taux > 33 ? "rouge" : taux > 25 ? "orange" : "vert"} libelle={`Endettement ${String(taux).replace(".", ",")} %`} />
                  </div>
                  <dl className="m-0 grid gap-3 grid-cols-1 sm:grid-cols-3">
                    <div>
                      <dt className="text-[14px] leading-5 text-muted">Mensualité</dt>
                      <dd className="m-0 font-mono-numbers font-bold text-foreground text-[20px] leading-7">{formatFcfa(calc.mensualite)}</dd>
                    </div>
                    <div>
                      <dt className="text-[14px] leading-5 text-muted">Capital restant dû</dt>
                      <dd className="m-0 font-mono-numbers font-bold text-foreground text-[20px] leading-7">{formatFcfa(calc.capital_restant_du)}</dd>
                    </div>
                    <div>
                      <dt className="text-[14px] leading-5 text-muted">Prochaine échéance</dt>
                      <dd className="m-0 font-bold text-foreground text-[20px] leading-7">{jourRelatif(credit.prochaine_echeance_jour)}</dd>
                    </div>
                  </dl>
                  <p className="m-0 text-[14px] leading-5 text-muted">
                    {calc.echeances_payees} échéances payées, {calc.mois_restants} restantes. Coût total du crédit : {formatNombre(calc.coutTotal)} FCFA d&apos;intérêts.
                  </p>
                  <OrigineBadge origine="calcule" detail="Calculé par le moteur de crédit de Cultiplan à partir du montant, du taux de 24 % et de la durée de 24 mois." />
                </Carte>
              </section>
            )}
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
