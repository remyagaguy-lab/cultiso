import type { Metadata } from "next";
import Link from "next/link";
import { IconeCultisia } from "@/components/layout/IconeNav";
import { Discuter } from "@/components/site/Discuter";

export const metadata: Metadata = {
  title: "Discuter avec Cultisia | Cultiso",
  description: "Pose ta question de culture, d'élevage, de transformation ou de gestion. Cultisia te répond dans ton espace gratuit.",
  alternates: { canonical: "/discuter" },
};

export default function PageDiscuter() {
  return (
    <div className="sp-int sp-discuter">
      <IconeCultisia className="sp-discuter-ic" />
      <h1>Pose ta question à Cultisia</h1>
      <p>Une culture qui jaunit, un budget à préparer, un prix à comparer. Écris comme tu parles.</p>
      <Discuter />
      <p className="sp-discuter-bas">Tu préfères parler à une personne ? <Link href="/contact">Écris à l&apos;équipe</Link></p>
    </div>
  );
}
