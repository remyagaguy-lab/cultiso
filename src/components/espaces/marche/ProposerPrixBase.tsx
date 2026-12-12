"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Form, InputNumber, Select } from "antd";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { createClient } from "@/lib/supabase/client";
import { formatFcfa, formatNombre } from "@/lib/demo";
import { ecartPrix } from "@/lib/demo/marche";
import { lirePropositions, proposerPrix, type MaProposition, type ProduitPrix } from "@/modules/prix/propositions";

const LIBELLE_STATUT: Record<MaProposition["statut"], string> = { propose: "En attente", valide: "Publié", rejete: "Écarté" };

/** « Proposer un prix » d'un compte ordinaire : rien n'est prérempli, la proposition est écrite en base. */
export function ProposerPrixBase() {
  const supabase = useMemo(() => createClient(), []);
  const [produits, setProduits] = useState<ProduitPrix[]>([]);
  const [miennes, setMiennes] = useState<MaProposition[]>([]);
  const [produitId, setProduitId] = useState<string>();
  const [prix, setPrix] = useState<number | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [retour, setRetour] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  const relire = useCallback(async () => {
    try {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return setErreur("Connecte-toi pour proposer un prix.");
      const lu = await lirePropositions(supabase, data.user.id);
      setProduits(lu.produits);
      setMiennes(lu.miennes);
    } catch (e) {
      console.error("Lecture des prix :", e);
      setErreur("Les produits n'ont pas pu être chargés. Vérifie ta connexion puis recharge la page.");
    }
  }, [supabase]);

  useEffect(() => {
    void Promise.resolve().then(relire);
  }, [relire]);

  const reference = produits.find((p) => p.id === produitId)?.reference ?? null;
  const ecart = prix !== null && reference !== null ? ecartPrix(prix, reference) : null;

  const envoyer = async () => {
    setRetour(null);
    if (!produitId) return setErreur("Choisis le produit.");
    if (prix === null || prix <= 0) return setErreur("Indique le prix en FCFA le kg.");
    setErreur(null);
    setEnCours(true);
    try {
      await proposerPrix(supabase, produitId, prix);
      setRetour("Prix proposé. Il est en attente de relecture : il n'est pas publié avant.");
      setPrix(null);
      await relire();
    } catch (e) {
      console.error("Proposition de prix :", e);
      setErreur("Ton prix n'a pas pu être enregistré. Vérifie ta connexion puis réessaie.");
    } finally {
      setEnCours(false);
    }
  };

  return (
    <PageEspace large>
      <EnTeteEcran signature="Marché · Contribution terrain" titre="Proposer un prix" etat="Dis-nous le prix que tu constates sur ton marché." action={{ libelle: "Voir les cours des prix", href: "/marche/prix" }} />
      <div className="grid grid-cols-1 lg:grid-cols-[1.15fr_0.85fr] gap-6 items-start">
        <Carte className="space-y-4" aria-labelledby="titre-form-prix">
          <h2 id="titre-form-prix" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">Ton prix</h2>
          <Form layout="vertical" requiredMark={false} onFinish={() => void envoyer()}>
            <Form.Item label="Produit">
              <Select value={produitId} onChange={setProduitId} aria-label="Produit" showSearch optionFilterProp="label" options={produits.map((p) => ({ value: p.id, label: p.nom }))} placeholder="Choisis un produit" />
            </Form.Item>
            <Form.Item label="Prix constaté (FCFA le kg)">
              <InputNumber<number> min={0} step={5} className="!w-full" value={prix} onChange={setPrix} inputMode="numeric" aria-label="Prix constaté en FCFA le kg" />
            </Form.Item>
            {reference !== null && (
              <p className="m-0 mb-4 text-[14px] leading-5 text-muted" aria-live="polite">
                Dernier prix publié : <span className="font-mono-numbers font-semibold text-foreground">{formatNombre(reference)} FCFA</span> le kg
                {ecart && ecart.sens !== "egal" ? ` · ton prix est ${Math.abs(ecart.pct)} % ${ecart.sens === "au_dessus" ? "au-dessus" : "au-dessous"}` : ""}
              </p>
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
            <Button type="primary" htmlType="submit" block loading={enCours}>
              Proposer ce prix
            </Button>
          </Form>
        </Carte>

        <aside aria-labelledby="titre-suivi" className="space-y-3">
          <Carte className="space-y-3">
            <TitreSection titre="Suivi de tes prix" id="titre-suivi" />
            {miennes.length === 0 ? (
              <p className="m-0 text-[14.5px] leading-6 text-muted">Tu n&apos;as encore proposé aucun prix.</p>
            ) : (
              <ul className="m-0 p-0 list-none space-y-2">
                {miennes.map((p) => (
                  <li key={p.id} className="flex items-start justify-between gap-3">
                    <p className="m-0 text-[14.5px] leading-5 text-foreground">
                      {p.produit} : <span className="font-mono-numbers font-semibold">{formatFcfa(p.prix)}</span> le kg
                    </p>
                    <span className="cul-pastille cul-teinte-orange shrink-0">{LIBELLE_STATUT[p.statut]}</span>
                  </li>
                ))}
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
