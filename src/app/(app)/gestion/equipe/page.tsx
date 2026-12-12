"use client";

import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { EquipeBase } from "@/components/espaces/equipe/EquipeBase";
import { EquipePage } from "@/components/espaces/equipe/EquipePage";

export default function PageEquipe() {
  // `ecriture` existe pour une entreprise de la base : son équipe est réelle, pas celle gardée sur l'appareil.
  const { ecriture } = useDemo();
  return <SiDemo>{(membre) => (ecriture ? <EquipeBase membre={membre} /> : <EquipePage membre={membre} />)}</SiDemo>;
}
