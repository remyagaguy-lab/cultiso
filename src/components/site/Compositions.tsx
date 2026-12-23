import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowRightIcon, CheckIcon, MinusCircleIcon } from "@solar-icons/react/linear";
import { lirePage } from "@/lib/site/pages";
import { fr } from "@/lib/site/typo";
import { BoutonAppel } from "./Blocs";
export { CarteLecture, GrilleLecture } from "./Lectures";
import { Photo, type FormatPhoto, type SourcePhoto } from "./Photo";

/** La personne et son écran dans le même champ : la photo donne le lieu, le morceau d'interface donne la preuve. */
export function ScenePhoto({ photo, format = "3x2", position, prioritaire, cote = "gauche", children }: { photo: SourcePhoto; format?: FormatPhoto; position?: string; prioritaire?: boolean; cote?: "gauche" | "droite"; children?: ReactNode }) {
  return <div className={`sp-duo sp-duo-${cote}${children ? "" : " sp-duo-nu"}`}><Photo photo={photo} format={format} position={position} prioritaire={prioritaire} />{children ? <div className="sp-duo-ecran">{children}</div> : null}</div>;
}

/** L'ouverture de l'accueil : quatre métiers à égalité, et la journée de travail au milieu. Cultiso ne sert pas qu'aux cultures. */
export function Metiers() {
  return (
    <div className="sp-metiers">
      <Photo photo="champ-manioc" format="3x2" position="50% 30%" prioritaire tailles="(max-width: 899px) 50vw, 33vw" />
      <Photo photo="poules-batiment" format="3x2" position="50% 50%" prioritaire tailles="(max-width: 899px) 50vw, 33vw" />
      <Photo photo="vendeuse-ignames" format="3x2" position="72% 50%" tailles="(max-width: 899px) 50vw, 33vw" />
      <Photo photo="usine-carnet" format="3x2" position="36% 40%" tailles="(max-width: 899px) 50vw, 33vw" />
    </div>
  );
}

export interface Champ { photo: SourcePhoto; titre: string; texte: string; href?: string; position?: string }
/** Une rangée de champs : même format, mêmes lignes, le texte aligné sous le bord gauche de la photo. */
export function Champs({ items, colonnes = 4, format = "3x2" }: { items: Champ[]; colonnes?: 2 | 3 | 4; format?: FormatPhoto }) {
  return (
    <ul className={`sp-champs sp-champs-${colonnes}`}>
      {items.map((c) => {
        const corps = <><Photo photo={c.photo} format={format} position={c.position} tailles={`(max-width: 639px) 100vw, ${Math.round(100 / colonnes)}vw`} decorative /><h3>{fr(c.titre)}{c.href ? <ArrowRightIcon aria-hidden="true" /> : null}</h3><p>{fr(c.texte)}</p></>;
        return <li key={c.titre}>{c.href ? <Link href={c.href}>{corps}</Link> : corps}</li>;
      })}
    </ul>
  );
}

/** Une photo qui respire sur toute la largeur, et le message sur la couleur de la marque. */
export function BandePhoto({ photo, titre, texte, position, inverse, children }: { photo: SourcePhoto; titre: string; texte?: string; position?: string; inverse?: boolean; children?: ReactNode }) {
  return (
    <section className={`sp-bande${inverse ? " sp-bande-inverse" : ""}`}>
      <Photo photo={photo} format="2x1" position={position} tailles="(max-width: 899px) 100vw, 58vw" />
      <div><h2>{fr(titre)}</h2>{texte ? <p>{fr(texte)}</p> : null}{children}</div>
    </section>
  );
}

export interface LigneComparee { sujet: string; sans: string; avec: string }
/** Sans et avec, ligne par ligne. Les défauts sont ceux qu'on vit, pas ceux qu'on invente. */
export function SansAvec({ sans, avec, lignes }: { sans: string; avec: string; lignes: LigneComparee[] }) {
  return (
    <div className="sp-sansavec" role="table" aria-label={`${sans} et ${avec}`}>
      <div role="row" className="sp-sa-tete"><span role="columnheader"><span className="sr-only">Sujet</span></span><b role="columnheader">{sans}</b><b role="columnheader">{avec}</b></div>
      {lignes.map((l) => (
        <div role="row" key={l.sujet}>
          <h3 role="rowheader">{fr(l.sujet)}</h3>
          <p role="cell" data-label={sans}><MinusCircleIcon aria-hidden="true" />{fr(l.sans)}</p>
          <p role="cell" data-label={avec}><CheckIcon aria-hidden="true" />{fr(l.avec)}</p>
        </div>
      ))}
    </div>
  );
}

/** La dernière invitation de chaque page : une photo, une phrase, un bouton. */
export function Fin({ photo, position, titre, children }: { photo: SourcePhoto; position?: string; titre: string; children?: ReactNode }) {
  return (
    <section className="sp-fin">
      <div className="sp-int">
        <div className="sp-fin-texte"><h2>{fr(titre)}</h2>{children ?? <BoutonAppel dore note />}</div>
        <Photo photo={photo} format="3x2" position={position} />
      </div>
    </section>
  );
}

/**
 * L'ouverture d'une page. Chaque famille a la sienne, pour qu'on sache où l'on est :
 * « duo » (produit : la personne et son écran), « affiche » (solutions : la photo tient la moitié de l'écran),
 * « bandeau » (Cultiso et Apprendre : le titre, puis une photo large), « texte » (pages de recherche et de lecture).
 */
export async function OuverturePage({ cle, forme = "duo", position, cote, ecran, children }: { cle: string; /** Le côté où se pose l'écran : jamais sur un visage. */ cote?: "gauche" | "droite"; forme?: "duo" | "affiche" | "bandeau" | "texte"; position?: string; ecran?: ReactNode; children?: ReactNode }) {
  const p = await lirePage(cle);
  const texte = <><h1>{p.titre}</h1><p>{p.texte}</p>{children === undefined ? <BoutonAppel note dore={forme === "affiche"} /> : children}</>;
  if (forme === "affiche" && p.photo) return <section className="sp-affiche"><div className="sp-affiche-texte">{texte}</div><Photo photo={p.photo} format="3x2" position={position} prioritaire tailles="(max-width: 899px) 100vw, 58vw" /></section>;
  if (forme === "bandeau" && p.photo) return <section className="sp-bandeau"><div className="sp-int"><div className="sp-bandeau-texte">{texte}</div><Photo photo={p.photo} format="2x1" position={position} prioritaire tailles="100vw" /></div></section>;
  if (forme === "texte" || !p.photo) return <section className="sp-bandeau sp-bandeau-nu"><div className="sp-int"><div className="sp-bandeau-texte">{texte}</div></div></section>;
  return <section className="sp-accueil sp-accueil-page"><div className="sp-int"><div className="sp-accueil-texte">{texte}</div><ScenePhoto photo={p.photo} position={position} cote={cote} prioritaire>{ecran}</ScenePhoto></div></section>;
}
