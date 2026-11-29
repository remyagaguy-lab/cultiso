import type { NextConfig } from "next";
import { REDIRECTIONS } from "./src/components/app/navigation";

const nextConfig: NextConfig = {
  // Permet de lancer un second serveur de développement (autre dossier de build) sur la base locale pour les vérifications.
  distDir: process.env.NEXT_DIST_DIR ?? ".next",
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
      },
    ],
  },
  // Routes de l'espace utilisateur en français (anciennes routes redirigées).
  async redirects() {
    return REDIRECTIONS.map((r) => ({ ...r, permanent: false }));
  },
  serverExternalPackages: ['@xenova/transformers', 'pdfkit'],
};

export default nextConfig;
