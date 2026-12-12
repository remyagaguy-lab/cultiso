import Link from "next/link";
import { ArrowRightIcon, CheckCircleIcon, MapPointIcon } from "@solar-icons/react/linear";
import { PageEditoriale } from "@/components/marketing/PageEditoriale";

export const metadata = {
  title: "Cas d'usage · Domaine de Kloto | Cultiso",
  description:
    "Découvrez comment Cultiso structure une exploitation multi-activités (maraîchage, aviculture, transformation et services) à travers la démonstration documentée Domaine de Kloto.",
};

const ACTIVITES_KLOTO = [
  {
    nom: "Tomate — Campagne de contre-saison",
    site: "Parcelle P1 (1 ha · forage & goutte-à-goutte)",
    niveau: "Accompagnement Assisté",
    budget: "671 000 FCFA de charges · 1 200 000 FCFA de revenus prévus",
    marge: "Marge prévue : 529 000 FCFA",
    lecon:
      "La contre-saison ajoute automatiquement le surcoût d'irrigation (+35 % énergie et entretien). La fiche de traitement fongique reste verrouillée en attente de validation par un expert.",
  },
  {
    nom: "Poulet de chair — Bande de 500 sujets",
    site: "Poulailler 1 (500 places)",
    niveau: "Accompagnement Guidé",
    budget: "1 437 500 FCFA de charges · 2 044 875 FCFA de revenus prévus",
    marge: "Marge prévue : 607 375 FCFA / bande",
    lecon:
      "Le bilan de la bande précédente (−29 % suite à une vente tardive) a généré automatiquement la tâche « Réserver les acheteurs » dans la bande suivante.",
  },
  {
    nom: "Gari de manioc — Fournées de 500 kg",
    site: "Atelier de transformation (Kpalimé)",
    niveau: "Accompagnement Assisté",
    budget: "61 300 FCFA / fournée · 40 fournées/an simulées",
    marge: "Résultat réaliste annuel : 248 000 FCFA",
    lecon:
      "Le scénario pessimiste (−20 % sur le prix de vente) signale immédiatement un risque déficitaire (−292 000 FCFA) et met en évidence les lignes saisies par l'entrepreneur.",
  },
  {
    nom: "Labour au motoculteur — Services ruraux",
    site: "Magasin et hangar (activité libre)",
    niveau: "Accompagnement Autonome",
    budget: "144 900 FCFA de charges · 490 000 FCFA de chiffre d'affaires",
    marge: "Marge prévue : 345 100 FCFA (14 ha)",
    lecon:
      "Activité libre sans modèle dans le référentiel, marquée « estimation non validée », avec alerte ciblée uniquement sur les relances de paiement.",
  },
] as const;

export default function CasClientsPage() {
  return (
    <PageEditoriale
      badge="Entreprise de démonstration documentée"
      titre="Cas d'usage : Domaine de Kloto"
      sousTitre="Plutôt que d'inventer de faux témoignages, nous mettons à disposition une exploitation de démonstration fictive mais entièrement chiffrée par le moteur Cultiplan 2.2.0 pour montrer Cultiso en conditions réelles."
      actions={[
        { label: "Visiter la démo interactive", href: "/accueil", variante: "primary" },
        { label: "Simuler votre propre projet", href: "/cultiplan", variante: "secondary" },
      ]}
    >
      <div className="rounded-2xl border border-border bg-surface p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-t-brand">
            <MapPointIcon className="w-4 h-4" />
            <span>Kpalimé, Plateaux (Togo) · Jeu de données de démonstration fictif</span>
          </div>
          <p className="text-[14.5px] text-muted m-0">
            4 activités complémentaires, 7 sites, 7 membres d&apos;équipe (directrice, gérant, chefs d&apos;équipe, ouvrier, comptable, conseiller) et 5 cycles suivis en direct.
          </p>
        </div>
        <Link
          href="/place-du-marche"
          className="text-[13.5px] font-semibold text-t-brand no-underline hover:underline inline-flex items-center gap-1"
        >
          <span>Voir les offres sur la Place du Marché</span>
          <ArrowRightIcon className="w-4 h-4" />
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {ACTIVITES_KLOTO.map((act) => (
          <section
            key={act.nom}
            className="rounded-2xl border border-border bg-surface p-6 space-y-3"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[11.5px] font-semibold">
                {act.niveau}
              </span>
              <span className="text-[12px] text-muted">{act.site}</span>
            </div>
            <h2 className="font-title font-bold text-[19px] text-foreground m-0">
              {act.nom}
            </h2>
            <div className="text-[13.5px] font-semibold text-foreground tabular-nums">
              {act.marge}
            </div>
            <div className="text-[12.5px] text-muted tabular-nums">{act.budget}</div>
            <div className="pt-2 border-t border-border/70 flex items-start gap-2 text-[13.5px] text-foreground/90">
              <CheckCircleIcon className="w-4 h-4 text-t-brand shrink-0 mt-0.5" />
              <span>{act.lecon}</span>
            </div>
          </section>
        ))}
      </div>
    </PageEditoriale>
  );
}
