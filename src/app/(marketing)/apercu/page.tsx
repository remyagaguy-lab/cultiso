import type { Metadata } from "next";
import { Apercu } from "@/components/site/Apercu";

/** Le cadre d'aperçu de l'éditeur : la vraie page du site, remplie avec le texte en cours. Rien n'est lu ni enregistré ici. */
export const metadata: Metadata = { title: "Aperçu | Cultiso", robots: { index: false, follow: false } };
export default function Page() { return <Apercu />; }
