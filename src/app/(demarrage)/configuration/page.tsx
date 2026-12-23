import type { Metadata } from "next";
import { Configuration } from "@/components/configuration/Configuration";
import "@/design-system/composants.css";
import "@/app/configuration.css";

export const metadata: Metadata = { title: "Prépare ton espace | Cultiso", robots: { index: false } };

export default function PageConfiguration() {
  return <Configuration />;
}
