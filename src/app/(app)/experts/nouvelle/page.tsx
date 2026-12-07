"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button, Form, Input, Select } from "antd";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { cyclesEnCours, tacheParId } from "@/lib/demo";

export default function PageNouvelleDemande() {
  const [sujet, setSujet] = useState("");
  const [tacheId, setTacheId] = useState<string | undefined>("tom-08");
  const [envoyee, setEnvoyee] = useState(false);
  const [erreur, setErreur] = useState(false);

  const taches = cyclesEnCours().flatMap((c) =>
    (c.taches ?? [])
      .filter((t) => t.etat !== "terminee")
      .map((t) => ({ value: t.id, label: `${t.titre} (${c.nom})` })),
  );
  const trouve = tacheId ? tacheParId(tacheId) : undefined;

  return (
    <SiDemo>
      {() => (
        <PageEspace large>
          <EnTeteEcran
            signature="Experts · Sollicitation directe"
            titre="Demander un expert"
            etat="Ton dossier d'exploitation est joint automatiquement."
            action={{ libelle: "Voir mes demandes", href: "/experts" }}
          />
          {envoyee ? (
            <Carte className="space-y-3" role="status">
              <h2 className="m-0 text-[18px] leading-[26px] font-bold text-foreground">Demande prête</h2>
              <p className="m-0 text-[15.5px] leading-6 text-foreground">
                Dans cette démo, rien n&apos;est envoyé. Avec ton entreprise, un conseiller recevrait ta demande et son dossier.
              </p>
              <Link href="/experts" className="no-underline inline-block">
                <Button type="primary">
                  Voir mes demandes
                </Button>
              </Link>
            </Carte>
          ) : (
            <div className="grid grid-cols-1 @4xl:grid-cols-[1.2fr_0.8fr] gap-6 items-start">
              <Carte>
                <Form
                  layout="vertical"
                  requiredMark={false}
                  onFinish={() => {
                    if (!sujet.trim()) return setErreur(true);
                    setErreur(false);
                    setEnvoyee(true);
                  }}
                >
                  <Form.Item
                    label="Ton souci en quelques mots"
                    validateStatus={erreur ? "error" : undefined}
                    help={erreur ? "Écris ton souci pour que l'expert comprenne." : undefined}
                  >
                    <Input.TextArea
                      rows={4}
                      value={sujet}
                      onChange={(e) => setSujet(e.target.value)}
                      placeholder="Par exemple : quel produit et quelle dose pour le traitement préventif de ma tomate ?"
                    />
                  </Form.Item>
                  <Form.Item label="Tâche concernée (facultatif)">
                    <Select
                      allowClear
                      showSearch
                      optionFilterProp="label"
                      value={tacheId}
                      onChange={setTacheId}
                      options={taches}
                      aria-label="Tâche concernée"
                    />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" block>
                    Envoyer la demande
                  </Button>
                </Form>
              </Carte>

              <aside className="lg:sticky lg:top-4 space-y-3">
                <Carte className="space-y-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-t-brand">
                    Dossier préparé
                  </div>
                  <h2 className="m-0 text-[16px] leading-6 font-bold font-title text-foreground">
                    Pièces jointes automatiquement
                  </h2>
                  {trouve ? (
                    <Bandeau>
                      Dossier joint : le cycle « {trouve.cycle.nom} », la tâche « {trouve.tache.titre} » et les observations du site.
                    </Bandeau>
                  ) : (
                    <p className="m-0 text-[13.5px] leading-5 text-muted">
                      Aucune tâche précise sélectionnée : tes activités en cours et mesures récentes seront tout de même annexées.
                    </p>
                  )}
                  <ul className="m-0 pl-4 text-[13px] leading-5 text-muted space-y-1">
                    <li>État d&apos;avancement du cycle</li>
                    <li>Dernières observations terrain et météo</li>
                    <li>Historique des dépenses et stocks associés</li>
                  </ul>
                </Carte>
              </aside>
            </div>
          )}
        </PageEspace>
      )}
    </SiDemo>
  );
}
