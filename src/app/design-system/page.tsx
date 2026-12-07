import type { Metadata } from "next";
import { DesignSystemShowcase } from "@/components/design-system/DesignSystemShowcase";

export const metadata: Metadata = {
  title: "Cultiso Design System v3 — Lin Minéral & Basalte",
  description:
    "Référentiel interne des jetons, palette de couleurs, typographie, géométrie et composants Cultiso (modes clair et nuit).",
  robots: {
    index: false,
    follow: false,
  },
};

export default function DesignSystemPage() {
  return <DesignSystemShowcase />;
}
