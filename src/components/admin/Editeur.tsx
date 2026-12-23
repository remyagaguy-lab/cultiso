"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeftIcon, ArrowRightUpIcon, CheckCircleIcon, CloseCircleIcon, DangerTriangleIcon, HistoryIcon } from "@solar-icons/react/linear";
import { Alerte, Badge, Bouton, CaseACocher, ChampTexte, ChampZone } from "@/components/ds/Composants";
import { PAGES_SITE } from "@/contenu/pages";
import { relire } from "@/lib/site/relire";
import { lireBlocs } from "@/lib/site/texte";
import { CATEGORIES_DEPART, lienArticle, versSlug, type ArticlePublic, type Categorie, type EcritureArticle, type LigneArticle, type TypeArticle } from "@/lib/site/types";
import { contenu } from "@/lib/site/base/client";
import { Attente, useAdmin } from "./CadreAdmin";
import { direErreur, ETATS, etatDe, formaterMoment, rafraichirSite } from "./donnees";
import { EditeurBlocs, type PageLiable } from "./editeur/EditeurBlocs";
import { BoitePhotos, useEnvoiPhoto, type MediaChoisi } from "./Mediatheque";

type Fiche = Pick<LigneArticle, "type" | "titre" | "slug" | "resume" | "contenu" | "points_cles" | "categorie" | "image_url" | "image_alt" | "auteur" | "appel_titre" | "appel_label" | "appel_lien" | "seo_titre" | "seo_description" | "a_la_une">;
const CLES = ["type", "titre", "slug", "resume", "contenu", "points_cles", "categorie", "image_url", "image_alt", "auteur", "appel_titre", "appel_label", "appel_lien", "seo_titre", "seo_description", "a_la_une"] as const satisfies readonly (keyof Fiche)[];
const extraire = (a: LigneArticle): Fiche => Object.fromEntries(CLES.map((c) => [c, a[c]])) as Fiche;
const vierge = (auteur: string, type: TypeArticle): Fiche => ({ type, titre: "", slug: "", resume: "", contenu: "", points_cles: [], categorie: "marches", image_url: null, image_alt: "", auteur, appel_titre: "", appel_label: "", appel_lien: "", seo_titre: "", seo_description: "", a_la_une: false });

/** Date de la base vers le champ « date et heure » du navigateur, à l'heure locale. */
const versChamp = (iso: string | null) => {
  if (!iso) return "";
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const LARGEURS = [{ cle: "ordinateur", nom: "Ordinateur", l: 1280 }, { cle: "tablette", nom: "Tablette", l: 768 }, { cle: "telephone", nom: "Téléphone", l: 375 }] as const;
/** Copie de secours sur l'appareil : une coupure de courant ne coûte plus le texte. */
const cleSecours = (id: string) => `cultiso-brouillon-${id}`;

export function Editeur({ id, type = "article" }: { id: string; type?: TypeArticle }) {
  const { nom, estAdmin, annoncer, confirmer } = useAdmin();
  const router = useRouter();
  const nouveau = id === "nouveau";
  const [ligne, setLigne] = useState<LigneArticle | null>(null);
  const [f, setF] = useState<Fiche | null>(nouveau ? vierge(nom, type) : null);
  const [depart, setDepart] = useState(nouveau ? JSON.stringify(vierge(nom, type)) : "");
  const [slugLibre, setSlugLibre] = useState(nouveau);
  const [categories, setCategories] = useState<Categorie[]>(CATEGORIES_DEPART);
  const [quand, setQuand] = useState("");
  const [apercu, setApercu] = useState(false);
  const [cleTexte, setCleTexte] = useState("0");
  const [secours, setSecours] = useState<{ fiche: Fiche; le: number } | null>(null);
  const [reglages, setReglages] = useState(true);
  const [pagesLibres, setPagesLibres] = useState<PageLiable[]>([]);
  const [choisir, setChoisir] = useState<((m: MediaChoisi | null) => void) | null>(null);
  const envoyerPhoto = useEnvoiPhoto();
  const [occupe, setOccupe] = useState<string | null>(null);
  const [erreur, setErreur] = useState("");
  const [versions, setVersions] = useState<{ version: number; titre: string; resume: string; contenu: string; enregistree_le: string }[] | null>(null);
  const historique = useRef<HTMLDialogElement>(null);

  const recevoir = useCallback((a: LigneArticle, envoyee?: Fiche) => {
    const fiche = extraire(a);
    setLigne(a);
    // Pendant l'enregistrement automatique, la personne continue d'écrire : son texte à l'écran l'emporte.
    setF((x) => (envoyee && x && JSON.stringify(x) !== JSON.stringify(envoyee) ? x : fiche)); setDepart(JSON.stringify(fiche)); setQuand(versChamp(a.publie_le)); setSlugLibre(false);
  }, []);
  const charger = useCallback(async () => {
    const [a, c] = await Promise.all([nouveau ? null : contenu("articles").select("*").eq("id", id).maybeSingle(), contenu("categories").select("*").order("ordre")]);
    if (c.data?.length) setCategories(c.data);
    if (!a) return;
    if (a.error) return setErreur(direErreur(a.error));
    if (!a.data) return setErreur("Cet article n'existe plus.");
    setErreur("");
    recevoir(a.data);
    setCleTexte(`${a.data.id}-${a.data.version}`);
    try {
      const garde = JSON.parse(localStorage.getItem(cleSecours(id)) ?? "null") as { fiche: Fiche; le: number } | null;
      if (garde && garde.le > Date.parse(a.data.modifie_le) && JSON.stringify(garde.fiche) !== JSON.stringify(extraire(a.data))) setSecours(garde);
    } catch { /* stockage indisponible : l'éditeur marche sans copie de secours */ }
  }, [id, nouveau, recevoir]);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);

  const change = !!f && JSON.stringify(f) !== depart;
  useEffect(() => {
    if (!change) return;
    const retenir = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", retenir);
    return () => window.removeEventListener("beforeunload", retenir);
  }, [change]);

  useEffect(() => {
    if (nouveau) void Promise.resolve().then(() => { try { const g = JSON.parse(localStorage.getItem(cleSecours(id)) ?? "null") as { fiche: Fiche; le: number } | null; if (g?.fiche.titre || g?.fiche.contenu) setSecours(g); } catch { /* idem */ } });
    void Promise.all([contenu("articles").select("slug,titre,type").eq("statut", "publie").order("titre"), contenu("medias").select("url,nom").eq("type", "document").order("nom")]).then(([a, d]) =>
      setPagesLibres([...(a.data ?? []).map((x) => ({ href: lienArticle(x.slug, x.type), nom: x.titre })), ...(d.data ?? []).map((x) => ({ href: x.url, nom: `${x.nom} (PDF)` }))]));
  }, [id, nouveau]);
  useEffect(() => {
    if (!f) return;
    const t = setTimeout(() => { try { if (change) localStorage.setItem(cleSecours(id), JSON.stringify({ fiche: f, le: Date.now() })); else if (!secours) localStorage.removeItem(cleSecours(id)); } catch { /* idem */ } }, 800);
    return () => clearTimeout(t);
  }, [f, change, id, secours]);

  const pages = useMemo<PageLiable[]>(() => [...PAGES_SITE.map((p) => ({ href: p.chemin, nom: p.nom })), { href: "/cours-des-prix", nom: "Cours des prix" }, { href: "/register", nom: "Créer un compte" }, ...pagesLibres], [pagesLibres]);
  const choisirPhoto = useCallback(() => new Promise<MediaChoisi | null>((ok) => setChoisir(() => ok)), []);
  const rendrePhoto = (m: MediaChoisi | null) => { choisir?.(m); setChoisir(null); };
  const surTexte = useCallback((contenu: string) => setF((x) => (x ? { ...x, contenu } : x)), []);
  const conseils = useMemo(() => (f ? relire(f.titre, f.resume, f.contenu) : []), [f]);

  const poser = <K extends keyof Fiche>(cle: K, v: Fiche[K]) => setF((x) => (x ? { ...x, [cle]: v, ...(cle === "titre" && slugLibre ? { slug: versSlug(String(v)) } : {}) } : x));

  const controles = useMemo(() => {
    if (!f) return [];
    const blocs = lireBlocs(f.contenu);
    return [
      { ok: f.titre.trim().length >= 3 && !!f.slug, requis: true, texte: "Un titre et une adresse" },
      { ok: f.resume.trim().length >= 40, requis: true, texte: "Un résumé d'au moins 40 caractères" },
      { ok: f.contenu.trim().length >= 200, requis: true, texte: "Un texte d'au moins 200 caractères" },
      { ok: !!f.image_url && !!f.image_alt.trim(), requis: false, texte: "Une image, décrite pour ceux qui ne la voient pas" },
      { ok: blocs.some((b) => b.t === "titre"), requis: false, texte: "Des titres de partie pour s'y retrouver" },
      { ok: f.points_cles.length > 0, requis: false, texte: "Les points à retenir" },
    ];
  }, [f]);
  const [autoArrete, setAutoArrete] = useState(false);
  const pret = controles.every((c) => c.ok || !c.requis);

  const enregistrer = useCallback(async (action: "garder" | "publier" | "programmer" | "retirer" | "archiver", seul = false) => {
    if (!f || occupe) return;
    if (f.titre.trim().length < 3) return annoncer("Donne d'abord un titre à ce texte.", "error");
    const slug = f.slug || versSlug(f.titre);
    if (slug !== versSlug(slug)) return annoncer("L'adresse ne contient que des lettres sans accent, des chiffres et des tirets.", "error");
    const suite: EcritureArticle = { ...f, slug, titre: f.titre.trim(), points_cles: f.points_cles.map((p) => p.trim()).filter(Boolean) };
    if (action === "publier") { suite.statut = "publie"; suite.publie_le = ligne?.publie_le && Date.parse(ligne.publie_le) <= Date.now() ? ligne.publie_le : new Date().toISOString(); }
    if (action === "programmer") {
      const date = quand ? new Date(quand) : null;
      if (!date || Number.isNaN(date.getTime()) || date.getTime() <= Date.now()) return annoncer("Choisis une date et une heure à venir.", "error");
      suite.statut = "publie"; suite.publie_le = date.toISOString();
    }
    if (action === "retirer") suite.statut = "brouillon";
    if (action === "archiver") suite.statut = "archive";
    setOccupe(action);
    const r = ligne
      ? await contenu("articles").update({ ...suite, version: ligne.version }).eq("id", ligne.id).select("*").single()
      : await contenu("articles").insert({ ...suite, slug, titre: suite.titre ?? f.titre, categorie: f.categorie }).select("*").single();
    setOccupe(null);
    if (r.error) { if (seul) setAutoArrete(true); return annoncer(direErreur(r.error), "error"); }
    recevoir(r.data, f);
    if (seul) return;
    if (r.data.statut === "publie" || ligne?.statut === "publie") void rafraichirSite();
    annoncer({ garder: r.data.statut === "publie" ? "Enregistré. Le site est mis à jour." : "Brouillon enregistré.", publier: "Le texte est en ligne.", programmer: r.data.publie_le ? `Programmé pour le ${formaterMoment(r.data.publie_le)}.` : "Programmé.", retirer: "Le texte n'est plus en ligne. Il reste en brouillon.", archiver: "Texte archivé." }[action]);
    // Le texte a maintenant sa place en base : la copie de secours du « nouveau texte » n'a plus lieu d'être.
    if (!ligne) { try { localStorage.removeItem(cleSecours("nouveau")); } catch { /* idem */ } }
    if (!ligne) router.replace(`/admin/articles/${r.data.id}`);
  }, [f, ligne, occupe, quand, annoncer, recevoir, router]);

  // Un brouillon s'enregistre tout seul après quatre secondes de calme. Un texte en ligne, jamais : tu choisis quand il change.
  useEffect(() => {
    if (!change || !ligne || ligne.statut !== "brouillon" || autoArrete || secours) return;
    const t = setTimeout(() => void enregistrer("garder", true), 4000);
    return () => clearTimeout(t);
  }, [change, ligne, enregistrer, autoArrete, secours]);
  useEffect(() => {
    const touche = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") { e.preventDefault(); void enregistrer("garder"); } };
    window.addEventListener("keydown", touche);
    return () => window.removeEventListener("keydown", touche);
  }, [enregistrer]);

  async function ouvrirHistorique() {
    if (!ligne) return;
    setVersions(null);
    historique.current?.showModal();
    const { data, error } = await contenu("articles_versions").select("version,titre,resume,contenu,enregistree_le").eq("article_id", ligne.id).order("version", { ascending: false });
    if (error) { historique.current?.close(); return annoncer(direErreur(error), "error"); }
    setVersions(data);
  }
  async function supprimer() {
    if (!ligne || !(await confirmer({ titre: "Supprimer ce brouillon ?", texte: `« ${ligne.titre} » sera effacé pour de bon. Cette action ne se rattrape pas.`, bouton: "Supprimer", danger: true }))) return;
    const { error, count } = await contenu("articles").delete().eq("id", ligne.id);
    if (error || !count) return annoncer(error ? direErreur(error) : "Ce texte n'a pas pu être supprimé.", "error");
    annoncer("Brouillon supprimé.");
    router.replace("/admin/articles");
  }
  const enLigne = !!ligne && etatDe(ligne) === "publie";
  async function retirer(action: "retirer" | "archiver") {
    if (await confirmer({ titre: action === "retirer" ? "Retirer ce texte du site ?" : "Archiver ce texte ?", texte: action === "retirer" ? "Le public ne le verra plus. Tu pourras le remettre en ligne quand tu veux." : "Il quitte le site et la liste courante. Tu le retrouves avec le filtre « Archivés ».", bouton: action === "retirer" ? "Retirer" : "Archiver" })) void enregistrer(action);
  }
  async function programmer() {
    if (!enLigne || (await confirmer({ titre: "Retirer ce texte jusqu'à la date choisie ?", texte: "Il est en ligne. Le public ne le verra plus avant le moment programmé.", bouton: "Programmer" }))) void enregistrer("programmer");
  }
  async function quitter() {
    if (!change || (await confirmer({ titre: "Quitter sans enregistrer ?", texte: "Tes derniers changements seront perdus.", bouton: "Quitter", danger: true }))) router.push("/admin/articles");
  }

  if (erreur) return <Alerte variant="error" title="Le texte ne s'ouvre pas" action={<Link href="/admin/articles" className="cs-btn cs-btn-outline cs-btn-sm">Retour à la liste</Link>}>{erreur}</Alerte>;
  if (!f) return <Attente />;
  const etat = ETATS[ligne ? etatDe(ligne) : "brouillon"];
  const adresse = `cultiso.com${lienArticle(f.slug || "...", f.type)}`;

  return (
    <div className="ad-editeur">
      <header className="ad-ed-barre">
        <button type="button" className="ad-retour" onClick={quitter}><ArrowLeftIcon aria-hidden="true" />Articles</button>
        <Badge tone={etat.ton}>{etat.label}</Badge>
        <span className="ad-ed-etat" role="status">{change ? "Changements non enregistrés" : ligne ? `Enregistré le ${formaterMoment(ligne.modifie_le)}` : "Nouveau texte"}</span>
        <div className="ad-rang">
          {enLigne ? <Link href={lienArticle(ligne.slug, ligne.type)} target="_blank" className="cs-btn cs-btn-text">Voir<ArrowRightUpIcon aria-hidden="true" className="sp-ic-s" /></Link> : null}
          <Bouton variant="text" onClick={() => setApercu(true)}>Aperçu</Bouton>
          <Bouton variant="text" onClick={() => setReglages(!reglages)} aria-expanded={reglages}>{reglages ? "Masquer les réglages" : "Réglages"}</Bouton>
          <Bouton variant="outline" onClick={() => enregistrer("garder")} loading={occupe === "garder"} disabled={!change}>Enregistrer</Bouton>
          {enLigne ? null : <Bouton onClick={() => enregistrer("publier")} loading={occupe === "publier"} disabled={!pret}>Publier maintenant</Bouton>}
        </div>
      </header>

      {secours ? (
        <Alerte variant="warning" title="Un texte plus récent est resté sur cet appareil" action={<div className="ad-rang"><Bouton size="sm" onClick={() => { setF(secours.fiche); setCleTexte(`secours-${secours.le}`); setSecours(null); }}>Le reprendre</Bouton><Bouton size="sm" variant="text" onClick={() => { try { localStorage.removeItem(cleSecours(id)); } catch { /* rien à effacer */ } setSecours(null); }}>L&apos;oublier</Bouton></div>}>Il date du {formaterMoment(new Date(secours.le).toISOString())} et n&apos;avait pas été enregistré.</Alerte>
      ) : null}
      <div className="ad-ed-corps" data-large={!reglages}>
        <div className="ad-ed-texte">
          <label className="ad-ed-titre"><span className="sr-only">Titre</span><textarea rows={1} value={f.titre} maxLength={160} placeholder="Titre du texte" onChange={(e) => poser("titre", e.target.value.replace(/\n/g, " "))} /></label>
          <ChampZone id="resume" label="Résumé" help={`${f.resume.length} sur 400. Il paraît sous le titre, dans les listes et dans les partages.`} rows={2} maxLength={400} value={f.resume} onChange={(e) => poser("resume", e.target.value)} />
          <EditeurBlocs valeur={f.contenu} cle={cleTexte} surChange={surTexte} choisirPhoto={choisirPhoto} envoyerPhoto={envoyerPhoto} pages={pages} />
        </div>

        {reglages ? <aside className="ad-ed-cote" aria-label="Réglages du texte">
          <section>
            <h2>Parution</h2>
            <ul className="ad-controles">{controles.map((c) => <li key={c.texte} data-ok={c.ok}>{c.ok ? <CheckCircleIcon aria-label="Fait" /> : <CloseCircleIcon aria-label="Manque" />}<span>{c.texte}{c.requis ? "" : <small> (conseillé)</small>}</span></li>)}</ul>
            <ChampTexte id="quand" type="datetime-local" label="Date de parution" help="Une date à venir programme le texte : il paraît tout seul." value={quand} onChange={(e) => setQuand(e.target.value)} />
            <div className="ad-rang">
              <Bouton size="sm" variant="tonal" onClick={programmer} loading={occupe === "programmer"} disabled={!pret || !quand}>Programmer</Bouton>
              {enLigne ? <Bouton size="sm" variant="outline" onClick={() => retirer("retirer")}>Retirer du site</Bouton> : null}
              {ligne && ligne.statut !== "archive" ? <Bouton size="sm" variant="text" onClick={() => retirer("archiver")}>Archiver</Bouton> : null}
              {ligne && ligne.statut === "archive" ? <Bouton size="sm" variant="outline" onClick={() => enregistrer("retirer")}>Reprendre en brouillon</Bouton> : null}
            </div>
            <CaseACocher id="une" label="Mettre à la une du blog" help="Le texte précédent à la une laisse sa place." checked={f.a_la_une} onChange={(e) => poser("a_la_une", e.target.checked)} />
          </section>
          <section>
            <h2>Relecture</h2>
            {conseils.length ? <ul className="ad-conseils">{conseils.map((c) => <li key={c.cle}><DangerTriangleIcon aria-hidden="true" /><span>{c.texte}{c.extrait ? <small>« {c.extrait} »</small> : null}</span></li>)}</ul> : <p className="ad-aide">{f.contenu.trim() ? "Rien à signaler : le texte est simple et clair." : "Les conseils paraissent ici pendant que tu écris."}</p>}
          </section>
          <section>
            <h2>Classement</h2>
            <label className="ad-liste">Type<select value={f.type} onChange={(e) => poser("type", e.target.value)}><option value="article">Article</option><option value="guide">Guide pas à pas</option><option value="page">Page libre du site</option></select></label>
            {f.type === "page" ? <p className="ad-aide">Une page libre ne paraît pas dans le blog. Donne son adresse dans un bouton, une annonce ou un message.</p> : null}
            {f.type === "page" ? null : <label className="ad-liste">Catégorie<select value={f.categorie} onChange={(e) => poser("categorie", e.target.value)}>{categories.map((c) => <option key={c.cle} value={c.cle}>{c.nom}</option>)}</select></label>}
            <ChampTexte id="auteur" label="Signature" maxLength={80} value={f.auteur} onChange={(e) => poser("auteur", e.target.value)} />
            <ChampTexte id="slug" label="Adresse" help={`${adresse}. ${ligne?.publie_le ? "L'ancienne adresse continuera de fonctionner." : ""}`} maxLength={110} value={f.slug} onChange={(e) => { setSlugLibre(false); poser("slug", e.target.value.toLowerCase().replace(/\s+/g, "-")); }} />
          </section>
          <section>
            <h2>Image</h2>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {f.image_url ? <img className="ad-couverture" src={f.image_url} alt={f.image_alt} /> : null}
            <div className="ad-rang"><Bouton size="sm" variant="outline" onClick={async () => { const m = await choisirPhoto(); if (m) setF((x) => (x ? { ...x, image_url: m.url, image_alt: m.alt || x.image_alt } : x)); }}>{f.image_url ? "Changer l'image" : "Choisir une image"}</Bouton>{f.image_url ? <Bouton size="sm" variant="text" onClick={() => poser("image_url", null)}>Retirer</Bouton> : null}</div>
            <ChampTexte id="alt" label="Description de l'image" help="Lue à voix haute aux personnes malvoyantes." maxLength={200} value={f.image_alt} onChange={(e) => poser("image_alt", e.target.value)} />
          </section>
          <section>
            <h2>À retenir</h2>
            <ChampZone id="points" label="Un point par ligne, six au plus" rows={4} value={f.points_cles.join("\n")} onChange={(e) => poser("points_cles", e.target.value.split("\n").slice(0, 6))} />
          </section>
          <section>
            <h2>Bouton de fin</h2>
            <p className="ad-aide">Laisse vide pour afficher « Commencer gratuitement ».</p>
            <ChampTexte id="appel_titre" label="Phrase" maxLength={120} value={f.appel_titre} onChange={(e) => poser("appel_titre", e.target.value)} />
            <ChampTexte id="appel_label" label="Texte du bouton" maxLength={40} value={f.appel_label} onChange={(e) => poser("appel_label", e.target.value)} />
            <ChampTexte id="appel_lien" label="Page à ouvrir" placeholder="/cours-des-prix" value={f.appel_lien} onChange={(e) => poser("appel_lien", e.target.value.trim())} />
          </section>
          <section>
            <h2>Google et partages</h2>
            <ChampTexte id="seo_titre" label="Titre pour Google" help={`${(f.seo_titre || f.titre).length} caractères, 60 environ s'affichent.`} maxLength={70} placeholder={f.titre} value={f.seo_titre} onChange={(e) => poser("seo_titre", e.target.value)} />
            <ChampZone id="seo_description" label="Description pour Google" help={`${(f.seo_description || f.resume).length} caractères, 155 environ s'affichent.`} rows={3} maxLength={170} placeholder={f.resume} value={f.seo_description} onChange={(e) => poser("seo_description", e.target.value)} />
          </section>
          <section aria-label="Aperçu dans Google et sur WhatsApp">
            <div className="ad-google"><small>{adresse}</small><b>{(f.seo_titre || f.titre || "Titre du texte").slice(0, 60)} | Cultiso</b><p>{(f.seo_description || f.resume || "Le résumé paraîtra ici.").slice(0, 155)}</p></div>
            <div className="ad-partage">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {f.image_url ? <img src={f.image_url} alt="" /> : null}
              <div><b>{f.seo_titre || f.titre || "Titre du texte"}</b><p>{f.seo_description || f.resume}</p><small>cultiso.com</small></div>
            </div>
          </section>
          {ligne ? <div className="ad-rang"><Bouton size="sm" variant="text" onClick={ouvrirHistorique}><span className="ad-rang"><HistoryIcon className="sp-ic-s" aria-hidden="true" />Versions précédentes</span></Bouton>{estAdmin && !ligne.publie_le ? <Bouton size="sm" variant="text" onClick={supprimer}>Supprimer</Bouton> : null}</div> : null}
        </aside> : null}
      </div>

      {choisir ? <BoitePhotos choisir={(m) => rendrePhoto(m)} fermer={() => rendrePhoto(null)} /> : null}
      {apercu ? <BoiteApercu article={{ ...f, anciens_slugs: [], publie_le: ligne?.publie_le ?? new Date().toISOString(), modifie_le: ligne?.publie_le ?? new Date().toISOString(), type: f.type as TypeArticle }} categorie={categories.find((c) => c.cle === f.categorie)} fermer={() => setApercu(false)} /> : null}

      <dialog ref={historique} className="ad-boite" aria-labelledby="ad-versions">
        <h2 id="ad-versions">Versions précédentes</h2>
        {versions === null ? <Attente lignes={2} /> : versions.length ? (
          <ul className="ad-lignes">{versions.map((v) => <li key={v.version}><span><b>{v.titre}</b><small>Remplacée le {formaterMoment(v.enregistree_le)}, {v.contenu.split(/\s+/).filter(Boolean).length} mots</small></span><Bouton size="sm" variant="outline" onClick={() => { setF({ ...f, titre: v.titre, resume: v.resume, contenu: v.contenu }); setCleTexte(`version-${v.version}`); historique.current?.close(); annoncer("Version remise dans l'éditeur. Enregistre pour la garder."); }}>Reprendre</Bouton></li>)}</ul>
        ) : <p>Aucune version précédente pour l&apos;instant. Les vingt dernières seront gardées ici.</p>}
        <div className="ad-rang ad-fin"><Bouton variant="outline" onClick={() => historique.current?.close()}>Fermer</Bouton></div>
      </dialog>
    </div>
  );
}

/** La vraie page du site dans un cadre, à la largeur choisie. Le texte y est envoyé sans être enregistré. */
function BoiteApercu({ article, categorie, fermer }: { article: ArticlePublic; categorie?: Categorie; fermer: () => void }) {
  const boite = useRef<HTMLDialogElement>(null);
  const cadre = useRef<HTMLIFrameElement>(null);
  const [largeur, setLargeur] = useState<(typeof LARGEURS)[number]>(LARGEURS[0]);
  useEffect(() => { boite.current?.showModal(); }, []);
  useEffect(() => {
    const envoyer = (e: MessageEvent<{ sorte?: string } | undefined>) => {
      if (e.origin !== window.location.origin || e.source !== cadre.current?.contentWindow || e.data?.sorte !== "cultiso-apercu-pret") return;
      cadre.current?.contentWindow?.postMessage({ sorte: "cultiso-apercu", article, categorie }, window.location.origin);
    };
    window.addEventListener("message", envoyer);
    return () => window.removeEventListener("message", envoyer);
  }, [article, categorie]);
  return (
    <dialog ref={boite} className="ad-boite ad-boite-apercu" aria-label="Aperçu du texte" onClose={fermer}>
      <div className="ad-rang"><div className="ad-choix" role="group" aria-label="Largeur d'écran">{LARGEURS.map((l) => <button key={l.cle} type="button" aria-pressed={l.cle === largeur.cle} onClick={() => setLargeur(l)}>{l.nom}</button>)}</div><Bouton variant="outline" onClick={() => boite.current?.close()}>Fermer</Bouton></div>
      <div className="ad-apercu-scene"><iframe ref={cadre} src="/apercu" title="Aperçu" style={{ width: largeur.l }} /></div>
    </dialog>
  );
}
