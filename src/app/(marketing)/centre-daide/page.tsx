import { PageEditoriale } from "@/components/marketing/PageEditoriale";
import { WHATSAPP_CONTACT_URL } from "@/components/layout/marketing-nav";

export const metadata = {
  title: "Centre d'aide & FAQ | Cultiso",
  description:
    "Questions fréquentes sur le fonctionnement de Cultiso, l'accès bêta privée, le simulateur Cultiplan, les cours des prix et la Place du Marché.",
};

const QUESTIONS = [
  {
    q: "Puis-je tester Cultiso sans créer de compte ?",
    r: "Oui. Le simulateur Cultiplan (/cultiplan), les Cours des prix (/cours-des-prix), la Place du Marché (/place-du-marche), le suivi de livraison (/marche/suivi) et la visite de l'exploitation de démonstration Domaine de Kloto (/accueil) sont accessibles librement.",
  },
  {
    q: "Pourquoi l'inscription passe-t-elle par une demande d'accès bêta ?",
    r: "Cultiso est actuellement en phase de bêta privée contrôlée afin d'accompagner les premiers exploitants et valider les modèles de filières avec nos conseillers agronomes avant l'ouverture générale des comptes cloud.",
  },
  {
    q: "D'où viennent les chiffres calculés par Cultiplan ?",
    r: "Cultisia n'invente pas de calculs financiers : tous les totaux, seuils de rentabilité, besoins en fonds de roulement et scénarios sortent d'un moteur déterministe testé (FCFA / SYSCOHADA), en indiquant pour chaque ligne s'il s'agit d'une référence validée, d'un ajustement terrain ou d'une saisie utilisateur.",
  },
  {
    q: "Cultiso remplace-t-il un agronome ou un vétérinaire ?",
    r: "Non. Cultiso applique un garde-fou strict : aucune posologie phytosanitaire ou programme vaccinal n'est improvisé. Les fiches sensibles orientent vers un conseiller via l'espace Experts.",
  },
  {
    q: "Comment sont collectés et affichés les Cours des prix ?",
    r: "Les relevés proviennent de l'observatoire Cultiso et des marchés agricoles suivis (catégorie, localité, unité locale et date). Ils sont consultables gratuitement et alimentent aussi la réflexion avant vente.",
  },
  {
    q: "Comment contacter l'équipe Cultiso ?",
    r: "Vous pouvez suivre et contacter la communauté via la Chaîne officielle WhatsApp Cultiso ou demander un accès anticipé depuis la page /register.",
  },
] as const;

export default function CentreAidePage() {
  return (
    <PageEditoriale
      badge="Aide & Accompagnement"
      titre="Centre d'aide & Foire aux questions"
      sousTitre="Toutes les réponses pour prendre en main le simulateur, la démo Domaine de Kloto, la Place du Marché et l'accès bêta privée."
      actions={[
        { label: "Demander un accès bêta", href: "/register", variante: "primary" },
        { label: "Contacter sur WhatsApp", href: WHATSAPP_CONTACT_URL, variante: "secondary", externe: true },
      ]}
    >
      <div className="space-y-4">
        {QUESTIONS.map((item) => (
          <section
            key={item.q}
            className="rounded-2xl border border-border bg-surface p-6 space-y-2"
          >
            <h2 className="font-title font-bold text-[18px] text-foreground m-0">
              {item.q}
            </h2>
            <p className="text-[14.5px] text-muted leading-relaxed m-0">{item.r}</p>
          </section>
        ))}
      </div>
    </PageEditoriale>
  );
}
