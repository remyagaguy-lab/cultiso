"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon } from "@solar-icons/react/linear";
import { SiDemo } from "@/components/espaces/SiDemo";
import { BlocProduits } from "./Blocs";
import { Origine } from "./Origine";
import { Panneau } from "./Panneau";
import { SiRubriqueOuverte } from "@/components/ui/Rubriques";
/** Marché : tes produits en FCFA le kg face à la référence, avant la liste nationale des relevés. */
export function MesProduitsMarche({ integre = false }: { integre?: boolean }) {
  return (
    <SiDemo>
      {() => {
        const contenu = (
          <Panneau
            titre="Tes produits face à la référence"
            note="Comparatif de tes prix saisis (boutique & achats) face aux références du marché"
            origine={
              <Origine
                origine="estimation"
                detail="Les prix de référence sont des valeurs de départ, pas encore validées."
              />
            }
          >
            <div className="space-y-4">
              <BlocProduits />
              <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/60 text-[13px]">
                <SiRubriqueOuverte href="/marche/boutique">
                <Link
                  href="/marche/boutique"
                  className="cul-focus text-t-brand font-semibold no-underline inline-flex items-center gap-1"
                >
                  <span>Ajuster mes tarifs en boutique</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
                </SiRubriqueOuverte>
                <Link
                  href="/marche/prix/proposer"
                  className="cul-focus text-t-brand font-semibold no-underline inline-flex items-center gap-1"
                >
                  <span>Proposer un prix terrain à l&apos;observatoire</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </div>
            </div>
          </Panneau>
        );

        if (integre) return contenu;

        return (
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-7 pt-6 space-y-3">
            {contenu}
          </div>
        );
      }}
    </SiDemo>
  );
}
