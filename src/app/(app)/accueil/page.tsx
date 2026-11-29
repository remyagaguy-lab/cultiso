"use client";

import { SiDemo } from "@/components/espaces/SiDemo";
import { AccueilDashboard } from "@/components/espaces/accueil/AccueilDashboard";

export default function PageAccueil() {
  return <SiDemo>{(membre) => <AccueilDashboard membre={membre} />}</SiDemo>;
}
