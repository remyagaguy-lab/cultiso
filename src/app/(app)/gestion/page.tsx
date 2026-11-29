"use client";

import Link from "next/link";
import { SiDemo } from "@/components/espaces/SiDemo";
import { CarteCycle } from "@/components/espaces/Cycles";
import { Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { FeuPastille } from "@/components/espaces/Pastilles";
import {
  cyclesActuels,
  activitesVisibles,
  alertesPour,
  cyclesEnCours,
  feuCycle,
  formatFcfa,
  activite,
  bilanMarge,
} from "@/lib/demo";

export default function PageGestion() {
  return (
    <SiDemo>
      {(membre) => {
        const ids = new Set(activitesVisibles(membre).map((a) => a.id));
        const cycles = cyclesEnCours().filter((c) => ids.has(c.activite_id));
        const enRetard = cycles.filter((c) => feuCycle(c).feu !== "vert");
        const alertes = alertesPour(membre).filter((a) => a.niveau === "important").slice(0, 3);
        const clos = cyclesActuels().filter((c) => c.statut === "cloture" && ids.has(c.activite_id));

        return (
          <PageEspace large>
            <EnTeteEcran
              signature="Gestion · Cultima"
              titre="Pilote ton entreprise"
              etat={
                enRetard.length === 0
                  ? `${cycles.length} cycles en cours, tous dans les temps.`
                  : `${cycles.length} cycles en cours, ${enRetard.length} à surveiller.`
              }
              action={{ libelle: "Saisir une dépense", href: "/gestion/journal" }}
            />

            {alertes.length > 0 && (
              <Carte className="space-y-2">
                <TitreSection titre="À traiter" lien={{ libelle: "Toutes les alertes", href: "/accueil/alertes" }} />
                <ul className="m-0 p-0 list-none space-y-2">
                  {alertes.map((a) => (
                    <li key={a.id} className="flex items-start gap-2 text-[15px] leading-6 text-foreground">
                      <FeuPastille feu="orange" libelle="À traiter" className="mt-0.5 shrink-0" />
                      <span>{a.message}</span>
                    </li>
                  ))}
                </ul>
              </Carte>
            )}

            <section aria-labelledby="titre-cycles">
              <TitreSection titre="Cycles en cours" id="titre-cycles" />
              <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                {cycles.map((c) => (
                  <CarteCycle key={c.id} cycle={c} />
                ))}
              </div>
            </section>

            <section aria-labelledby="titre-acces" className="space-y-3">
              <TitreSection titre="Aller plus loin" id="titre-acces" />
              <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {[
                  { href: "/gestion/journal", titre: "Journal", texte: "Note une dépense, une recette ou une observation." },
                  { href: "/gestion/ressources", titre: "Ressources", texte: "Stocks, matériel et animaux." },
                  { href: "/gestion/equipe", titre: "Équipe et temps", texte: "Qui fait quoi, et combien d'heures." },
                  { href: "/gestion/finances", titre: "Finances", texte: "Comptes, crédit et échéances." },
                  { href: "/gestion/terrain", titre: "Terrain", texte: "Météo et mesures de tes sites." },
                  { href: "/gestion/activites", titre: "Activités et sites", texte: "Ton niveau d'aide, activité par activité." },
                ].map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="cul-focus cul-carte-lien block h-full p-4 rounded-[var(--ork-use-radius-card)] border border-border bg-surface no-underline">
                      <span className="block text-[16px] leading-6 font-bold text-foreground">{l.titre}</span>
                      <span className="block text-[14px] leading-5 text-muted mt-1">{l.texte}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>

            {clos.length > 0 && (
              <section aria-labelledby="titre-clos" className="space-y-3">
                <TitreSection titre="Cycles terminés" id="titre-clos" />
                <ul className="m-0 p-0 list-none space-y-2">
                  {clos.map((c) => {
                    const m = bilanMarge(c);
                    return (
                      <Carte as="li" key={c.id} className="flex flex-wrap items-center justify-between gap-3">
                        <Link href={`/gestion/cycles/${c.id}`} className="cul-focus text-[16px] leading-6 font-semibold text-foreground no-underline inline-flex min-h-11 items-center">
                          {activite(c.activite_id)?.nom} : {c.nom.charAt(0).toLowerCase() + c.nom.slice(1)}
                        </Link>
                        {m && (
                          <span className="text-[14px] leading-5 text-muted font-mono-numbers">
                            Marge réelle {formatFcfa(m.reel)} sur {formatFcfa(m.prevu)} prévus ({m.ecartPct} %)
                          </span>
                        )}
                      </Carte>
                    );
                  })}
                </ul>
              </section>
            )}
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
