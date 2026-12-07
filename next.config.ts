import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";
import { REDIRECTIONS } from "./src/components/app/navigation";

export default function nextConfig(phase: string): NextConfig {
  const defaultDistDir = phase === PHASE_DEVELOPMENT_SERVER ? ".next-dev" : ".next";
  return {
    // Sépare le dossier dev (.next-dev) du build/start (.next) pour éviter toute corruption Turbopack.
    distDir: process.env.NEXT_DIST_DIR ?? defaultDistDir,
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
    serverExternalPackages: ['@huggingface/transformers', 'onnxruntime-node', 'pdfkit'],
  };
}
