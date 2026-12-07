"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Form, InputNumber, Select } from "antd";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { DEMO, formatFcfa, formatNombre } from "@/lib/demo";
import { ecartPrix, prixReference } from "@/lib/demo/marche";
import { ajouterPrix } from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";
import { useModifierEtat } from "@/lib/local/hooks";

function phraseEcart(prix: number, reference: number): string {
  const e = ecartPrix(prix, reference);
  if (!e) return "";
  if (e.sens === "egal") return "Ton prix est égal à la référence.";
  return `Ton prix est ${Math.abs(e.pct)} % ${e.sens === "au_dessus" ? "au-dessus" : "au-dessous"} de la référence.`;
}

function ProposerPrix() {
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const references = DEMO.marche.prix_references;
  const [produit, setProduit] = useState<string | undefined>(DEMO.marche.prix_terrain_proposes[0]?.produit);
  const [prix, setPrix] = useState<number | null>(DEMO.marche.prix_terrain_proposes[0]?.prix_entreprise_fcfa_kg ?? null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [retour, setRetour] = useState<string | null>(null);

  const reference = produit ? prixReference(produit) : undefined;
  const ecart = useMemo(() => (prix !== null && reference !== undefined ? ecartPrix(prix, reference) : null), [prix, reference]);

  const deja = new Set(etatLocal.prix.map((p) => p.produit));

  const choisir = (p: string, valeur: number | null) => {
    setProduit(p);
    setPrix(valeur);
    setErreur(null);
    setRetour(null);
  };

  const envoyer = () => {
    if (!produit || reference === undefined) return setErreur("Choisis le produit.");
    if (prix === null || prix <= 0) return setErreur("Indique le prix en FCFA le kg.");
    setErreur(null);
    const ok = modifier((e) =>
      ajouterPrix(e, { id: nouvelId("prix"), produit, prixFcfaKg: prix, referenceFcfaKg: reference, creeLe: new Date().toISOString(), statut: "en_attente_validation" }),
    );
    setRetour(
      ok
        ? "Prix proposé. Il est en attente de validation : il n'est publié nulle part tant qu'il n'a pas été relu."
        : "Ton prix n'a pas pu être gardé sur cet appareil (stockage plein ou bloqué).",
    );
  };

  return (
    <PageEspace large>
      <EnTeteEcran
        signature="Marché · Contribution terrain"
        titre="Proposer un prix"
        etat="Compare ton prix terrain à la référence avant validation."
        action={{ libelle: "Voir les cours des prix", href: "/marche/prix" }}
      />

      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
        <div className="space-y-6 min-w-0">
          <section aria-labelledby="titre-suggestions" className="space-y-3">
            <TitreSection titre="Cultiso a remarqué" id="titre-suggestions" />
            <ul className="m-0 p-0 list-none space-y-3">
              {DEMO.marche.prix_terrain_proposes.map((s) => (
                <Carte as="li" key={s.produit} className="space-y-2">
                  <p className="m-0 text-[15.5px] leading-6 text-foreground">{s.message}</p>
                  <p className="m-0 text-[13.5px] leading-5 text-muted">
                    Référence : <span className="font-mono-numbers">{formatFcfa(s.prix_reference_fcfa_kg)}</span> le kg{" "}
                    <OrigineBadge origine="estimation" detail="Référence de départ, brouillon à valider." />
                  </p>
                  {deja.has(s.produit) ? (
                    <p className="m-0 text-[13.5px] leading-5 text-muted">Tu as déjà proposé ce prix. Il est en attente de validation.</p>
                  ) : (
                    <Button onClick={() => choisir(s.produit, s.prix_entreprise_fcfa_kg)}>
                      Proposer {formatFcfa(s.prix_entreprise_fcfa_kg)} pour {s.produit.toLowerCase()}
                    </Button>
                  )}
                </Carte>
              ))}
            </ul>
          </section>

          <Carte className="space-y-4" aria-labelledby="titre-form-prix">
            <h2 id="titre-form-prix" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">Ton prix</h2>
            <Form layout="vertical" requiredMark={false} onFinish={envoyer}>
              <Form.Item label="Produit">
                <Select
                  value={produit}
                  onChange={(p) => choisir(p, null)}
                  aria-label="Produit"
                  options={references.map((r) => ({ value: r.produit, label: r.produit }))}
                  placeholder="Choisis un produit"
                />
              </Form.Item>
              <Form.Item label="Prix constaté (FCFA le kg)">
                <InputNumber<number>
                  min={0}
                  step={5}
                  className="!w-full"
                  value={prix}
                  onChange={setPrix}
                  inputMode="numeric"
                  aria-label="Prix constaté en FCFA le kg"
                />
              </Form.Item>

              {reference !== undefined && (
                <div className="mb-4 rounded-[var(--ork-use-radius-control)] border border-border bg-sunken/60 p-3 space-y-1" aria-live="polite">
                  <p className="m-0 text-[14px] leading-5 text-muted">
                    Référence : <span className="font-mono-numbers font-semibold text-foreground">{formatNombre(reference)} FCFA</span> le kg{" "}
                    <OrigineBadge origine="estimation" detail="Référence de départ, brouillon à valider." />
                  </p>
                  {ecart && <p className="m-0 text-[15px] leading-6 text-foreground">{phraseEcart(prix ?? 0, reference)}</p>}
                  {ecart?.aRelire && (
                    <p className="m-0 text-[14px] leading-5 text-[var(--cul-feu-orange-fg)]">
                      L&apos;écart est grand : ce prix sera relu avec attention avant publication. Vérifie l&apos;unité (le kg, pas le sac).
                    </p>
                  )}
                </div>
              )}

              {erreur && (
                <div className="mb-3">
                  <Bandeau ton="orange">{erreur}</Bandeau>
                </div>
              )}
              {retour && !erreur && (
                <div className="mb-3" role="status">
                  <Bandeau>{retour}</Bandeau>
                </div>
              )}
              <Button type="primary" htmlType="submit" block>
                Proposer ce prix
              </Button>
            </Form>
          </Carte>
        </div>

        <aside aria-labelledby="titre-suivi" className="lg:sticky lg:top-4 space-y-3">
          <Carte className="space-y-3">
            <TitreSection titre="Suivi de tes prix" id="titre-suivi" />
            {etatLocal.prix.length === 0 ? (
              <p className="m-0 text-[14.5px] leading-6 text-muted">
                Tu n&apos;as encore proposé aucun prix depuis cet appareil.
              </p>
            ) : (
              <ul className="m-0 p-0 list-none rounded-[var(--ork-use-radius-control)] border border-border bg-sunken/50 overflow-hidden">
                {etatLocal.prix.map((p) => {
                  const e = ecartPrix(p.prixFcfaKg, p.referenceFcfaKg);
                  return (
                    <li key={p.id} className="flex items-start justify-between gap-3 px-3.5 py-3 border-b border-border last:border-b-0">
                      <div className="min-w-0">
                        <p className="m-0 text-[14.5px] leading-5 text-foreground">
                          {p.produit} : <span className="font-mono-numbers font-semibold">{formatFcfa(p.prixFcfaKg)}</span> le kg
                        </p>
                        <p className="m-0 mt-0.5 text-[12.5px] leading-5 text-muted">
                          Référence {formatFcfa(p.referenceFcfaKg)}
                          {e ? ` · ${e.pct > 0 ? "+" : ""}${e.pct} %` : ""} · <OrigineBadge origine="saisie" simple />
                        </p>
                      </div>
                      <span className="cul-pastille cul-teinte-orange shrink-0">En attente</span>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="m-0 text-[13.5px] leading-5 text-muted pt-1">
              Voir les <Link href="/marche/prix" className="text-t-brand font-semibold">cours des prix</Link>.
            </p>
          </Carte>
        </aside>
      </div>
    </PageEspace>
  );
}

export default function PageProposerPrix() {
  return <SiDemo>{() => <ProposerPrix />}</SiDemo>;
}
