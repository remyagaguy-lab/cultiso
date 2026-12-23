"use client";

import { useEffect, useRef, useState } from "react";
import { MagnifierIcon, PauseIcon, PlayIcon, BellIcon } from "@solar-icons/react/linear";
import { IconeCultisia, IconeNav } from "@/components/layout/IconeNav";
import { Curseur, type Geste } from "./scene/Curseur";
import { Fil } from "./scene/Fil";
import { Visage } from "./scene/Personnes";
import { VueAccueil, VueCultisia, VueGestion, VueMarche, VueProjets } from "./scene/Vues";

export type CleEcran = "accueil" | "gestion" | "cultisia" | "projets" | "marche";
/** Le récit : chaque espace a ses étapes ; la conversation et la vue avancent ensemble. */
const CHAPITRES: { cle: CleEcran; nom: string; etapes: number; dit: string }[] = [
  { cle: "accueil", nom: "Accueil", etapes: 6, dit: "Kodjo dicte une dépense, Afi la valide depuis l'accueil." },
  { cle: "gestion", nom: "Gestion", etapes: 12, dit: "L'aliment baisse : Cultisia le dit, l'achat est prévu, le stock et le budget se mettent à jour." },
  { cle: "cultisia", nom: "Cultisia", etapes: 7, dit: "Les poulets ont chaud : Cultisia cherche dans ses documents et propose quoi faire." },
  { cle: "projets", nom: "Projets", etapes: 9, dit: "Un hectare de tomate, calculé pour une mauvaise, une normale et une bonne année." },
  { cle: "marche", nom: "Marché", etapes: 6, dit: "Le prix du haricot comparé entre Mango et Wahala, le même jour." },
];
const VUES = { accueil: VueAccueil, gestion: VueGestion, cultisia: VueCultisia, projets: VueProjets, marche: VueMarche };
/** Qui touche quoi, et quand. L'effet se voit à l'étape suivante. */
const GESTES: Record<CleEcran, Geste[]> = {
  accueil: [{ t: 3, qui: "afi", cible: "valider" }],
  gestion: [
    { t: 3, qui: "afi", cible: "confirmer" },
    { t: 4, qui: "yao", cible: "onglet-Tableau" },
    { t: 6, qui: "yao", cible: "carte", vers: "fait" },
    { t: 7, qui: "kodjo", cible: "onglet-Stocks" },
    { t: 9, qui: "afi", cible: "onglet-Dépenses" },
  ],
  cultisia: [{ t: 4, qui: "yao", cible: "conseil-1" }, { t: 5, qui: "yao", cible: "conseil-2" }],
  projets: [{ t: 4, qui: "edem", cible: "onglet-Dépenses" }, { t: 6, qui: "afi", cible: "onglet-Dossier" }],
  marche: [],
};
const PAS = 2100;

/** Petit écran, économie de données ou 2G : l'aperçu attend qu'on le lance. En 3G il se joue : une fois la page là, il ne télécharge plus rien. */
function appareilLeger(): boolean {
  const reseau = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return window.matchMedia("(max-width: 767px)").matches || Boolean(reseau?.saveData) || /2g/.test(reseau?.effectiveType ?? "");
}

/**
 * L'aperçu animé de Cultiso : une ferme d'exemple au travail. `seul` garde un seul espace (pages Produit).
 * L'animation ne tourne que si l'aperçu est à l'écran, s'arrête avec le bouton,
 * et attend qu'on la lance sur téléphone, en 2G, en économie de données ou si l'appareil demande moins de mouvement.
 */
export function Vitrine({ depart = "accueil", seul }: { depart?: CleEcran; seul?: boolean }) {
  const [{ ch, t }, setEtat] = useState(() => ({ ch: CHAPITRES.findIndex((c) => c.cle === depart), t: 0 }));
  const [enMarche, setEnMarche] = useState(false);
  const [visible, setVisible] = useState(false);
  const [calme, setCalme] = useState(false);
  const cadre = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const m = window.matchMedia("(prefers-reduced-motion: reduce)");
    const lire = () => { const doux = m.matches || appareilLeger(); setCalme(doux); if (doux) { setEnMarche(false); setEtat((e) => ({ ...e, t: CHAPITRES[e.ch].etapes - 1 })); } };
    lire();
    let lancee = m.matches || appareilLeger();
    m.addEventListener("change", lire);
    const o = new IntersectionObserver(([e]) => {
      setVisible(e.isIntersecting);
      if (e.isIntersecting && !lancee) { lancee = true; setEnMarche(true); }
    }, { threshold: 0.3 });
    if (cadre.current) o.observe(cadre.current);
    return () => { m.removeEventListener("change", lire); o.disconnect(); };
  }, []);

  useEffect(() => {
    if (!enMarche || !visible) return;
    const fin = t >= CHAPITRES[ch].etapes - 1;
    const id = window.setTimeout(() => setEtat(fin ? { ch: seul ? ch : (ch + 1) % CHAPITRES.length, t: 0 } : { ch, t: t + 1 }), fin ? PAS * 1.6 : PAS);
    return () => window.clearTimeout(id);
  }, [enMarche, visible, ch, t, seul]);

  const c = CHAPITRES[ch];
  const Vue = VUES[c.cle];
  const geste = GESTES[c.cle].find((g) => g.t === t);
  return (
    <figure className="sp-vitrine sc">
      <div className="sc-cadre" ref={cadre}>
        <div className="sc-haut" aria-hidden="true">
          <span className="sc-ferme"><i>A</i>Ferme d&apos;Afi</span>
          <span className="sc-cherche"><MagnifierIcon />Chercher une tâche, un prix, un stock</span>
          <span className="sc-haut-fin"><BellIcon /><Visage qui="afi" taille={24} /></span>
        </div>
        <div className="sc-rail" role="group" aria-label="Choisir un espace de l'aperçu">
          {CHAPITRES.map((e, i) => (
            <button key={e.cle} type="button" aria-pressed={i === ch} className={`sc-r-${e.cle}`} onClick={() => setEtat({ ch: i, t: calme && !enMarche ? e.etapes - 1 : 0 })}>
              <span>{e.cle === "cultisia" ? <IconeCultisia surMarque className="sp-ic" /> : <IconeNav nom={e.cle} className="sp-ic" />}</span>{e.nom}
            </button>
          ))}
        </div>
        <div className="sc-centre" aria-hidden="true" key={c.cle}><Vue t={t} /></div>
        <div className="sc-droite" aria-hidden="true" key={`f-${c.cle}`}><Fil cle={c.cle} t={t} /></div>
        <Curseur cadre={cadre} geste={geste} enMarche={enMarche && visible} />
        <button type="button" className={`sc-pause${calme && !enMarche ? " sc-lancer" : ""}`} onClick={() => { if (calme && !enMarche) setEtat({ ch, t: 0 }); setEnMarche((x) => !x); }} aria-label={enMarche ? "Mettre l'aperçu en pause" : "Lancer l'aperçu animé"}>
          {enMarche ? <PauseIcon /> : <PlayIcon />}{calme && !enMarche ? <span>Voir en mouvement</span> : null}
        </button>
      </div>
      <figcaption>{c.dit} <span>Ferme, personnes et montants d&apos;exemple. La discussion d&apos;équipe arrive bientôt dans l&apos;application.</span></figcaption>
    </figure>
  );
}
