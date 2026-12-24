"use client";

import React from "react";
import { EtatVide, PageEspace } from "@/components/espaces/Structure";
import { Chargement, SansCompte, useCompteMarche, type CompteMarche } from "@/components/espaces/marche/reel/outils";
import { useCoquille } from "@/components/app/useCoquille";

/** Ouvre un écran de partenaire quand l'organisation active en est un, avec son genre. */
export function CadrePartenaire({ children }: { children: (p: { compte: CompteMarche; orga: string; genre: "financeur" | "programme" }) => React.ReactNode }) {
  const compte = useCompteMarche();
  const { genrePartenaire, pret } = useCoquille();
  if (!compte.pret || !pret) return <PageEspace><Chargement /></PageEspace>;
  if (!compte.userId) return <SansCompte />;
  if (!compte.entrepriseId || !genrePartenaire)
    return (
      <PageEspace>
        <EtatVide pourquoi="Cette page est réservée aux banques, projets et ONG partenaires. Choisis ton organisation en haut, ou fais une demande." action={{ libelle: "Devenir partenaire", href: "/moi/devenir" }} />
      </PageEspace>
    );
  return <>{children({ compte, orga: compte.entrepriseId, genre: genrePartenaire })}</>;
}
