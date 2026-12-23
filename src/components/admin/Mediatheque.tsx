"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DocumentTextIcon, GalleryIcon, MagnifierIcon, PenIcon, TrashBinMinimalisticIcon } from "@solar-icons/react/linear";
import { Bouton, ChampTexte } from "@/components/ds/Composants";
import { adressePhoto, PHOTOS, type ClePhoto } from "@/contenu/photos";
import { plier } from "@/lib/site/recherche";
import { PDF_MAX } from "@/lib/site/base/fichier";
import type { LignesSite } from "@/lib/site/base/lignes";
import { contenu } from "@/lib/site/base/client";
import { Attente, TetePage, useAdmin, Vide } from "./CadreAdmin";
import { direErreur, envoyerFichier, pasInstallee, PhotoFloue, PhotoTropPetite, reduireImage } from "./donnees";

export interface MediaChoisi { url: string; alt: string }
type Media = LignesSite["medias"];
const LIVREES = (Object.keys(PHOTOS) as ClePhoto[]).map((cle) => ({ cle, url: adressePhoto(cle, 1200), apercu: adressePhoto(cle, 640), alt: PHOTOS[cle].alt, credit: PHOTOS[cle].credit }));

/** Réduit, envoie et inscrit une photo. Sert à la médiathèque, au collage et au glisser-déposer dans l'éditeur. */
export function useEnvoiPhoto(): (f: File) => Promise<MediaChoisi | null> {
  const { annoncer, confirmer } = useAdmin();
  return useCallback(async (fichier: File) => {
    if (!/^image\/(jpeg|png|webp)$/.test(fichier.type)) { annoncer("Choisis une photo JPEG, PNG ou WebP.", "error"); return null; }
    if (!(await confirmer({ titre: `Envoyer « ${fichier.name} » ?`, texte: "Vérifie : aucun enfant visible, même de loin. Photo nette, claire, qui donne envie. Elle montre bien le sujet, et tu as le droit de l'utiliser.", bouton: "Oui, envoyer" }))) return null;
    try {
      const photo = await reduireImage(fichier);
      const { data, error } = await envoyerFichier(photo.blob, fichier.name, photo);
      if (error) { annoncer(direErreur(error), "error"); return null; }
      annoncer("Photo ajoutée. Décris-la : cette phrase est lue aux personnes malvoyantes.");
      return { url: data.url, alt: "" };
    } catch (e) {
      if (e instanceof PhotoTropPetite) { annoncer(`« ${fichier.name} » est trop petite : il faut au moins 1 200 pixels. Elle serait floue sur le site.`, "error"); return null; }
      if (e instanceof PhotoFloue) { annoncer(`« ${fichier.name} » est floue. Reprends-la avec plus de lumière, ou choisis-en une autre.`, "error"); return null; }
      annoncer("La photo n'a pas pu être envoyée. Vérifie ta connexion et réessaie.", "error");
      return null;
    }
  }, [annoncer, confirmer]);
}

/** Envoie un PDF : rien à réduire, on vérifie seulement son poids. */
function useEnvoiPdf(): (f: File) => Promise<boolean> {
  const { annoncer, confirmer } = useAdmin();
  return useCallback(async (fichier: File) => {
    if (fichier.size > PDF_MAX) { annoncer(`« ${fichier.name} » dépasse 20 Mo. Réduis-le, puis renvoie-le.`, "error"); return false; }
    if (!(await confirmer({ titre: `Envoyer « ${fichier.name} » ?`, texte: "Toute personne qui a l'adresse pourra l'ouvrir. Vérifie que tu as le droit de le partager et qu'il ne contient aucune donnée personnelle.", bouton: "Oui, envoyer" }))) return false;
    const { error } = await envoyerFichier(fichier, fichier.name);
    if (error) { annoncer(direErreur(error), "error"); return false; }
    annoncer("PDF ajouté. Dans l'éditeur, le bouton « Lien » le propose par son nom.");
    return true;
  }, [annoncer, confirmer]);
}

function useMedias() {
  const { annoncer } = useAdmin();
  const [medias, setMedias] = useState<Media[] | null>(null);
  const charger = useCallback(async () => {
    const { data, error } = await contenu("medias").select("*").order("cree_le", { ascending: false }).limit(500);
    if (error && !pasInstallee(error)) annoncer(direErreur(error), "error");
    setMedias(data ?? []);
  }, [annoncer]);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);
  return { medias, charger };
}

function Depot({ surPhoto, surPdf }: { surPhoto: (m: MediaChoisi) => void; surPdf?: () => void }) {
  const envoyer = useEnvoiPhoto();
  const envoyerPdf = useEnvoiPdf();
  const [occupe, setOccupe] = useState(false);
  return (
    <label className="ad-depot"><GalleryIcon aria-hidden="true" /><b>{occupe ? "Envoi en cours" : surPdf ? "Envoyer des photos ou des PDF" : "Envoyer des photos"}</b><span>Photos JPEG, PNG ou WebP, réduites avant l&apos;envoi. Aucun enfant visible, même de loin.{surPdf ? " PDF de 20 Mo au plus." : ""}</span>
      <input type="file" multiple accept={`image/jpeg,image/png,image/webp${surPdf ? ",application/pdf" : ""}`} disabled={occupe} onChange={async (e) => {
        const fichiers = [...(e.target.files ?? [])]; e.target.value = "";
        setOccupe(true);
        for (const f of fichiers) {
          if (surPdf && f.type === "application/pdf") { if (await envoyerPdf(f)) surPdf(); continue; }
          const m = await envoyer(f); if (m) surPhoto(m);
        }
        setOccupe(false);
      }} />
    </label>
  );
}

/** La boîte de choix, ouverte par l'éditeur, les pages et les articles. */
export function BoitePhotos({ choisir, fermer }: { choisir: (m: MediaChoisi) => void; fermer: () => void }) {
  const boite = useRef<HTMLDialogElement>(null);
  const { medias } = useMedias();
  const [mot, setMot] = useState("");
  useEffect(() => { boite.current?.showModal(); }, []);
  const m = plier(mot);
  const siennes = (medias ?? []).filter((x) => x.type === "photo" && plier(`${x.nom} ${x.alt}`).includes(m));
  const livrees = LIVREES.filter((x) => plier(`${x.cle} ${x.alt}`).includes(m));
  return (
    <dialog ref={boite} className="ad-boite ad-boite-large" aria-labelledby="ad-photos" onClose={fermer}>
      <h2 id="ad-photos">Choisir une photo</h2>
      <Depot surPhoto={choisir} />
      <label className="ad-cherche"><MagnifierIcon aria-hidden="true" /><span className="sr-only">Chercher une photo</span><input type="search" placeholder="Chercher : poules, tomate, marché" value={mot} onChange={(e) => setMot(e.target.value)} /></label>
      {siennes.length ? <><h3>Tes photos</h3><ul className="ad-photos">{siennes.map((x) => <li key={x.id}><button type="button" title={x.alt || x.nom} aria-label={x.alt || x.nom} onClick={() => choisir({ url: x.url, alt: x.alt })}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={x.url} alt="" loading="lazy" /></button></li>)}</ul></> : null}
      <h3>Photos du site</h3>
      {livrees.length ? <ul className="ad-photos">{livrees.map((x) => <li key={x.cle}><button type="button" title={x.alt} aria-label={x.alt} onClick={() => choisir({ url: x.url, alt: x.alt })}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={x.apercu} alt="" loading="lazy" /></button></li>)}</ul> : <p className="ad-aide">Aucune photo du site ne correspond à « {mot} ».</p>}
      <div className="ad-rang ad-fin"><Bouton variant="outline" onClick={() => boite.current?.close()}>Fermer</Bouton></div>
    </dialog>
  );
}

/** La page « Médiathèque » : décrire, créditer et retirer les photos envoyées. */
export function Mediatheque() {
  const { annoncer, confirmer } = useAdmin();
  const { medias, charger } = useMedias();
  const [mot, setMot] = useState("");
  const [ouverte, setOuverte] = useState<Media | null>(null);
  const fiche = useRef<HTMLDialogElement>(null);
  useEffect(() => { if (ouverte) fiche.current?.showModal(); else fiche.current?.close(); }, [ouverte]);

  async function garder() {
    if (!ouverte) return;
    const { error } = await contenu("medias").update({ nom: ouverte.nom.trim() || "photo", alt: ouverte.alt.trim(), credit: ouverte.credit.trim() }).eq("id", ouverte.id);
    if (error) return annoncer(direErreur(error), "error");
    setOuverte(null); annoncer("Fiche mise à jour."); void charger();
  }
  async function retirer(x: Media) {
    // Une photo utilisée laisserait un trou sur le site : on cherche d'abord où elle sert.
    const [a, b, p] = await Promise.all([contenu("articles").select("titre").eq("image_url", x.url), contenu("articles").select("titre").contient("contenu", x.chemin), contenu("pages").select("cle").eq("photo_url", x.url)]);
    if (a.error || b.error || p.error) return annoncer("Impossible de vérifier où ce fichier sert. Réessaie.", "error");
    const usages = [...new Set([...a.data, ...b.data].map((y) => `« ${y.titre} »`)), ...p.data.map((y) => `la page ${y.cle}`)];
    setOuverte(null);
    if (usages.length) return annoncer(`Ce fichier sert encore dans ${usages.slice(0, 3).join(", ")}. Remplace-le d'abord.`, "error");
    if (!(await confirmer({ titre: x.type === "photo" ? "Supprimer cette photo ?" : "Supprimer ce PDF ?", texte: `« ${x.nom} » disparaîtra pour de bon. Aucun texte ne l'utilise.`, bouton: "Supprimer", danger: true }))) return;
    const { error } = await contenu("medias").delete().eq("id", x.id);
    if (error) return annoncer(direErreur(error), "error");
    annoncer("Fichier supprimé."); void charger();
  }
  const trouves = (medias ?? []).filter((x) => plier(`${x.nom} ${x.alt} ${x.credit}`).includes(plier(mot)));
  const vues = trouves.filter((x) => x.type === "photo");
  const pdf = trouves.filter((x) => x.type === "document");
  const photosEnvoyees = (medias ?? []).filter((x) => x.type === "photo");
  const sansDescription = photosEnvoyees.filter((x) => !x.alt.trim()).length;
  async function copier(x: Media) {
    try { await navigator.clipboard.writeText(new URL(x.url, window.location.origin).href); annoncer("Adresse copiée."); } catch { annoncer("L'adresse n'a pas pu être copiée.", "error"); }
  }
  return (
    <>
      <TetePage titre="Médiathèque" texte={sansDescription ? `${sansDescription} photo${sansDescription > 1 ? "s attendent" : " attend"} une description.` : "Les photos et les PDF du site, prêts à servir dans les textes et les pages."} />
      <Depot surPhoto={() => void charger()} surPdf={() => void charger()} />
      <label className="ad-cherche"><MagnifierIcon aria-hidden="true" /><span className="sr-only">Chercher une photo ou un PDF</span><input type="search" placeholder="Chercher une photo ou un PDF" value={mot} onChange={(e) => setMot(e.target.value)} /></label>
      <section className="ad-bloc"><h2>Photos envoyées par l&apos;équipe</h2>
        {medias === null ? <Attente lignes={2} /> : vues.length ? (
          <ul className="ad-medias">{vues.map((x) => <li key={x.id}><button type="button" onClick={() => setOuverte(x)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={x.url} alt={x.alt} loading="lazy" /><b>{x.nom}</b><small>{x.alt ? x.alt : "Sans description"}</small></button></li>)}</ul>
        ) : <Vide titre={photosEnvoyees.length ? "Aucune photo ne correspond" : "Aucune photo envoyée"} texte={photosEnvoyees.length ? "Essaie un autre mot." : "Envoie tes propres photos de terrain : elles valent mieux que des images achetées."} />}
      </section>
      <section className="ad-bloc"><h2>PDF</h2>
        {medias === null ? <Attente lignes={1} /> : pdf.length ? (
          <ul className="ad-lignes">{pdf.map((x) => <li key={x.id}><span><b className="ad-rang"><DocumentTextIcon className="sp-ic-s" aria-hidden="true" />{x.nom}</b><small>{x.poids < 1_000_000 ? `${Math.max(1, Math.round(x.poids / 1000))} Ko` : `${(x.poids / 1_000_000).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} Mo`}{x.credit ? `, ${x.credit}` : ""}</small></span>
            <span className="ad-rang"><a className="cs-btn cs-btn-text cs-btn-sm" href={x.url} target="_blank" rel="noreferrer">Ouvrir</a><Bouton size="sm" variant="text" onClick={() => void copier(x)}>Copier l&apos;adresse</Bouton><Bouton size="sm" variant="outline" onClick={() => setOuverte(x)}>Modifier</Bouton></span></li>)}</ul>
        ) : <p className="ad-aide">{mot ? "Aucun PDF ne correspond." : "Aucun PDF pour l'instant. Fiches techniques, modèles à imprimer : envoie-les ici, puis relie-les dans tes textes."}</p>}
      </section>
      <section className="ad-bloc"><h2>Livrées avec le site</h2>
        <ul className="ad-medias">{LIVREES.filter((x) => plier(`${x.cle} ${x.alt}`).includes(plier(mot))).map((x) => <li key={x.cle}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={x.apercu} alt={x.alt} loading="lazy" /><small>{x.alt}. {x.credit}</small></li>)}</ul>
      </section>
      <dialog ref={fiche} className="ad-boite" aria-labelledby="ad-media" onClose={() => setOuverte(null)}>
        {ouverte ? <>
          <h2 id="ad-media">{ouverte.type === "photo" ? "La photo" : "Le PDF"}</h2>
          {ouverte.type === "photo" ? <>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img className="ad-couverture" src={ouverte.url} alt={ouverte.alt} />
            <p className="ad-aide">{ouverte.largeur} × {ouverte.hauteur} pixels, {Math.round(ouverte.poids / 1024)} Ko</p>
          </> : null}
          <ChampTexte id="media-nom" label="Nom" maxLength={160} value={ouverte.nom} onChange={(e) => setOuverte({ ...ouverte, nom: e.target.value })} />
          {ouverte.type === "photo" ? <ChampTexte id="media-alt" label="Description" help="Dis ce qu'on voit. Elle est lue à voix haute aux personnes malvoyantes." maxLength={200} value={ouverte.alt} onChange={(e) => setOuverte({ ...ouverte, alt: e.target.value })} /> : null}
          <ChampTexte id="media-credit" label="Auteur ou source" maxLength={160} value={ouverte.credit} onChange={(e) => setOuverte({ ...ouverte, credit: e.target.value })} />
          <div className="ad-rang ad-fin"><Bouton variant="text" onClick={() => retirer(ouverte)}><span className="ad-rang"><TrashBinMinimalisticIcon className="sp-ic-s" aria-hidden="true" />Supprimer</span></Bouton><Bouton variant="outline" onClick={() => setOuverte(null)}>Annuler</Bouton><Bouton onClick={garder}><span className="ad-rang"><PenIcon className="sp-ic-s" aria-hidden="true" />Enregistrer</span></Bouton></div>
        </> : null}
      </dialog>
    </>
  );
}
