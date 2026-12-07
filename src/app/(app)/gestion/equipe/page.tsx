"use client";

import { SiDemo } from "@/components/espaces/SiDemo";
import { EquipePage } from "@/components/espaces/equipe/EquipePage";

export default function PageEquipe() {
  return <SiDemo>{(membre) => <EquipePage membre={membre} />}</SiDemo>;
}
