"use client";

import { EtatVide, PageEspace } from "@/components/espaces/Structure";
import { useRubriques } from "@/components/ui/Rubriques";

export function SansEntreprise({ pourquoi }: { pourquoi: string }) {
  const passages = useRubriques()("/moi/evoluer");
  return (
    <PageEspace>
      <EtatVide pourquoi={pourquoi} action={{ libelle: "Créer mon entreprise", href: passages ? "/moi/evoluer" : "/accueil/creation" }} />
    </PageEspace>
  );
}
