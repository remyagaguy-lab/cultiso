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

  const taches = cyclesEnCours().flatMap((c) => (c.taches ?? []).filter((t) => t.etat !== "terminee").map((t) => ({ value: t.id, label: `${t.titre} (${c.nom})` })));
  const trouve = tacheId ? tacheParId(tacheId) : undefined;

  return (
    <SiDemo>
      {() => (
        <PageEspace>
          <EnTeteEcran titre="Demander un expert" etat="Décris ton souci. Ton dossier est joint tout seul, tu n'as rien à recopier." />
          {envoyee ? (
            <Carte className="space-y-3" role="status">
              <h2 className="m-0 text-[18px] leading-[26px] font-bold text-foreground">Demande prête</h2>
              <p className="m-0 text-[16px] leading-6 text-foreground">Dans cette démo, rien n&apos;est envoyé. Avec ton entreprise, un conseiller recevrait ta demande et son dossier.</p>
              <Link href="/experts" className="no-underline"><Button type="primary" size="large">Voir mes demandes</Button></Link>
            </Carte>
          ) : (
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
                <Form.Item label="Ton souci en quelques mots" validateStatus={erreur ? "error" : undefined} help={erreur ? "Écris ton souci pour que l'expert comprenne." : undefined}>
                  <Input.TextArea rows={4} value={sujet} onChange={(e) => setSujet(e.target.value)} placeholder="Par exemple : quel produit et quelle dose pour le traitement préventif de ma tomate ?" />
                </Form.Item>
                <Form.Item label="Tâche concernée (facultatif)">
                  <Select size="large" allowClear showSearch optionFilterProp="label" value={tacheId} onChange={setTacheId} options={taches} aria-label="Tâche concernée" />
                </Form.Item>
                {trouve && (
                  <div className="mb-4">
                    <Bandeau>
                      Dossier joint : le cycle « {trouve.cycle.nom} », la tâche « {trouve.tache.titre} » et les observations du site.
                    </Bandeau>
                  </div>
                )}
                <Button type="primary" size="large" htmlType="submit" block>
                  Envoyer la demande
                </Button>
              </Form>
            </Carte>
          )}
        </PageEspace>
      )}
    </SiDemo>
  );
}
