import { NextResponse, type NextRequest } from "next/server";
import { destinationFermee, drapeauDuChemin, lireDrapeaux } from "@/core/drapeaux";

/** Les rubriques fermées du Marché ne répondent pas, ni à l'écran ni par leur API. */
export async function proxy(requete: NextRequest) {
  const chemin = requete.nextUrl.pathname;
  const drapeau = drapeauDuChemin(chemin);
  if (!drapeau || (await lireDrapeaux()).has(drapeau)) return NextResponse.next();
  if (chemin.startsWith("/api/")) return NextResponse.json({ error: "Cette rubrique n'est pas encore ouverte." }, { status: 404 });
  return NextResponse.redirect(new URL(destinationFermee(chemin), requete.url));
}

export const config = {
  matcher: ["/marche/:path*", "/place-du-marche", "/livreur/:path*", "/stockage/:path*", "/admin/marche/:path*", "/api/marche/:path*", "/moi/:path*", "/accueil/liens", "/gestion/missions", "/gestion/cooperative", "/gestion/conservation", "/partenaire/:path*", "/expert/:path*", "/equipe/:path*"],
};
