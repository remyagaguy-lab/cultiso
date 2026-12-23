import type { ReactNode } from "react";
import { CheckIcon } from "@solar-icons/react/linear";
import { PERSONNES, Visage, type Personne } from "./Personnes";

export interface Message {
  /** Étape à partir de laquelle le message est visible. */
  a: number;
  qui: Personne | "cultisia";
  heure: string;
  texte: ReactNode;
  /** Fiche à confirmer : rien n'est enregistré sans accord. `ok` : étape où l'accord est donné. */
  fiche?: { titre: string; lignes: [string, string][]; ok: number; par: string };
  sources?: string[];
}

const At = () => <b className="sc-at">@Cultisia</b>;

export const FILS: Record<"accueil" | "gestion" | "projets" | "marche" | "cultisia", { canal: string; messages: Message[] }> = {
  accueil: {
    canal: "Équipe",
    messages: [
      { a: 0, qui: "yao", heure: "6 h 40", texte: <>Poulets nourris. Tout le monde va bien ce matin.</> },
      { a: 1, qui: "kodjo", heure: "7 h 05", texte: <><At /> j&apos;ai payé 2 sacs d&apos;engrais, 36&nbsp;000 francs.</> },
      { a: 2, qui: "cultisia", heure: "7 h 05", texte: <>J&apos;ai préparé la dépense. Il manque l&apos;accord d&apos;Afi.</>, fiche: { titre: "Dépense à valider", lignes: [["Pour", "Tomate"], ["Montant", "36 000 FCFA"]], ok: 4, par: "Validé par Afi" } },
      { a: 5, qui: "afi", heure: "7 h 12", texte: <>C&apos;est bon pour moi. Bonne journée à tous.</> },
    ],
  },
  gestion: {
    canal: "Équipe",
    messages: [
      { a: 0, qui: "koffi", heure: "8 h 14", texte: <><At /> il reste combien de sacs d&apos;aliment&nbsp;?</> },
      { a: 1, qui: "cultisia", heure: "8 h 14", texte: <>Il en reste <b>5</b>. À ce rythme, il n&apos;y en aura plus <b>dimanche</b>.</>, sources: ["Stocks"] },
      { a: 2, qui: "afi", heure: "8 h 16", texte: <><At /> prévois l&apos;achat de 10 sacs jeudi, avec Kodjo.</> },
      { a: 3, qui: "cultisia", heure: "8 h 16", texte: <>Voici la tâche. Je l&apos;ajoute&nbsp;?</>, fiche: { titre: "Acheter 10 sacs d'aliment", lignes: [["Pour", "Kodjo"], ["Quand", "Jeudi"]], ok: 4, par: "Ajoutée par Afi" } },
      { a: 7, qui: "yao", heure: "9 h 02", texte: <>Abreuvoirs nettoyés.</> },
      { a: 8, qui: "kodjo", heure: "Jeudi", texte: <>Les 10 sacs sont au magasin. 165&nbsp;000 francs.</> },
      { a: 10, qui: "cultisia", heure: "Jeudi", texte: <>Stock et budget à jour. L&apos;aliment tient encore <b>14 jours</b>.</>, sources: ["Stocks", "Dépenses"] },
    ],
  },
  projets: {
    canal: "Nouveau projet",
    messages: [
      { a: 0, qui: "afi", heure: "18 h 20", texte: <><At /> si on ajoutait un hectare de tomate, ça donnerait quoi&nbsp;?</> },
      { a: 1, qui: "cultisia", heure: "18 h 20", texte: <>Je lance le calcul avec trois années&nbsp;: une mauvaise, une normale, une bonne.</> },
      { a: 4, qui: "cultisia", heure: "18 h 21", texte: <>Il faut réunir <b>382&nbsp;667&nbsp;FCFA</b> au départ. Une mauvaise année laisse encore <b>115&nbsp;000</b>, si les dépenses sont tenues.</>, sources: ["Fiche tomate"] },
      { a: 6, qui: "edem", heure: "18 h 30", texte: <>La main-d&apos;œuvre pèse le plus lourd. Je vérifie les prix de la zone.</> },
    ],
  },
  marche: {
    canal: "Vente",
    messages: [
      { a: 0, qui: "koffi", heure: "10 h 02", texte: <><At /> où vendre notre haricot&nbsp;?</> },
      { a: 1, qui: "cultisia", heure: "10 h 02", texte: <>Je compare les relevés du même jour.</> },
      { a: 3, qui: "cultisia", heure: "10 h 03", texte: <><b>Mango</b> paie 300 francs de plus le bol que Wahala. Compte la route avant de partir.</>, sources: ["Relevés du 31 août 2026"] },
      { a: 5, qui: "afi", heure: "10 h 08", texte: <>Kodjo, demande le prix du transport jusqu&apos;à Mango.</> },
    ],
  },
  cultisia: {
    canal: "Bande de poulets",
    messages: [
      { a: 0, qui: "yao", heure: "12 h 31", texte: <><At /> les poulets halètent, ils ouvrent le bec.</> },
      { a: 1, qui: "cultisia", heure: "12 h 31", texte: <>Je regarde ta bande et mes documents.</> },
      { a: 3, qui: "cultisia", heure: "12 h 32", texte: <>Ils ont trop chaud. Eau fraîche tout de suite, air qui circule, pas d&apos;aliment avant la fin de l&apos;après-midi.</>, sources: ["Guide du poulet de chair"] },
      { a: 5, qui: "afi", heure: "12 h 40", texte: <>Merci. Je préviens aussi le vétérinaire.</> },
    ],
  },
};

export function Fil({ cle, t }: { cle: keyof typeof FILS; t: number }) {
  const { canal, messages } = FILS[cle];
  const vus = messages.filter((m) => m.a <= t);
  const suivant = messages.find((m) => m.a === t + 1);
  return (
    <div className="sc-fil">
      <p className="sc-fil-tete"><span>#</span>{canal}</p>
      <div className="sc-fil-corps">
        {vus.map((m) => (
          <div key={m.a} className={`sc-msg${m.a === 0 ? "" : " sc-entre"}`}>
            <div>
              <Visage qui={m.qui} taille={24} />
              <div>
                <p className="sc-msg-nom">{m.qui === "cultisia" ? "Cultisia" : PERSONNES[m.qui].nom}<small>{m.heure}</small></p>
                <p>{m.texte}</p>
                {m.fiche ? (
                  <div className={`sc-fiche${t >= m.fiche.ok ? " sc-fiche-ok" : ""}`}>
                    <b>{m.fiche.titre}</b>
                    <dl>{m.fiche.lignes.map(([x, y]) => <div key={x}><dt>{x}</dt><dd>{y}</dd></div>)}</dl>
                    {t >= m.fiche.ok ? <span className="sc-fiche-fait"><CheckIcon />{m.fiche.par}</span> : <span className="sc-fiche-actions"><i data-cible="confirmer">Confirmer</i><em>Modifier</em></span>}
                  </div>
                ) : null}
                {m.sources ? <p className="sc-sources">{m.sources.map((s) => <span key={s}>{s}</span>)}</p> : null}
              </div>
            </div>
          </div>
        ))}
        {suivant?.qui === "cultisia" ? <p className="sc-ecrit"><Visage qui="cultisia" taille={24} /><i /><i /><i /></p> : null}
      </div>
      <p className="sc-saisie">Écrire à l&apos;équipe<span>@Cultisia</span></p>
    </div>
  );
}
