"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRightUpIcon } from "@solar-icons/react/linear";
import { Alerte, Badge, Bouton, ChampTexte } from "@/components/ds/Composants";
import { PAGES_SITE, type PageSite } from "@/contenu/pages";
import { adressePhoto, PHOTOS } from "@/contenu/photos";
import { relire } from "@/lib/site/relire";
import { contenu } from "@/lib/site/base/client";
import { Attente, TetePage, useAdmin } from "./CadreAdmin";
import { direErreur, formaterMoment, rafraichirSite } from "./donnees";
import { BoitePhotos } from "./Mediatheque";

interface Reglee { cle: string; titre: string | null; texte: string | null; photo_url: string | null; photo_alt: string | null; seo_titre: string | null; seo_description: string | null; modifie_le: string }
const GROUPES = [...new Set(PAGES_SITE.map((p) => p.groupe))];
const vide = (s: string) => s.trim() || null;

/** L'ouverture de chaque page du site : titre, phrase, photo et texte pour Google. Le reste de la page est dessiné sur mesure. */
export function PagesSite() {
  const [reglees, setReglees] = useState<Reglee[] | null>(null);
  const [erreur, setErreur] = useState("");
  const [ouverte, setOuverte] = useState<PageSite | null>(null);
  const charger = useCallback(async () => {
    const { data, error } = await contenu("pages").select("cle,titre,texte,photo_url,photo_alt,seo_titre,seo_description,modifie_le");
    if (error) return setErreur(direErreur(error));
    setErreur(""); setReglees(data);
  }, []);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);
  if (erreur) return <Alerte variant="error" title="Les pages ne s'affichent pas" action={<Bouton size="sm" variant="outline" onClick={charger}>Réessayer</Bouton>}>{erreur}</Alerte>;
  if (!reglees) return <Attente />;
  if (ouverte) return <FichePage key={ouverte.cle} page={ouverte} reglee={reglees.find((r) => r.cle === ouverte.cle)} fermer={() => { setOuverte(null); void charger(); }} />;
  return (
    <>
      <TetePage titre="Pages du site" texte="Change le titre, la phrase d'ouverture et la photo de chaque page, et ce que Google affiche."><Link href="/admin/articles/nouveau?type=page" className="cs-btn cs-btn-outline">Créer une page libre</Link></TetePage>
      {GROUPES.map((g) => (
        <section key={g} className="ad-bloc"><h2>{g}</h2>
          <ul className="ad-lignes">{PAGES_SITE.filter((p) => p.groupe === g).map((p) => {
            const r = reglees.find((x) => x.cle === p.cle);
            return <li key={p.cle}><span><button type="button" className="ad-ouvrir" onClick={() => setOuverte(p)}>{p.nom}</button><small>{r?.titre || p.titre}</small></span>{r ? <Badge tone="vert">Modifiée</Badge> : null}<Link href={p.chemin} target="_blank" aria-label={`Voir la page ${p.nom}`}><ArrowRightUpIcon className="sp-ic-s" aria-hidden="true" /></Link></li>;
          })}</ul>
        </section>
      ))}
    </>
  );
}

function FichePage({ page, reglee, fermer }: { page: PageSite; reglee?: Reglee; fermer: () => void }) {
  const { annoncer, confirmer } = useAdmin();
  const [f, setF] = useState({ titre: reglee?.titre ?? page.titre, texte: reglee?.texte ?? page.texte, photo_url: reglee?.photo_url ?? "", photo_alt: reglee?.photo_alt ?? "", seo_titre: reglee?.seo_titre ?? page.seoTitre, seo_description: reglee?.seo_description ?? page.seoDescription });
  const [choisir, setChoisir] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const poser = (x: Partial<typeof f>) => setF((y) => ({ ...y, ...x }));
  const conseils = relire(f.titre, f.texte, "");
  const photo = f.photo_url || (page.photo ? adressePhoto(page.photo, 640) : "");

  async function garder() {
    if (f.photo_url && !f.photo_alt.trim()) return annoncer("Décris la photo : cette phrase est lue aux personnes malvoyantes.", "error");
    setOccupe(true);
    // Un champ resté comme livré n'est pas enregistré : il suivra les prochaines améliorations du site.
    const { error } = await contenu("pages").upsert({
      cle: page.cle, titre: f.titre.trim() === page.titre ? null : vide(f.titre), texte: f.texte.trim() === page.texte ? null : vide(f.texte), photo_url: vide(f.photo_url), photo_alt: vide(f.photo_alt),
      seo_titre: f.seo_titre.trim() === page.seoTitre ? null : vide(f.seo_titre), seo_description: f.seo_description.trim() === page.seoDescription ? null : vide(f.seo_description),
    });
    setOccupe(false);
    if (error) return annoncer(direErreur(error), "error");
    annoncer((await rafraichirSite()) ? "C'est en ligne." : "Enregistré. Le site se met à jour dans les cinq minutes.");
    fermer();
  }
  async function retablir() {
    if (!(await confirmer({ titre: `Rétablir « ${page.nom} » ?`, texte: "Tes changements sur cette page seront effacés. Le texte et la photo d'origine reviennent.", bouton: "Rétablir", danger: true }))) return;
    const { error } = await contenu("pages").delete().eq("cle", page.cle);
    if (error) return annoncer(direErreur(error), "error");
    void rafraichirSite(); annoncer("La page a repris son texte d'origine."); fermer();
  }
  return (
    <>
      <TetePage titre={page.nom} texte={reglee ? `Modifiée le ${formaterMoment(reglee.modifie_le)}.` : "Texte d'origine."}><Bouton variant="outline" onClick={fermer}>Retour aux pages</Bouton><Bouton loading={occupe} onClick={garder}>Mettre en ligne</Bouton></TetePage>
      <div className="ad-deux">
        <section>
          <ChampTexte id="p-titre" label="Titre" maxLength={120} value={f.titre} onChange={(e) => poser({ titre: e.target.value })} />
          <label className="ad-liste">Phrase d&apos;ouverture<textarea className="ad-zone" maxLength={400} value={f.texte} onChange={(e) => poser({ texte: e.target.value })} /></label>
          {conseils.length ? <ul className="ad-conseils">{conseils.map((c) => <li key={c.cle}><span aria-hidden="true">!</span><span>{c.texte}{c.extrait ? <small>« {c.extrait} »</small> : null}</span></li>)}</ul> : null}
          <ChampTexte id="p-seo" label="Titre dans Google" help="60 caractères au plus restent visibles." maxLength={120} value={f.seo_titre} onChange={(e) => poser({ seo_titre: e.target.value })} />
          <label className="ad-liste">Description dans Google<textarea className="ad-zone" maxLength={300} value={f.seo_description} onChange={(e) => poser({ seo_description: e.target.value })} /></label>
          {reglee ? <div><Bouton variant="text" onClick={retablir}>Rétablir le texte d&apos;origine</Bouton></div> : null}
        </section>
        <section>
          <h2>Photo</h2>
          {page.cle === "accueil" && !f.photo_url ? <p className="ad-aide">L&apos;accueil montre quatre métiers à égalité. Si tu choisis une photo ici, elle les remplace tous les quatre.</p> : null}
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img className="ad-couverture" src={photo} alt={f.photo_alt || (page.photo ? PHOTOS[page.photo].alt : "")} />
          ) : page.cle !== "accueil" ? <p className="ad-aide">Cette page n&apos;a pas de photo d&apos;ouverture.</p> : null}
          <div className="ad-rang"><Bouton size="sm" variant="outline" onClick={() => setChoisir(true)}>Choisir une photo</Bouton>{f.photo_url ? <Bouton size="sm" variant="text" onClick={() => poser({ photo_url: "", photo_alt: "" })}>Reprendre celle d&apos;origine</Bouton> : null}</div>
          {f.photo_url ? <ChampTexte id="p-alt" label="Description de la photo" maxLength={200} value={f.photo_alt} onChange={(e) => poser({ photo_alt: e.target.value })} /> : null}
        </section>
      </div>
      {choisir ? <BoitePhotos choisir={(m) => { poser({ photo_url: m.url, photo_alt: m.alt }); setChoisir(false); }} fermer={() => setChoisir(false)} /> : null}
    </>
  );
}
