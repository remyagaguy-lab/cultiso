"use client";

import { SiDemo } from "@/components/espaces/SiDemo";
import { AccueilParRole } from "@/components/espaces/AccueilParRole";

export default function PageAccueil() {
  return <SiDemo>{(membre) => <AccueilParRole membre={membre} />}</SiDemo>;
}
