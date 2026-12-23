"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Alerte, Badge, Bouton } from "@/components/ds/Composants";
import { contenu } from "@/lib/site/base/client";
import { Attente, TetePage, useAdmin } from "./CadreAdmin";
import { direLigne, lireJournal, lireNoms, type LigneJournal } from "./Journal";
import { base, baseCompte, direErreur, ETATS, etatDe, formaterMoment, importerArticlesLivres, rafraichirSite, type EtatArticle } from "./donnees";

interface Resume { articles: { id: string; slug: string; titre: string; type: string; statut: string; publie_le: string | null; modifie_le: string; anciens_slugs: string[] }[]; demandes: number; messages: number; chiffres: Chiffres | null; journal: LigneJournal[]; noms: Record<string, string> }
interface Chiffres { comptes: number; comptes_30j: number; actifs_30j: number; entreprises: number; projets: number; expertises_en_cours: number; par_semaine: { semaine: string; comptes: number }[] }

export function TableauDeBord() {
  const { nom, estAdmin, annoncer } = useAdmin();
  const [r, setR] = useState<Resume | null>(null);
  const [erreur, setErreur] = useState("");
  const [aImporter, setAImporter] = useState(0);
  const [importe, setImporte] = useState(false);

  const charger = useCallback(async () => {
    const [a, d, m, { ARTICLES_LIVRES }, c, j, noms] = await Promise.all([
      contenu("articles").select("id,slug,titre,type,statut,publie_le,modifie_le,anciens_slugs").order("modifie_le", { ascending: false }),
      baseCompte().from("demandes_demo").select("id", { count: "exact", head: true }).eq("statut", "nouvelle"),
      contenu("messages").select("id", { count: "exact", head: true }).eq("statut", "nouveau"),
      import("@/contenu/articles"),
      estAdmin ? base().rpc("admin_chiffres") : null,
      estAdmin ? lireJournal(6) : null,
      lireNoms(),
    ]);
    const e = a.error ?? d.error ?? m.error;
    if (e) return setErreur(direErreur(e));
    setErreur("");
    const lignes = a.data ?? [];
    const connus = new Set(lignes.flatMap((x) => [x.slug, ...x.anciens_slugs]));
    setAImporter(ARTICLES_LIVRES.filter((x) => !connus.has(x.slug)).length);
    setR({ articles: lignes, demandes: d.count ?? 0, messages: m.count ?? 0, chiffres: (c?.data as unknown as Chiffres | null) ?? null, journal: j?.data ?? [], noms });
  }, [estAdmin]);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);

  async function importer() {
    if (!r) return;
    setImporte(true);
    const { ARTICLES_LIVRES } = await import("@/contenu/articles");
    const res = await importerArticlesLivres(r.articles.flatMap((x) => [x.slug, ...x.anciens_slugs]), ARTICLES_LIVRES);
    setImporte(false);
    if (res.erreur) return annoncer(res.erreur, "error");
    annoncer(`${res.nombre} textes importés. Tu peux maintenant les modifier ici.`);
    void rafraichirSite();
    void charger();
  }

  if (erreur) return <Alerte variant="error" title="Le tableau de bord ne s'affiche pas" action={<Bouton size="sm" variant="outline" onClick={charger}>Réessayer</Bouton>}>{erreur}</Alerte>;
  if (!r) return <Attente />;

  const compte = (e: EtatArticle) => r.articles.filter((a) => etatDe(a) === e).length;
  const programmes = r.articles.filter((a) => etatDe(a) === "programme").sort((a, b) => (a.publie_le ?? "").localeCompare(b.publie_le ?? ""));
  const c = r.chiffres;
  const max = Math.max(1, ...(c?.par_semaine ?? []).map((x) => x.comptes));
  const usage = c ? [
    { label: "Comptes", n: c.comptes, href: "/admin/comptes" }, { label: "Inscrits en 30 jours", n: c.comptes_30j, href: "/admin/comptes" }, { label: "Venus en 30 jours", n: c.actifs_30j, href: "/admin/comptes" },
    { label: "Entreprises", n: c.entreprises, href: "/admin/entreprises" }, { label: "Avis d'experts en cours", n: c.expertises_en_cours, href: "/admin/experts" },
  ] : [];
  const chiffres = [
    { label: "En ligne", n: compte("publie"), href: "/admin/articles?etat=publie" },
    { label: "Programmés", n: compte("programme"), href: "/admin/articles?etat=programme" },
    { label: "Brouillons", n: compte("brouillon"), href: "/admin/articles?etat=brouillon" },
    { label: "Demandes de démo à traiter", n: r.demandes, href: "/admin/demandes" },
    { label: "Messages à traiter", n: r.messages, href: "/admin/messages" },
  ];

  return (
    <>
      <TetePage titre={`Bonjour ${nom}`} texte="Ce qui est en ligne, ce qui attend une réponse."><Link href="/admin/articles/nouveau" className="cs-btn cs-btn-primary">Écrire un article</Link></TetePage>
      {aImporter > 0 ? (
        <Alerte variant="info" title={`${aImporter} textes livrés avec le site ne sont pas encore modifiables ici`} action={<Bouton size="sm" loading={importe} onClick={importer}>Importer ces textes</Bouton>}>
          Ils sont déjà visibles par le public. Une fois importés, tu les modifies, les retires ou les remplaces depuis cette page.
        </Alerte>
      ) : null}
      <ul className="ad-chiffres">{chiffres.map((c) => <li key={c.label}><Link href={c.href}><b>{c.n}</b><span>{c.label}</span></Link></li>)}</ul>
      {c ? (
        <>
          <h2>Les utilisateurs</h2>
          <ul className="ad-chiffres">{usage.map((x) => <li key={x.label}><Link href={x.href}><b>{x.n.toLocaleString("fr-FR")}</b><span>{x.label}</span></Link></li>)}</ul>
          <div className="ad-deux">
            <section><h2>Nouveaux comptes par semaine</h2>
              <ul className="ad-semaines">{c.par_semaine.map((x) => { const jour = new Date(x.semaine).toLocaleDateString("fr-FR", { day: "numeric", month: "numeric" }); return <li key={x.semaine} title={`Semaine du ${jour} : ${x.comptes}`}><i style={{ height: `${(x.comptes / max) * 100}%` }} aria-hidden="true" /><span><span className="sr-only">Semaine du </span>{jour}<span className="sr-only"> : {x.comptes} comptes</span></span></li>; })}</ul>
              <p className="ad-aide">Semaine la plus forte : {max} compte{max > 1 ? "s" : ""}.</p>
            </section>
            <section><h2>Derniers gestes</h2>
              {r.journal.length ? <ul className="ad-lignes">{r.journal.map((l) => { const d = direLigne(l, r.noms); return <li key={l.id}><span><b>{d.qui}</b><small>{d.quoi}</small></span></li>; })}</ul> : <p className="ad-aide">Rien pour l&apos;instant.</p>}
              <Link href="/admin/journal" className="ad-ouvrir">Tout le journal</Link>
            </section>
          </div>
        </>
      ) : null}
      <div className="ad-deux">
        <section>
          <h2>Derniers textes modifiés</h2>
          {r.articles.length ? (
            <ul className="ad-lignes">{r.articles.slice(0, 7).map((a) => {
              const e = ETATS[etatDe(a)];
              return <li key={a.id}><Link href={`/admin/articles/${a.id}`}><b>{a.titre}</b><small>Modifié le {formaterMoment(a.modifie_le)}</small></Link><Badge tone={e.ton}>{e.label}</Badge></li>;
            })}</ul>
          ) : <p className="ad-aide">Aucun texte pour l&apos;instant. Importe ceux du site ou écris le premier.</p>}
        </section>
        <section>
          <h2>À paraître</h2>
          {programmes.length ? (
            <ul className="ad-lignes">{programmes.map((a) => <li key={a.id}><Link href={`/admin/articles/${a.id}`}><b>{a.titre}</b><small>{a.publie_le ? formaterMoment(a.publie_le) : ""}</small></Link></li>)}</ul>
          ) : <p className="ad-aide">Rien de programmé. Dans un article, choisis une date future puis « Programmer » : il paraîtra tout seul.</p>}
          <h2 className="ad-suite">Voir le résultat</h2>
          <ul className="ad-lignes">
            {[["/blog", "Le blog"], ["/guides", "Les guides"], ["/rss.xml", "Le flux RSS"]].map(([href, label]) => <li key={href}><Link href={href} target="_blank"><b>{label}</b></Link></li>)}
          </ul>
        </section>
      </div>
    </>
  );
}
