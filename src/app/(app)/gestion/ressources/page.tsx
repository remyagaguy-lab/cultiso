"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Input } from "antd";
import { BoxIcon, MagnifierIcon, ShieldWarningIcon } from "@solar-icons/react/linear";
import { SiDemo } from "@/components/espaces/SiDemo";
import { BarrePrevuReel, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { FeuPastille, OrigineBadge } from "@/components/espaces/Pastilles";
import { auteurEquipe } from "@/lib/demo/equipe";
import { useDemo } from "@/components/app/DemoContext";
import { entrepriseActive, cyclesActuels, activite, activitesVisibles, cyclesEnCours, jourRelatif, nomSansFictif, quantiteAvecUnite, sitePath, stocksSousSeuil } from "@/lib/demo";
import { joursAliment } from "@/lib/demo/metriques";
import { kgLivres, stockDuProduit } from "@/lib/demo/marche";
import { useRubriques } from "@/components/ui/Rubriques";
type FiltreStock = "tous" | "bas" | "suffisant";

export default function PageRessources() {
  const ouvert = useRubriques();
  const { etatLocal } = useDemo();
  const [filtre, setFiltre] = useState<FiltreStock>("tous");
  const [recherche, setRecherche] = useState("");
  const livrees = useMemo(() => new Set(etatLocal.livraisons.map((l) => l.commandeId)), [etatLocal.livraisons]);

  return (
    <SiDemo>
      {(membre) => {
        const ent = entrepriseActive();
        const ids = new Set(activitesVisibles(membre).map((a) => a.id));
        const stocks = ent.ressources.stocks.filter((s) => !s.activite_id || ids.has(s.activite_id));
        const bas = stocksSousSeuil().filter((s) => stocks.includes(s));
        const lots = ent.ressources.animaux;

        const q = recherche.trim().toLowerCase();
        const cartesStocks = stocks
          .map((s) => {
            const produit = ent.marche.boutique.produits.find((p) => stockDuProduit(p)?.id === s.id);
            const sorti = produit ? kgLivres(produit.id, livrees) : 0;
            const quantite = Math.max(0, s.quantite - sorti);
            const aCommander = s.a_commander ?? 0;
            const sous = (s.seuil_alerte !== undefined && quantite <= s.seuil_alerte) || aCommander > 0;
            return { s, sorti, quantite, aCommander, sous };
          })
          .filter(({ s, sous }) => {
            if (filtre === "bas" && !sous) return false;
            if (filtre === "suffisant" && sous) return false;
            if (q && !s.libelle.toLowerCase().includes(q)) return false;
            return true;
          });

        return (
          <PageEspace large>
            <EnTeteEcran
              signature="Stocks, matériel et cheptel"
              titre="Ressources"
              etat={bas.length === 0 ? "Tes stocks sont suffisants." : `${bas.length} stock${bas.length > 1 ? "s" : ""} à renouveler.`}
              action={bas.length > 0 && ouvert("/marche/annuaire") ? { libelle: "Voir les fournisseurs", href: "/marche/annuaire" } : undefined}
            />

            {/* Ruban KPI Ressources */}
            <section aria-label="Résumé des ressources" className="grid gap-3 grid-cols-2 @3xl:grid-cols-4">
              <Carte className="flex flex-col justify-between gap-1.5 min-h-[96px]">
                <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Stocks suivis</span>
                <span className="font-mono-numbers tabular-nums font-bold text-[24px] leading-8 text-foreground">{stocks.length}</span>
              </Carte>
              <Carte className="flex flex-col justify-between gap-1.5 min-h-[96px]">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">À commander</span>
                  {bas.length > 0 && <ShieldWarningIcon className="w-4 h-4 text-[var(--cul-feu-orange-fg)]" aria-hidden="true" />}
                </div>
                <span className={`font-mono-numbers tabular-nums font-bold text-[24px] leading-8 ${bas.length > 0 ? "text-[var(--cul-feu-orange-fg)]" : "text-[var(--cul-feu-vert-fg)]"}`}>
                  {bas.length}
                </span>
              </Carte>
              <Carte className="flex flex-col justify-between gap-1.5 min-h-[96px]">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Matériel</span>
                  <BoxIcon className="w-4 h-4 text-t-brand" aria-hidden="true" />
                </div>
                <span className="font-mono-numbers tabular-nums font-bold text-[24px] leading-8 text-foreground">{ent.ressources.materiel.length}</span>
              </Carte>
              <Carte className="flex flex-col justify-between gap-1.5 min-h-[96px]">
                <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Lots animaux</span>
                <span className="font-mono-numbers tabular-nums font-bold text-[24px] leading-8 text-foreground">{lots.length}</span>
              </Carte>
            </section>

            <section aria-labelledby="titre-stocks" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <TitreSection titre={`Stocks (${cartesStocks.length})`} id="titre-stocks" />
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex flex-wrap items-center gap-1">
                    {(
                      [
                        ["tous", `Tous (${stocks.length})`],
                        ["bas", `À renouveler (${bas.length})`],
                        ["suffisant", `Suffisants (${stocks.length - bas.length})`],
                      ] as const
                    ).map(([cle, lib]) => (
                      <button
                        key={cle}
                        type="button"
                        aria-pressed={filtre === cle}
                        onClick={() => setFiltre(cle)}
                        className="cul-focus cul-pill-tab !min-h-8 !px-3 !text-[12px]"
                      >
                        {lib}
                      </button>
                    ))}
                  </div>
                  <div className="w-[180px]">
                    <Input
                      size="middle"
                      allowClear
                      value={recherche}
                      onChange={(e) => setRecherche(e.target.value)}
                      placeholder="Rechercher…"
                      prefix={<MagnifierIcon className="w-3.5 h-3.5 text-muted" aria-hidden="true" />}
                      aria-label="Rechercher un stock"
                    />
                  </div>
                </div>
              </div>

              <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3">
                {cartesStocks.map(({ s, sorti, quantite: q, aCommander, sous }) => {
                  const cycleAliment = /^aliment/i.test(s.libelle) ? cyclesEnCours().find((c) => c.activite_id === s.activite_id) : undefined;
                  const couverture = cycleAliment ? joursAliment(cycleAliment) : undefined;
                  const fournisseur = aCommander > 0 || (s.seuil_alerte !== undefined && q <= s.seuil_alerte) ? entrepriseActive().marche.annuaire.find((x) => (/^aliment/i.test(s.libelle) ? x.type === "fournisseur_aliments" : false)) : undefined;
                  const feu = q === 0 ? "rouge" : sous ? "orange" : "vert";
                  const cible = s.seuil_alerte ? s.seuil_alerte * 2 : Math.max(q, 1);

                  return (
                    <Carte as="li" key={s.id} className="flex flex-col justify-between gap-3">
                      <div className="flex flex-col gap-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{s.libelle}</h3>
                          <FeuPastille feu={feu} libelle={q === 0 ? "Épuisé" : sous ? "Bas" : "Suffisant"} />
                        </div>
                        <p className="m-0 font-mono-numbers tabular-nums font-bold text-foreground text-[22px] leading-7">
                          {quantiteAvecUnite(q, s.unite)}
                        </p>
                        <BarrePrevuReel pct={(q / cible) * 100} libelle={`Niveau de ${s.libelle}`} teinte={feu} />
                        {sorti > 0 && <p className="m-0 text-[13px] leading-5 text-muted">Après {quantiteAvecUnite(sorti, "kg")} livrés sur cet appareil.</p>}
                        {couverture && <p className="m-0 text-[13px] leading-5 text-foreground">Tous tes sacs d&apos;aliment ensemble tiennent environ {Math.floor(couverture.jours)} jours.</p>}
                        {aCommander > 0 && <p className="m-0 text-[13px] leading-5 font-semibold text-[var(--cul-feu-orange-fg)]">À commander : {quantiteAvecUnite(aCommander, s.unite)}.</p>}
                        {s.seuil_alerte !== undefined && (
                          <p className="m-0 text-[12px] leading-5 text-muted">
                            Seuil d&apos;alerte : {quantiteAvecUnite(s.seuil_alerte, s.unite)} · {sitePath(s.site_id).slice(-1)[0]}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
                        <OrigineBadge origine="saisie" simple auteur={auteurEquipe()} />
                        {fournisseur && ouvert("/marche/annuaire") && (
                          <Link href="/marche/annuaire" className="cul-focus inline-flex items-center text-[13px] font-semibold text-t-brand no-underline">
                            Commander ({nomSansFictif(fournisseur.nom)}) →
                          </Link>
                        )}
                      </div>
                    </Carte>
                  );
                })}
              </ul>
            </section>

            <div className="grid gap-5 grid-cols-1 @4xl:grid-cols-12 items-start">
              <section aria-labelledby="titre-materiel" className="@4xl:col-span-7 flex flex-col gap-3 min-w-0">
                <TitreSection titre="Matériel et bâtiments" id="titre-materiel" />
                <Carte className="!p-0 overflow-hidden">
                  <ul className="m-0 p-0 list-none divide-y divide-border">
                    {entrepriseActive().ressources.materiel.map((m) => (
                      <li key={m.id} className="flex items-center justify-between gap-3 px-4 py-3">
                        <div className="min-w-0">
                          <p className="m-0 text-[15px] leading-6 font-semibold text-foreground">{m.libelle}</p>
                          <p className="m-0 text-[12px] leading-5 text-muted">{sitePath(m.site_id).slice(-1)[0]} · état : {m.etat}</p>
                        </div>
                        {m.prochain_entretien_jour !== undefined && (
                          <span className="text-[12px] font-semibold px-2.5 py-1 rounded-full bg-sunken text-muted shrink-0">
                            Entretien {jourRelatif(m.prochain_entretien_jour)}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </Carte>
              </section>

              {lots.length > 0 && (
                <section aria-labelledby="titre-lots" className="@4xl:col-span-5 flex flex-col gap-3 min-w-0">
                  <TitreSection titre="Animaux" id="titre-lots" />
                  <div className="flex flex-col gap-3">
                    {lots.map((l) => {
                      const c = cyclesActuels().find((x) => x.id === l.cycle_id);
                      const act = c ? activite(c.activite_id) : undefined;
                      return (
                        <Carte key={l.id} className="flex flex-col gap-2">
                          <p className="m-0 text-[16px] leading-6 font-bold text-foreground">{act?.nom} : {c?.nom}</p>
                          <p className="m-0 text-[14px] leading-6 text-foreground">
                            <span className="font-mono-numbers tabular-nums font-bold">{l.effectif_actuel}</span> présents sur{" "}
                            <span className="font-mono-numbers tabular-nums">{l.effectif_mis_en_place}</span> mis en place,{" "}
                            {l.morts_cumulees} morts, {l.age_jours} jours.
                          </p>
                          <p className="m-0 text-[13px] leading-5 text-muted">
                            <Link href={c ? `/gestion/cycles/${c.id}` : "/gestion"} className="text-t-brand font-semibold no-underline">
                              Voir le cycle →
                            </Link>
                          </p>
                        </Carte>
                      );
                    })}
                  </div>
                </section>
              )}
            </div>
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
