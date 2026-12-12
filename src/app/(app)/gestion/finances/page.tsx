"use client";

import Link from "next/link";
import { WalletMoneyIcon } from "@solar-icons/react/linear";
import { auteurEquipe } from "@/lib/demo/equipe";
import { BlocArgent } from "@/components/espaces/accueil/Blocs";
import { SoldeDepart } from "@/components/espaces/finances/SoldeDepart";
import { feuEndettement } from "@/lib/demo/metriques";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, ChiffreCle, EnTeteEcran, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { FeuPastille, OrigineBadge } from "@/components/espaces/Pastilles";
import { CALCULS, entrepriseActive, formatFcfa, formatNombre, jourRelatif, tresorerieTotale } from "@/lib/demo";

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
        const ent = entrepriseActive();
        const credit = ent.finances.credits_en_cours[0];
        const calc = credit ? CALCULS.credits[credit.id] : undefined;
        const taux = calc ? Math.round(calc.tauxEndettement * 1000) / 10 : 0;
        const totalDispo = tresorerieTotale();

        return (
          <PageEspace large>
            <EnTeteEcran
              signature="Trésorerie et engagements"
              titre="Finances"
              etat={membre.finances === "lecture" ? "Lecture seule : tu vois les chiffres, tu ne peux pas les modifier." : `Tu as ${formatFcfa(totalDispo)} disponibles sur tes comptes.`}
              action={membre.finances !== "lecture" ? { libelle: "Noter une dépense / recette", href: "/gestion/journal" } : undefined}
            />
            {membre.finances === "lecture" && <Bandeau>Ton rôle de comptable donne un accès en lecture seule.</Bandeau>}

            {/* Ruban KPI Synthèse Trésorerie */}
            <section aria-label="Synthèse financière" className="grid gap-3 grid-cols-1 @xl:grid-cols-3">
              <Carte className="flex flex-col justify-between gap-2 min-h-[108px]">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Trésorerie totale</span>
                  <WalletMoneyIcon className="w-4 h-4 text-t-brand shrink-0" aria-hidden="true" />
                </div>
                <p className="m-0 font-mono-numbers tabular-nums font-bold text-[24px] leading-8 text-foreground">
                  {formatFcfa(totalDispo)}
                </p>
                <span className="text-[12px] text-muted">Cumul de {ent.finances.comptes.length} compte{ent.finances.comptes.length > 1 ? "s" : ""}</span>
              </Carte>

              <Carte className="flex flex-col justify-between gap-2 min-h-[108px]">
                <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Charge de dette mensuelle</span>
                <p className="m-0 font-mono-numbers tabular-nums font-bold text-[24px] leading-8 text-foreground">
                  {calc ? formatFcfa(calc.mensualite) : "0 FCFA"}
                </p>
                <span className="text-[12px] text-muted">
                  {calc ? `${calc.mois_restants} échéances restantes` : "Aucun crédit actif"}
                </span>
              </Carte>

              <Carte className="flex flex-col justify-between gap-2 min-h-[108px]">
                <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Taux d&apos;endettement</span>
                <div>
                  {calc ? (
                    <FeuPastille feu={feuEndettement(taux)} libelle={`${String(taux).replace(".", ",")} %`} />
                  ) : (
                    <FeuPastille feu="vert" libelle="0 %" />
                  )}
                </div>
                <Link href="/gestion/journal" className="cul-focus text-[12px] font-semibold text-t-brand no-underline self-start">
                  Ouvrir le journal des saisies →
                </Link>
              </Carte>
            </section>

            <section aria-labelledby="titre-comptes" className="flex flex-col gap-3">
              <TitreSection titre="Tes comptes" id="titre-comptes" />
              <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-3">
                {ent.finances.comptes.map((c) => (
                  <Carte as="li" key={c.id} className="flex flex-col justify-between gap-3">
                    <ChiffreCle valeur={formatFcfa(c.solde_fcfa)} legende={c.libelle} />
                    <div className="pt-2 border-t border-border/60">
                      <OrigineBadge origine="saisie" simple auteur={auteurEquipe()} />
                    </div>
                    {membre.finances !== "lecture" && <SoldeDepart compteId={c.id} libelle={c.libelle} />}
                  </Carte>
                ))}
              </ul>
            </section>

            <div className="grid gap-5 grid-cols-1 @4xl:grid-cols-12 items-start">
              <section aria-labelledby="titre-finir" className="@4xl:col-span-7 flex flex-col gap-3 min-w-0">
                <TitreSection titre="De quoi finir tes activités" id="titre-finir" />
                <Carte>
                  <BlocArgent />
                </Carte>
              </section>

              {credit && calc && (
                <section aria-labelledby="titre-credit" className="@4xl:col-span-5 flex flex-col gap-3 min-w-0">
                  <TitreSection titre="Crédit en cours" id="titre-credit" />
                  <Carte className="flex flex-col gap-3">
                    <div className="flex items-start justify-between gap-3">
                      <p className="m-0 text-[16px] leading-6 font-bold text-foreground">{credit.libelle}</p>
                      <FeuPastille feu={feuEndettement(taux)} libelle={`Endettement ${String(taux).replace(".", ",")} %`} />
                    </div>
                    <dl className="m-0 grid gap-3 grid-cols-1 @lg:grid-cols-3">
                      <div>
                        <dt className="text-[13px] leading-5 text-muted">Mensualité</dt>
                        <dd className="m-0 font-mono-numbers tabular-nums font-bold text-foreground text-[18px] leading-7">{formatFcfa(calc.mensualite)}</dd>
                      </div>
                      <div>
                        <dt className="text-[13px] leading-5 text-muted">Capital restant dû</dt>
                        <dd className="m-0 font-mono-numbers tabular-nums font-bold text-foreground text-[18px] leading-7">{formatFcfa(calc.capital_restant_du)}</dd>
                      </div>
                      <div>
                        <dt className="text-[13px] leading-5 text-muted">Prochaine échéance</dt>
                        <dd className="m-0 font-bold text-foreground text-[16px] leading-7">{jourRelatif(credit.prochaine_echeance_jour)}</dd>
                      </div>
                    </dl>
                    <p className="m-0 text-[13px] leading-5 text-muted">
                      {calc.echeances_payees} échéances payées, {calc.mois_restants} restantes. Coût total du crédit : {formatNombre(calc.coutTotal)} FCFA d&apos;intérêts.
                    </p>
                    <div className="pt-2 border-t border-border/60">
                      <OrigineBadge origine="calcule" detail="Calculé par le moteur de crédit de Cultiplan à partir du montant, du taux de 24 % et de la durée de 24 mois." />
                    </div>
                  </Carte>
                </section>
              )}
            </div>
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
