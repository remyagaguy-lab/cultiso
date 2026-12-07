import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import vinext from "vinext";
import { cloudflare } from "@cloudflare/vite-plugin";

const ici = (chemin: string) => fileURLToPath(new URL(chemin, import.meta.url));

// Ne concerne que le build Cloudflare : Next et Jest gardent les paquets d'origine.
export default defineConfig({
  resolve: {
    alias: [
      // Un Worker n'a pas les fichiers de polices sur disque : la version autonome de PDFKit les embarque.
      { find: /^pdfkit$/, replacement: "pdfkit/js/pdfkit.standalone.js" },
      // Le modèle d'embeddings (binaire natif) ne tourne pas dans un Worker.
      { find: /^@huggingface\/transformers$/, replacement: ici("./cloudflare/transformers-absent.ts") },
    ],
  },
  plugins: [
    vinext(),
    cloudflare({
      viteEnvironment: {
        name: "rsc",
        childEnvironments: ["ssr"],
      },
    }),
  ],
});
