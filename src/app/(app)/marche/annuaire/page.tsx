"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Segmented } from "antd";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { DEMO } from "@/lib/demo";
import { LIBELLE_GROUPE, LIBELLE_TYPE_CONTACT, filtrerAnnuaire, type GroupeContact } from "@/lib/demo/marche";

type Filtre = GroupeContact | "tous";

function Annuaire() {
  const [filtre, setFiltre] = useState<Filtre>("tous");
  const contacts = filtrerAnnuaire(DEMO.marche.annuaire, filtre);

  return (
    <PageEspace>
      <EnTeteEcran signature="Marché" titre="Annuaire" etat="Fournisseurs, acheteurs et prestataires." />

      <Bandeau>
        <span>
          Ces fiches sont fictives, pour montrer l&apos;écran. Aucun numéro de téléphone n&apos;est affiché, et il n&apos;y a ni messagerie ni communauté : seulement des fiches, que tu consultes.
        </span>
      </Bandeau>

      <div className="overflow-x-auto pb-1">
      <Segmented<Filtre>
        size="large"
        value={filtre}
        onChange={setFiltre}
        aria-label="Filtrer l'annuaire par type"
        options={[
          { label: "Tous", value: "tous" },
          { label: LIBELLE_GROUPE.fournisseurs, value: "fournisseurs" },
          { label: LIBELLE_GROUPE.acheteurs, value: "acheteurs" },
          { label: LIBELLE_GROUPE.prestataires, value: "prestataires" },
        ]}
      />
      </div>

      <p className="m-0 text-[14px] leading-5 text-muted" role="status">
        {contacts.length} fiche{contacts.length > 1 ? "s" : ""}.
      </p>

      {contacts.length === 0 ? (
        <Carte>
          <p className="m-0 text-[16px] leading-6 text-foreground">Aucune fiche de ce type pour le moment.</p>
        </Carte>
      ) : (
        <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 md:grid-cols-2">
          {contacts.map((c) => (
            <Carte as="li" key={c.id} className="space-y-1">
              <p className="m-0 text-[13px] leading-4 font-semibold text-muted">{LIBELLE_TYPE_CONTACT[c.type] ?? c.type}</p>
              <h2 className="m-0 text-[16px] leading-6 font-bold text-foreground">{c.nom}</h2>
              <p className="m-0 text-[14px] leading-5 text-muted">{c.ville}</p>
              {c.type === "veterinaire" && (
                <p className="m-0 text-[14px] leading-5 text-foreground">
                  Pour une question de santé animale, Cultisia te renvoie vers un vétérinaire.{" "}
                  <Link href="/experts/nouvelle" className="text-t-brand font-semibold">Demander à un expert</Link>
                </p>
              )}
            </Carte>
          ))}
        </ul>
      )}
    </PageEspace>
  );
}

export default function PageAnnuaire() {
  return <SiDemo>{() => <Annuaire />}</SiDemo>;
}
