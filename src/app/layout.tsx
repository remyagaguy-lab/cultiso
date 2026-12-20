import type { Metadata, Viewport } from "next";
import { AntdRegistry } from "@ant-design/nextjs-registry";
import DsThemeProvider from "@/components/ui/DsThemeProvider";
import { roles } from "@/design-system/jetons";
import "./globals.css";
import "./fonts/fonts.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://www.cultiso.com"),
  title: "Cultiso - Intelligence Agrobusiness",
  description:
    "Plateforme d'Intelligence Agrobusiness pour la conquête de la souveraineté alimentaire africaine.",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/marque/apple-touch-icon.png",
  },
  manifest: "/manifest.webmanifest",
  openGraph: {
    siteName: "Cultiso",
    locale: "fr_FR",
    type: "website",
    images: [{ url: "/marque/apercu-social.png", width: 1200, height: 630, alt: "Cultiso" }],
  },
  twitter: { card: "summary_large_image", images: ["/marque/apercu-social.png"] },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: roles.light.surface },
    { media: "(prefers-color-scheme: dark)", color: roles.dark.surface },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="fr"
      suppressHydrationWarning
      data-theme="light"
      className="h-full antialiased bg-background"
    >
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{var t=localStorage.getItem("cultiso-theme");if(t!=="light"&&t!=="dark"){t=window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"}document.documentElement.setAttribute("data-theme",t)}catch(e){}`,
          }}
        />
      </head>
      <body className="min-h-full flex flex-col font-sans m-0 p-0 bg-background text-foreground selection:bg-selected selection:text-foreground">
        <AntdRegistry>
          <DsThemeProvider>{children}</DsThemeProvider>
        </AntdRegistry>
      </body>
    </html>
  );
}
