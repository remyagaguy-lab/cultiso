import { PageEditoriale } from "@/components/marketing/PageEditoriale";
import { DemandeDemo } from "@/components/marketing/DemandeDemo";


// Contenu fixe : servi depuis le cache de Cloudflare et renouvelé toutes les heures.
export const revalidate = 3600;
export const metadata = {
  title: "Demander une démo | Cultiso",
  description: "Demande une présentation de Cultiso : nous prenons rendez-vous avec toi et te montrons la plateforme sur une exploitation d'exemple.",
};

export default function PageDemanderUneDemo() {
  return (
    <PageEditoriale
      badge="Présentation"
      titre="Demander une démo"
      sousTitre="Laisse-nous de quoi te joindre. Nous fixons une réunion et te montrons Cultiso sur une exploitation d'exemple, avec tes questions."
    >
      <section aria-label="Formulaire de demande" className="rounded-2xl border border-border bg-surface p-6 sm:p-10">
        <DemandeDemo />
      </section>
    </PageEditoriale>
  );
}
