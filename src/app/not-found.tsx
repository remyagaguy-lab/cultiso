import Link from "next/link";
import { ArrowRightIcon } from "@solar-icons/react/linear";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { SiRubriqueOuverte } from "@/components/ui/Rubriques";
export default function NotFound() {
  return (
    <div className="flex flex-col min-h-screen bg-background text-foreground">
      <Header />
      <main className="flex-grow flex items-center justify-center px-4 py-16">
        <div className="max-w-lg w-full rounded-2xl border border-border bg-surface p-8 text-center space-y-5">
          <span className="inline-flex px-3 py-1 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[12px] font-bold">
            Erreur 404
          </span>
          <h1 className="font-title font-extrabold text-[28px] sm:text-[32px] text-foreground m-0">
            Page introuvable
          </h1>
          <p className="text-[15px] text-muted leading-relaxed m-0">
            Le lien suivi n&apos;existe pas ou a été déplacé. Vous pouvez revenir à l&apos;accueil ou accéder directement aux espaces ouverts de Cultiso.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <Link href="/" className="cul-focus cul-btn-primary cul-btn-pill no-underline">
              <span>Retour à l&apos;accueil</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
            <SiRubriqueOuverte href="/place-du-marche">
              <Link href="/place-du-marche" className="cul-focus cul-btn-secondary cul-btn-pill no-underline">
              Place du Marché
            </Link>
            </SiRubriqueOuverte>
            <Link href="/cours-des-prix" className="cul-focus cul-btn-secondary cul-btn-pill no-underline">
              Cours des prix
            </Link>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
