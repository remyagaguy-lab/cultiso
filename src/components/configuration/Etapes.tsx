"use client";

import { useState, type ComponentType, type ReactNode } from "react";
import { AddCircleIcon, BuildingsIcon, CartLarge2Icon, CaseMinimalisticIcon, CheckCircleIcon, ChefHatIcon, CloseCircleIcon, DeliveryIcon, LeafIcon, LetterIcon, Rocket2Icon, ShopIcon, SquareAcademicCapIcon } from "@solar-icons/react/linear";
import {
  FORMES_ENTREPRISE, GROUPES_INTENTIONS, INTENTIONS, LIBELLE_ETAT_FILIERE, UNITES_TAILLE, UNITE_PAR_DEFAUT, SUITES, intentionEnAttente,
  type CodeIntention, type EtatFiliere, type FiliereSaisie, type TypeActivite,
} from "@/domaines/entreprise/intentions";
import { useRubriques } from "@/components/ui/Rubriques";
import { FAMILLES_FILIERES } from "@/domaines/entreprise/filieres-proposees";
import { REGIONS, VILLES, lirePhraseConfiguration } from "@/domaines/entreprise/phrase-configuration";
import type { Brouillon } from "./brouillon";

export interface PropsEtape { b: Brouillon; changer: (c: Partial<Brouillon>) => void }

const ICONES: Record<CodeIntention, ComponentType<{ className?: string }>> = {
  I1: CartLarge2Icon, I2: LeafIcon, I3: ShopIcon, I4: ChefHatIcon, I5: Rocket2Icon, I6: SquareAcademicCapIcon, I7: CaseMinimalisticIcon, I8: DeliveryIcon, I9: LetterIcon, I10: BuildingsIcon,
};

function Pastille({ actif, onClick, children }: { actif: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" className="cf-pastille" aria-pressed={actif} onClick={onClick}>{children}</button>;
}

function Champ({ label, facultatif, children }: { label: string; facultatif?: boolean; children: ReactNode }) {
  return <label className="cf-champ"><span>{label}{facultatif ? <small>facultatif</small> : null}</span>{children}</label>;
}

/* 1. Ce que la personne veut faire */
export function EtapeIntentions({ b, changer }: PropsEtape) {
  const [ouverte, setOuverte] = useState(false);
  const ouvert = useRubriques();
  const [phrase, setPhrase] = useState("");
  const [echo, setEcho] = useState("");
  const basculer = (code: CodeIntention) => changer({ intentions: b.intentions.includes(code) ? b.intentions.filter((c) => c !== code) : [...b.intentions, code] });

  function lire() {
    const l = lirePhraseConfiguration(phrase);
    if (l.intentions.length === 0 && l.filieres.length === 0) return setEcho("Je n'ai rien reconnu. Touche directement ce qui te correspond.");
    changer({
      ...(l.intentions.length ? { intentions: l.intentions } : {}), ...(l.filieres.length ? { filieres: l.filieres } : {}),
      ...(l.region ? { region: l.region } : {}), ...(l.ville ? { ville: l.ville } : {}),
    });
    const compris = [...l.filieres.map((f) => f.libelle), l.ville, l.region].filter(Boolean).join(", ");
    setEcho(compris ? `C'est noté : ${compris}. Vérifie, puis continue.` : "C'est noté. Vérifie, puis continue.");
  }

  return (
    <>
      <div className="cf-groupes">
        {GROUPES_INTENTIONS.map((g) => (
          <section key={g.cle} aria-labelledby={`cf-${g.cle}`}>
            <h2 id={`cf-${g.cle}`}>{g.titre}</h2>
            <div className="cf-tuiles">
              {INTENTIONS.filter((i) => i.groupe === g.cle).map((i) => {
                const Icone = ICONES[i.code];
                return (
                  <button key={i.code} type="button" className="cf-tuile" data-large={i.code === "I2" || undefined} aria-pressed={b.intentions.includes(i.code)} onClick={() => basculer(i.code)}>
                    <Icone className="cf-ic" /><span>{i.libelle}{i.code === "I2" ? <small>Cultiver, élever, transformer, faire du commerce ou rendre des services</small> : null}{intentionEnAttente(i.code) && !SUITES[i.code]?.some((s) => ouvert(s)) ? <small>Ouvre bientôt. On garde ton choix.</small> : null}</span>
                    <CheckCircleIcon className="cf-coche" />
                  </button>
                );
              })}
            </div>
          </section>
        ))}
      </div>
      <div className="cf-autres">
        {INTENTIONS.filter((i) => i.groupe === "autres").map((i) => <Pastille key={i.code} actif={b.intentions.includes(i.code)} onClick={() => basculer(i.code)}>{i.libelle}</Pastille>)}
      </div>
      {b.intentions.includes("I9") ? <p className="cf-note">Pour rejoindre une équipe, ouvre le lien de l&apos;invitation que tu as reçue.</p> : null}
      {ouverte ? (
        <div className="cf-phrase">
          <Champ label="Raconte en une phrase"><textarea className="cf-saisie" rows={2} maxLength={400} value={phrase} onChange={(e) => setPhrase(e.target.value)} placeholder="Je cultive de la tomate à Tsévié et j'élève des pondeuses." /></Champ>
          <button type="button" className="cs-btn cs-btn-sm cs-btn-tonal" disabled={!phrase.trim()} onClick={lire}>Remplir pour moi</button>
          <p role="status">{echo}</p>
        </div>
      ) : <button type="button" className="cf-lien" onClick={() => setOuverte(true)}>Plus simple : le dire en une phrase</button>}
    </>
  );
}

/* Nom et lieu : entreprise, boutique ou projet */
export function EtapeIdentite({ b, changer, genre }: PropsEtape & { genre: "entreprise" | "boutique" | "projet" }) {
  const connue = REGIONS.some((r) => r.libelle === b.region);
  const [ailleurs, setAilleurs] = useState(Boolean(b.region) && !connue);
  const exemple = { entreprise: "Ex. Ferme Akpé", boutique: "Ex. Chez Akouvi", projet: "Ex. Atelier de gari" }[genre];
  return (
    <div className="cf-form">
      <Champ label="Nom"><input className="cf-saisie cf-grand" value={b.nom} maxLength={160} placeholder={exemple} autoComplete="organization" onChange={(e) => changer({ nom: e.target.value })} /></Champ>
      <fieldset><legend>Région</legend>
        <div className="cf-pastilles">
          {REGIONS.map((r) => <Pastille key={r.mot} actif={!ailleurs && b.region === r.libelle} onClick={() => { setAilleurs(false); changer({ region: r.libelle }); }}>{r.libelle}</Pastille>)}
          <Pastille actif={ailleurs} onClick={() => { setAilleurs(true); if (connue) changer({ region: "" }); }}>Autre région ou pays</Pastille>
        </div>
        {ailleurs ? <input className="cf-saisie" aria-label="Autre région ou pays" value={b.region} maxLength={80} placeholder="Ex. Atacora, Bénin" onChange={(e) => changer({ region: e.target.value })} /> : null}
      </fieldset>
      <Champ label="Ville ou commune" facultatif><input className="cf-saisie" value={b.ville} maxLength={80} list="cf-villes" placeholder="Ex. Tsévié" onChange={(e) => changer({ ville: e.target.value })} /></Champ>
      <datalist id="cf-villes">{VILLES.map((v) => <option key={v.mot} value={v.libelle} />)}</datalist>
      {genre === "entreprise" ? (
        <fieldset><legend>Forme</legend><div className="cf-pastilles">{FORMES_ENTREPRISE.map((f) => <Pastille key={f.valeur} actif={b.forme === f.valeur} onClick={() => changer({ forme: f.valeur })}>{f.libelle}</Pastille>)}</div></fieldset>
      ) : null}
    </div>
  );
}

/* Les filières, à toucher */
export function EtapeFilieres({ b, changer }: PropsEtape) {
  const [famille, setFamille] = useState<TypeActivite>(b.filieres[0]?.type_activite ?? "vegetal");
  const [autre, setAutre] = useState("");
  const f = FAMILLES_FILIERES.find((x) => x.type === famille) ?? FAMILLES_FILIERES[0];
  const meme = (x: FiliereSaisie, libelle: string) => x.type_activite === famille && x.libelle.toLowerCase() === libelle.toLowerCase();
  const basculer = (libelle: string) => changer({ filieres: b.filieres.some((x) => meme(x, libelle)) ? b.filieres.filter((x) => !meme(x, libelle)) : [...b.filieres, { type_activite: famille, libelle, etat: "en_cours" }] });
  const ajouter = () => { const t = autre.trim(); if (!t) return; if (!b.filieres.some((x) => meme(x, t))) basculer(t); setAutre(""); };
  const maj = (i: number, etat: EtatFiliere) => changer({ filieres: b.filieres.map((x, j) => (j === i ? { ...x, etat } : x)) });

  return (
    <>
      <div className="cf-onglets" role="group" aria-label="Familles">
        {FAMILLES_FILIERES.map((x) => {
          const n = b.filieres.filter((y) => y.type_activite === x.type).length;
          return <button key={x.type} type="button" aria-pressed={x.type === famille} onClick={() => setFamille(x.type)}>{x.nom}{n > 0 ? <em>{n}</em> : null}</button>;
        })}
      </div>
      <div className="cf-pastilles">{f.choix.map((l) => <Pastille key={l} actif={b.filieres.some((x) => meme(x, l))} onClick={() => basculer(l)}>{l}</Pastille>)}</div>
      <div className="cf-ajout">
        <input className="cf-saisie" aria-label="Autre filière" value={autre} maxLength={120} placeholder={f.exemple} onChange={(e) => setAutre(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); ajouter(); } }} />
        <button type="button" className="cs-btn cs-btn-outline" onClick={ajouter} disabled={!autre.trim()}><AddCircleIcon className="cf-ic" />Ajouter</button>
      </div>
      {b.filieres.length > 0 ? (
        <section className="cf-choisies" aria-label="Tes filières">
          <h2>Tes filières. Déjà en cours, ou en projet ?</h2>
          <ul>{b.filieres.map((x, i) => (
            <li key={x.type_activite + x.libelle}><b>{x.libelle}</b>
              <span className="cf-bascule" role="group" aria-label={`État de ${x.libelle}`}>{(["en_cours", "en_projet"] as const).map((e) => <button key={e} type="button" aria-pressed={x.etat === e} onClick={() => maj(i, e)}>{LIBELLE_ETAT_FILIERE[e]}</button>)}</span>
              <button type="button" className="cf-retirer" aria-label={`Retirer ${x.libelle}`} onClick={() => changer({ filieres: b.filieres.filter((_, j) => j !== i) })}><CloseCircleIcon className="cf-ic" /></button></li>
          ))}</ul>
        </section>
      ) : null}
    </>
  );
}

/* La taille de chaque filière en cours */
export function EtapeTailles({ b, changer }: PropsEtape) {
  const maj = (i: number, taille: FiliereSaisie["taille"]) => changer({ filieres: b.filieres.map((x, j) => (j === i ? { ...x, taille } : x)) });
  return (
    <ul className="cf-tailles">
      {b.filieres.map((f, i) => f.etat !== "en_cours" ? null : (
        <li key={f.type_activite + f.libelle}>
          <label htmlFor={`cf-t${i}`}>{f.libelle}</label>
          <input id={`cf-t${i}`} className="cf-saisie" inputMode="decimal" placeholder="0" defaultValue={f.taille?.valeur || ""}
            onChange={(e) => { const v = Number(e.target.value.replace(/\s/g, "").replace(",", ".")); maj(i, Number.isFinite(v) && v > 0 ? { valeur: v, unite: f.taille?.unite ?? UNITE_PAR_DEFAUT[f.type_activite] } : undefined); }} />
          <select className="cf-saisie" aria-label={`Unité pour ${f.libelle}`} value={f.taille?.unite ?? UNITE_PAR_DEFAUT[f.type_activite]} onChange={(e) => maj(i, { valeur: f.taille?.valeur ?? 0, unite: e.target.value })}>
            {UNITES_TAILLE.map((u) => <option key={u.valeur} value={u.valeur}>{u.libelle}</option>)}
          </select>
        </li>
      ))}
    </ul>
  );
}

/* Les lieux */
export function EtapeSites({ b, changer }: PropsEtape) {
  return (
    <div className="cf-form">
      {b.sites.map((s, i) => (
        <div key={i} className="cf-ajout">
          <input className="cf-saisie cf-grand" aria-label={`Lieu ${i + 1}`} value={s} maxLength={120} placeholder={i === 0 ? "Ex. Ferme de Tsévié" : "Ex. Parcelle du bas-fond"} onChange={(e) => changer({ sites: b.sites.map((x, j) => (j === i ? e.target.value : x)) })} />
          {b.sites.length > 1 ? <button type="button" className="cf-retirer" aria-label={`Retirer le lieu ${i + 1}`} onClick={() => changer({ sites: b.sites.filter((_, j) => j !== i) })}><CloseCircleIcon className="cf-ic" /></button> : null}
        </div>
      ))}
      <button type="button" className="cf-lien" onClick={() => changer({ sites: [...b.sites, ""] })}>Ajouter un autre lieu</button>
    </div>
  );
}
