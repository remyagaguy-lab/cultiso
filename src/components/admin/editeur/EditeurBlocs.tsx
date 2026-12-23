"use client";

import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ToucheReact, type ReactNode } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { BubbleMenu } from "@tiptap/react/menus";
import StarterKit from "@tiptap/starter-kit";
import Highlight from "@tiptap/extension-highlight";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { CharacterCount, Placeholder } from "@tiptap/extensions";
import { NodeSelection, TextSelection } from "@tiptap/pm/state";
import {
  AddCircleIcon, AltArrowDownIcon, AltArrowUpIcon, BookmarkIcon, ChartIcon, ClipboardTextIcon, CopyIcon, DangerTriangleIcon, GalleryIcon, GalleryWideIcon, HamburgerMenuIcon, LinkIcon, ListIcon, ListOrderedIcon,
  MinusCircleIcon, PlayIcon, QuestionCircleIcon, SquareArrowRightUpIcon, TextBoldIcon, TextHeadingIcon, TextItalicIcon, TrashBinMinimalisticIcon, UndoLeftIcon, UndoRightIcon, WidgetIcon,
} from "@solar-icons/react/linear";
import { versDocument, versTexte } from "@/lib/site/document";
import { plier } from "@/lib/site/recherche";
import { lienSur } from "@/lib/site/texte";
import type { MediaChoisi } from "../Mediatheque";
import { BlocBouton, BlocDeplier, BlocEncadre, BlocGalerie, BlocGraphique, BlocPhoto, BlocVideo, ChoisirPhoto } from "./blocs";

export interface PageLiable { href: string; nom: string }
type Icone = typeof TextBoldIcon;
interface Ajout { cle: string; nom: string; aide: string; mots: string; Icone: Icone; faire: (e: Editor) => void }

const vide = { type: "paragraph" };
/** Tout ce qu'on peut ajouter, dans l'ordre d'usage. Le menu « / » et le bouton « Ajouter » lisent la même liste. */
function ajouts(photo: (e: Editor) => void): Ajout[] {
  const bloc = (type: string, attrs?: Record<string, unknown>, content?: object[]) => (e: Editor) => { e.chain().focus().insertContent({ type, ...(attrs ? { attrs } : {}), ...(content ? { content } : {}) }).run(); };
  return [
    { cle: "titre", nom: "Titre de partie", aide: "Découpe le texte, paraît au sommaire", mots: "titre h2 partie", Icone: TextHeadingIcon, faire: (e) => e.chain().focus().setHeading({ level: 2 }).run() },
    { cle: "sous-titre", nom: "Sous-titre", aide: "Un détail dans une partie", mots: "sous titre h3", Icone: TextHeadingIcon, faire: (e) => e.chain().focus().setHeading({ level: 3 }).run() },
    { cle: "photo", nom: "Photo", aide: "Depuis la médiathèque ou ton appareil", mots: "photo image", Icone: GalleryIcon, faire: photo },
    { cle: "galerie", nom: "Galerie", aide: "Plusieurs photos côte à côte", mots: "galerie photos images", Icone: GalleryWideIcon, faire: bloc("galerie") },
    { cle: "liste", nom: "Liste à puces", aide: "Des points sans ordre", mots: "liste puces points", Icone: ListIcon, faire: (e) => e.chain().focus().toggleBulletList().run() },
    { cle: "numeros", nom: "Étapes numérotées", aide: "Une chose après l'autre", mots: "liste numero etapes", Icone: ListOrderedIcon, faire: (e) => e.chain().focus().toggleOrderedList().run() },
    { cle: "tableau", nom: "Tableau", aide: "Trois colonnes pour commencer", mots: "tableau colonnes lignes", Icone: WidgetIcon, faire: (e) => e.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run() },
    { cle: "graphique", nom: "Graphique", aide: "Compare des quantités en barres", mots: "graphique barres chiffres", Icone: ChartIcon, faire: bloc("graphique") },
    { cle: "retenir", nom: "Encadré « À retenir »", aide: "L'idée à garder", mots: "encadre retenir important", Icone: BookmarkIcon, faire: bloc("encadre", { sorte: "retenir" }, [vide]) },
    { cle: "exemple", nom: "Encadré « Exemple »", aide: "Un cas concret", mots: "encadre exemple cas", Icone: ClipboardTextIcon, faire: bloc("encadre", { sorte: "exemple" }, [vide]) },
    { cle: "attention", nom: "Encadré « Attention »", aide: "Le piège à éviter", mots: "encadre attention danger piege", Icone: DangerTriangleIcon, faire: bloc("encadre", { sorte: "attention" }, [vide]) },
    { cle: "deplier", nom: "Question à déplier", aide: "La réponse s'ouvre au toucher", mots: "question deplier faq accordeon", Icone: QuestionCircleIcon, faire: bloc("deplier", { titre: "" }, [vide]) },
    { cle: "bouton", nom: "Bouton", aide: "Mène à une page du site", mots: "bouton lien appel", Icone: SquareArrowRightUpIcon, faire: bloc("bouton") },
    { cle: "citation", nom: "Citation", aide: "Les mots de quelqu'un", mots: "citation parole", Icone: ClipboardTextIcon, faire: (e) => e.chain().focus().toggleBlockquote().run() },
    { cle: "video", nom: "Vidéo YouTube", aide: "Se charge seulement au toucher", mots: "video youtube film", Icone: PlayIcon, faire: bloc("video") },
    { cle: "trait", nom: "Séparation", aide: "Un trait entre deux sujets", mots: "trait separation ligne", Icone: MinusCircleIcon, faire: (e) => e.chain().focus().setHorizontalRule().run() },
  ];
}

const NOMS: Record<string, string> = { paragraph: "Paragraphe", heading: "Titre", bulletList: "Liste", orderedList: "Étapes", blockquote: "Citation", table: "Tableau", photo: "Photo", galerie: "Galerie", graphique: "Graphique", encadre: "Encadré", deplier: "Question", bouton: "Bouton", video: "Vidéo", horizontalRule: "Séparation" };

/** Le bloc de premier niveau où se trouve le curseur. */
function blocCourant(e: Editor): { pos: number; index: number; taille: number; type: string } | null {
  const { $from } = e.state.selection;
  const index = $from.index(0);
  if (index >= e.state.doc.childCount) return null;
  const noeud = e.state.doc.child(index);
  return { pos: $from.depth ? $from.before(1) : $from.pos, index, taille: noeud.nodeSize, type: noeud.type.name };
}
function deplacer(e: Editor, pas: -1 | 1): boolean {
  const b = blocCourant(e);
  const { doc } = e.state;
  if (!b || b.index + pas < 0 || b.index + pas >= doc.childCount) return false;
  const noeud = doc.child(b.index);
  const voisin = doc.child(b.index + pas);
  const cible = pas < 0 ? b.pos - voisin.nodeSize : b.pos + voisin.nodeSize;
  const ecart = e.state.selection.from - b.pos;
  const tr = e.state.tr.delete(b.pos, b.pos + b.taille).insert(cible, noeud);
  tr.setSelection(noeud.isAtom ? NodeSelection.create(tr.doc, cible) : TextSelection.near(tr.doc.resolve(cible + ecart)));
  e.view.dispatch(tr.scrollIntoView());
  e.view.focus();
  return true;
}
function dupliquer(e: Editor) { const b = blocCourant(e); if (b) e.view.dispatch(e.state.tr.insert(b.pos + b.taille, e.state.doc.child(b.index).copy(e.state.doc.child(b.index).content)).scrollIntoView()); }
function retirer(e: Editor) { const b = blocCourant(e); if (b) { e.view.dispatch(e.state.tr.delete(b.pos, b.pos + b.taille)); e.view.focus(); } }

/** ProseMirror attend cette marque pour déplacer le bloc au lieu de le copier. */
function annoncerGlisser(e: Editor) { e.view.dragging = { slice: e.state.selection.content(), move: true }; }

/** Ce que la barre d'outils montre. */
const lireEtat = (editor: Editor) => ({
    gras: editor.isActive("bold"), italique: editor.isActive("italic"), marque: editor.isActive("highlight"), lien: editor.isActive("link"), puces: editor.isActive("bulletList"), numeros: editor.isActive("orderedList"), tableau: editor.isActive("table"),
    style: editor.isActive("heading", { level: 2 }) ? "2" : editor.isActive("heading", { level: 3 }) ? "3" : "0", annuler: editor.can().undo(), refaire: editor.can().redo(),
    bloc: blocCourant(editor), nb: editor.state.doc.childCount, mots: editor.storage.characterCount.words(),
});

export function EditeurBlocs({ valeur, cle, surChange, choisirPhoto, envoyerPhoto, pages }: {
  valeur: string; /** Change quand le texte vient d'ailleurs (chargement, ancienne version). */ cle: string; surChange: (texte: string) => void;
  choisirPhoto: () => Promise<MediaChoisi | null>; envoyerPhoto: (f: File) => Promise<MediaChoisi | null>; pages: PageLiable[];
}) {
  const [barreOblique, setBarreOblique] = useState<{ mot: string; de: number; x: number; y: number } | null>(null);
  const [choix, setChoix] = useState(0);
  const [menu, setMenu] = useState(false);
  const [lien, setLien] = useState<string | null>(null);
  const [poignee, setPoignee] = useState<{ y: number; pos: number } | null>(null);
  const cadre = useRef<HTMLDivElement>(null);
  const editeur = useRef<Editor | null>(null);
  const dernier = useRef(valeur);
  const suivre = useRef(surChange);
  useEffect(() => { suivre.current = surChange; }, [surChange]);

  const poserPhoto = useCallback(async (e: Editor) => { const m = await choisirPhoto(); if (m) e.chain().focus().insertContent({ type: "photo", attrs: { src: m.url, alt: m.alt, legende: "" } }).run(); }, [choisirPhoto]);
  const liste = useMemo(() => ajouts((e) => void poserPhoto(e)), [poserPhoto]);
  const trouves = useMemo(() => { const m = plier(barreOblique?.mot ?? ""); return m ? liste.filter((a) => plier(`${a.nom} ${a.mots}`).includes(m)) : liste; }, [barreOblique?.mot, liste]);
  // Le gestionnaire de touches de l'éditeur est créé une fois : il lit l'état courant par cette référence.
  const etatMenu = useRef({ ouvert: false, trouves, choix, prendre: (_a: Ajout) => {} });

  const envoyer = useCallback(async (fichiers: File[], pos?: number) => {
    for (const f of fichiers) {
      const m = await envoyerPhoto(f);
      const e = editeur.current;
      if (!m || !e) continue;
      const noeud = { type: "photo", attrs: { src: m.url, alt: m.alt, legende: "" } };
      if (pos === undefined) e.chain().focus().insertContent(noeud).run(); else e.chain().focus().insertContentAt(pos, noeud).run();
    }
  }, [envoyerPhoto]);

  const e = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ heading: { levels: [2, 3] }, codeBlock: false, code: false, strike: false, underline: false, link: { openOnClick: false, autolink: true, defaultProtocol: "https", isAllowedUri: (u) => !!lienSur(u) }, dropcursor: { width: 3, color: "var(--primary)" } }),
      Highlight, Table.configure({ resizable: false }), TableRow, TableHeader, TableCell, CharacterCount,
      Placeholder.configure({ includeChildren: true, placeholder: ({ node, pos }) => (node.type.name === "heading" ? "Titre de la partie" : pos === 0 ? "Écris ici, ou tape / pour ajouter une photo, un tableau, un encadré..." : "Écris, ou tape / pour ajouter") }),
      BlocEncadre, BlocDeplier, BlocGraphique, BlocPhoto, BlocGalerie, BlocBouton, BlocVideo,
    ],
    content: versDocument(valeur),
    editorProps: {
      attributes: { class: "sp-art-texte ed-zone", role: "textbox", "aria-multiline": "true", "aria-label": "Texte", lang: "fr", spellcheck: "true" },
      // Word, Google Docs et les pages Web : on garde le sens (titres, listes, gras), jamais l'habillage.
      transformPastedHTML: (h) => h.replace(/<(\/?)h1\b/gi, "<$1h2").replace(/<(\/?)h[4-6]\b/gi, "<$1h3"),
      handlePaste: (_v, ev) => { const f = [...(ev.clipboardData?.files ?? [])].filter((x) => x.type.startsWith("image/")); if (!f.length || ev.clipboardData?.getData("text/html")) return false; void envoyer(f); return true; },
      handleDrop: (v, ev, _s, interne) => { const f = [...(ev.dataTransfer?.files ?? [])].filter((x) => x.type.startsWith("image/")); if (interne || !f.length) return false; ev.preventDefault(); void envoyer(f, v.posAtCoords({ left: ev.clientX, top: ev.clientY })?.pos); return true; },
      handleKeyDown: (_v, ev) => {
        const m = etatMenu.current;
        if (m.ouvert) {
          if (ev.key === "ArrowDown" || ev.key === "ArrowUp") { setChoix((c) => (c + (ev.key === "ArrowDown" ? 1 : m.trouves.length - 1)) % Math.max(1, m.trouves.length)); return true; }
          if (ev.key === "Enter" && m.trouves[m.choix]) { m.prendre(m.trouves[m.choix]); return true; }
          if (ev.key === "Escape") { setBarreOblique(null); return true; }
        }
        if (ev.altKey && ev.shiftKey && (ev.key === "ArrowUp" || ev.key === "ArrowDown") && editeur.current) return deplacer(editeur.current, ev.key === "ArrowUp" ? -1 : 1);
        if ((ev.ctrlKey || ev.metaKey) && ev.key.toLowerCase() === "k") { ev.preventDefault(); setLien(String(editeur.current?.getAttributes("link").href ?? "")); return true; }
        return false;
      },
    },
    onUpdate: ({ editor }) => { const t = versTexte(editor.getJSON()); dernier.current = t; suivre.current(t); },
    onTransaction: ({ editor }) => {
      const { $from, empty } = editor.state.selection;
      const avant = empty && $from.parent.type.name === "paragraph" ? $from.parent.textBetween(0, $from.parentOffset) : "";
      const m = /^\/([\p{L} ]{0,20})$/u.exec(avant);
      if (!m || !editor.isFocused || !cadre.current) return setBarreOblique(null);
      const c = editor.view.coordsAtPos($from.pos);
      const boite = cadre.current.getBoundingClientRect();
      setBarreOblique((x) => { if (x?.mot !== m[1]) setChoix(0); return { mot: m[1], de: $from.start(), x: Math.max(0, Math.min(c.left - boite.left, boite.width - 320)), y: c.bottom - boite.top + 6 }; });
    },
  });
  useEffect(() => { editeur.current = e; }, [e]);
  const cleVue = useRef(cle);
  useEffect(() => {
    if (!e || cleVue.current === cle) return;
    cleVue.current = cle;
    if (valeur !== dernier.current) { dernier.current = valeur; e.commands.setContent(versDocument(valeur), { emitUpdate: false }); }
  }, [cle, valeur, e]);

  // Avant la première action, la bibliothèque ne donne pas encore d'état : on le lit alors directement.
  const suivi = useEditorState({ editor: e, selector: ({ editor }) => (editor ? lireEtat(editor) : null) });
  const etat = suivi ?? (e ? lireEtat(e) : null);

  const prendre = useCallback((a: Ajout) => {
    if (!e) return;
    if (barreOblique) e.chain().focus().deleteRange({ from: barreOblique.de, to: e.state.selection.from }).run();
    setBarreOblique(null); setMenu(false);
    a.faire(e);
  }, [e, barreOblique]);
  useEffect(() => { etatMenu.current = { ouvert: !!barreOblique && trouves.length > 0, trouves, choix, prendre }; }, [barreOblique, trouves, choix, prendre]);
  useEffect(() => { document.getElementById(`ed-choix-${choix}`)?.scrollIntoView({ block: "nearest" }); }, [choix]);
  useEffect(() => {
    if (!menu) return;
    const dehors = (ev: Event) => { if (ev instanceof KeyboardEvent ? ev.key === "Escape" : !(ev.target instanceof Element && ev.target.closest(".ed-ajouter"))) setMenu(false); };
    document.addEventListener("pointerdown", dehors); document.addEventListener("keydown", dehors);
    return () => { document.removeEventListener("pointerdown", dehors); document.removeEventListener("keydown", dehors); };
  }, [menu]);

  function poserLien(href: string) {
    if (!e) return;
    const propre = href.trim() && !/^(\/|#|https?:)/.test(href.trim()) ? `https://${href.trim()}` : href.trim().replace(/^http:/, "https:");
    if (!propre) e.chain().focus().extendMarkRange("link").unsetLink().run();
    else if (e.state.selection.empty && !e.isActive("link")) e.chain().focus().insertContent({ type: "text", text: pages.find((p) => p.href === propre)?.nom ?? propre, marks: [{ type: "link", attrs: { href: propre } }] }).run();
    else e.chain().focus().extendMarkRange("link").setLink({ href: propre }).run();
    setLien(null);
  }

  /** La poignée suit la souris : elle désigne le bloc de premier niveau survolé. */
  function suivreSouris(ev: React.MouseEvent) {
    if (!e || !cadre.current) return;
    const boite = cadre.current.getBoundingClientRect();
    const enfant = [...e.view.dom.children].find((x) => { const r = x.getBoundingClientRect(); return ev.clientY >= r.top - 4 && ev.clientY <= r.bottom + 4; });
    if (!enfant) return;
    const index = [...e.view.dom.children].filter((x) => !x.classList.contains("ProseMirror-gapcursor")).indexOf(enfant);
    if (index < 0 || index >= e.state.doc.childCount) return;
    let pos = 0;
    for (let i = 0; i < index; i++) pos += e.state.doc.child(i).nodeSize;
    const y = enfant.getBoundingClientRect().top - boite.top;
    setPoignee((p) => (p?.pos === pos && Math.abs(p.y - y) < 1 ? p : { pos, y }));
  }
  function saisir(ev: React.DragEvent) {
    if (!e || !poignee) return;
    e.view.dispatch(e.state.tr.setSelection(NodeSelection.create(e.state.doc, poignee.pos)));
    const dom = e.view.nodeDOM(poignee.pos);
    if (dom instanceof HTMLElement) ev.dataTransfer.setDragImage(dom, 0, 0);
    ev.dataTransfer.effectAllowed = "move";
    ev.dataTransfer.setData("text/plain", " ");
    annoncerGlisser(e);
  }

  if (!e || !etat) return <div className="ed-zone ed-attente" aria-busy="true" />;
  const outil = (nom: string, Icone: Icone, faire: () => void, actif?: boolean, inerte?: boolean) => <button key={nom} type="button" title={nom} aria-label={nom} aria-pressed={actif} disabled={inerte} onMouseDown={(ev) => ev.preventDefault()} onClick={faire}><Icone aria-hidden="true" /></button>;
  const marques = (
    <>
      {outil("Gras (Ctrl + B)", TextBoldIcon, () => e.chain().focus().toggleBold().run(), etat.gras)}
      {outil("Italique (Ctrl + I)", TextItalicIcon, () => e.chain().focus().toggleItalic().run(), etat.italique)}
      <button type="button" title="Surligner" aria-label="Surligner" aria-pressed={etat.marque} onMouseDown={(ev) => ev.preventDefault()} onClick={() => e.chain().focus().toggleHighlight().run()}><mark aria-hidden="true">a</mark></button>
      {outil("Lien (Ctrl + K)", LinkIcon, () => setLien(String(e.getAttributes("link").href ?? "")), etat.lien)}
    </>
  );

  return (
    <ChoisirPhoto.Provider value={choisirPhoto}>
      <div className="ed">
        <div className="ed-barre" role="toolbar" aria-label="Mise en forme">
          <div className="ed-ajouter">
            <button type="button" className="ed-plus" aria-expanded={menu} aria-haspopup="menu" onClick={() => setMenu(!menu)}><AddCircleIcon aria-hidden="true" />Ajouter</button>
            {menu ? <MenuAjouts liste={liste} choix={-1} prendre={prendre} /> : null}
          </div>
          <select aria-label="Style du paragraphe" value={etat.style} onChange={(ev) => { const n = Number(ev.target.value); if (n === 0) e.chain().focus().setParagraph().run(); else e.chain().focus().setHeading({ level: n as 2 | 3 }).run(); }}>
            <option value="0">Texte</option><option value="2">Titre de partie</option><option value="3">Sous-titre</option>
          </select>
          {marques}
          {outil("Liste à puces", ListIcon, () => e.chain().focus().toggleBulletList().run(), etat.puces)}
          {outil("Étapes numérotées", ListOrderedIcon, () => e.chain().focus().toggleOrderedList().run(), etat.numeros)}
          <i aria-hidden="true" />
          {outil("Annuler (Ctrl + Z)", UndoLeftIcon, () => e.chain().focus().undo().run(), undefined, !etat.annuler)}
          {outil("Refaire (Ctrl + Y)", UndoRightIcon, () => e.chain().focus().redo().run(), undefined, !etat.refaire)}
          <i aria-hidden="true" />
          <span className="ed-courant">{NOMS[etat.bloc?.type ?? ""] ?? "Bloc"}</span>
          {outil("Monter le bloc (Alt + Maj + flèche haut)", AltArrowUpIcon, () => deplacer(e, -1), undefined, !etat.bloc || etat.bloc.index === 0)}
          {outil("Descendre le bloc (Alt + Maj + flèche bas)", AltArrowDownIcon, () => deplacer(e, 1), undefined, !etat.bloc || etat.bloc.index >= etat.nb - 1)}
          {outil("Dupliquer le bloc", CopyIcon, () => dupliquer(e), undefined, !etat.bloc)}
          {outil("Supprimer le bloc", TrashBinMinimalisticIcon, () => retirer(e), undefined, !etat.bloc)}
        </div>
        {etat.tableau ? (
          <div className="ed-barre ed-barre-tableau" role="toolbar" aria-label="Tableau">
            {([["Ligne au-dessus", () => e.chain().focus().addRowBefore().run()], ["Ligne au-dessous", () => e.chain().focus().addRowAfter().run()], ["Colonne à droite", () => e.chain().focus().addColumnAfter().run()], ["Retirer la ligne", () => e.chain().focus().deleteRow().run()], ["Retirer la colonne", () => e.chain().focus().deleteColumn().run()], ["Retirer le tableau", () => e.chain().focus().deleteTable().run()]] as [string, () => void][]).map(([nom, faire]) => <button key={nom} type="button" className="ed-mot" onMouseDown={(ev) => ev.preventDefault()} onClick={faire}>{nom}</button>)}
          </div>
        ) : null}
        <div ref={cadre} className="ed-cadre" onMouseMove={suivreSouris} onMouseLeave={() => setPoignee(null)}>
          {poignee ? (
            <div className="ed-poignee" style={{ top: poignee.y }}>
              <button type="button" draggable title="Glisser pour déplacer" aria-label="Glisser pour déplacer le bloc" tabIndex={-1} onDragStart={saisir} onClick={() => e.chain().focus().setNodeSelection(poignee.pos).run()}><HamburgerMenuIcon aria-hidden="true" /></button>
            </div>
          ) : null}
          <BubbleMenu editor={e} shouldShow={({ editor, from, to }) => from !== to && !(editor.state.selection instanceof NodeSelection) && editor.isEditable} className="ed-bulle">{marques}</BubbleMenu>
          <EditorContent editor={e} />
          {barreOblique ? <div className="ed-oblique" style={{ left: barreOblique.x, top: barreOblique.y }}>{trouves.length ? <MenuAjouts liste={trouves} choix={choix} prendre={prendre} /> : <p>Rien ne s&apos;appelle « {barreOblique.mot} ». Échap pour fermer.</p>}</div> : null}
        </div>
        <p className="ad-aide">{etat.mots.toLocaleString("fr-FR")} mots. Tape / sur une ligne vide pour ajouter un bloc. Ctrl + S enregistre.</p>
        {lien !== null ? <BoiteLien depart={lien} pages={pages} poser={poserLien} fermer={() => { setLien(null); e.commands.focus(); }} /> : null}
        <datalist id="ed-pages">{pages.map((p) => <option key={p.href} value={p.href}>{p.nom}</option>)}</datalist>
      </div>
    </ChoisirPhoto.Provider>
  );
}

function MenuAjouts({ liste, choix, prendre }: { liste: Ajout[]; choix: number; prendre: (a: Ajout) => void }) {
  return (
    <ul className="ed-menu" role="menu" aria-label="Ajouter un bloc">
      {liste.map((a, i) => (
        <li key={a.cle} role="none"><button id={`ed-choix-${i}`} type="button" role="menuitem" data-choisi={i === choix} onMouseDown={(ev) => ev.preventDefault()} onClick={() => prendre(a)}><a.Icone aria-hidden="true" /><span><b>{a.nom}</b><small>{a.aide}</small></span></button></li>
      ))}
    </ul>
  );
}

function BoiteLien({ depart, pages, poser, fermer }: { depart: string; pages: PageLiable[]; poser: (href: string) => void; fermer: () => void }): ReactNode {
  const boite = useRef<HTMLDialogElement>(null);
  const [href, setHref] = useState(depart);
  useEffect(() => { boite.current?.showModal(); }, []);
  const m = plier(href.trim());
  const trouvees = pages.filter((p) => !m || plier(`${p.nom} ${p.href}`).includes(m)).slice(0, 8);
  const touche = (ev: ToucheReact) => { if (ev.key === "Enter") { ev.preventDefault(); poser(href); } };
  return (
    <dialog ref={boite} className="ad-boite" aria-labelledby="ed-lien" onClose={fermer}>
      <h2 id="ed-lien">Lien</h2>
      <label className="ad-liste">Cherche une page ou colle une adresse<input value={href} placeholder="prix, contact, https://..." onChange={(ev) => setHref(ev.target.value)} onKeyDown={touche} /></label>
      <ul className="ed-pages">{trouvees.map((p) => <li key={p.href}><button type="button" onClick={() => poser(p.href)}><b>{p.nom}</b><small>{p.href}</small></button></li>)}</ul>
      <div className="ad-rang ad-fin">
        {depart ? <button type="button" className="cs-btn cs-btn-text" onClick={() => poser("")}>Retirer le lien</button> : null}
        <button type="button" className="cs-btn cs-btn-outline" onClick={fermer}>Annuler</button>
        <button type="button" className="cs-btn cs-btn-primary" onClick={() => poser(href)}>Poser le lien</button>
      </div>
    </dialog>
  );
}
