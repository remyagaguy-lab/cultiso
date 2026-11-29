"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Button } from "antd";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { DEMO, cyclesActuels, formatFcfa, formatNombre, jourRelatif, type CommandeBoutique, type Membre } from "@/lib/demo";
import { cibleRecette, kgLivres, peutLivrer, prixAffiche, stockDuProduit } from "@/lib/demo/marche";
import { ajouterSaisie, marquerLivree } from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";
import { useModifierEtat } from "@/lib/local/hooks";

const STATUT: Record<string, string> = { nouvelle: "Nouvelle", a_livrer: "À livrer", livree: "Livrée" };

function Boutique({ membre }: { membre: Membre }) {
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const { produits, commandes } = DEMO.marche.boutique;
  const livrees = useMemo(() => new Set(etatLocal.livraisons.map((l) => l.commandeId)), [etatLocal.livraisons]);
  const notees = useMemo(() => new Set(etatLocal.livraisons.filter((l) => l.recetteNotee).map((l) => l.commandeId)), [etatLocal.livraisons]);
  // Commande livrée dont la recette n'est ni notée ni écartée : on propose de la noter.
  const [proposee, setProposee] = useState<string | null>(null);
  const [probleme, setProbleme] = useState<string | null>(null);

  const cycleDeActivite = (activiteId: string) => cyclesActuels().find((c) => c.activite_id === activiteId && c.statut === "en_cours")?.id;

  const livrer = (c: CommandeBoutique) => {
    const ok = modifier((e) => marquerLivree(e, { commandeId: c.id, livreeLe: new Date().toISOString(), recetteNotee: false }));
    setProbleme(ok ? null : "La livraison n'a pas pu être gardée sur cet appareil (stockage plein ou bloqué).");
    setProposee(c.id);
  };

  const noterRecette = (c: CommandeBoutique) => {
    const cycleId = cibleRecette(c, cycleDeActivite);
    const produit = produits.find((p) => p.id === c.produit);
    if (!cycleId) return;
    const maintenant = new Date().toISOString();
    modifier((e) => {
      const avecSaisie = ajouterSaisie(e, {
        id: nouvelId("saisie"),
        cycleId,
        type: "recette",
        libelle: `Commande livrée : ${c.quantite_kg} kg de ${produit?.libelle.toLowerCase() ?? "produit"}, ${c.client}`,
        montant: c.montant_fcfa,
        membreId: membre.id,
        creeLe: maintenant,
      });
      return marquerLivree(avecSaisie, { commandeId: c.id, livreeLe: e.livraisons.find((l) => l.commandeId === c.id)?.livreeLe ?? maintenant, recetteNotee: true });
    });
    setProposee(null);
  };

  return (
    <PageEspace>
      <EnTeteEcran
        signature="Marché"
        titre="Ma boutique"
        etat="Les produits de ton entreprise, reliés à ton stock, et les commandes de tes clients."
      />

      <Bandeau ton="orange">
        <span>
          Cette boutique est un exemple de démonstration. Aucun paiement en ligne n&apos;existe et le canal par lequel un client commande n&apos;est pas encore défini
          (canal de commande : {DEMO.marche.boutique.canal_commande ?? "à définir"}). Les clients et les commandes ci-dessous sont fictifs.
        </span>
      </Bandeau>

      <section aria-labelledby="titre-produits" className="space-y-3">
        <TitreSection titre="Produits" id="titre-produits" />
        <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 md:grid-cols-3">
          {produits.map((p) => {
            const stock = stockDuProduit(p);
            const prix = prixAffiche(p);
            const sorti = kgLivres(p.id, livrees);
            const restant = stock ? Math.max(0, stock.quantite - sorti) : undefined;
            return (
              <Carte as="li" key={p.id} className="space-y-2">
                <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{p.libelle}</h3>
                {prix && (
                  <p className="m-0 text-[15px] leading-6 text-foreground">
                    <span className="font-mono-numbers font-semibold">{formatFcfa(prix.fcfaKg)}</span> le kg
                    {prix.indicatif ? " (prix indicatif)" : ""}{" "}
                    <OrigineBadge origine={prix.indicatif ? "estimation" : "saisie"} detail={prix.indicatif ? "Prix de référence du référentiel, brouillon à valider." : "Prix que ton entreprise a fixé."} />
                  </p>
                )}
                {restant !== undefined && stock ? (
                  <p className="m-0 text-[14px] leading-5 text-muted">
                    En stock : <span className="font-mono-numbers font-semibold text-foreground">{formatNombre(restant)} {stock.unite}</span>
                    {sorti > 0 ? ` (après ${formatNombre(sorti)} ${stock.unite} livrés sur cet appareil)` : ""}.{" "}
                    <Link href="/gestion/ressources" className="text-t-brand font-semibold">Voir le stock</Link>
                  </p>
                ) : (
                  <p className="m-0 text-[14px] leading-5 text-muted">
                    {p.disponible_jour !== undefined ? `Pas encore en stock. Disponible ${jourRelatif(p.disponible_jour)}, d'après le cycle en cours.` : "Pas encore en stock."}
                  </p>
                )}
              </Carte>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="titre-commandes" className="space-y-3">
        <TitreSection titre="Commandes" id="titre-commandes" />
        <ul className="m-0 p-0 list-none space-y-3" aria-live="polite">
          {commandes.map((c) => {
            const livree = livrees.has(c.id);
            const produit = produits.find((p) => p.id === c.produit);
            return (
              <Carte as="li" key={c.id} className="space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="m-0 text-[16px] leading-6 font-semibold text-foreground">{c.client}</p>
                    <p className="m-0 text-[14px] leading-5 text-muted">
                      {c.quantite_kg} kg de {produit?.libelle.toLowerCase()} · {jourRelatif(c.jour)}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="m-0 font-mono-numbers font-semibold text-foreground text-[16px]">{formatFcfa(c.montant_fcfa)}</p>
                    <p className="m-0 text-[13px] leading-5 text-muted">{livree ? STATUT.livree : (STATUT[c.statut] ?? c.statut)}</p>
                  </div>
                </div>

                {peutLivrer(c, livrees) && (
                  <Button size="large" type="primary" onClick={() => livrer(c)} aria-label={`Marquer comme livrée la commande de ${c.client}`}>
                    Marquer comme livrée
                  </Button>
                )}
                {c.statut === "nouvelle" && !livree && (
                  <p className="m-0 text-[14px] leading-5 text-muted">À confirmer avec le client. Pour l&apos;instant, la confirmation se fait hors de Cultiso.</p>
                )}
                {livree && notees.has(c.id) && (
                  <p className="m-0 text-[14px] leading-5 text-muted" role="status">
                    Recette notée dans le <Link href="/gestion/journal" className="text-t-brand font-semibold">journal</Link>.
                  </p>
                )}
                {livree && !notees.has(c.id) && proposee === c.id && (
                  <div className="rounded-[var(--ork-use-radius-control)] border border-border bg-sunken/60 p-3 space-y-2" role="status">
                    <p className="m-0 text-[15px] leading-6 text-foreground">
                      Commande livrée. Veux-tu noter la recette de {formatFcfa(c.montant_fcfa)} dans le journal ?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <Button size="large" type="primary" onClick={() => noterRecette(c)}>Noter la recette</Button>
                      <Button size="large" onClick={() => setProposee(null)}>Plus tard</Button>
                    </div>
                  </div>
                )}
                {livree && !notees.has(c.id) && proposee !== c.id && (
                  <Button size="large" onClick={() => setProposee(c.id)}>Noter la recette dans le journal</Button>
                )}
              </Carte>
            );
          })}
        </ul>
        {probleme && <Bandeau ton="orange">{probleme}</Bandeau>}
      </section>
    </PageEspace>
  );
}

export default function PageBoutique() {
  return <SiDemo>{(membre) => <Boutique membre={membre} />}</SiDemo>;
}
