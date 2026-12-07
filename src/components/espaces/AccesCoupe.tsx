"use client";

import React from "react";
import Link from "next/link";
import type { Membre } from "@/lib/demo";
import { raisonSansAcces } from "@/lib/demo/equipe";
import { Carte, EnTeteEcran, PageEspace } from "./Structure";

const TITRE = { en_attente: "Invitation en attente", en_pause: "Accès en pause", non_active: "Poste non activé" } as const;

/** Écran affiché à la place de tout écran de l'entreprise quand la personne n'a pas (ou plus) d'accès : pause, invitation non acceptée, poste jamais activé. */
export function AccesCoupe({ membre }: { membre: Membre }) {
  const r = raisonSansAcces(membre.id);
  return (
    <PageEspace>
      <EnTeteEcran titre={`Bonjour ${membre.nom.split(" ")[0]}`} etat="Tu n'as pas accès à cette entreprise pour le moment." />
      <Carte aria-labelledby="titre-acces" className="space-y-3">
        <h2 id="titre-acces" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">
          {TITRE[r.etat]}
        </h2>
        <p className="m-0 text-[15px] leading-6 text-foreground">{r.message}</p>
        <p className="m-0 text-[13px] leading-5 text-muted">
          Démo : change de compte dans le menu du haut, ou connecte-toi comme Akouvi et ouvre la page Équipe pour activer ce poste.
        </p>
        <Link href="/gestion/equipe" className="cul-focus inline-flex items-center min-h-11 text-[14px] font-semibold text-t-brand no-underline">
          Ouvrir la page Équipe
        </Link>
      </Carte>
    </PageEspace>
  );
}
