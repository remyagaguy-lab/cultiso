import Link from "next/link";
import { formaterJour, lienArticle, type CarteArticle, type Categorie } from "@/lib/site/types";
import { fr } from "@/lib/site/typo";
import { Photo, versSource } from "./Photo";

export function CarteLecture({ a, categories, grande }: { a: CarteArticle; categories: Categorie[]; grande?: boolean }) {
  const photo = versSource(a.image_url, a.image_alt) ?? "carnet-champ";
  return (
    <article className={grande ? "sp-lire sp-lire-grande" : "sp-lire"}>
      <Link href={lienArticle(a.slug)}>
        <Photo photo={photo} format="3x2" decorative tailles={grande ? "(max-width: 899px) 100vw, 60vw" : "(max-width: 639px) 100vw, 33vw"} prioritaire={grande} />
        <div>
          <p className="sp-lire-info">{a.type === "guide" ? "Guide, " : ""}{categories.find((c) => c.cle === a.categorie)?.nom ?? ""}</p>
          <h3>{fr(a.titre)}</h3>
          <p>{fr(a.resume)}</p>
          <p className="sp-lire-date"><time dateTime={a.publie_le}>{formaterJour(a.publie_le)}</time><span>{a.minutes} min de lecture</span></p>
        </div>
      </Link>
    </article>
  );
}
export const GrilleLecture = ({ articles, categories }: { articles: CarteArticle[]; categories: Categorie[] }) => <div className="sp-lectures">{articles.map((a) => <CarteLecture key={a.slug} a={a} categories={categories} />)}</div>;

