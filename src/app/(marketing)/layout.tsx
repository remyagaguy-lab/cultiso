import "@/design-system/composants.css";
import "@/app/site.css";
import "@/app/site-grille.css";
import "@/app/site-scene.css";
import "@/app/site-marche.css";
import "@/app/site-fiches.css";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { Annonce } from "@/components/site/Annonce";

export default function MarketingLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <div className="flex flex-col min-h-screen">
      <Annonce />
      <Header />
      <main className="flex-grow flex flex-col sp-page">{children}</main>
      <Footer />
    </div>
  );
}
