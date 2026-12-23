import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { BookmarkIcon, ClipboardTextIcon, DangerTriangleIcon } from "@solar-icons/react/linear";
import { Video } from "@/components/site/Video";
import { fr } from "@/lib/site/typo";
import { lireBlocs, type Bloc, type Encadre, type Morceau } from "@/lib/site/texte";

/** Le texte d'un article. Le même rendu sert au site public et à l'aperçu de l'administration. */
const ENCADRES: Record<Encadre, { titre: string; Icone: typeof BookmarkIcon }> = {
  retenir: { titre: "À retenir", Icone: BookmarkIcon },
  exemple: { titre: "Exemple", Icone: ClipboardTextIcon },
  attention: { titre: "Attention", Icone: DangerTriangleIcon },
};

function morceaux(v: Morceau[]): ReactNode {
  return v.map((m, i) => {
    if (m.t === "saut") return <br key={i} />;
    if (m.t === "gras") return <strong key={i}>{morceaux(m.v)}</strong>;
    if (m.t === "italique") return <em key={i}>{morceaux(m.v)}</em>;
    if (m.t === "surligne") return <mark key={i}>{morceaux(m.v)}</mark>;
    if (m.t === "texte") return <Fragment key={i}>{fr(m.v)}</Fragment>;
    if (m.t !== "lien") return null;
    return m.href.startsWith("https://")
      ? <a key={i} href={m.href} target="_blank" rel="noopener noreferrer">{morceaux(m.v)}</a>
      : <Link key={i} href={m.href}>{morceaux(m.v)}</Link>;
  });
}

const nombre = (n: number) => n.toLocaleString("fr-FR", { maximumFractionDigits: 2 });

const enClair = (v: Morceau[]): string => v.map((m) => (m.t === "texte" ? m.v : m.t === "saut" ? " " : enClair(m.v))).join("");
/** Une colonne de chiffres s'aligne à droite, une colonne de phrases se lit à gauche. */
const colonneChiffree = (lignes: Morceau[][][], i: number) => { const cases = lignes.map((l) => enClair(l[i] ?? []).trim()).filter(Boolean); return i > 0 && cases.length > 0 && cases.every((c) => c.length < 28 && /^[+\-−]?\d/.test(c)); };

function BlocTexte({ b }: { b: Bloc }) {
  switch (b.t) {
    case "titre": return b.niveau === 2 ? <h2 id={b.id}>{morceaux(b.v)}</h2> : <h3 id={b.id}>{morceaux(b.v)}</h3>;
    case "para": return <p>{morceaux(b.v)}</p>;
    case "liste": {
      const items = b.items.map((x, i) => <li key={i}>{morceaux(x.v)}{x.sous ? <BlocTexte b={x.sous} /> : null}</li>);
      return b.ordonnee ? <ol>{items}</ol> : <ul>{items}</ul>;
    }
    case "citation": return <blockquote>{morceaux(b.v)}</blockquote>;
    case "trait": return <hr />;
    case "image": return (
      <figure>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={b.src} alt={b.alt} loading="lazy" decoding="async" />
        {b.legende ? <figcaption>{b.legende}</figcaption> : null}
      </figure>
    );
    case "galerie": return (
      <ul className="sp-galerie" data-nb={Math.min(b.images.length, 3)}>{b.images.map((x, i) => (
        <li key={i}><figure>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={x.src} alt={x.alt} loading="lazy" decoding="async" />
          {x.legende ? <figcaption>{x.legende}</figcaption> : null}
        </figure></li>
      ))}</ul>
    );
    case "bouton": return <p className="sp-art-bouton">{b.href.startsWith("https://") ? <a href={b.href} target="_blank" rel="noopener noreferrer" className="cs-btn cs-btn-primary">{fr(b.label)}</a> : <Link href={b.href} className="cs-btn cs-btn-primary">{fr(b.label)}</Link>}</p>;
    case "video": return <Video id={b.id} />;
    case "deplier": return <details className="sp-deplier"><summary>{fr(b.titre)}</summary><div>{b.blocs.map((x, i) => <BlocTexte key={i} b={x} />)}</div></details>;
    case "encadre": {
      const { titre, Icone } = ENCADRES[b.sorte];
      return <aside className={`sp-encadre sp-encadre-${b.sorte}`} aria-label={titre}><p className="sp-encadre-titre"><Icone aria-hidden="true" />{titre}</p>{b.blocs.map((x, i) => <BlocTexte key={i} b={x} />)}</aside>;
    }
    case "tableau": return (
      <div className="sp-art-tableau" role="region" aria-label="Tableau" tabIndex={0}>
        <table>
          <thead><tr>{b.tete.map((c, i) => <th key={i} scope="col" data-nombre={colonneChiffree(b.lignes, i) || undefined}>{morceaux(c)}</th>)}</tr></thead>
          <tbody>{b.lignes.map((l, i) => <tr key={i}>{l.map((c, j) => (j === 0 ? <th key={j} scope="row">{morceaux(c)}</th> : <td key={j} data-nombre={colonneChiffree(b.lignes, j) || undefined}>{morceaux(c)}</td>))}</tr>)}</tbody>
        </table>
      </div>
    );
    case "graphique": {
      const max = Math.max(...b.barres.map((x) => x.valeur)) || 1;
      return (
        <figure className="sp-graphique">
          {b.titre ? <figcaption>{b.titre}{b.unite ? <small>{b.unite}</small> : null}</figcaption> : null}
          <ul>{b.barres.map((x) => <li key={x.label}><span>{x.label}</span><i aria-hidden="true"><b style={{ width: `${(x.valeur / max) * 100}%` }} /></i><em>{nombre(x.valeur)}</em></li>)}</ul>
        </figure>
      );
    }
  }
}

export function TexteArticle({ source }: { source: string }) {
  return <div className="sp-art-texte">{lireBlocs(source).map((b, i) => <BlocTexte key={i} b={b} />)}</div>;
}
