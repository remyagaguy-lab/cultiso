import { CheckCircleIcon } from "@solar-icons/react/linear";
import { PageEditoriale } from "@/components/marketing/PageEditoriale";


// Contenu fixe : servi depuis le cache de Cloudflare et renouvelé toutes les heures.
export const revalidate = 3600;
export const metadata = {
  title: "À propos de Cultiso | Une marque Orkedio",
  description:
    "Cultiso est l'écosystème agrobusiness d'Orkedio (Lomé, Togo) : concevoir son projet, le piloter au jour le jour, suivre les marchés et s'appuyer sur des experts.",
};

const PRINCIPES = [
  {
    titre: "Arriver rempli, pas devant une page blanche",
    texte:
      "Chaque filière agricole arrive avec son référentiel de charges, d'étapes, d'indicateurs et de scénarios financiers calculés en FCFA.",
  },
  {
    titre: "L'IA propose, le code calcule, l'expert valide",
    texte:
      "Cultisia accompagne et explique à chaque étape, les chiffres sortent d'un moteur déterministe testé, et toute recommandation sanitaire sensible reste soumise aux experts humains.",
  },
  {
    titre: "Relier conception, exécution et débouchés",
    texte:
      "Un projet simulé dans Projets devient une activité pilotée dans Gestion, puis ses récoltes trouvent des débouchés via les Cours des prix et la Place du Marché.",
  },
] as const;

export default function AProposPage() {
  return (
    <PageEditoriale
      badge="Orkedio · Lomé, Togo"
      titre="L'agrobusiness africain, sans improvisation"
      sousTitre="Cultiso est un logiciel intégré conçu par le Startup Studio Orkedio pour outiller les entrepreneurs agricoles d'Afrique de l'Ouest de l'étude de rentabilité jusqu'à la vente."
      actions={[
        { label: "Tester le simulateur Projets", href: "/projets/nouveau", variante: "primary" },
        { label: "Visiter l'exploitation démo", href: "/accueil", variante: "secondary" },
      ]}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PRINCIPES.map((p) => (
          <section
            key={p.titre}
            className="rounded-2xl border border-border bg-surface p-6 space-y-3"
          >
            <CheckCircleIcon className="w-6 h-6 text-t-brand" />
            <h2 className="font-title font-bold text-[18px] text-foreground m-0">
              {p.titre}
            </h2>
            <p className="text-[14px] text-muted leading-relaxed m-0">{p.texte}</p>
          </section>
        ))}
      </div>

      <section className="rounded-2xl border border-border bg-surface p-6 sm:p-8 space-y-4">
        <h2 className="font-title font-bold text-[22px] text-foreground m-0">
          Un seul logiciel, cinq espaces complémentaires
        </h2>
        <p className="text-[15px] text-muted leading-relaxed m-0">
          Cultiso s&apos;organise autour de la hiérarchie réelle de l&apos;entreprise agricole :{" "}
          <strong className="text-foreground">Entreprise &gt; Site &gt; Activité &gt; Cycle &gt; Tâche</strong>.
          Les cinq espaces — <strong>Accueil</strong>, <strong>Projets</strong>,{" "}
          <strong>Gestion</strong>, <strong>Marché</strong> et <strong>Experts</strong> —
          partagent la même mémoire opérationnelle, traversée par l&apos;assistant agricole{" "}
          <strong>Cultisia</strong>.
        </p>
      </section>
    </PageEditoriale>
  );
}
