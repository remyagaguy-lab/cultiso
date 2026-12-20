import type { Metadata } from "next";
import "@/design-system/composants.css";
import "./page.css";

export const metadata: Metadata = {
  title: "Design system Cultiso v1",
  description: "Référence publique du design system Cultiso : logo, couleur, typographie, mise en page, composants. Thèmes Clair et Nuit.",
  robots: { index: false, follow: false },
};

export default function DesignSystemLayout({ children }: { children: React.ReactNode }) {
  return children;
}
