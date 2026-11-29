"use client";

import Link from "next/link";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { FeuPastille, OrigineBadge } from "@/components/espaces/Pastilles";
import { CALCULS } from "@/lib/demo";

export default function PagePoint() {
  return (
    <SiDemo>
      {() => {
        const { dimensions, feuGlobal } = CALCULS.profil_feux;
        const aSurveiller = dimensions.filter((d) => d.feu !== "vert");
        return (
          <PageEspace>
            <EnTeteEcran
              titre="Le point avec toi"
              etat={
                aSurveiller.length === 0
                  ? "Tout est solide."
                  : `${aSurveiller.length} sujet${aSurveiller.length > 1 ? "s" : ""} à surveiller sur sept.`
              }
              action={{ libelle: "En parler avec Cultisia", href: "/cultisia" }}
            />
            <Carte className="flex items-center justify-between gap-3">
              <div>
                <p className="m-0 text-[14px] leading-5 text-muted">Feu global</p>
                <p className="m-0 text-[16px] leading-6 text-foreground">Calculé à partir de tes réponses à l&apos;entretien.</p>
              </div>
              <FeuPastille feu={feuGlobal} />
            </Carte>
            <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 md:grid-cols-2">
              {dimensions.map((d) => (
                <Carte as="li" key={d.dimension} className="space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="m-0 text-[16px] leading-6 font-bold text-foreground">{d.libelle}</h2>
                    <FeuPastille feu={d.feu} />
                  </div>
                  <p className="m-0 text-[16px] leading-6 text-foreground">{d.phrase}</p>
                  {d.points.length > 0 && (
                    <ul className="m-0 pl-5 text-[15px] leading-6 text-muted">
                      {d.points.map((p) => (
                        <li key={p.phrase}>{p.phrase}</li>
                      ))}
                    </ul>
                  )}
                </Carte>
              ))}
            </ul>
            <p className="m-0 flex flex-wrap items-center gap-2 text-[14px] leading-5 text-muted">
              <OrigineBadge origine="calcule" detail="Fonction de faisabilité du moteur Cultiplan, sur le profil de l'entrepreneure." />
              <span>
                Tu veux changer une réponse ? <Link href="/accueil/creation" className="text-t-brand font-semibold">Reprends l&apos;entretien</Link>.
              </span>
            </p>
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
