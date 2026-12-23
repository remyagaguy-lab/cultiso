import type { Metadata } from "next";
import "@/design-system/composants.css";
import "@/app/site.css";
import "@/app/site-grille.css";
import "@/app/site-scene.css";
import "@/app/site-marche.css";
import "@/app/site-fiches.css";
import "./admin.css";
import { CadreAdmin } from "@/components/admin/CadreAdmin";

export const metadata: Metadata = { title: "Administration | Cultiso", robots: { index: false, follow: false } };

export default function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <CadreAdmin>{children}</CadreAdmin>;
}
