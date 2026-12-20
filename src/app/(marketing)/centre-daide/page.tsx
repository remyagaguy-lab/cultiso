import { PageEditoriale } from "@/components/marketing/PageEditoriale";
import { WHATSAPP_CONTACT_URL } from "@/components/layout/marketing-nav";


// Contenu fixe : servi depuis le cache de Cloudflare et renouvelé toutes les heures.
export const revalidate = 3600;
export const metadata = {
  title: "Centre d'aide & FAQ | Cultiso",
  description:
    "Questions fréquentes sur le fonctionnement de Cultiso, la création de compte, le simulateur Projets, les cours des prix et la Place du Marché.",
};

const QUESTIONS = [
  {
    q: "Puis-je tester Cultiso sans créer de compte ?",
    r: "Les cours des prix (/cours-des-prix) sont libres d'accès. Pour simuler un projet ou gérer une exploitation, il faut un compte, gratuit à créer. Pour voir Cultiso avant de commencer, demandez une démo (/demander-une-demo) : nous vous le présentons.",
  },
  {
    q: "Comment créer mon compte ?",
    r: "Depuis la page « Créer un compte » : votre nom, une adresse e-mail et un mot de passe d'au moins 8 caractères. Votre espace démarre vide.",
  },
  {
    q: "D'où viennent les chiffres calculés par Projets ?",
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
    r: "Vous pouvez suivre et contacter la communauté via la Chaîne officielle WhatsApp Cultiso ou créer votre compte depuis la page /register.",
  },
] as const;

export default function CentreAidePage() {
  return (
    <PageEditoriale
      badge="Aide & Accompagnement"
      titre="Centre d'aide & Foire aux questions"
      sousTitre="Toutes les réponses pour prendre en main le simulateur, la demande de démo, les prix et votre compte."
      actions={[
        { label: "Créer un compte", href: "/register", variante: "primary" },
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
