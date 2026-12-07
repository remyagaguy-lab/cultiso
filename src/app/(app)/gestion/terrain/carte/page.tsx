import type { Metadata } from "next";
import { EcranCarteTerrain } from "@/components/terrain/EcranCarteTerrain";

export const metadata: Metadata = { title: "Carte et fiches des parcelles · Cultiso" };

export default function PageCarteTerrain() {
  return <EcranCarteTerrain />;
}
