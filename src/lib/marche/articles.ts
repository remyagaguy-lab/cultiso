import type { Article } from "@/components/marche-public/Catalogue";
import { CATALOGUE } from "@/contenu/catalogue";
import { estVieux } from "@/components/marche-public/jour";
import { chargerMarche, imageProduit } from "./lire-cours";

/** Les cartes du catalogue : le produit, son image, son dernier prix. Sans base, le catalogue reste lisible sans les prix. */
export async function articlesDuCatalogue(): Promise<Article[]> {
  const { lignes } = await chargerMarche();
  const recent = lignes.reduce((d, l) => (l.cours.date > d ? l.cours.date : d), "");
  return CATALOGUE.map((p) => {
    const c = lignes.find((l) => l.slug === p.slug)?.cours;
    return { slug: p.slug, nom: p.nom, rayon: p.rayon, image: imageProduit(p), position: p.position, dessin: !p.photo, annonce: p.annonce, mots: p.noms.join(" "), cours: c ? { milieu: c.milieu, min: c.min, max: c.max, unite: c.unite, date: c.date, villes: c.villes.length, vieux: estVieux(c.date, recent) } : null };
  });
}
