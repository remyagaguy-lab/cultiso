"use client";

import Link from "next/link";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { DEMO, jourRelatif, membre as trouverMembre } from "@/lib/demo";

const STATUT: Record<string, string> = {
  brouillon: "Brouillon",
  envoyee: "Envoyée",
  en_attente_conseiller: "En attente d'un conseiller",
  en_cours: "Un expert s'en occupe",
  repondue: "Répondue",
};

export default function PageExperts() {
  return (
    <SiDemo>
      {() => {
        const demandes = DEMO.experts.demandes;
        return (
          <PageEspace>
            <EnTeteEcran
              signature="Experts Cultiso"
              titre="Mes demandes"
              etat={demandes.length === 0 ? "Tu n'as pas encore demandé d'expert." : `${demandes.length} demande${demandes.length > 1 ? "s" : ""}.`}
              action={{ libelle: "Demander un expert", href: "/experts/nouvelle" }}
            />
            {demandes.length === 0 ? (
              <EtatVide pourquoi="Un expert peut répondre quand une fiche est en attente de validation ou quand tu as un doute. Ton dossier lui est transmis tout seul." action={{ libelle: "Demander un expert", href: "/experts/nouvelle" }} />
            ) : (
              <ul className="m-0 p-0 list-none space-y-3">
                {demandes.map((d) => (
                  <Carte as="li" key={d.id} className="space-y-2">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="m-0 text-[16px] leading-6 font-bold text-foreground">{d.sujet}</h2>
                      <span className="cul-pastille cul-teinte-estimation shrink-0">{STATUT[d.statut] ?? d.statut}</span>
                    </div>
                    <p className="m-0 text-[14px] leading-5 text-muted">
                      Ouverte {jourRelatif(d.jour)} par {trouverMembre(d.ouverte_par)?.nom.split(" ")[0] ?? "toi"}
                      {d.lie_a && (
                        <>
                          {" · "}
                          <Link href={`/gestion/taches/${d.lie_a}`} className="text-t-brand font-semibold">tâche liée</Link>
                        </>
                      )}
                    </p>
                    <div>
                      <p className="m-0 text-[14px] leading-5 font-semibold text-muted">Dossier joint automatiquement</p>
                      <ul className="m-0 pl-5 text-[15px] leading-6 text-foreground">
                        {d.dossier_joint.map((x) => (
                          <li key={x}>{x.replace(/^cycle .*/, "Le cycle concerné").replace(/^tâche .*/, "La tâche concernée")}</li>
                        ))}
                      </ul>
                    </div>
                  </Carte>
                ))}
              </ul>
            )}
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
