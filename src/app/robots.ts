import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/accueil", "/gestion", "/projets", "/cultisia", "/compte", "/design-system", "/invitation"] }, sitemap: "https://www.cultiso.com/sitemap.xml" };
}
