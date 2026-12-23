import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AltArrowDownIcon } from "@solar-icons/react/linear";
import { formatNombre } from "@/components/ds/format";
import { Calcul } from "@/components/fiches/Calcul";
import { jour, unite } from "@/components/marche-public/jour";
import { BoutonAppel, LienFleche, Points, Section } from "@/components/site/Blocs";
import { Fin, GrilleLecture } from "@/components/site/Compositions";
import { Photo } from "@/components/site/Photo";
import { CATALOGUE } from "@/contenu/catalogue";
import { FICHES } from "@/contenu/fiches";
import { FILIERES } from "@/contenu/filieres";
import { budgetDepart } from "@/lib/fiches-budget";
import { chargerMarche } from "@/lib/marche/lire-cours";
import { lireArticles, lireCategories } from "@/lib/site/articles";
import { enCarte } from "@/lib/site/types";
import { fr } from "@/lib/site/typo";

export const revalidate = 300;
export const generateStaticParams = () => FILIERES.map(({ slug }) => ({ slug }));
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const f = FILIERES.find((x) => x.slug === slug);
  return f ? { title: `${f.nom} : le guide complet, étape par étape | Cultiso`, description: `${f.accroche} Les étapes, les dépenses, les maladies à reconnaître et les erreurs qui coûtent cher.`, alternates: { canonical: `/filieres/${slug}` } } : {};
}

const SOMMAIRE = [["comprendre", "Comprendre"], ["etapes", "Étape par étape"], ["reconnaitre", "Reconnaître un problème"], ["compter", "Compter"], ["decider", "Décider"]] as const;

export default async function PageFiliere({ params }: Props) {
  const { slug } = await params;
  const f = FILIERES.find((x) => x.slug === slug);
  const p = FICHES[slug];
  if (!f || !p) notFound();
  const [articles, categories, marche] = await Promise.all([lireArticles(), lireCategories(), chargerMarche()]);
  const lire = articles.filter((a) => f.articles.includes(a.slug));
  const voisines = FILIERES.filter((x) => x.slug !== slug && x.famille === f.famille).slice(0, 4);
  const produit = CATALOGUE.find((x) => x.fiche === slug && !x.annonce);
  const cours = marche.lignes.find((l) => l.slug === produit?.slug)?.cours;
  const budget = p.calcul ? budgetDepart(p.calcul.code, p.calcul.echelle) : null;
  const max = budget?.lignes[0]?.montant ?? 1;
  return (
    <>
      <section className="sp-affiche">
        <div className="sp-affiche-texte"><h1>{f.nom}</h1><p>{fr(f.accroche)}</p><BoutonAppel dore /></div>
        <Photo photo={f.photo} position={f.position} prioritaire tailles="(max-width: 899px) 100vw, 58vw" />
      </section>
      <nav className="fi-sommaire" aria-label="Dans cette fiche"><ul className="sp-int">{SOMMAIRE.map(([id, nom]) => <li key={id}><a href={`#${id}`}>{nom}</a></li>)}</ul></nav>

      <Section id="comprendre">
        <div className="fi-comprendre">
          <div><h2>Comprendre avant de faire.</h2><p className="fi-chapeau">{fr(f.texte)}</p>{p.comprendre.map((t) => <p key={t}>{fr(t)}</p>)}</div>
          <dl className="sp-fiche-reperes">
            {[["Durée", f.cycle], ["Le moment qui compte", f.momentCle], ["La vente", f.vente]].map(([t, d]) => <div key={t}><dt>{t}</dt><dd>{fr(d)}</dd></div>)}
            {cours && produit ? <div><dt>Prix relevé</dt><dd>{formatNombre(cours.milieu)} FCFA{unite(cours.unite)}, le {jour(cours.date)}. <Link className="sp-lien" href={`/catalogue/${produit.slug}`}>Ville par ville</Link></dd></div> : null}
          </dl>
        </div>
      </Section>

      <Section id="etapes" ton="creux" titre="Étape par étape." texte="Pour chaque étape : quoi faire, pourquoi, et le signe que c'est réussi.">
        <ol className="fi-etapes">
          {p.etapes.map((e) => (
            <li key={e.titre}>
              <p className="fi-quand">{fr(e.quand)}</p>
              <div><h3>{fr(e.titre)}</h3><p>{fr(e.faire)}</p><dl><div><dt>Pourquoi</dt><dd>{fr(e.pourquoi)}</dd></div><div><dt>C&apos;est réussi quand</dt><dd>{fr(e.signe)}</dd></div></dl></div>
            </li>
          ))}
        </ol>
      </Section>

      <Section id="reconnaitre" titre="Reconnaître un problème." texte="Pars de ce que tu vois. Ouvre la ligne qui y ressemble.">
        <div className="fi-ennemis">
          {p.ennemis.map((e, i) => (
            <details key={e.nom} open={i === 0}>
              <summary><span><b>{fr(e.nom)}</b><span>{fr(e.signe)}</span></span><AltArrowDownIcon aria-hidden="true" /></summary>
              <dl><div><dt>La cause probable</dt><dd>{fr(e.cause)}</dd></div><div><dt>Le geste</dt><dd>{fr(e.geste)}</dd></div></dl>
            </details>
          ))}
        </div>
        <p className="fi-doute">Un doute ? Prends trois photos : la plante ou la bête entière, la partie touchée, puis le champ ou le bâtiment. <Link className="sp-lien" href="/produits/experts">Un expert peut les regarder</Link>. Ne traite pas au hasard.</p>
      </Section>

      <Section id="compter" ton="creux" titre="Compter, avec tes chiffres." texte={budget ? `Estimation pour ${p.calcul?.base}. Ces montants sont en cours de vérification : remplace-les par tes devis.` : "Nous n'avons pas encore de montants assez sûrs pour cette activité. Voici les devis à demander, puis le calcul à faire."}>
        <div className="fi-compter">
          {budget ? (
            <div>
              <ul className="fi-budget">{budget.lignes.map((l) => <li key={l.libelle}><span>{l.libelle}</span><i aria-hidden="true"><b style={{ width: `${(l.montant / max) * 100}%` }} /></i><strong>{formatNombre(l.montant)}</strong></li>)}</ul>
              <p className="fi-total"><span>À dépenser</span><strong>{formatNombre(budget.total)} FCFA</strong></p>
              {budget.durables.length ? <p className="fi-durables">À acheter une fois, en plus : {budget.durables.map((l) => `${l.libelle.toLowerCase()} (${formatNombre(l.montant)} FCFA)`).join(", ")}.</p> : null}
            </div>
          ) : <Points items={p.devis ?? []} />}
          <Calcul depenses={budget?.total} quantite={p.calcul?.quantite} prix={p.calcul?.prix} unite={p.calcul?.unite ?? "kg"} lecon={p.calcul?.lecon} />
        </div>
      </Section>

      <Section id="decider" titre="Les erreurs qui coûtent cher.">
        <ul className="fi-erreurs">{p.erreurs.map((e) => <li key={e.avant}><p>{fr(e.avant)}</p><p>{fr(e.mieux)}</p></li>)}</ul>
      </Section>
      <Section ton="marque" titre="Avant de sortir l'argent." texte="Si une réponse te manque, commence par elle.">
        <div className="fi-avant"><ol className="sp-numeros">{f.questions.map((q) => <li key={q}><b>{fr(q)}</b></li>)}</ol><div><h3>À vérifier sur place</h3><Points items={p.verifier} /></div></div>
      </Section>

      {lire.length ? <Section titre="Pour aller plus loin."><GrilleLecture articles={lire.map(enCarte)} categories={categories} /></Section> : null}
      <Section ton="creux">
        <div className="fi-pied">
          <div><h2>Sources</h2><ul>{p.sources.map((s) => <li key={s.titre}>{s.url ? <a className="sp-lien" href={s.url} target="_blank" rel="noopener noreferrer">{s.titre}</a> : s.titre}</li>)}</ul><p>Texte de l&apos;équipe Cultiso, relecture par un expert en cours. Repères généraux, à adapter à ton lieu. Pour une dose, un traitement ou un vaccin, demande <Link href="/produits/experts" className="sp-lien">l&apos;avis d&apos;un expert</Link>.</p></div>
          <div><h2>Compare avec</h2><ul className="sp-plus">{voisines.map((v) => <li key={v.slug}><LienFleche href={`/filieres/${v.slug}`}>{v.nom}</LienFleche></li>)}<li><LienFleche href={`/solutions/${f.solution}`}>Cultiso pour ce métier</LienFleche></li></ul></div>
        </div>
      </Section>
      <Fin photo="carnet-champ" position="70% 50%" titre="Fais ce calcul en entier, avec trois années possibles." />
    </>
  );
}
