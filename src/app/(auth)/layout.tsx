import "@/design-system/composants.css";
import "@/app/site.css";
import "@/app/site-grille.css";
import "@/app/site-scene.css";
import "@/app/site-marche.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Photo } from "@/components/site/Photo";

export default function AuthLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow flex flex-col">
        <div className="sp-auth">
          <div className="sp-auth-photo"><Photo photo="vendeuse-ignames" position="62% 50%" tailles="50vw" decorative prioritaire /><p>Ton équipe, ta production, tes ventes. Tout t&apos;attend au même endroit.</p></div>
          <div className="flex flex-col">{children}</div>
        </div>
      </main>
      <Footer />
    </div>
  );
}
