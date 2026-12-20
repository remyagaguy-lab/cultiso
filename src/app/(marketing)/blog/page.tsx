import { BlogCatalogueClient } from "@/components/blog/BlogCatalogueClient";


// Contenu fixe : servi depuis le cache de Cloudflare et renouvelé toutes les heures.
export const revalidate = 3600;
export const metadata = {
  title: "Blog & Insights Agrobusiness | Cultiso",
  description:
    "Guides pratiques, analyses de marché et conseils techniques pour structurer, financer et piloter vos projets agricoles en Afrique de l'Ouest.",
};

export default function BlogPage() {
  return <BlogCatalogueClient />;
}
