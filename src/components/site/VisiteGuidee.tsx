"use client";

import { useRef, useState, type ReactNode } from "react";
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon } from "@solar-icons/react/linear";
import { fr } from "@/lib/site/typo";
import { BoutonAppel } from "./Blocs";
import { Morceau } from "./Ecrans";

const ANNEES = [
  { nom: "Mauvaise année", dit: "Dans cet exemple, il reste 195 000 FCFA. Le projet tient encore, de justesse. C'est ce chiffre qu'il faut regarder avant de s'engager." },
  { nom: "Année réaliste", dit: "Dans cet exemple, il reste 645 000 FCFA. C'est l'année sur laquelle tu bâtis ton plan." },
  { nom: "Bonne année", dit: "Dans cet exemple, il reste 1 245 000 FCFA. C'est agréable à lire, mais on ne construit pas un budget dessus." },
];

function Annees() {
  const [n, setN] = useState(0);
  return <><Morceau cle="scenarios" /><div className="sp-choix" role="group" aria-label="Choisir une année">{ANNEES.map((a, i) => <button key={a.nom} type="button" aria-pressed={i === n} onClick={() => setN(i)}>{a.nom}</button>)}</div><p className="sp-visite-resultat" role="status">{fr(ANNEES[n].dit)}</p></>;
}
function Accord() {
  const [fait, setFait] = useState<"oui" | "non" | null>(null);
  return <><Morceau cle="accord" /><div className="sp-choix"><button type="button" aria-pressed={fait === "oui"} onClick={() => setFait("oui")}>Je confirme</button><button type="button" aria-pressed={fait === "non"} onClick={() => setFait("non")}>Je corrige</button></div><p className="sp-visite-resultat" role="status">{fait === "oui" ? fr("C'est noté. La caisse baisse de 36 000 FCFA, le magasin gagne deux sacs et la parcelle prend la dépense.") : fait === "non" ? "Tu changes le montant ou l'objet. Rien n'a encore été enregistré." : "À toi : confirme la dépense de Kodjo, ou corrige-la."}</p></>;
}

const ETAPES: { nom: string; titre: string; texte: string; scene: ReactNode }[] = [
  { nom: "L'idée", titre: "Afi a un terrain et veut planter de la tomate.", texte: "On lui a dit que ça paie. Avant d'acheter la semence, elle ouvre Cultiso, entre ses propres prix et regarde trois années possibles. Les montants montrés ici sont fictifs. Touche chacune d'elles.", scene: <Annees /> },
  { nom: "Le choix", titre: "Elle met la tomate face au piment.", texte: "Même surface, mêmes repères. L'argent à réunir et le risque ne sont pas les mêmes. C'est à elle de choisir ce qu'elle peut porter.", scene: <Morceau cle="comparer" /> },
  { nom: "La journée", titre: "La campagne commence, chacun sait quoi faire.", texte: "Le plan est devenu une liste de tâches. Yao voit les siennes sur son téléphone. Afi voit ce qui est fait sans avoir à appeler.", scene: <Morceau cle="taches" /> },
  { nom: "La dépense", titre: "Kodjo a acheté deux sacs d'engrais.", texte: "Il a noté l'achat depuis le magasin. La dépense attend l'accord d'Afi avant d'entrer dans les comptes.", scene: <Accord /> },
  { nom: "La question", titre: "Les feuilles du bas jaunissent.", texte: "Afi pose la question à Cultisia. La réponse vient avec les documents consultés, pour qu'elle puisse vérifier.", scene: <Morceau cle="question" /> },
  { nom: "L'écart", titre: "La main-d'œuvre dépasse le budget.", texte: "Le prévu et le réel sont côte à côte. L'écart se voit pendant la campagne, quand on peut encore agir.", scene: <Morceau cle="planreel" /> },
  { nom: "La vente", titre: "L'acheteur annonce son prix. Afi connaît le sien.", texte: "Elle sait à partir de quel niveau ses dépenses sont couvertes. La discussion ne commence plus au hasard.", scene: <Morceau cle="seuil" /> },
];

export function VisiteGuidee() {
  const [n, setN] = useState(0);
  const titre = useRef<HTMLHeadingElement>(null);
  const aller = (i: number) => { setN(i); requestAnimationFrame(() => titre.current?.focus({ preventScroll: true })); };
  const e = ETAPES[n];
  const derniere = n === ETAPES.length - 1;
  return (
    <div className="sp-visite">
      <nav className="sp-visite-etapes" aria-label="Étapes de la visite">
        {ETAPES.map((x, i) => <button key={x.nom} type="button" aria-current={i === n ? "step" : undefined} className={i < n ? "sp-vu" : undefined} onClick={() => aller(i)}><i>{i < n ? <CheckIcon width={16} height={16} aria-hidden="true" /> : i + 1}</i><span>{x.nom}</span></button>)}
      </nav>
      <div className="sp-visite-scene" key={n}>
        <h2 ref={titre} tabIndex={-1}>{fr(e.titre)}</h2>
        <p>{fr(e.texte)}</p>
        {e.scene}
        <div className="sp-visite-pied">
          <button type="button" className="cs-btn cs-btn-text" disabled={n === 0} onClick={() => aller(n - 1)}><ArrowLeftIcon className="sp-ic-s" aria-hidden="true" />Retour</button>
          {derniere ? <BoutonAppel /> : <button type="button" className="cs-btn cs-btn-primary" onClick={() => aller(n + 1)}>{ETAPES[n + 1].nom}<ArrowRightIcon className="sp-ic-s" aria-hidden="true" /></button>}
        </div>
        <p className="sp-exemple">Afi, Yao et Kodjo sont inventés. Les montants sont des exemples de calcul.</p>
      </div>
    </div>
  );
}
