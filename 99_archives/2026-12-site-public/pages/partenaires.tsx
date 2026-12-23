import { PageEditoriale } from "@/components/marketing/PageEditoriale";
import { COMMUNAUTES_WHATSAPP_DEFAUT } from "@/lib/marche/whatsapp-kit";


// Contenu fixe : servi depuis le cache de Cloudflare et renouvelé toutes les heures.
export const revalidate = 3600;
export const metadata = {
  title: "Partenaires & Écosystème | Cultiso",
  description:
    "Coopératives, institutions financières, fournisseurs d'intrants et communautés agricoles partenaires de Cultiso en Afrique de l'Ouest.",
};

const PARTENAIRES = [
  {
    categorie: "Communauté & Marchés",
    nom: COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.nom,
    detail: COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.relation,
    note: COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.noteGouvernance,
  },
  {
    categorie: "Coopératives & Groupements",
    nom: "Coopératives de production et de transformation",
    detail: "Pilotage multi-membres, consolidation de volumes pour acheteurs B2B et partage de matériels.",
    note: "Déploiement progressif via le programme bêta Cultiso.",
  },
  {
    categorie: "Finance & Accompagnement",
    nom: "Institutions de microfinance, banques & structures d'appui",
    detail: "Lecture standardisée des plans Projets (SYSCOHADA, 3 scénarios, origine des données) pour accélérer l'instruction des dossiers.",
    note: "Accès conseiller / vérificateur dédié.",
  },
] as const;

export default function PartenairesPage() {
  return (
    <PageEditoriale
      badge="Écosystème Afrique de l'Ouest"
      titre="Partenaires de la chaîne de valeur"
      sousTitre="Cultiso collabore avec des groupements agricoles, réseaux de marchés, experts techniques et acteurs du financement pour rendre chaque projet plus lisible et plus sûr."
      actions={[
        { label: "Créer un compte", href: "/register", variante: "primary" },
        { label: "Voir les cours des prix", href: "/cours-des-prix", variante: "secondary" },
      ]}
    >
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {PARTENAIRES.map((p) => (
          <section
            key={p.nom}
            className="rounded-2xl border border-border bg-surface p-6 space-y-3"
          >
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[11.5px] font-semibold">
              {p.categorie}
            </span>
            <h2 className="font-title font-bold text-[18px] text-foreground m-0">
              {p.nom}
            </h2>
            <p className="text-[14px] text-muted leading-relaxed m-0">{p.detail}</p>
            <p className="text-[12.5px] text-foreground/80 m-0 pt-2 border-t border-border/70">
              {p.note}
            </p>
          </section>
        ))}
      </div>
    </PageEditoriale>
  );
}
