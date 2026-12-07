import type { NextConfig } from "next";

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
  serverExternalPackages: ['@huggingface/transformers', 'onnxruntime-node', 'pdfkit'],
  // Cultisia calcule le vecteur des questions dans le serveur (onnxruntime-node) : le binaire natif Linux de Vercel
  // est chargé dynamiquement et échappe au traçage automatique, on l'inclut explicitement.
  outputFileTracingIncludes: {
    '/api/cultisia': ['./node_modules/onnxruntime-node/bin/napi-v3/linux/x64/**'],
    '/api/chat': ['./node_modules/onnxruntime-node/bin/napi-v3/linux/x64/**'],
  },
};

export default nextConfig;
