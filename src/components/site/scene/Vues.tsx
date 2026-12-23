import type { ReactNode } from "react";
import { BellIcon, BoxIcon, CalendarMinimalisticIcon, CheckIcon, FactoryIcon, FishIcon, LeafIcon, MapPointIcon, PawIcon, WalletMoneyIcon, ChecklistMinimalisticIcon, Widget4Icon, DocumentTextIcon, Chart2Icon } from "@solar-icons/react/linear";
import { formatNombre } from "@/components/ds/format";
import { Photo } from "@/components/site/Photo";
import { Visage, type Personne } from "./Personnes";

/*
 * Les cinq vues de la ferme d'exemple. Chacune reçoit l'étape `t` du récit et en déduit ce qu'elle montre.
 * Tomate 1 ha et 500 poulets : montants du moteur Projets (src/lib/demo/donnees/explorateur.json et référentiel de départ).
 * Prix : relevés publics du 31 août 2026.
 */
export type Activite = "Poulets" | "Tomate" | "Gari" | "Tilapia";
const ICONES_ACT = { Poulets: PawIcon, Tomate: LeafIcon, Gari: FactoryIcon, Tilapia: FishIcon } as const;

export const f = (n: number) => formatNombre(n);
export function Puce({ act }: { act: Activite }) {
  const I = ICONES_ACT[act];
  return <span className={`sc-act sc-act-${act.toLowerCase()}`}><I />{act}</span>;
}
export const Jauge = ({ v, ton = "vert" }: { v: number; ton?: "vert" | "or" | "rouge" | "doux" }) => <span className={`sc-jauge sc-jauge-${ton}`}><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, v))})` }} /></span>;

function Entete({ titre, onglets, actif, droite }: { titre: string; onglets?: [string, typeof BoxIcon][]; actif?: number; droite?: ReactNode }) {
  return (
    <div className="sc-tete">
      <p className="sc-titre">{titre}{droite}</p>
      {onglets ? <p className="sc-onglets">{onglets.map(([n, I], i) => <span key={n} data-cible={`onglet-${n}`} className={i === actif ? "sc-actif" : undefined}><I />{n}</span>)}</p> : null}
    </div>
  );
}

export function VueAccueil({ t }: { t: number }) {
  const valide = t >= 4;
  return (
    <>
      <Entete titre="Bonjour Afi" droite={<small>Mercredi, 7 h</small>} />
      <div className="sc-cartes">
        {([
          ["Poulets", "poules-batiment", "500 poulets", "Jour 24 sur 45", 24 / 45, "Tout va bien"],
          ["Tomate", "tomates", "Tomate, 1 ha", "Jour 42 sur 70", 42 / 70, "Dans les temps"],
          ["Gari", "champ-manioc", "Atelier gari", "Fournée 12, pressage", 0.5, "En cours"],
        ] as const).map(([a, photo, nom, jour, v, etat]) => (
          <div key={a} className="sc-carte">
            <Photo photo={photo} format="2x1" tailles="220px" decorative />
            <div><b>{nom}</b><small>{jour}</small><Jauge v={v} /><span className="sc-etat sc-etat-vert">{etat}</span></div>
          </div>
        ))}
      </div>
      <div className="sc-deux">
        <div className="sc-bloc">
          <p className="sc-bloc-titre">Aujourd&apos;hui <em>{valide ? 3 : 4}</em></p>
          <ul className="sc-liste">
            {([["Nourrir les poulets", "yao", "Fait à 6 h 30", true], ["Arroser la parcelle nord", "yao", "Avant 9 h", t >= 3], ["Presser la fournée 12", "koffi", "10 h", false], ["Peser vingt poulets", "koffi", "16 h", false]] as [string, Personne, string, boolean][]).map(([x, q, h, ok]) => (
              <li key={x} className={ok ? "sc-fait" : undefined}><span className="sc-coche">{ok ? <CheckIcon /> : null}</span><span>{x}</span><small>{h}</small><Visage qui={q} taille={22} /></li>
            ))}
          </ul>
        </div>
        <div className="sc-bloc">
          <p className="sc-bloc-titre">À décider <em>{t < 2 ? 1 : valide ? 1 : 2}</em></p>
          <ul className="sc-liste">
            {t >= 2 ? <li className="sc-entre-l"><span className="sc-ic-rond"><WalletMoneyIcon /></span><span><b>Engrais, 2 sacs</b><small>Kodjo, 36 000 FCFA</small></span><span data-cible="valider" className={`sc-etat ${valide ? "sc-etat-vert" : "sc-etat-or"}`}>{valide ? "Validé" : "À valider"}</span></li> : null}
            <li><span className="sc-ic-rond"><BoxIcon /></span><span><b>Aliment croissance</b><small>Reste 5 sacs</small></span><span className="sc-etat sc-etat-rouge">Bas</span></li>
          </ul>
        </div>
      </div>
    </>
  );
}

const ONGLETS_GESTION: [string, typeof BoxIcon][] = [["Tâches", ChecklistMinimalisticIcon], ["Tableau", Widget4Icon], ["Calendrier", CalendarMinimalisticIcon], ["Stocks", BoxIcon], ["Dépenses", WalletMoneyIcon]];

function Groupe({ nom, ton, n, children }: { nom: string; ton: "gris" | "bleu" | "vert"; n: number; children: ReactNode }) {
  return <><p className="sc-groupe"><span className={`sc-statut sc-statut-${ton}`}>{nom}</span><em key={n} className="sc-compte">{n}</em></p><ul className="sc-table">{children}</ul></>;
}
function Tache({ nom, act, qui, quand, etat, nouveau }: { nom: string; act: Activite; qui: Personne; quand: string; etat: "a" | "e" | "f"; nouveau?: boolean }) {
  return (
    <li className={`${etat === "f" ? "sc-fait" : ""}${nouveau ? " sc-nouveau" : ""}`}>
      <span className={`sc-coche sc-coche-${etat}`}>{etat === "f" ? <CheckIcon /> : null}</span>
      <span className="sc-nom">{nom}</span><Puce act={act} /><Visage qui={qui} taille={22} avecNom /><span className="sc-quand">{quand}</span>
    </li>
  );
}

function ColonneTaches({ nom, ton, n, cible, children }: { nom: string; ton: "gris" | "bleu" | "vert"; n: number; cible?: string; children: ReactNode }) {
  return <div className={`sc-pile sc-pile-${ton}`}><p className="sc-groupe"><span className={`sc-statut sc-statut-${ton}`}>{nom}</span><em key={n} className="sc-compte">{n}</em></p><ul data-cible={cible}>{children}</ul></div>;
}
function Carte({ nom, act, qui, quand, cible, nouveau }: { nom: string; act: Activite; qui: Personne; quand: string; cible?: string; nouveau?: boolean }) {
  return <li className={`sc-tuile${nouveau ? " sc-nouveau" : ""}`} data-cible={cible}><b>{nom}</b><Puce act={act} /><p><Visage qui={qui} taille={22} avecNom /><span className="sc-quand">{quand}</span></p></li>;
}

export function VueGestion({ t }: { t: number }) {
  const onglet = t < 5 ? 0 : t < 8 ? 1 : t < 10 ? 3 : 4;
  const livre = t >= 9;
  return (
    <>
      <Entete titre="Ma ferme" onglets={ONGLETS_GESTION} actif={onglet} />
      {onglet === 0 ? (
        <div className="sc-vue" key="t">
          <p className="sc-colonnes"><span>Tâche</span><span>Activité</span><span>Qui</span><span>Quand</span></p>
          <Groupe nom="En cours" ton="bleu" n={2}>
            <Tache nom="Nettoyer les abreuvoirs" act="Poulets" qui="yao" quand="Aujourd'hui" etat="e" />
            <Tache nom="Presser la fournée 12" act="Gari" qui="koffi" quand="Aujourd'hui" etat="e" />
          </Groupe>
          <Groupe nom="À faire" ton="gris" n={t >= 4 ? 4 : 3}>
            {t >= 4 ? <Tache nom="Acheter 10 sacs d'aliment" act="Poulets" qui="kodjo" quand="Jeudi" etat="a" nouveau /> : null}
            <Tache nom="Désherber entre les lignes" act="Tomate" qui="yao" quand="Jeudi" etat="a" />
            <Tache nom="Peser vingt poulets" act="Poulets" qui="koffi" quand="Vendredi" etat="a" />
            <Tache nom="Relever les plants malades" act="Tomate" qui="afi" quand="Samedi" etat="a" />
          </Groupe>
          <Groupe nom="Fait" ton="vert" n={2}>
            <Tache nom="Nourrir les poulets" act="Poulets" qui="yao" quand="6 h 30" etat="f" />
            <Tache nom="Payer la râpe" act="Gari" qui="edem" quand="Hier" etat="f" />
          </Groupe>
        </div>
      ) : onglet === 1 ? (
        <div className="sc-vue sc-tableau" key="b">
          <ColonneTaches nom="À faire" ton="gris" n={4}>
            <Carte nom="Acheter 10 sacs d'aliment" act="Poulets" qui="kodjo" quand="Jeudi" />
            <Carte nom="Désherber entre les lignes" act="Tomate" qui="yao" quand="Jeudi" />
            <Carte nom="Peser vingt poulets" act="Poulets" qui="koffi" quand="Vendredi" />
          </ColonneTaches>
          <ColonneTaches nom="En cours" ton="bleu" n={t >= 7 ? 1 : 2}>
            {t < 7 ? <Carte nom="Nettoyer les abreuvoirs" act="Poulets" qui="yao" quand="Aujourd'hui" cible="carte" /> : null}
            <Carte nom="Presser la fournée 12" act="Gari" qui="koffi" quand="Aujourd'hui" />
          </ColonneTaches>
          <ColonneTaches nom="Fait" ton="vert" n={t >= 7 ? 3 : 2} cible="fait">
            {t >= 7 ? <Carte nom="Nettoyer les abreuvoirs" act="Poulets" qui="yao" quand="9 h 02" nouveau /> : null}
            <Carte nom="Nourrir les poulets" act="Poulets" qui="yao" quand="6 h 30" />
            <Carte nom="Payer la râpe" act="Gari" qui="edem" quand="Hier" />
          </ColonneTaches>
        </div>
      ) : onglet === 3 ? (
        <div className="sc-vue" key="s">
          <p className="sc-colonnes sc-col-stock"><span>Article</span><span>Reste</span><span>Tient encore</span><span /></p>
          <ul className="sc-table sc-stock">
            {([
              ["Aliment croissance", "Poulets", livre ? 15 : 5, 15, "sacs", livre ? "14 jours" : "5 jours", livre ? "ok" : "bas"],
              ["Litière", "Poulets", 8, 12, "sacs", "3 semaines", "ok"],
              ["Engrais NPK", "Tomate", 6, 8, "sacs", "3 semaines", "ok"],
              ["Caisses de récolte", "Tomate", 40, 60, "caisses", "Une récolte", "ok"],
              ["Manioc frais", "Gari", 180, 500, "kg", "1 jour", "moyen"],
              ["Sacs de 25 kg", "Gari", 30, 40, "sacs", "5 fournées", "ok"],
            ] as [string, Activite, number, number, string, string, "ok" | "bas" | "moyen"][]).map(([a, act, n, max, u, duree, e]) => (
              <li key={a} className={a === "Aliment croissance" && livre ? "sc-touche" : undefined}>
                <span className="sc-nom">{a}</span><Puce act={act} /><span className="sc-reste"><b key={n} className="sc-compte-n">{n}</b> {u}</span>
                <Jauge v={n / max} ton={e === "ok" ? "vert" : e === "bas" ? "rouge" : "or"} />
                <span className="sc-quand">{duree}</span><span className={`sc-etat sc-etat-${e === "ok" ? "vert" : e === "bas" ? "rouge" : "or"}`}>{e === "ok" ? "Suffisant" : e === "bas" ? "À racheter" : "À surveiller"}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="sc-vue" key="d">
          <div className="sc-total"><div><small>Dépensé pour les 500 poulets</small><b>{f(947500)} FCFA</b></div><div><small>Prévu</small><b>{f(1272500)} FCFA</b></div></div>
          <ul className="sc-table sc-budget">
            {([["Poussins", 325000, 325000], ["Aliment", 510000, 660000], ["Vaccins et médicaments", 62500, 87500], ["Litière et désinfection", 50000, 50000], ["Main-d'œuvre", 0, 150000]] as [string, number, number][]).map(([n, r, p], i) => (
              <li key={n} className={i === 1 ? "sc-touche" : undefined}><span className="sc-nom">{n}</span><Jauge v={r / p} ton={r === p ? "doux" : "vert"} /><span className="sc-montant"><b>{f(r)}</b> sur {f(p)}</span></li>
            ))}
          </ul>
          <p className="sc-journal"><Visage qui="kodjo" taille={22} />Kodjo a noté 10 sacs d&apos;aliment, {f(165000)} FCFA<small>Jeudi</small></p>
        </div>
      )}
    </>
  );
}

const CHARGES: [string, number][] = [["Main-d'œuvre", 245000], ["Engrais et fumure", 95000], ["Terrain", 80000], ["Transport", 65000], ["Eau", 60000], ["Le reste", 90000]];
export function VueProjets({ t }: { t: number }) {
  return (
    <>
      <Entete titre="Tomate, 1 hectare" onglets={[["Résultat", Chart2Icon], ["Dépenses", WalletMoneyIcon], ["Dossier", DocumentTextIcon]]} actif={t < 5 ? 0 : t < 7 ? 1 : 2} />
      {t < 5 ? (
        <div className="sc-vue" key="r">
          <div className="sc-bandeau"><div><b>{t < 2 ? "Calcul en cours" : "Ce qu'il te reste après une année"}</b><small>70 jours de culture, vente au 3e mois</small></div><span>Estimation</span></div>
          <div className="sc-annees">
            {([["Mauvaise année", 115000, 2], ["Année normale", 565000, 3], ["Bonne année", 1165000, 4]] as const).map(([n, v, a]) => (
              <div key={n}><span className="sc-colonne"><i style={{ transform: `scaleY(${t >= a ? v / 1165000 : 0.015})` }} /></span><b>{t >= a ? f(v) : "..."}</b><small>{n}</small></div>
            ))}
          </div>
          <div className="sc-total sc-total-3"><div><small>À réunir au départ</small><b>{t >= 3 ? f(382667) : "..."}</b></div><div><small>Ventes prévues</small><b>{t >= 3 ? f(1200000) : "..."}</b></div><div><small>Risque</small><b>{t >= 4 ? "Moyen" : "..."}</b></div></div>
        </div>
      ) : t < 7 ? (
        <div className="sc-vue" key="d">
          <div className="sc-total"><div><small>Total des dépenses</small><b>{f(635000)} FCFA</b></div><div><small>Ventes prévues</small><b>{f(1200000)} FCFA</b></div></div>
          <ul className="sc-table sc-budget">{CHARGES.map(([n, v], i) => <li key={n} className={i === 0 && t >= 6 ? "sc-touche" : undefined}><span className="sc-nom">{n}</span><Jauge v={v / 245000} ton={i ? "doux" : "or"} /><span className="sc-montant"><b>{f(v)}</b></span></li>)}</ul>
        </div>
      ) : (
        <div className="sc-vue sc-dossier" key="p">
          <div className="sc-page"><small>Plan d&apos;affaires</small><b>Tomate de saison sèche</b><span /><span /><span /><i /><span /><span /></div>
          <ul className="sc-liste">{["Le projet et le porteur", "Le marché visé", "Le plan de production", "Dépenses et ventes", "L'argent en caisse, mois par mois", "Le financement demandé"].map((x) => <li key={x} className="sc-ok"><span className="sc-coche sc-coche-f"><CheckIcon /></span><span>{x}</span></li>)}</ul>
        </div>
      )}
    </>
  );
}

export function VueMarche({ t }: { t: number }) {
  const lignes: [string, number, string][] = [["Mango", 1800, "31 août"], ["Wahala", 1500, "31 août"]];
  return (
    <>
      <Entete titre="Haricot" droite={<small>FCFA le bol</small>} />
      <div className="sc-villes">
        {lignes.map(([v, p, d], i) => (
          <div key={v} className={t >= 3 && i === 0 ? "sc-choisi" : undefined}><span><MapPointIcon />{v}<small>{d}</small></span><Jauge v={t >= 2 ? p / 1800 : 0.02} ton={i ? "doux" : "vert"} /><b>{f(p)}</b></div>
        ))}
        <p className={`sc-ecart${t >= 3 ? " sc-vu" : ""}`}>300 francs d&apos;écart par bol, le même jour.</p>
      </div>
      <p className="sc-bloc-titre">Les autres produits, le même jour</p>
      <ul className="sc-table sc-prix">
        {([["Maïs", "Mango", 400], ["Maïs ancien", "Asrama", 350], ["Maïs nouveau", "Wahala", 250], ["Mil", "Asrama", 700], ["Soja", "Mango", 1200]] as [string, string, number][]).map(([p, v, n]) => (
          <li key={p}><span className="sc-nom">{p}</span><span className="sc-quand">{v}</span><span className="sc-quand">31 août 2026</span><b>{f(n)}</b></li>
        ))}
      </ul>
      {t >= 4 ? <p className="sc-journal sc-entre-l"><BellIcon />Alerte posée : préviens-moi si le haricot dépasse {f(1900)} à Mango</p> : null}
    </>
  );
}

export function VueCultisia({ t }: { t: number }) {
  return (
    <>
      <Entete titre="Ce que Cultisia a regardé" />
      <ul className="sc-liste sc-recherche">
        {([["Ta bande", "500 poulets, jour 24, 3 morts depuis le début", 1], ["Ton journal", "Aliment donné à 11 h 45", 2], ["Guide du poulet de chair", "Chapitre sur la chaleur", 2], ["Règle de prudence", "Des morts en série : appeler un vétérinaire", 3]] as const).map(([a, b, n]) => (
          <li key={a} className={t >= n ? "sc-ok" : "sc-attend"}><span className={`sc-coche${t >= n ? " sc-coche-f" : ""}`}>{t >= n ? <CheckIcon /> : null}</span><span><b>{a}</b><small>{b}</small></span></li>
        ))}
      </ul>
      <div className={`sc-bloc sc-conseil${t >= 3 ? " sc-vu" : ""}`}>
        <p className="sc-bloc-titre">À faire maintenant</p>
        <ul className="sc-liste">
          {["Changer l'eau, bien fraîche", "Ouvrir les côtés du bâtiment", "Attendre 17 h pour nourrir"].map((x, i) => <li key={x} data-cible={`conseil-${i}`} className={t >= 4 + i ? "sc-fait" : undefined}><span className="sc-coche">{t >= 4 + i ? <CheckIcon /> : null}</span><span>{x}</span><Visage qui="yao" taille={22} /></li>)}
        </ul>
      </div>
      <p className="sc-journal"><Visage qui="cultisia" taille={22} />Un vétérinaire peut relire cette réponse<small>Sur demande</small></p>
    </>
  );
}
