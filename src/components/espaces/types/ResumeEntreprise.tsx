import { nombre } from "@/components/espaces/marche/reel/outils";
import { formatFcfa } from "@/lib/demo";
import type { LigneTableau } from "@/domaines/reseau";
import { jour } from "./briques";

/** Ce qu'une entreprise reliée a choisi de montrer. Ce qu'elle ne montre pas est dit, jamais remplacé par zéro. */
export function ResumeEntreprise({ t }: { t: LigneTableau }) {
  if (t.portees.length === 0) return <span className="block">N&apos;a choisi de montrer que son nom.</span>;
  const lignes = [
    t.cycles && (t.cycles.length === 0 ? "Rien en cours." : `En cours : ${t.cycles.map((c) => `${c.nom}${c.taille ? ` (${nombre(c.taille)} ${c.unite ?? ""})` : ""}${c.fin_prevue ? `, fin prévue le ${jour(c.fin_prevue)}` : ""}`).join(" ; ")}.`),
    t.recoltes && (t.recoltes.length === 0 ? "Pas de récolte cette année." : `Récolté cette année : ${t.recoltes.map((r) => `${r.produit} ${nombre(r.quantite)} ${r.unite}`).join(", ")}.`),
    t.ventes !== null && `Ventes de l'année : ${formatFcfa(t.ventes)}.`,
    t.entrees !== null && t.sorties !== null && `Entrées ${formatFcfa(t.entrees)}, sorties ${formatFcfa(t.sorties)}.`,
    t.retards !== null && (t.retards > 0 ? `${t.retards} tâche(s) en retard.` : "Aucune tâche en retard."),
  ].filter(Boolean);
  return (
    <>
      {lignes.map((l) => (
        <span key={String(l)} className="block">
          {l}
        </span>
      ))}
    </>
  );
}
