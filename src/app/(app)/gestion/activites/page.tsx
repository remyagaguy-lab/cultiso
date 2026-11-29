"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Segmented } from "antd";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { AIDE_NIVEAU } from "@/components/espaces/Pastilles";
import { DEMO, LIBELLE_TYPE, activitesVisibles, sitePath, type Activite, type NiveauAccompagnement } from "@/lib/demo";

function CarteActivite({ a }: { a: Activite }) {
  const [niveau, setNiveau] = useState<NiveauAccompagnement>(a.niveau_accompagnement);
  const cycle = DEMO.cycles.find((c) => c.activite_id === a.id && c.statut === "en_cours");
  return (
    <Carte as="li" className="space-y-3">
      <div>
        <h3 className="m-0 text-[18px] leading-[26px] font-bold text-foreground">{a.nom}</h3>
        <p className="m-0 text-[14px] leading-5 text-muted">
          {LIBELLE_TYPE[a.type_activite]} · {sitePath(a.site_id).slice(-1)[0]} · {a.taille.valeur} {a.taille.unite}
        </p>
      </div>
      {a.activite_libre && <Bandeau>Activité libre : estimation non validée. Elle n&apos;est pas encore dans le référentiel.</Bandeau>}
      <div className="space-y-1.5">
        <p className="m-0 text-[14px] leading-5 font-semibold text-muted">Ton niveau d&apos;accompagnement</p>
        <Segmented<NiveauAccompagnement>
          block
          size="large"
          value={niveau}
          onChange={setNiveau}
          aria-label={`Niveau d'accompagnement pour ${a.nom}`}
          options={[
            { label: "Guidé", value: "guide" },
            { label: "Assisté", value: "assiste" },
            { label: "Autonome", value: "autonome" },
          ]}
        />
        <p className="m-0 text-[14px] leading-5 text-muted">{AIDE_NIVEAU[niveau].aide}</p>
      </div>
      {cycle && (
        <Link href={`/gestion/cycles/${cycle.id}`} className="cul-focus text-[14px] font-semibold text-t-brand no-underline inline-flex min-h-11 items-center">
          Voir le cycle en cours
        </Link>
      )}
    </Carte>
  );
}

export default function PageActivites() {
  return (
    <SiDemo>
      {(membre) => (
        <PageEspace large>
          <EnTeteEcran titre="Activités et sites" etat="Le niveau d'aide se règle pour chaque activité. Tu peux le changer à tout moment." />
          <p className="m-0 text-[14px] leading-5 text-muted">Dans cette démo, le niveau choisi n&apos;est pas enregistré.</p>
          <ul className="m-0 p-0 list-none grid gap-4 grid-cols-1 md:grid-cols-2">
            {activitesVisibles(membre).map((a) => (
              <CarteActivite key={a.id} a={a} />
            ))}
          </ul>
        </PageEspace>
      )}
    </SiDemo>
  );
}
