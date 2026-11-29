"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { SiDemo } from "@/components/espaces/SiDemo";
import { FicheTache } from "@/components/espaces/FicheTache";
import { EtatVide, PageEspace } from "@/components/espaces/Structure";
import { activite, tacheParId } from "@/lib/demo";

export default function PageTache() {
  const { id } = useParams<{ id: string }>();
  return (
    <SiDemo>
      {() => {
        const trouve = tacheParId(id);
        if (!trouve) {
          return (
            <PageEspace>
              <EtatVide pourquoi="Cette tâche n'existe pas ou a été supprimée." action={{ libelle: "Aller à Aujourd'hui", href: "/accueil/aujourdhui" }} />
            </PageEspace>
          );
        }
        const { tache, cycle } = trouve;
        const act = activite(cycle.activite_id);
        const repliee = act?.niveau_accompagnement === "assiste" && !tache.fiche?.produit_et_dose_bloques;
        return (
          <PageEspace>
            <nav aria-label="Fil d'Ariane de la tâche" className="text-[14px] leading-5 text-muted">
              <Link href="/gestion" className="text-muted">Gestion</Link>
              {" › "}
              <Link href={`/gestion/cycles/${cycle.id}`} className="text-muted">{cycle.nom}</Link>
            </nav>
            <FicheTache key={tache.id} tache={tache} cycle={cycle} repliee={repliee} />
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
