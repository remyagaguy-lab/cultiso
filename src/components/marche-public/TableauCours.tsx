"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AltArrowDownIcon, MagnifierIcon, MapPointIcon } from "@solar-icons/react/linear";
import { formatNombre } from "@/components/ds/format";
import { RAYONS } from "@/contenu/catalogue";
import { coursDeLaVille, type LigneCours } from "@/lib/marche/cours";
import { Histoire, Tendance, Villes } from "./CoursEnDetail";
import { estVieux, jour, unite } from "./jour";

const net = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

function Vignette({ l }: { l: LigneCours }) {
  // eslint-disable-next-line @next/next/no-img-element
  return l.image ? <img src={l.image} alt="" width={64} height={64} loading="lazy" className="pm-vignette" /> : <span className="pm-vignette pm-lettre" aria-hidden="true">{l.nom[0]}</span>;
}

/** Du moins cher au plus cher : un point par ville, le trait plein au milieu. */
function Etendue({ l }: { l: LigneCours }) {
  const { min, max, milieu: m, villes } = l.cours;
  if (max === min) return <span className="pm-etendue pm-un">{villes.length > 1 ? `Même prix dans ${villes.length} villes` : villes[0] ? `Relevé : ${villes[0].ville}` : "Ville non précisée"}</span>;
  const x = (v: number) => `${((v - min) / (max - min)) * 100}%`;
  return (
    <span className="pm-etendue">
      <span className="pm-rail" aria-hidden="true">{villes.map((v) => <i key={v.ville} style={{ left: x(v.prix) }} />)}<b style={{ left: x(m) }} /></span>
      <span className="pm-bornes"><span>{formatNombre(min)}<small>{villes[villes.length - 1]?.ville}</small></span><span>{formatNombre(max)}<small>{villes[0]?.ville}</small></span></span>
    </span>
  );
}

function LigneProduit({ l, ouvert, basculer, interne, vieux }: { l: LigneCours; ouvert: boolean; basculer: () => void; interne?: boolean; vieux: boolean }) {
  const id = `pm-${l.slug || net(l.nom).replace(/\W+/g, "-")}`;
  return (
    <li className={`pm-ligne${ouvert ? " pm-ouverte" : ""}`} id={id}>
      <button type="button" aria-expanded={ouvert} aria-controls={`${id}-d`} onClick={basculer}>
        <Vignette l={l} />
        <span className="pm-nom"><b>{l.nom}</b><small className={vieux ? "pm-vieux" : undefined}>{vieux ? "Ancien : " : ""}{jour(l.cours.date, true)}</small></span>
        <span className="pm-gros"><b>{formatNombre(l.cours.milieu)}</b><small>FCFA{unite(l.cours.unite)}</small></span>
        <Etendue l={l} />
        {vieux ? <span className="pm-tend">Trop ancien pour comparer</span> : <Tendance cours={l.cours} />}
        <AltArrowDownIcon className="pm-fleche" aria-hidden="true" />
      </button>
      {ouvert ? (
        <div className="pm-detail" id={`${id}-d`}>
          {l.annonce ? <p className="pm-note">Prix demandé dans des annonces. Le prix payé est souvent plus bas.</p> : null}
          <section><h3>Ville par ville</h3><Villes cours={l.cours} /></section>
          <section><h3>Depuis le début des relevés</h3><Histoire cours={l.cours} />{l.slug && !interne ? <Link href={`/catalogue/${l.slug}`} className="cs-btn cs-btn-outline cs-btn-sm">Bien choisir et garder : {l.nom.toLowerCase()}</Link> : null}</section>
        </div>
      ) : null}
    </li>
  );
}

/** Les cours des prix. Une seule barre de recherche, deux lectures : un produit dans toutes les villes, ou une ville et tous ses produits. */
export function TableauCours({ lignes, autres, panne, interne }: { lignes: LigneCours[]; autres: LigneCours[]; panne: boolean; interne?: boolean }) {
  const [vue, setVue] = useState<"produit" | "ville">("produit");
  const [q, setQ] = useState("");
  const [rayon, setRayon] = useState<string | null>(null);
  const [ouvert, setOuvert] = useState<string | null>(null);
  const [plus, setPlus] = useState(false);
  const plusRecent = useMemo(() => [...lignes, ...autres].reduce((d, l) => (l.cours.date > d ? l.cours.date : d), ""), [lignes, autres]);
  const vieux = (l: LigneCours) => estVieux(l.cours.date, plusRecent);
  const villes = useMemo(() => {
    const n = new Map<string, number>();
    for (const l of lignes) for (const v of l.cours.villes) n.set(v.ville, (n.get(v.ville) ?? 0) + 1);
    return [...n].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "fr"));
  }, [lignes]);
  const [ville, setVille] = useState(villes[0]?.[0] ?? "");

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const [pr, v] = [p.get("produit"), p.get("ville")];
    /* eslint-disable react-hooks/set-state-in-effect -- l'adresse n'est lisible que dans le navigateur */
    if (pr && lignes.some((l) => l.slug === pr)) { setOuvert(pr); requestAnimationFrame(() => document.getElementById(`pm-${pr}`)?.scrollIntoView({ block: "center" })); }
    if (v && villes.some(([n]) => n === v)) { setVue("ville"); setVille(v); }
    /* eslint-enable react-hooks/set-state-in-effect */
  }, [lignes, villes]);

  const garde = (l: LigneCours) => (!rayon || l.rayon === rayon) && (!q.trim() || net(`${l.nom} ${l.rayon} ${vue === "produit" ? l.cours.villes.map((v) => v.ville).join(" ") : ""}`).includes(net(q.trim())));
  const vus = lignes.filter(garde).sort((a, b) => Number(vieux(a)) - Number(vieux(b)));
  const reste = rayon ? [] : autres.filter(garde);
  const cle = (l: LigneCours) => l.slug || `${l.nom}|${l.cours.unite}`;
  const deLaVille = coursDeLaVille(lignes.filter(garde), ville);
  const ecarts = useMemo(() => lignes.filter((l) => l.cours.villes.length > 2 && !l.annonce && l.cours.date === plusRecent).map((l) => ({ l, e: l.cours.max - l.cours.min, r: l.cours.max / l.cours.min })).sort((a, b) => b.r - a.r).slice(0, 3), [lignes, plusRecent]);

  if (panne) return <p className="pm-vide pm-panne" role="alert">Les prix ne s&apos;affichent pas pour le moment. Recharge la page dans quelques minutes.</p>;
  if (!lignes.length) return <p className="pm-vide">Aucun relevé publié pour l&apos;instant.</p>;
  return (
    <div className={`pm${interne ? " pm-interne" : ""}`}>
      {ecarts.length && !interne ? (
        <div className="pm-ecarts">
          <h2>Là où la route peut payer.</h2>
          <ul>{ecarts.map(({ l, e }) => (
            <li key={l.slug}><button type="button" onClick={() => { setVue("produit"); setQ(""); setRayon(null); setOuvert(l.slug); requestAnimationFrame(() => document.getElementById(`pm-${l.slug}`)?.scrollIntoView({ block: "center", behavior: "smooth" })); }}>
              <Vignette l={l} /><span><b>{l.nom}</b>{formatNombre(l.cours.min)} à {l.cours.villes[l.cours.villes.length - 1].ville}, {formatNombre(l.cours.max)} à {l.cours.villes[0].ville}</span><strong>{formatNombre(e)}<small>FCFA d&apos;écart{unite(l.cours.unite)}</small></strong>
            </button></li>
          ))}</ul>
        </div>
      ) : null}

      <div className="pm-outils">
        <div className="pm-vues" role="group" aria-label="Lire les prix">
          <button type="button" aria-pressed={vue === "produit"} onClick={() => setVue("produit")}>Par produit</button>
          <button type="button" aria-pressed={vue === "ville"} onClick={() => setVue("ville")}>Par ville</button>
        </div>
        <label className="pm-cherche"><MagnifierIcon aria-hidden="true" /><span className="sr-only">Chercher un produit ou une ville</span><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={vue === "produit" ? "Un produit ou une ville" : "Un produit"} /></label>
        <label className="pm-rayon"><span className="sr-only">Famille de produits</span><select value={rayon ?? ""} onChange={(e) => setRayon(e.target.value || null)}><option value="">Tous les produits</option>{RAYONS.map((r) => <option key={r}>{r}</option>)}</select></label>
      </div>

      {vue === "ville" ? (
        <>
          <div className="pm-choix-ville" role="group" aria-label="Choisir une ville">{villes.map(([v, n]) => <button key={v} type="button" aria-pressed={v === ville} onClick={() => setVille(v)}>{v}<small>{n}</small></button>)}</div>
          <div className="pm-carnet">
            <h2><MapPointIcon aria-hidden="true" />{ville}</h2>
            <p>Chaque prix est comparé aux autres villes relevées dans la même période.</p>
            {deLaVille.length ? (
              <ul>{deLaVille.map(({ ligne: l, ville: v, ecart }) => (
                <li key={l.slug}><Vignette l={l} /><span className="pm-nom"><b>{l.nom}</b><small>{jour(v.date, true)}</small></span><span className="pm-gros"><b>{formatNombre(v.prix)}</b><small>FCFA{unite(l.cours.unite)}</small></span>
                  <span className={`pm-verdict${ecart !== null && ecart >= 5 ? " pm-plus" : ecart !== null && ecart <= -5 ? " pm-moins" : ""}`}>{ecart === null ? "Seule ville relevée" : ecart >= 5 ? `${Math.round(ecart)} % plus cher qu'ailleurs` : ecart <= -5 ? `${Math.round(-ecart)} % moins cher qu'ailleurs` : "Comme ailleurs"}</span></li>
              ))}</ul>
            ) : <p className="pm-vide">Aucun prix pour cette recherche à {ville}.</p>}
          </div>
        </>
      ) : vus.length || reste.length ? (
        <>
          <p className="pm-entete" aria-hidden="true"><span>Produit</span><span>Prix du milieu</span><span>Du moins cher au plus cher</span><span>Depuis le relevé d&apos;avant</span></p>
          <ul className="pm-liste">{vus.map((l) => <LigneProduit key={cle(l)} l={l} vieux={vieux(l)} interne={interne} ouvert={ouvert === cle(l)} basculer={() => setOuvert((o) => (o === cle(l) ? null : cle(l)))} />)}</ul>
          {reste.length ? (
            <div className="pm-autres">
              {q.trim() ? <h2>Autres relevés</h2> : <button type="button" className="cs-btn cs-btn-outline" aria-expanded={plus} onClick={() => setPlus((x) => !x)}>{plus ? "Cacher les autres relevés" : `Voir ${reste.length} autres relevés, plus rares`}</button>}
              {plus || q.trim() ? <ul className="pm-liste">{reste.map((l) => <LigneProduit key={cle(l)} l={l} vieux={vieux(l)} interne={interne} ouvert={ouvert === cle(l)} basculer={() => setOuvert((o) => (o === cle(l) ? null : cle(l)))} />)}</ul> : null}
            </div>
          ) : null}
        </>
      ) : <div className="pm-vide"><p>Aucun prix ne correspond à cette recherche.</p><button type="button" className="cs-btn cs-btn-outline cs-btn-sm" onClick={() => { setQ(""); setRayon(null); }}>Tout afficher</button></div>}
    </div>
  );
}
