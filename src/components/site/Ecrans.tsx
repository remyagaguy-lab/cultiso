import { fr } from "@/lib/site/typo";
import type { ReactNode } from "react";
import { CheckIcon, MicrophoneIcon, ArrowRightIcon } from "@solar-icons/react/linear";
import { Badge, Origine, PlanReel } from "@/components/ds/Composants";
import { formatNombre } from "@/components/ds/format";
import { IconeCultisia } from "@/components/layout/IconeNav";

/*
 * Les écrans d'illustration du site public : une ferme inventée, dite comme telle sous chaque écran.
 * Tomate, 1 ha : les montants sont ceux du moteur Projets (src/lib/demo/donnees/explorateur.json, statut « brouillon_ia »),
 * donc toujours marqués « Estimation ». Rien ici ne vient d'un vrai client ni du compte de démonstration privé.
 */
export type CleEcran = "accueil" | "gestion" | "cultisia" | "projets" | "marche";

const F = ({ n, u = "FCFA" }: { n: number; u?: string }) => <span className="cs-num sp-nb">{formatNombre(n)}<small>{` ${u}`}</small></span>;

function Tete({ titre, texte, droite }: { titre: string; texte: string; droite?: ReactNode }) {
  return (
    <div className="sp-e-tete">
      <div><p className="sp-e-titre">{titre}</p><p className="sp-e-texte">{texte}</p></div>
      {droite}
    </div>
  );
}

export function Taches({ lignes }: { lignes: [string, string, boolean?][] }) {
  return (
    <ul className="sp-taches">
      {lignes.map(([t, d, fait]) => (
        <li key={t} className={fait ? "sp-fait" : undefined}>
          <span className="sp-rond">{fait ? <CheckIcon aria-hidden="true" /> : null}</span>
          <span><b>{t}</b><small>{d}</small></span>
        </li>
      ))}
    </ul>
  );
}

const SCENARIOS = [
  { nom: "Mauvaise année", valeur: 115000 },
  { nom: "Année réaliste", valeur: 565000 },
  { nom: "Bonne année", valeur: 1165000 },
];

export function Scenarios() {
  const max = 1165000;
  return (
    <div className="sp-scen">
      {SCENARIOS.map((s, i) => (
        <div key={s.nom} className={`sp-scen-ligne${i === 1 ? " sp-scen-fort" : ""}`}>
          <span>{s.nom}</span>
          <span className="sp-scen-piste"><i style={{ width: `${(s.valeur / max) * 100}%` }} /></span>
          <F n={s.valeur} />
        </div>
      ))}
    </div>
  );
}

export function Prix({ lignes }: { lignes: [string, string, number, string][] }) {
  return (
    <ul className="sp-prix">
      {lignes.map(([p, m, v, u]) => (
        <li key={p + m}><span><b>{p}</b><small>{m}</small></span><F n={v} u={u} /></li>
      ))}
    </ul>
  );
}

export function Echange({ question, children, sources }: { question: string; children: ReactNode; sources?: string[] }) {
  return (
    <div className="sp-echange">
      <p className="sp-bulle-moi">{fr(question)}</p>
      <div className="sp-reponse">
        <IconeCultisia className="sp-ic" />
        <div>
          {children}
          {sources ? <p className="sp-sources"><span>Sources</span>{sources.map((s) => <span key={s} className="sp-source">{s}</span>)}</p> : null}
        </div>
      </div>
    </div>
  );
}

export function Confirmation({ titre, lignes }: { titre: string; lignes: [string, string][] }) {
  return (
    <div className="sp-confirm">
      <p>{titre}</p>
      <dl>{lignes.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
      <span className="sp-confirm-actions" aria-hidden="true"><b>Confirmer</b><i>Modifier</i></span>
    </div>
  );
}

function EcranAccueil() {
  return (
    <>
      <Tete titre="Bonjour Afi" texte="La tomate suit le plan. Une dépense attend ton accord." droite={<Badge tone="vert" dot>Campagne en cours</Badge>} />
      <div className="sp-e-chiffres">
        <div><small>Dépensé</small><F n={412000} /></div>
        <div><small>Budget prévu</small><F n={635000} /></div>
        <div><small>Tâches du jour</small><F n={3} u="à faire" /></div>
      </div>
      <div className="sp-e-duo">
        <div className="sp-e-bloc">
          <p className="sp-e-sous">À faire aujourd&apos;hui</p>
          <Taches lignes={[["Arroser la parcelle nord", "Avant 9 h", true], ["Désherber entre les lignes", "Parcelle nord"], ["Relever les plants malades", "Avec photo"]]} />
        </div>
        <div className="sp-e-bloc">
          <p className="sp-e-sous">À décider</p>
          <Confirmation titre="Kodjo a noté une dépense" lignes={[["Objet", "Engrais, 2 sacs"], ["Montant", "36 000 FCFA"]]} />
        </div>
      </div>
    </>
  );
}

function EcranGestion() {
  return (
    <>
      <Tete titre="Tomate, parcelle nord" texte="Campagne de saison sèche, jour 42 sur 70" droite={<Badge tone="vert" dot>Dans les temps</Badge>} />
      <ol className="sp-frise">
        {["Pépinière", "Repiquage", "Entretien", "Récolte", "Vente"].map((e, i) => (
          <li key={e} className={i < 2 ? "sp-passe" : i === 2 ? "sp-present" : undefined}><i>{i < 2 ? <CheckIcon aria-hidden="true" /> : i + 1}</i>{e}</li>
        ))}
      </ol>
      <div className="sp-e-duo sp-e-duo-egal">
        <PlanReel label="Semences et engrais" prevu={210000} reel={196000} unit="FCFA" />
        <PlanReel label="Main-d'œuvre" prevu={180000} reel={204000} unit="FCFA" />
      </div>
      <p className="sp-note-ecran">La main-d&apos;œuvre dépasse le prévu. Le désherbage a pris deux jours de plus.</p>
    </>
  );
}

function EcranCultisia() {
  return (
    <div className="sp-e-chat">
      <Echange question="J'ai payé 36 000 francs d'engrais ce matin." sources={undefined}>
        <p>C&apos;est noté, je te prépare la dépense. Vérifie avant d&apos;enregistrer.</p>
        <Confirmation titre="Ajouter une dépense" lignes={[["Catégorie", "Semences et engrais"], ["Montant", "36 000 FCFA"], ["Campagne", "Tomate, parcelle nord"]]} />
      </Echange>
      <Echange question="Pourquoi les feuilles du bas jaunissent ?" sources={["Fiche tomate", "Guide de fertilisation"]}>
        <p>Souvent un manque d&apos;azote, ou un excès d&apos;eau. Regarde si le sol reste mouillé le soir. Si oui, espace les arrosages avant de rajouter de l&apos;engrais.</p>
      </Echange>
      <p className="sp-saisie" aria-hidden="true">Pose ta question<MicrophoneIcon /></p>
    </div>
  );
}

function EcranProjets() {
  return (
    <>
      <Tete titre="Tomate, 1 hectare" texte="Une campagne de 70 jours" droite={<Origine kind="estimation" />} />
      <div className="sp-e-chiffres">
        <div><small>À réunir au départ</small><F n={382667} /></div>
        <div><small>Ventes prévues</small><F n={1200000} /></div>
        <div><small>Risque</small><span className="sp-nb">Moyen</span></div>
      </div>
      <div className="sp-e-bloc">
        <p className="sp-e-sous">Ce qu&apos;il te reste après une année</p>
        <Scenarios />
      </div>
      <p className="sp-note-ecran">Même une mauvaise année laisse un gain, à condition de tenir les charges prévues.</p>
    </>
  );
}

function EcranMarche() {
  return (
    <>
      <Tete titre="Cours des prix" texte="Relevés du 31 août 2026" droite={<Badge tone="neutre">Accès libre</Badge>} />
      <div className="sp-e-duo sp-e-duo-egal">
        <div className="sp-e-bloc">
          <p className="sp-e-sous">Maïs nouveau et ancien</p>
          <Prix lignes={[["Maïs nouveau", "Wahala", 250, "FCFA / bol"], ["Maïs ancien", "Wahala", 325, "FCFA / bol"], ["Maïs ancien", "Asrama", 350, "FCFA / bol"], ["Maïs", "Mango", 400, "FCFA / bol"]]} />
        </div>
        <div className="sp-e-bloc">
          <p className="sp-e-sous">Haricot, mil et soja</p>
          <Prix lignes={[["Haricot", "Wahala", 1500, "FCFA / bol"], ["Haricot", "Mango", 1800, "FCFA / bol"], ["Mil", "Asrama", 700, "FCFA / bol"], ["Soja", "Mango", 1200, "FCFA / bol"]]} />
        </div>
      </div>
      <p className="sp-note-ecran">Le même jour, le haricot se vendait 300&nbsp;FCFA de plus le bol à Mango qu&apos;à Wahala.</p>
    </>
  );
}

export const ECRANS: Record<CleEcran, () => ReactNode> = {
  accueil: EcranAccueil, gestion: EcranGestion, cultisia: EcranCultisia, projets: EcranProjets, marche: EcranMarche,
};

function Equipe({ lignes }: { lignes: [string, string, string][] }) {
  return (
    <div className="sp-m">
      <p className="sp-e-sous">Qui voit quoi</p>
      <ul className="sp-equipe">
        {lignes.map(([n, p, v]) => <li key={n}><span className="sp-init">{n[0]}</span><span><b>{n}</b><small>{p}</small></span><span className="sp-voit">{v}</span></li>)}
      </ul>
    </div>
  );
}

/** Petits morceaux d'interface, chacun attaché à une idée d'une page. */
export const MORCEAUX = {
  scenarios: () => <div className="sp-m"><p className="sp-e-sous">Tomate, 1 hectare</p><Scenarios /><Origine kind="estimation" /></div>,
  comparer: () => (
    <div className="sp-m">
      <table className="sp-comparer">
        <thead><tr><td /><th scope="col">Tomate</th><th scope="col">Piment</th></tr></thead>
        <tbody>
          <tr><th scope="row">À réunir</th><td>382 667</td><td>373 333</td></tr>
          <tr><th scope="row">Reste, an 1</th><td>565 000</td><td>722 000</td></tr>
          <tr><th scope="row">Risque</th><td>Moyen</td><td>Moyen</td></tr>
        </tbody>
      </table>
      <Origine kind="estimation">Estimation, 1 ha, en FCFA</Origine>
    </div>
  ),
  dossier: () => (
    <div className="sp-m sp-feuille">
      <p className="sp-feuille-titre">Plan d&apos;affaires</p>
      <p className="sp-e-texte">Tomate de saison sèche, 1 hectare</p>
      <ul>{["Le projet et le porteur", "Le marché visé", "Le plan de production", "Les dépenses et les ventes", "L'argent en caisse, mois par mois", "Le financement demandé"].map((l) => <li key={l}><CheckIcon aria-hidden="true" />{l}</li>)}</ul>
    </div>
  ),
  planreel: () => <div className="sp-m sp-m-nu"><PlanReel label="Semences et engrais" prevu={210000} reel={196000} unit="FCFA" /><PlanReel label="Main-d'œuvre" prevu={180000} reel={204000} unit="FCFA" /></div>,
  taches: () => <div className="sp-m"><p className="sp-e-sous">Aujourd&apos;hui, parcelle nord</p><Taches lignes={[["Arroser", "Fait par Yao à 7 h 40", true], ["Désherber entre les lignes", "Confié à Yao"], ["Relever les plants malades", "Confié à Afi"]]} /></div>,
  stocks: () => <div className="sp-m"><p className="sp-e-sous">Stocks</p><Prix lignes={[["Engrais NPK", "Magasin, assez pour 3 semaines", 6, "sacs"], ["Semences de tomate", "Magasin", 2, "sachets"], ["Caisses de récolte", "Hangar", 40, "caisses"]]} /></div>,
  equipe: () => <Equipe lignes={[["Afi", "Propriétaire", "Tout"], ["Koffi", "Responsable", "Sa campagne et son budget"], ["Yao", "Terrain", "Ses tâches du jour"], ["Edem", "Comptable", "Les finances"]]} />,
  prix: () => <div className="sp-m"><p className="sp-e-sous">Haricot, 31 août 2026</p><Prix lignes={[["Mango", "Relevé", 1800, "FCFA / bol"], ["Wahala", "Relevé", 1500, "FCFA / bol"]]} /></div>,
  seuil: () => (
    <div className="sp-m">
      <p className="sp-e-sous">Ton prix minimum</p>
      <div className="sp-seuil"><i style={{ width: "53%" }} /><b style={{ left: "53%" }}>Charges couvertes</b></div>
      <p className="sp-e-texte">Avec 635&nbsp;000&nbsp;FCFA de dépenses pour 1&nbsp;200&nbsp;000&nbsp;FCFA de ventes prévues, tu rentres dans tes frais à 53&nbsp;% des ventes. Au-delà, tu gagnes de l&apos;argent.</p>
      <Origine kind="estimation" />
    </div>
  ),
  expert: () => (
    <div className="sp-m">
      <p className="sp-e-sous">Demande envoyée</p>
      <ol className="sp-etapes">
        <li className="sp-passe"><b>Tu poses ta question</b><small>Cultisia prépare le résumé et joint tes chiffres</small></li>
        <li className="sp-passe"><b>Tu relis et tu envoies</b><small>Rien ne part sans ton accord</small></li>
        <li className="sp-present"><b>L&apos;expert étudie ton dossier</b><small>Il voit l&apos;activité, les montants, tes observations</small></li>
        <li><b>Tu reçois son avis</b><small>Il reste attaché à ton projet</small></li>
      </ol>
    </div>
  ),
  question: () => <div className="sp-m sp-m-chat"><Echange question="Pourquoi les feuilles du bas jaunissent ?" sources={["Fiche tomate", "Guide de fertilisation"]}><p>Souvent un manque d&apos;azote, ou un excès d&apos;eau. Regarde si le sol reste mouillé le soir avant de rajouter de l&apos;engrais.</p></Echange></div>,
  terrain: () => <div className="sp-m sp-m-chat"><Echange question="Mes poulets halètent à midi, que faire ?" sources={["Guide du poulet de chair"]}><p>Ils souffrent de la chaleur. Donne de l&apos;eau fraîche, fais circuler l&apos;air et évite de les nourrir aux heures chaudes. Si des morts surviennent, appelle un vétérinaire.</p></Echange></div>,
  lecture: () => <div className="sp-m sp-m-chat"><Echange question="Est-ce que je tiens mon budget ?" sources={["Journal de ta campagne"]}><p>Oui, sur l&apos;ensemble. Tu as dépensé <b>412&nbsp;000&nbsp;FCFA</b> sur 635&nbsp;000 prévus. Une ligne dépasse : la main-d&apos;œuvre, de <b>24&nbsp;000&nbsp;FCFA</b>.</p></Echange></div>,
  saisie: () => <div className="sp-m sp-m-chat"><Echange question="J'ai payé 36 000 francs d'engrais ce matin."><p>Je te prépare la dépense.</p><Confirmation titre="Ajouter une dépense" lignes={[["Catégorie", "Semences et engrais"], ["Montant", "36 000 FCFA"]]} /></Echange></div>,
  accord: () => <div className="sp-m"><p className="sp-e-sous">À décider</p><Confirmation titre="Kodjo a noté une dépense" lignes={[["Objet", "Engrais, 2 sacs"], ["Montant", "36 000 FCFA"]]} /></div>,
  sol: () => <div className="sp-m"><p className="sp-e-sous">Ton canton, ton sol</p><p className="sp-e-texte">Choisis ton canton. Cultiso affiche les caractéristiques du sol, puis les variétés conseillées au Togo et leur engrais.</p><p className="sp-lien-ligne">373 cantons du Togo<ArrowRightIcon aria-hidden="true" /></p><Origine kind="estimation">Doses en cours de validation</Origine></div>,
  tachesVolaille: () => <div className="sp-m"><p className="sp-e-sous">Aujourd&apos;hui, bande de 500 poulets</p><Taches lignes={[["Donner l'aliment du matin", "Fait par Yao à 6 h 30", true], ["Nettoyer les abreuvoirs", "Confié à Yao"], ["Peser vingt poulets", "Confié à Afi"]]} /></div>,
  stocksVolaille: () => <div className="sp-m"><p className="sp-e-sous">Stocks du poulailler</p><Prix lignes={[["Aliment croissance", "Assez pour 5 jours", 12, "sacs"], ["Litière", "Hangar", 8, "sacs"], ["Abreuvoirs de rechange", "Magasin", 4, "pièces"]]} /></div>,
  tachesEtang: () => <div className="sp-m"><p className="sp-e-sous">Aujourd&apos;hui, étang 1</p><Taches lignes={[["Nourrir le matin", "Fait par Yao à 8 h", true], ["Noter la couleur de l'eau", "Confié à Yao"], ["Vérifier l'arrivée d'eau", "Confié à Afi"]]} /></div>,
  stocksEtang: () => <div className="sp-m"><p className="sp-e-sous">Étang 1, tilapia</p><Prix lignes={[["Alevins mis en charge", "Début du cycle", 5000, "alevins"], ["Aliment restant", "Assez pour 9 jours", 7, "sacs"], ["Filets", "Hangar", 2, "pièces"]]} /></div>,
  projetEtang: () => <div className="sp-m"><p className="sp-e-sous">Tilapia, un étang de 5 000 alevins</p><Prix lignes={[["À réunir au départ", "Avant la première vente", 1280333, "FCFA"], ["Durée d'un cycle", "De l'alevin à la pêche", 180, "jours"]]} /><Origine kind="estimation" /></div>,
  lotGari: () => <div className="sp-m"><p className="sp-e-sous">Gari, fournée 12</p><Prix lignes={[["Manioc acheté", "Ce qui entre", 500, "kg"], ["Gari obtenu", "Ce qui sort", 110, "kg"], ["Rendement", "Pour 100 kg de manioc", 22, "kg"]]} /></div>,
  equipeCoop: () => <Equipe lignes={[["Akossiwa", "Présidente", "L'ensemble"], ["Komi", "Magasinier", "Les stocks"], ["Essi", "Trésorière", "La caisse et le budget"], ["Yao", "Terrain", "Ses tâches du jour"]]} />,
  provenance: () => <div className="sp-m sp-prov"><Origine kind="reference" /><Origine kind="estimation" /><Origine kind="ajustee" /><Origine kind="saisie" /><Origine kind="cultisia" /></div>,
} satisfies Record<string, () => ReactNode>;
export type CleMorceau = keyof typeof MORCEAUX;
export function Morceau({ cle }: { cle: CleMorceau }) {
  const M = MORCEAUX[cle];
  return <M />;
}
