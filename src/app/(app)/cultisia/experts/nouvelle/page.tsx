"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Button, Form, Input, Select } from "antd";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { cyclesEnCours, tacheParId } from "@/lib/demo";

export default function PageNouvelleDemande() {
  const [sujet, setSujet] = useState("");
  // `ecriture` : l'entreprise vient de la base, la demande s'y enregistre. Sinon (entreprise gardée sur l'appareil), rien ne part.
  const { ecriture } = useDemo();
  const [choix, setTacheId] = useState<string | null | undefined>(null);
  const [envoyee, setEnvoyee] = useState(false);
  const [enCours, setEnCours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const tacheId = choix === null ? (ecriture ? undefined : "tom-08") : choix;

  const taches = cyclesEnCours().flatMap((c) =>
    (c.taches ?? [])
      .filter((t) => t.etat !== "terminee")
      .map((t) => ({ value: t.id, label: `${t.titre} (${c.nom})` })),
  );
  const trouve = tacheId ? tacheParId(tacheId) : undefined;

  const envoyer = async () => {
    if (sujet.trim().length < 3) return setErreur("Écris ton souci pour que l'expert comprenne.");
    setErreur(null);
    if (ecriture) {
      setEnCours(true);
      try {
        await ecriture.demanderExpert({ sujet, cycleId: trouve?.cycle.id });
      } catch (e) {
        return setErreur(e instanceof Error ? e.message : "La demande n'a pas pu être enregistrée.");
      } finally {
        setEnCours(false);
      }
    }
    setEnvoyee(true);
  };

  return (
    <SiDemo>
      {() => (
        <PageEspace large>
          <EnTeteEcran
            signature="Experts · Sollicitation directe"
            titre="Demander un expert"
            etat={ecriture ? "Choisis une tâche pour joindre le cycle concerné à ta demande." : "Ton dossier d'exploitation est joint automatiquement."}
            action={{ libelle: "Voir mes demandes", href: "/cultisia/experts" }}
          />
          {envoyee ? (
            <Carte className="space-y-3" role="status">
              <h2 className="m-0 text-[18px] leading-[26px] font-bold text-foreground">{ecriture ? "Demande enregistrée" : "Demande prête"}</h2>
              <p className="m-0 text-[15.5px] leading-6 text-foreground">
                {ecriture
                  ? "Ta demande est gardée avec son dossier. Elle attend qu'un conseiller soit désigné."
                  : "Dans cette démo, rien n'est envoyé. Avec ton entreprise, un conseiller recevrait ta demande et son dossier."}
              </p>
              <Link href="/cultisia/experts" className="no-underline inline-block">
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
                  onFinish={envoyer}
                >
                  <Form.Item
                    label="Ton souci en quelques mots"
                    validateStatus={erreur ? "error" : undefined}
                    help={erreur ?? undefined}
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
                  <Button type="primary" htmlType="submit" block loading={enCours}>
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
                    {ecriture ? "Pièces jointes" : "Pièces jointes automatiquement"}
                  </h2>
                  {trouve ? (
                    <Bandeau>
                      {ecriture
                        ? `Dossier joint : le cycle « ${trouve.cycle.nom} », avec ses tâches et son journal.`
                        : `Dossier joint : le cycle « ${trouve.cycle.nom} », la tâche « ${trouve.tache.titre} » et les observations du site.`}
                    </Bandeau>
                  ) : (
                    <p className="m-0 text-[13.5px] leading-5 text-muted">
                      {ecriture
                        ? "Aucune tâche sélectionnée : la demande part sans dossier. Choisis une tâche pour joindre son cycle."
                        : "Aucune tâche précise sélectionnée : tes activités en cours et mesures récentes seront tout de même annexées."}
                    </p>
                  )}
                  {!ecriture && (
                    <ul className="m-0 pl-4 text-[13px] leading-5 text-muted space-y-1">
                      <li>État d&apos;avancement du cycle</li>
                      <li>Dernières observations terrain et météo</li>
                      <li>Historique des dépenses et stocks associés</li>
                    </ul>
                  )}
                </Carte>
              </aside>
            </div>
          )}
        </PageEspace>
      )}
    </SiDemo>
  );
}
