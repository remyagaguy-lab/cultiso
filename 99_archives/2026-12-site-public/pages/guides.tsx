import Link from "next/link";
import { ArrowRightIcon, Book2Icon, CalculatorIcon, CheckCircleIcon, GraphUpIcon, ShieldCheckIcon } from "@solar-icons/react/linear";
import { PageEditoriale } from "@/components/marketing/PageEditoriale";


// Contenu fixe : servi depuis le cache de Cloudflare et renouvelé toutes les heures.
export const revalidate = 3600;
export const metadata = {
  title: "Guides Agrobusiness | Cultiso",
  description:
    "Méthodes pratiques, canevas financiers en FCFA et guides opérationnels pour concevoir et piloter un projet agricole en Afrique de l'Ouest.",
};

const GUIDES = [
  {
    titre: "1. Structurer un plan d'affaires agricole bancable (SYSCOHADA)",
    resume:
      "Comment organiser vos hypothèses de rendement, séparer vos investissements (CAPEX) de vos charges d'exploitation (OPEX) et justifier votre besoin en fonds de roulement.",
    points: [
      "Identifier l'origine de chaque montant : référence validée, ajustement terrain ou estimation.",
      "Tester la résistance du projet avec trois scénarios (pessimiste, réaliste, optimiste).",
      "Vérifier le point bas de trésorerie mois par mois avant de solliciter un crédit.",
    ],
    ctaLabel: "Ouvrir le simulateur Projets",
    ctaHref: "/projets/nouveau",
    icone: "calc",
  },
  {
    titre: "2. Utiliser les cours des prix et sécuriser ses débouchés",
    resume:
      "Lire les variations saisonnières entre bassins ruraux et marchés urbains pour choisir le bon créneau de semis et le bon canal de vente.",
    points: [
      "Comparer les relevés par ville et unité (kg, bol, sac) avant la récolte.",
      "Connaître son seuil de rentabilité unitaire pour négocier sereinement.",
      "Publier ou répondre aux demandes sur la Place du Marché Cultiso.",
    ],
    ctaLabel: "Consulter les cours des prix",
    ctaHref: "/cours-des-prix",
    icone: "graph",
  },
  {
    titre: "3. Passer de l'idée à l'exécution quotidienne sur le terrain",
    resume:
      "Découper son exploitation en Sites, Activités et Cycles pour ne plus rien piloter à l'improvisation et garder une trace de chaque dépense.",
    points: [
      "Choisir son niveau d'accompagnement par activité : Guidé, Assisté ou Autonome.",
      "Suivre les tâches critiques du jour et comparer le budget prévu au réel.",
      "Clôturer chaque cycle par un bilan qui améliore la campagne suivante.",
    ],
    ctaLabel: "Demander une démo",
    ctaHref: "/demander-une-demo",
    icone: "book",
  },
  {
    titre: "4. Garde-fous sanitaires et validation par un expert",
    resume:
      "Savoir quand s'appuyer sur le référentiel validé et quand solliciter impérativement un agronome ou un vétérinaire certifié.",
    points: [
      "Ne jamais improviser de dose phytosanitaire ni de programme vaccinal.",
      "Respecter les délais avant récolte (DAR) et les conditions de stockage.",
      "Préparer un dossier complet avant de contacter un conseiller dans Experts.",
    ],
    ctaLabel: "Découvrir l'espace Experts",
    ctaHref: "/cultisia/experts",
    icone: "shield",
  },
] as const;

export default function GuidesPage() {
  return (
    <PageEditoriale
      badge="Ressources pratiques"
      titre="Guides Agrobusiness"
      sousTitre="Des repères clairs et opérationnels pour bâtir des projets agricoles solides, défendables devant un financeur et pilotés sans improvisation."
      actions={[
        { label: "Lancer une simulation", href: "/projets/nouveau", variante: "primary" },
        { label: "Lire le blog terrain", href: "/blog", variante: "secondary" },
      ]}
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {GUIDES.map((g) => (
          <section
            key={g.titre}
            className="rounded-2xl border border-border bg-surface p-6 sm:p-7 flex flex-col justify-between gap-5"
          >
            <div className="space-y-4">
              <div className="w-10 h-10 rounded-xl bg-[var(--cul-pill-active-bg)] text-t-brand flex items-center justify-center">
                {g.icone === "calc" && <CalculatorIcon className="w-5 h-5" />}
                {g.icone === "graph" && <GraphUpIcon className="w-5 h-5" />}
                {g.icone === "book" && <Book2Icon className="w-5 h-5" />}
                {g.icone === "shield" && <ShieldCheckIcon className="w-5 h-5" />}
              </div>
              <h2 className="font-title font-bold text-[20px] text-foreground m-0">
                {g.titre}
              </h2>
              <p className="text-[14.5px] text-muted leading-relaxed m-0">{g.resume}</p>
              <ul className="space-y-2 m-0 pl-0 list-none">
                {g.points.map((pt) => (
                  <li key={pt} className="flex items-start gap-2 text-[13.5px] text-foreground/90">
                    <CheckCircleIcon className="w-4 h-4 text-t-brand shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <Link
              href={g.ctaHref}
              className="inline-flex items-center gap-1.5 text-[14px] font-semibold text-t-brand no-underline hover:underline w-fit"
            >
              <span>{g.ctaLabel}</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
          </section>
        ))}
      </div>
    </PageEditoriale>
  );
}
