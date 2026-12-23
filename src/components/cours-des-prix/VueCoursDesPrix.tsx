import { EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { MesProduitsMarche } from "@/components/espaces/accueil/MesProduitsMarche";
import { TableauCours } from "@/components/marche-public/TableauCours";
import type { DonneesMarche } from "@/lib/marche/lire-cours";
import "@/app/site-marche.css";

/** Les cours des prix dans l'application : le même tableau que sur le site, avec les produits de l'entreprise au-dessus. */
export function VueCoursDesPrix({ marche, avecComparatifBoutique = false }: { marche: DonneesMarche; avecComparatifBoutique?: boolean }) {
  return (
    <PageEspace large>
      <EnTeteEcran
        titre="Cours des prix"
        etat="Compare tes prix à ceux relevés sur les marchés."
        action={avecComparatifBoutique ? { libelle: "Proposer un prix", href: "/marche/prix/proposer" } : undefined}
      />
      {avecComparatifBoutique && <MesProduitsMarche integre />}
      <TableauCours lignes={marche.lignes} autres={marche.autres} panne={marche.panne} interne />
    </PageEspace>
  );
}
