"use client";

import Link from "next/link";
import { SiDemo } from "@/components/espaces/SiDemo";
import { BarrePrevuReel, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { FeuPastille, OrigineBadge } from "@/components/espaces/Pastilles";
import { DEMO, cyclesActuels, activite, activitesVisibles, jourRelatif, sitePath, stocksSousSeuil } from "@/lib/demo";

export default function PageRessources() {
  return (
    <SiDemo>
      {(membre) => {
        const ids = new Set(activitesVisibles(membre).map((a) => a.id));
        const stocks = DEMO.ressources.stocks.filter((s) => !s.activite_id || ids.has(s.activite_id));
        const bas = stocksSousSeuil().filter((s) => stocks.includes(s));
        const lots = DEMO.ressources.animaux;

        return (
          <PageEspace large>
            <EnTeteEcran
              titre="Ressources"
              etat={bas.length === 0 ? "Tes stocks sont suffisants." : `${bas.length} stock${bas.length > 1 ? "s" : ""} à renouveler.`}
            />

            <section aria-labelledby="titre-stocks" className="space-y-3">
              <TitreSection titre="Stocks" id="titre-stocks" />
              <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                {stocks.map((s) => {
                  const aCommander = s.a_commander ?? 0;
                  const sous = (s.seuil_alerte !== undefined && s.quantite <= s.seuil_alerte) || aCommander > 0;
                  const feu = s.quantite === 0 ? "rouge" : sous ? "orange" : "vert";
                  const cible = s.seuil_alerte ? s.seuil_alerte * 2 : Math.max(s.quantite, 1);
                  return (
                    <Carte as="li" key={s.id} className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{s.libelle}</h3>
                        <FeuPastille feu={feu} libelle={s.quantite === 0 ? "Épuisé" : sous ? "Bas" : "Suffisant"} />
                      </div>
                      <p className="m-0 font-mono-numbers font-bold text-foreground text-[22px] leading-7">
                        {s.quantite} <span className="text-[14px] font-normal text-muted">{s.unite}</span>
                      </p>
                      <BarrePrevuReel pct={(s.quantite / cible) * 100} libelle={`Niveau de ${s.libelle}`} teinte={feu} />
                      {aCommander > 0 && <p className="m-0 text-[14px] leading-5 text-foreground">À commander : {aCommander} {s.unite}.</p>}
                      {s.seuil_alerte !== undefined && <p className="m-0 text-[13px] leading-5 text-muted">Seuil d&apos;alerte : {s.seuil_alerte} {s.unite}. {sitePath(s.site_id).slice(-1)[0]}.</p>}
                      <OrigineBadge origine="saisie" simple />
                    </Carte>
                  );
                })}
              </ul>
            </section>

            <section aria-labelledby="titre-materiel" className="space-y-3">
              <TitreSection titre="Matériel et bâtiments" id="titre-materiel" />
              <ul className="m-0 p-0 list-none bg-surface border border-border rounded-[var(--ork-use-radius-card)] overflow-hidden">
                {DEMO.ressources.materiel.map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3 border-b border-border last:border-b-0">
                    <div className="min-w-0">
                      <p className="m-0 text-[16px] leading-6 font-semibold text-foreground">{m.libelle}</p>
                      <p className="m-0 text-[13px] leading-5 text-muted">{sitePath(m.site_id).slice(-1)[0]} · état : {m.etat}</p>
                    </div>
                    {m.prochain_entretien_jour !== undefined && (
                      <span className="text-[14px] leading-5 text-muted shrink-0">Entretien {jourRelatif(m.prochain_entretien_jour)}</span>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            {lots.length > 0 && (
              <section aria-labelledby="titre-lots" className="space-y-3">
                <TitreSection titre="Animaux" id="titre-lots" />
                {lots.map((l) => {
                  const c = cyclesActuels().find((x) => x.id === l.cycle_id);
                  const act = c ? activite(c.activite_id) : undefined;
                  return (
                    <Carte key={l.id} className="space-y-1">
                      <p className="m-0 text-[16px] leading-6 font-bold text-foreground">{act?.nom} : {c?.nom}</p>
                      <p className="m-0 text-[15px] leading-6 text-foreground">
                        {l.effectif_actuel} présents sur {l.effectif_mis_en_place} mis en place, {l.morts_cumulees} morts, {l.age_jours} jours.
                      </p>
                      <p className="m-0 text-[13px] leading-5 text-muted">
                        <Link href={c ? `/gestion/cycles/${c.id}` : "/gestion"} className="text-t-brand font-semibold">Voir le cycle</Link>
                      </p>
                    </Carte>
                  );
                })}
              </section>
            )}
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
