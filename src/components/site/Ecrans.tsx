import type { ReactNode } from "react";
import { CheckIcon, DocumentTextIcon, MapPointIcon, PaperclipIcon, UserCheckIcon, WalletMoneyIcon } from "@solar-icons/react/linear";
import { Origine } from "@/components/ds/Composants";
import { IconeCultisia } from "@/components/layout/IconeNav";
import { fr } from "@/lib/site/typo";
import { Cadre } from "./scene/Cadre";
import { PERSONNES, Visage, type Personne } from "./scene/Personnes";
import { f, Jauge, Puce, type Activite } from "./scene/Vues";

/*
 * Les morceaux d'interface du site public, chacun attaché à une idée d'une page. Une ferme inventée, dite comme telle.
 * Montants : moteur Projets (src/lib/demo/donnees/explorateur.json, « brouillon_ia »), donc toujours marqués « Estimation ».
 * Rien ici ne vient d'un vrai client ni du compte de démonstration privé.
 */
type LigneTache = [nom: string, qui: Personne, quand: string, fait?: boolean];
function Taches({ vue, act, lignes }: { vue: string; act: Activite; lignes: LigneTache[] }) {
  const faits = lignes.filter((l) => l[3]).length;
  return (
    <Cadre espace="gestion" vue={vue} droite={<span className="sc-m-compte">{faits} sur {lignes.length}</span>}>
      <Jauge v={faits / lignes.length} />
      <ul className="sc-liste sc-m-taches">
        {lignes.map(([n, q, h, ok]) => (
          <li key={n} className={ok ? "sc-fait" : undefined}>
            <span className="sc-coche">{ok ? <CheckIcon aria-hidden="true" /> : null}</span>
            <span><b>{n}</b><small>{PERSONNES[q].nom}, {h}</small></span><Visage qui={q} taille={28} />
          </li>
        ))}
      </ul>
      <p className="sc-m-pied"><Puce act={act} /></p>
    </Cadre>
  );
}

type Niveau = "ok" | "bas" | "moyen";
const DIT = { ok: "Suffisant", bas: "À racheter", moyen: "À surveiller" } as const;
const TON = { ok: "vert", bas: "rouge", moyen: "or" } as const;
function Stocks({ vue = "Stocks", lignes }: { vue?: string; lignes: [nom: string, n: number, max: number, unite: string, dit: string, etat: Niveau][] }) {
  return (
    <Cadre espace="gestion" vue={vue}>
      <ul className="sc-m-stock">
        {lignes.map(([n, v, max, u, d, e]) => (
          <li key={n}><span><b>{n}</b><small>{d}</small></span><span className="sc-m-nb"><b>{f(v)}</b> {u}</span><Jauge v={v / max} ton={TON[e]} /><span className={`sc-etat sc-etat-${TON[e]}`}>{DIT[e]}</span></li>
        ))}
      </ul>
    </Cadre>
  );
}

function Equipe({ lignes }: { lignes: [Personne, string, string][] }) {
  return (
    <Cadre espace="gestion" vue="Équipe" droite={<span className="sc-m-compte">{lignes.length} personnes</span>}>
      <ul className="sc-liste sc-m-equipe">
        {lignes.map(([q, poste, voit]) => <li key={q}><Visage qui={q} taille={36} /><span><b>{PERSONNES[q].nom}</b><small>{poste}</small></span><span className="sc-m-acces">{voit}</span></li>)}
      </ul>
    </Cadre>
  );
}

function Echange({ qui = "afi", question, sources, children, vue = "Conversation" }: { qui?: Personne; question: string; sources?: string[]; children: ReactNode; vue?: string }) {
  return (
    <Cadre espace="cultisia" vue={vue}>
      <div className="sc-m-dit"><Visage qui={qui} taille={32} /><div><b>{PERSONNES[qui].nom}</b><p>{fr(question)}</p></div></div>
      <div className="sc-m-dit sc-m-reponse">
        <Visage qui="cultisia" taille={32} />
        <div>
          <b>Cultisia</b>{children}
          {sources ? <p className="sc-m-sources"><span>Documents lus</span>{sources.map((s) => <span key={s}><DocumentTextIcon aria-hidden="true" />{s}</span>)}</p> : null}
        </div>
      </div>
    </Cadre>
  );
}

function Confirmation({ titre, qui, lignes, piece }: { titre: string; qui?: Personne; lignes: [string, string][]; piece?: string }) {
  return (
    <div className="sc-m-confirm">
      <p>{qui ? <Visage qui={qui} taille={28} /> : <IconeCultisia className="sp-ic" />}<b>{titre}</b></p>
      <dl>{lignes.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      {piece ? <span className="sc-m-piece"><PaperclipIcon aria-hidden="true" />{piece}</span> : null}
      <span className="sc-fiche-actions" aria-hidden="true"><i>Confirmer</i><em>Modifier</em></span>
    </div>
  );
}

const ANNEES: [string, number][] = [["Mauvaise année", 195000], ["Année normale", 645000], ["Bonne année", 1245000]];
function Scenarios() {
  return (
    <Cadre espace="projets" vue="Exemple : tomate" droite={<span className="sc-m-compte">Montants fictifs</span>}>
      <p className="sc-m-question">Ce qu&apos;il te reste après une année, en FCFA</p>
      <div className="sc-annees sc-m-annees">
        {ANNEES.map(([n, v]) => <div key={n}><span className="sc-colonne"><i style={{ transform: `scaleY(${v / 1245000})` }} /></span><b>{f(v)}</b><small>{n}</small></div>)}
      </div>
      <dl className="sc-m-reperes"><div><dt>À réunir au départ</dt><dd>{f(302667)}</dd></div><div><dt>Risque</dt><dd>Moyen</dd></div></dl>
    </Cadre>
  );
}

function PlanReel({ lignes }: { lignes: [string, number, number][] }) {
  const max = Math.max(...lignes.flatMap((l) => [l[1], l[2]]));
  return (
    <Cadre espace="gestion" vue="Prévu et réel" droite={<span className="sc-m-compte">FCFA</span>}>
      <ul className="sc-m-ecarts">
        {lignes.map(([n, p, r]) => (
          <li key={n}>
            <p><b>{n}</b><span className={`sc-etat sc-etat-${r > p ? "rouge" : "vert"}`}>{r > p ? `${f(r - p)} de trop` : `${f(p - r)} de moins`}</span></p>
            <span><small>Prévu</small><Jauge v={p / max} ton="doux" /><b>{f(p)}</b></span>
            <span><small>Réel</small><Jauge v={r / max} ton={r > p ? "rouge" : "vert"} /><b>{f(r)}</b></span>
          </li>
        ))}
      </ul>
    </Cadre>
  );
}

export const MORCEAUX = {
  scenarios: () => <Scenarios />,
  comparer: () => (
    <Cadre espace="projets" vue="Comparer" droite={<span className="sc-m-compte">Montants fictifs</span>}>
      <table className="sc-m-duel">
        <thead><tr><td /><th scope="col"><Puce act="Tomate" /></th><th scope="col"><span className="sc-act sc-act-poulets">Piment</span></th></tr></thead>
        <tbody>
          {([["À réunir", 302667, 293333], ["Mauvaise année", 195000, 242000], ["Année normale", 645000, 802000], ["Bonne année", 1245000, 1642000]] as const).map(([n, a, b]) => <tr key={n}><th scope="row">{n}</th><td>{f(a)}</td><td>{f(b)}</td></tr>)}
          <tr><th scope="row">Durée</th><td>70 jours</td><td>90 jours</td></tr>
          <tr><th scope="row">Risque</th><td><span className="sc-etat sc-etat-or">Moyen</span></td><td><span className="sc-etat sc-etat-or">Moyen</span></td></tr>
        </tbody>
      </table>
    </Cadre>
  ),
  dossier: () => (
    <Cadre espace="projets" vue="Dossier" droite={<span className="sc-etat sc-etat-vert">Prêt à relire</span>}>
      <div className="sc-dossier sc-m-dossier">
        <div className="sc-page"><small>Plan d&apos;affaires</small><b>Tomate de saison sèche</b><span /><span /><span /><i /><span /><span /></div>
        <ul className="sc-liste">{["Le projet et le porteur", "Le marché visé", "Le plan de production", "Dépenses et ventes", "La caisse, mois par mois", "Le financement demandé"].map((l) => <li key={l}><span className="sc-coche sc-coche-f"><CheckIcon aria-hidden="true" /></span><span>{l}</span></li>)}</ul>
      </div>
    </Cadre>
  ),
  planreel: () => <PlanReel lignes={[["Semences et engrais", 210000, 196000], ["Main-d'œuvre", 180000, 204000]]} />,
  taches: () => <Taches vue="Parcelle nord, aujourd'hui" act="Tomate" lignes={[["Arroser", "yao", "fait à 7 h 40", true], ["Désherber entre les lignes", "yao", "avant 11 h"], ["Relever les plants malades", "afi", "avec photo"]]} />,
  stocks: () => <Stocks lignes={[["Engrais NPK", 6, 8, "sacs", "Assez pour 3 semaines", "ok"], ["Semences de tomate", 2, 6, "sachets", "Une demi-parcelle", "moyen"], ["Caisses de récolte", 40, 60, "caisses", "Hangar", "ok"]]} />,
  equipe: () => <Equipe lignes={[["afi", "Propriétaire", "Tout"], ["koffi", "Responsable", "Sa campagne, son budget"], ["yao", "Terrain", "Ses tâches du jour"], ["edem", "Comptable", "Les finances"]]} />,
  prix: () => (
    <Cadre espace="marche" vue="Haricot" droite={<span className="sc-m-compte">31 août 2026</span>}>
      <div className="sc-villes sc-m-villes">
        {([["Mango", 1800], ["Wahala", 1500]] as const).map(([v, p], i) => <div key={v} className={i ? undefined : "sc-choisi"}><span><MapPointIcon aria-hidden="true" />{v}</span><Jauge v={p / 1800} ton={i ? "doux" : "vert"} /><b>{f(p)}</b></div>)}
      </div>
      <p className="sc-m-note">FCFA le bol. 300 francs d&apos;écart, le même jour.</p>
    </Cadre>
  ),
  seuil: () => (
    <Cadre espace="projets" vue="Ton prix minimum" droite={<span className="sc-m-compte">Montants fictifs</span>}>
      <div className="sc-m-seuil"><i /><span style={{ left: "46%" }}><b>46 %</b>des ventes : tes frais sont couverts</span></div>
      <dl className="sc-m-reperes"><div><dt>Dépenses</dt><dd>{f(555000)}</dd></div><div><dt>Ventes prévues</dt><dd>{f(1200000)}</dd></div><div><dt>Reste</dt><dd>{f(645000)}</dd></div></dl>
      <p className="sc-m-note">Pour 8&nbsp;000 kg, tes frais sont à 70 francs le kilo. En dessous, tu perds.</p>
    </Cadre>
  ),
  expert: () => (
    <Cadre espace="cultisia" vue="Avis d'expert" droite={<span className="sc-etat sc-etat-or">En étude</span>}>
      <ol className="sc-m-etapes">
        {([["Question posée", "Cultisia joint tes chiffres et tes photos", 2], ["Relue et envoyée par toi", "Rien ne part sans ton accord", 2], ["L'expert étudie ton dossier", "Il voit l'activité, les montants, tes observations", 1], ["Tu reçois son avis", "Il reste attaché à ton projet", 0]] as const).map(([a, b, e]) => (
          <li key={a} className={e === 1 ? "sc-m-ici" : e ? "sc-m-passe" : undefined}><span>{e === 2 ? <CheckIcon aria-hidden="true" /> : e ? <UserCheckIcon aria-hidden="true" /> : null}</span><div><b>{a}</b><small>{b}</small></div></li>
        ))}
      </ol>
    </Cadre>
  ),
  question: () => <Echange question="Pourquoi les feuilles du bas jaunissent ?" sources={["Fiche tomate", "Guide de fertilisation"]}><p>Souvent un manque d&apos;azote, ou un excès d&apos;eau. Regarde si le sol reste mouillé le soir avant de rajouter de l&apos;engrais.</p></Echange>,
  terrain: () => <Echange qui="yao" question="Mes poulets halètent à midi, que faire ?" sources={["Guide du poulet de chair"]}><p>Ils souffrent de la chaleur. Donne de l&apos;eau fraîche, fais circuler l&apos;air et évite de les nourrir aux heures chaudes. Si des morts surviennent, appelle un vétérinaire.</p></Echange>,
  lecture: () => (
    <Echange question="Est-ce que je tiens mon budget ?">
      <p>Oui, sur l&apos;ensemble. Une ligne dépasse&nbsp;: la main-d&apos;œuvre, de <b>{f(24000)}&nbsp;FCFA</b>.</p>
      <div className="sc-m-budget"><p><span>Dépensé</span><b>{f(412000)} sur {f(555000)}</b></p><Jauge v={412 / 555} /></div>
      <p className="sc-m-sources"><span>Documents lus</span><span><WalletMoneyIcon aria-hidden="true" />Journal de ta campagne</span></p>
    </Echange>
  ),
  saisie: () => <Echange qui="kodjo" question="J'ai payé 36 000 francs d'engrais ce matin."><p>Je te prépare la dépense.</p><Confirmation titre="Ajouter une dépense" lignes={[["Catégorie", "Semences et engrais"], ["Montant", "36 000 FCFA"], ["Pour", "Tomate, parcelle nord"]]} /></Echange>,
  accord: () => <Cadre espace="accueil" vue="À décider" droite={<span className="sc-etat sc-etat-or">Attend ton accord</span>}><Confirmation qui="kodjo" titre="Kodjo a noté une dépense" lignes={[["Objet", "Engrais, 2 sacs"], ["Montant", "36 000 FCFA"], ["Budget restant", "143 000 FCFA"]]} piece="Photo du reçu" /></Cadre>,
  sol: () => (
    <Cadre espace="projets" vue="Ton canton, ton sol" droite={<span className="sc-m-compte">373 cantons</span>}>
      <p className="sc-cherche"><MapPointIcon aria-hidden="true" />Choisis ton canton</p>
      <ul className="sc-liste">{["Les caractéristiques du sol", "Les variétés conseillées au Togo", "L'engrais, sac par sac"].map((x) => <li key={x}><span className="sc-coche sc-coche-f"><CheckIcon aria-hidden="true" /></span><span>{x}</span></li>)}</ul>
      <p className="sc-m-note">Doses en cours de validation par des spécialistes.</p>
    </Cadre>
  ),
  tachesVolaille: () => <Taches vue="500 poulets, aujourd'hui" act="Poulets" lignes={[["Donner l'aliment du matin", "yao", "fait à 6 h 30", true], ["Nettoyer les abreuvoirs", "yao", "avant 10 h"], ["Peser vingt poulets", "koffi", "à 16 h"]]} />,
  stocksVolaille: () => <Stocks vue="Magasin du poulailler" lignes={[["Aliment croissance", 5, 15, "sacs", "Assez pour 5 jours", "bas"], ["Litière", 8, 12, "sacs", "3 semaines", "ok"], ["Vaccins", 1, 2, "flacons", "Prochain rappel samedi", "moyen"]]} />,
  tachesEtang: () => <Taches vue="Étang 1, aujourd'hui" act="Tilapia" lignes={[["Nourrir le matin", "yao", "fait à 8 h", true], ["Noter la couleur de l'eau", "yao", "à midi"], ["Vérifier l'arrivée d'eau", "koffi", "avant 17 h"]]} />,
  stocksEtang: () => <Stocks vue="Étang 1, tilapia" lignes={[["Aliment restant", 7, 20, "sacs", "Assez pour 9 jours", "moyen"], ["Chaux agricole", 2, 4, "sacs", "Prochain vide", "ok"], ["Filets", 2, 2, "pièces", "Hangar", "ok"]]} />,
  projetEtang: () => (
    <Cadre espace="projets" vue="Exemple : tilapia" droite={<span className="sc-m-compte">Montants fictifs</span>}>
      <dl className="sc-m-reperes"><div><dt>À réunir au départ</dt><dd>{f(1280333)}</dd></div><div><dt>Un cycle</dt><dd>180 jours</dd></div></dl>
      <p className="sc-m-question">L&apos;aliment, de loin la première dépense</p>
      <ul className="sc-m-parts">{([["Aliment", 880000], ["Main-d'œuvre", 210000], ["Alevins", 175000], ["Pompe et filets", 165000], ["Chaux", 32000]] as const).map(([n, v], i) => <li key={n}><span>{n}</span><Jauge v={v / 880000} ton={i ? "doux" : "or"} /><b>{f(v)}</b></li>)}</ul>
    </Cadre>
  ),
  lotGari: () => (
    <Cadre espace="gestion" vue="Gari, fournée 12" droite={<span className="sc-etat sc-etat-vert">Terminée</span>}>
      <ol className="sc-m-flux">{([["Manioc", "500 kg"], ["Râpé et pressé", "2 jours"], ["Gari", "110 kg"]] as const).map(([a, b]) => <li key={a}><b>{b}</b><small>{a}</small></li>)}</ol>
      <div className="sc-m-budget"><p><span>Pour 100 kg de manioc</span><b>22 kg de gari</b></p><Jauge v={22 / 30} /></div>
      <p className="sc-m-note">La fournée 11 avait donné 24 kg. Racines plus humides&nbsp;?</p>
    </Cadre>
  ),
  equipeCoop: () => <Equipe lignes={[["akossiwa", "Présidente", "L'ensemble"], ["komi", "Magasinier", "Les stocks"], ["essi", "Trésorière", "La caisse et le budget"], ["yao", "Terrain", "Ses tâches du jour"]]} />,
  provenance: () => (
    <Cadre espace="projets" vue="D'où vient ce chiffre ?">
      <ul className="sc-liste sc-m-prov">
        {([["Prix de l'engrais", <Origine key="r" kind="reference" />], ["Rendement attendu", <Origine key="e" kind="estimation" />], ["Main-d'œuvre", <Origine key="a" kind="ajustee" />], ["Loyer du terrain", <Origine key="s" kind="saisie" />]] as [string, ReactNode][]).map(([a, o]) => <li key={a}><DocumentTextIcon aria-hidden="true" /><span>{a}</span>{o}</li>)}
      </ul>
    </Cadre>
  ),
} satisfies Record<string, () => ReactNode>;
export type CleMorceau = keyof typeof MORCEAUX;
export function Morceau({ cle }: { cle: CleMorceau }) {
  const M = MORCEAUX[cle];
  return <M />;
}
