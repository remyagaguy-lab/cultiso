import Link from "next/link";
import { Points } from "@/components/site/Blocs";
import { Partage } from "@/components/site/Partage";
import { Photo, versSource } from "@/components/site/Photo";
import { TexteArticle } from "@/components/site/Texte";
import { lireBlocs, sommaire } from "@/lib/site/texte";
import { formaterJour, lienArticle, minutesDeLecture, type ArticlePublic, type Categorie } from "@/lib/site/types";
import { fr } from "@/lib/site/typo";

export const SITE = "https://www.cultiso.com";

/** Un article, un guide ou une page libre. Le même rendu sert au site et à l'aperçu de l'administration : ce que tu vois est ce qui paraîtra. */
export function VueArticle({ a, categorie }: { a: ArticlePublic; categorie?: Categorie }) {
  const plan = sommaire(lireBlocs(a.contenu));
  const photo = versSource(a.image_url, a.image_alt);
  const libre = a.type === "page";
  const modifie = Date.parse(a.modifie_le) - Date.parse(a.publie_le) > 86400000;
  return (
    <article className="sp-art">
      <div className="sp-int">
        {libre ? null : <nav className="sp-fil" aria-label="Fil d'Ariane"><Link href={a.type === "guide" ? "/guides" : "/blog"}>{a.type === "guide" ? "Guides" : "Blog"}</Link>{categorie ? <><span aria-hidden="true">/</span><Link href={`/blog/categorie/${categorie.cle}`}>{categorie.nom}</Link></> : null}</nav>}
        <header className="sp-art-tete">
          <h1>{fr(a.titre)}</h1>
          <p>{fr(a.resume)}</p>
          {libre ? null : <p className="sp-art-infos"><span>{a.auteur}</span><time dateTime={a.publie_le}>{formaterJour(a.publie_le)}</time>{modifie ? <span>Mis à jour le {formaterJour(a.modifie_le)}</span> : null}<span>{minutesDeLecture(a.contenu)} min de lecture</span></p>}
        </header>
        {photo ? <Photo photo={photo} format="2x1" prioritaire tailles="(max-width: 1200px) 100vw, 1152px" /> : null}
        <div className="sp-art-corps">
          <div>
            {a.points_cles.length ? <section className="sp-art-essentiel" aria-label="L'essentiel"><h2>L&apos;essentiel</h2><Points items={a.points_cles} /></section> : null}
            <TexteArticle source={a.contenu} />
            {a.appel_titre && a.appel_lien ? <aside className="sp-art-suite"><h2>{fr(a.appel_titre)}</h2><Link href={a.appel_lien} className="cs-btn cs-btn-cta">{a.appel_label || "Continuer"}</Link></aside> : null}
          </div>
          <aside className="sp-art-cote">
            {plan.length > 1 ? <nav aria-label="Dans cette page"><h2>{libre ? "Dans cette page" : "Dans cet article"}</h2><ol>{plan.map((t) => <li key={t.id}><a href={`#${t.id}`}>{fr(t.texte)}</a></li>)}</ol></nav> : null}
            <div><h2>Partager</h2><Partage adresse={`${SITE}${lienArticle(a.slug, a.type)}`} titre={a.titre} /></div>
          </aside>
        </div>
      </div>
    </article>
  );
}
