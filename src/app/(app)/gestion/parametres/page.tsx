"use client";

import React, { useState } from "react";
import { InputNumber, Switch } from "antd";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { DEMO, LIBELLE_ROLE } from "@/lib/demo";

export default function PageParametres() {
  const [push, setPush] = useState(true);
  const [max, setMax] = useState<number | null>(DEMO.cultisia.notifications.max_par_jour);

  return (
    <SiDemo>
      {() => (
        <PageEspace>
          <EnTeteEcran titre="Paramètres de l'entreprise" etat="Ton équipe, les accès et les notifications." />

          <Carte className="space-y-1">
            <h2 className="m-0 text-[18px] leading-[26px] font-bold text-foreground">{DEMO.entreprise.nom}</h2>
            <p className="m-0 text-[15px] leading-6 text-foreground">{DEMO.entreprise.forme}</p>
            <p className="m-0 text-[14px] leading-5 text-muted">
              {DEMO.entreprise.localisation.ville}, {DEMO.entreprise.localisation.region}, {DEMO.entreprise.localisation.pays} · {DEMO.entreprise.effectif.permanents} permanents et {DEMO.entreprise.effectif.saisonniers} saisonniers
            </p>
          </Carte>

          <section aria-labelledby="titre-notifs" className="space-y-3">
            <TitreSection titre="Notifications" id="titre-notifs" />
            <Carte className="space-y-4">
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="sw-push" className="text-[16px] leading-6 text-foreground">Recevoir les notifications de l&apos;application</label>
                <Switch id="sw-push" checked={push} onChange={setPush} aria-label="Recevoir les notifications de l'application" />
              </div>
              <div className="flex items-center justify-between gap-4">
                <label htmlFor="nb-max" className="text-[16px] leading-6 text-foreground">Nombre maximal par jour</label>
                <InputNumber id="nb-max" size="large" min={1} max={3} value={max} onChange={setMax} disabled={!push} />
              </div>
              <p className="m-0 text-[14px] leading-5 text-muted">
                Les rappels arrivent par notification de l&apos;application, trois par jour au plus. Les alertes importantes passent toujours en priorité. WhatsApp n&apos;est pas proposé pour le moment.
              </p>
            </Carte>
          </section>

          <section aria-labelledby="titre-equipe" className="space-y-3">
            <TitreSection titre="Équipe et accès" id="titre-equipe" />
            <ul className="m-0 p-0 list-none bg-surface border border-border rounded-[var(--ork-use-radius-card)] overflow-hidden">
              {DEMO.membres.map((m) => (
                <li key={m.id} className="px-4 py-3 border-b border-border last:border-b-0">
                  <p className="m-0 text-[16px] leading-6 font-semibold text-foreground">{m.nom}</p>
                  <p className="m-0 text-[13px] leading-5 text-muted">
                    {LIBELLE_ROLE[m.role]} · voit : {m.espaces.join(", ")}
                  </p>
                </li>
              ))}
            </ul>
            <p className="m-0 text-[13px] leading-5 text-muted">Les accès sont appliqués aussi côté serveur, pas seulement masqués à l&apos;écran (à brancher avec les tables de l&apos;entreprise).</p>
          </section>
        </PageEspace>
      )}
    </SiDemo>
  );
}
