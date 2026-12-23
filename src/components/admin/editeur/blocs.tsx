"use client";

/** Les blocs propres à Cultiso dans l'éditeur visuel. Chacun s'édite sur place et s'écrit dans le format de src/lib/site/texte.ts. */
import { createContext, useContext } from "react";
import { mergeAttributes, Node, NodeViewContent, NodeViewWrapper, ReactNodeViewRenderer, type NodeViewProps } from "@tiptap/react";
import { AddCircleIcon, AltArrowLeftIcon, AltArrowRightIcon, BookmarkIcon, ClipboardTextIcon, DangerTriangleIcon, GalleryIcon, PlayIcon, TrashBinMinimalisticIcon } from "@solar-icons/react/linear";
import { idVideo, imageSure, type Encadre, type ImageTexte } from "@/lib/site/texte";
import type { MediaChoisi } from "../Mediatheque";

/** Ouvre la médiathèque et rend la photo choisie. Fourni par l'éditeur. */
export const ChoisirPhoto = createContext<() => Promise<MediaChoisi | null>>(async () => null);

const ENCADRES: Record<Encadre, { nom: string; Icone: typeof BookmarkIcon }> = {
  retenir: { nom: "À retenir", Icone: BookmarkIcon }, exemple: { nom: "Exemple", Icone: ClipboardTextIcon }, attention: { nom: "Attention", Icone: DangerTriangleIcon },
};
const CONTENU = "(paragraph | bulletList | orderedList | heading | blockquote | table | photo | horizontalRule)+";

function VueEncadre({ node, updateAttributes }: NodeViewProps) {
  const sorte = node.attrs.sorte as Encadre;
  const { Icone } = ENCADRES[sorte];
  return (
    <NodeViewWrapper as="aside" className={`sp-encadre sp-encadre-${sorte}`}>
      <div className="sp-encadre-titre ed-reglage" contentEditable={false}>
        <Icone aria-hidden="true" />
        <select aria-label="Sorte d'encadré" value={sorte} onChange={(e) => updateAttributes({ sorte: e.target.value })}>{Object.entries(ENCADRES).map(([k, v]) => <option key={k} value={k}>{v.nom}</option>)}</select>
      </div>
      <NodeViewContent className="ed-dedans" />
    </NodeViewWrapper>
  );
}
export const BlocEncadre = Node.create({
  name: "encadre", group: "block", content: CONTENU, defining: true, isolating: true,
  addAttributes: () => ({ sorte: { default: "retenir", parseHTML: (e: HTMLElement) => (e.dataset.sorte && e.dataset.sorte in ENCADRES ? e.dataset.sorte : "retenir"), renderHTML: (a: Record<string, unknown>) => ({ "data-sorte": a.sorte }) } }),
  parseHTML: () => [{ tag: "aside[data-sorte]" }],
  renderHTML: ({ HTMLAttributes }) => ["aside", mergeAttributes(HTMLAttributes), 0],
  addNodeView: () => ReactNodeViewRenderer(VueEncadre),
});

function VueDeplier({ node, updateAttributes }: NodeViewProps) {
  return (
    <NodeViewWrapper className="sp-deplier ed-deplier">
      <div contentEditable={false}><input aria-label="Question ou titre à déplier" placeholder="Question ou titre à déplier" maxLength={160} value={node.attrs.titre as string} onChange={(e) => updateAttributes({ titre: e.target.value })} /></div>
      <NodeViewContent className="ed-dedans" />
    </NodeViewWrapper>
  );
}
export const BlocDeplier = Node.create({
  name: "deplier", group: "block", content: CONTENU, defining: true, isolating: true,
  addAttributes: () => ({ titre: { default: "", parseHTML: (e: HTMLElement) => e.dataset.titre ?? "", renderHTML: (a: Record<string, unknown>) => ({ "data-titre": a.titre }) } }),
  parseHTML: () => [{ tag: "div[data-titre]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", mergeAttributes(HTMLAttributes), 0],
  addNodeView: () => ReactNodeViewRenderer(VueDeplier),
});

const json = (nom: string, defaut: unknown) => ({
  default: defaut,
  parseHTML: (e: HTMLElement): unknown => { try { return JSON.parse(e.getAttribute(`data-${nom}`) ?? "") as unknown; } catch { return defaut; } },
  renderHTML: (a: Record<string, unknown>) => ({ [`data-${nom}`]: JSON.stringify(a[nom]) }),
});

interface Barre { label: string; valeur: number }
function VueGraphique({ node, updateAttributes, selected }: NodeViewProps) {
  const barres = node.attrs.barres as Barre[];
  const max = Math.max(...barres.map((b) => b.valeur), 0) || 1;
  const poser = (i: number, b: Partial<Barre>) => updateAttributes({ barres: barres.map((x, j) => (j === i ? { ...x, ...b } : x)) });
  return (
    <NodeViewWrapper className="sp-graphique ed-graphique" data-choisi={selected} contentEditable={false}>
      <div className="ed-duo">
        <input aria-label="Titre du graphique" placeholder="Titre du graphique" maxLength={120} value={node.attrs.titre as string} onChange={(e) => updateAttributes({ titre: e.target.value })} />
        <input aria-label="Unité" placeholder="Unité, par exemple FCFA par kg" maxLength={60} value={node.attrs.unite as string} onChange={(e) => updateAttributes({ unite: e.target.value })} />
      </div>
      <ul>{barres.map((b, i) => (
        <li key={i}>
          <input aria-label={`Nom de la barre ${i + 1}`} placeholder="Nom" maxLength={60} value={b.label} onChange={(e) => poser(i, { label: e.target.value })} />
          <i aria-hidden="true"><b style={{ width: `${(b.valeur / max) * 100}%` }} /></i>
          <input aria-label={`Valeur de la barre ${i + 1}`} type="number" min={0} step="any" value={Number.isFinite(b.valeur) ? b.valeur : ""} onChange={(e) => poser(i, { valeur: Math.max(0, Number(e.target.value) || 0) })} />
          <button type="button" aria-label={`Retirer la barre ${i + 1}`} disabled={barres.length < 2} onClick={() => updateAttributes({ barres: barres.filter((_, j) => j !== i) })}><TrashBinMinimalisticIcon aria-hidden="true" /></button>
        </li>
      ))}</ul>
      <button type="button" className="ed-ajout" disabled={barres.length >= 24} onClick={() => updateAttributes({ barres: [...barres, { label: "", valeur: 0 }] })}><AddCircleIcon aria-hidden="true" />Ajouter une barre</button>
    </NodeViewWrapper>
  );
}
export const BlocGraphique = Node.create({
  name: "graphique", group: "block", atom: true, draggable: true,
  addAttributes: () => ({ titre: json("titre", ""), unite: json("unite", ""), barres: json("barres", [{ label: "", valeur: 0 }, { label: "", valeur: 0 }]) }),
  parseHTML: () => [{ tag: "figure[data-barres]" }],
  renderHTML: ({ HTMLAttributes }) => ["figure", HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(VueGraphique, { stopEvent: ({ event }) => event.target instanceof HTMLElement && !!event.target.closest("input,button,select") }),
});

const saisie = { stopEvent: ({ event }: { event: Event }) => event.target instanceof HTMLElement && !!event.target.closest("input,button,select") };

function VuePhoto({ node, updateAttributes, selected }: NodeViewProps) {
  const choisir = useContext(ChoisirPhoto);
  const a = node.attrs as ImageTexte;
  const changer = async () => { const m = await choisir(); if (m) updateAttributes({ src: m.url, alt: m.alt || a.alt }); };
  return (
    <NodeViewWrapper as="figure" className="ed-photo" data-choisi={selected} contentEditable={false}>
      {a.src
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={a.src} alt={a.alt} draggable="true" data-drag-handle="" />
        : <button type="button" className="ed-vide" onClick={changer}><GalleryIcon aria-hidden="true" />Choisir une photo</button>}
      {a.src ? (
        <div className="ed-champs">
          <label>Description, lue aux personnes malvoyantes<input maxLength={200} value={a.alt} aria-invalid={!a.alt.trim()} onChange={(e) => updateAttributes({ alt: e.target.value })} /></label>
          <label>Légende, visible sous la photo<input maxLength={200} value={a.legende} onChange={(e) => updateAttributes({ legende: e.target.value })} /></label>
          <button type="button" className="ed-ajout" onClick={changer}><GalleryIcon aria-hidden="true" />Changer</button>
        </div>
      ) : null}
    </NodeViewWrapper>
  );
}
export const BlocPhoto = Node.create({
  name: "photo", group: "block", atom: true, draggable: true,
  addAttributes: () => ({ src: { default: "" }, alt: { default: "" }, legende: { default: "", parseHTML: (e: HTMLElement) => e.getAttribute("title") ?? "", renderHTML: (a: Record<string, unknown>) => ({ title: a.legende }) } }),
  // Une image collée d'ailleurs n'entre que si son adresse est sûre.
  parseHTML: () => [{ tag: "img[src]", getAttrs: (e) => (imageSure(e.getAttribute("src") ?? "") ? null : false) }],
  renderHTML: ({ HTMLAttributes }) => ["img", HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(VuePhoto, saisie),
});

function VueGalerie({ node, updateAttributes, selected }: NodeViewProps) {
  const choisir = useContext(ChoisirPhoto);
  const images = node.attrs.images as ImageTexte[];
  const poser = (i: number, x: Partial<ImageTexte>) => updateAttributes({ images: images.map((y, j) => (j === i ? { ...y, ...x } : y)) });
  const bouger = (i: number, pas: number) => { const l = [...images]; const [x] = l.splice(i, 1); l.splice(i + pas, 0, x); updateAttributes({ images: l }); };
  const ajouter = async () => { const m = await choisir(); if (m) updateAttributes({ images: [...images, { src: m.url, alt: m.alt, legende: "" }] }); };
  return (
    <NodeViewWrapper className="ed-galerie" data-choisi={selected} contentEditable={false}>
      {images.length ? <ul className="sp-galerie" data-nb={Math.min(images.length, 3)}>{images.map((x, i) => (
        <li key={`${x.src}-${i}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={x.src} alt={x.alt} />
          <input aria-label={`Description de la photo ${i + 1}`} placeholder="Description" maxLength={200} value={x.alt} aria-invalid={!x.alt.trim()} onChange={(e) => poser(i, { alt: e.target.value })} />
          <input aria-label={`Légende de la photo ${i + 1}`} placeholder="Légende" maxLength={200} value={x.legende} onChange={(e) => poser(i, { legende: e.target.value })} />
          <div>
            <button type="button" aria-label="Avancer la photo" disabled={i === 0} onClick={() => bouger(i, -1)}><AltArrowLeftIcon aria-hidden="true" /></button>
            <button type="button" aria-label="Reculer la photo" disabled={i === images.length - 1} onClick={() => bouger(i, 1)}><AltArrowRightIcon aria-hidden="true" /></button>
            <button type="button" aria-label="Retirer la photo" onClick={() => updateAttributes({ images: images.filter((_, j) => j !== i) })}><TrashBinMinimalisticIcon aria-hidden="true" /></button>
          </div>
        </li>
      ))}</ul> : null}
      <button type="button" className={images.length ? "ed-ajout" : "ed-vide"} disabled={images.length >= 12} onClick={ajouter}><AddCircleIcon aria-hidden="true" />Ajouter une photo à la galerie</button>
    </NodeViewWrapper>
  );
}
export const BlocGalerie = Node.create({
  name: "galerie", group: "block", atom: true, draggable: true,
  addAttributes: () => ({ images: json("images", []) }),
  parseHTML: () => [{ tag: "div[data-images]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(VueGalerie, saisie),
});

function VueBouton({ node, updateAttributes, selected }: NodeViewProps) {
  return (
    <NodeViewWrapper className="ed-bouton" data-choisi={selected} contentEditable={false}>
      <span className="cs-btn cs-btn-primary" data-drag-handle="">{(node.attrs.label as string) || "Texte du bouton"}</span>
      <div className="ed-champs ed-duo">
        <label>Texte<input maxLength={60} value={node.attrs.label as string} onChange={(e) => updateAttributes({ label: e.target.value })} /></label>
        <label>Page à ouvrir<input list="ed-pages" placeholder="/cours-des-prix" value={node.attrs.href as string} onChange={(e) => updateAttributes({ href: e.target.value.trim() })} /></label>
      </div>
    </NodeViewWrapper>
  );
}
export const BlocBouton = Node.create({
  name: "bouton", group: "block", atom: true, draggable: true,
  addAttributes: () => ({ label: json("label", ""), href: json("href", "") }),
  parseHTML: () => [{ tag: "div[data-label]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(VueBouton, saisie),
});

function VueVideo({ node, updateAttributes, selected }: NodeViewProps) {
  const id = node.attrs.id as string;
  return (
    <NodeViewWrapper className="ed-video" data-choisi={selected} contentEditable={false}>
      <p><PlayIcon aria-hidden="true" /><b>{id ? "Vidéo prête" : "Vidéo YouTube"}</b></p>
      <label>Adresse de la vidéo<input type="url" placeholder="https://www.youtube.com/watch?v=..." defaultValue={id ? `https://youtu.be/${id}` : ""} onChange={(e) => updateAttributes({ id: idVideo(e.target.value) ?? "" })} /></label>
      <small>{id ? "Elle ne se charge que si le lecteur appuie dessus." : "Colle l'adresse complète d'une vidéo YouTube."}</small>
    </NodeViewWrapper>
  );
}
export const BlocVideo = Node.create({
  name: "video", group: "block", atom: true, draggable: true,
  addAttributes: () => ({ id: json("id", "") }),
  parseHTML: () => [{ tag: "div[data-id]" }],
  renderHTML: ({ HTMLAttributes }) => ["div", HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(VueVideo, saisie),
});
