"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AddCircleIcon,
  AltArrowLeftIcon,
  AltArrowRightIcon,
  CalendarAddIcon,
  CalendarIcon,
  CheckCircleIcon,
  ChecklistMinimalisticIcon,
  ClockCircleIcon,
  MagnifierIcon,
  Widget4Icon,
} from "@solar-icons/react/linear";
import { CheckCircleIcon as FaitIcon } from "@solar-icons/react/bold";
import { useDemo } from "@/components/app/DemoContext";
import { getLocalItem, setLocalItem } from "@/components/app/localStore";
import { AvatarMembre } from "@/components/espaces/dashboard/Avatar";
import { useBasculerTache, useModifierTache } from "@/components/espaces/ecritureGestion";
import { TacheDrawer } from "@/components/espaces/TacheDrawer";
import { fichierAgenda, tachesPourAgenda } from "@/domaines/taches/agenda";
import {
  ETATS,
  LIBELLE_ETAT,
  dateCourte,
  filtrerTaches,
  grilleMois,
  grouperTaches,
  isoDuJour,
  jourDeIso,
  lignesTaches,
  type FiltreTaches,
  type Groupement,
  type LigneTache,
  type VueTaches,
} from "@/domaines/taches/organiser";
import { activitesVisibles, cyclesEnCours, entrepriseActive, membre as trouverMembre, retardJours, type Membre } from "@/lib/demo";
import type { EtatTache } from "@/lib/demo/types";
import { evaluerAutomatismesTache } from "@/lib/entreprise/options";
import { garderQuestion } from "@/lib/question-en-attente";
import type { ChangementTache } from "@/modules/exploitation/ecriture-entreprise";
import { FenetreTache, FormulaireTache, type LieuTache } from "./AjoutTache";
import "./taches.css";
import "@/components/espaces/dashboard/dashboard.css";

const CLE_VUE = "cultiso_vue_taches";
const VUES: { cle: VueTaches; nom: string; icone: typeof CalendarIcon }[] = [
  { cle: "liste", nom: "Liste", icone: ChecklistMinimalisticIcon },
  { cle: "tableau", nom: "Tableau", icone: Widget4Icon },
  { cle: "calendrier", nom: "Calendrier", icone: CalendarIcon },
];
const JOURS = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const estVue = (v: string | null): v is VueTaches => VUES.some((x) => x.cle === v);

/** Écran « Créer une tâche » demandé d'ailleurs (menu Créer), quand cette page est déjà ouverte. */
export const EVENEMENT_AJOUT_TACHE = "cultiso:ajouter-tache";

const parametre = (nom: string) => new URLSearchParams(window.location.search).get(nom);

type Changer = (l: LigneTache, c: ChangementTache) => void;

function quand(l: LigneTache): string {
  if (l.tache.recurrence) return l.tache.recurrence === "quotidienne" ? "Tous les jours" : "Régulière";
  return dateCourte(l.tache.debut_jour);
}

/* ---------- Morceaux communs ---------- */

function BoutonFait({ l, changer }: { l: LigneTache; changer: Changer }) {
  const faite = l.tache.etat === "terminee";
  return (
    <button type="button" className="tc-fait" aria-pressed={faite} aria-label={faite ? `Remettre à faire : ${l.tache.titre}` : `Marquer comme fait : ${l.tache.titre}`} onClick={() => changer(l, { etat: faite ? "a_faire" : "terminee" })}>
      {faite ? <FaitIcon aria-hidden="true" /> : <CheckCircleIcon aria-hidden="true" />}
    </button>
  );
}

function ChoixEtat({ l, changer }: { l: LigneTache; changer: Changer }) {
  return (
    <select className="tc-etat" data-etat={l.tache.etat} aria-label={`État de : ${l.tache.titre}`} value={l.tache.etat} onChange={(e) => changer(l, { etat: e.target.value as EtatTache })}>
      {ETATS.map((e) => (
        <option key={e} value={e}>
          {LIBELLE_ETAT[e]}
        </option>
      ))}
    </select>
  );
}

function ChoixDate({ l, changer }: { l: LigneTache; changer: Changer }) {
  const retard = retardJours(l.tache) > 0;
  if (l.tache.recurrence) return <span className="tc-date">{quand(l)}</span>;
  return (
    <label className="tc-date" data-retard={retard || undefined}>
      <span aria-hidden="true">{quand(l)}</span>
      <input
        type="date"
        aria-label={`Date de : ${l.tache.titre}`}
        value={isoDuJour(l.tache.debut_jour)}
        onClick={(e) => {
          try {
            e.currentTarget.showPicker();
          } catch {
            /* Le champ s'ouvre tout seul sur ce navigateur. */
          }
        }}
        onChange={(e) => {
          const jour = jourDeIso(e.target.value);
          if (jour !== null && jour !== l.tache.debut_jour) changer(l, { debut_jour: jour });
        }}
      />
    </label>
  );
}

const glisser = (l: LigneTache) => ({
  draggable: true,
  onDragStart: (e: React.DragEvent) => {
    e.dataTransfer.setData("text/plain", l.tache.id);
    e.dataTransfer.effectAllowed = "move";
  },
});

function useDepot(onDepot: (id: string) => void) {
  const [survol, setSurvol] = useState(false);
  return {
    "data-survol": survol || undefined,
    onDragOver: (e: React.DragEvent) => {
      e.preventDefault();
      setSurvol(true);
    },
    onDragLeave: (e: React.DragEvent) => {
      if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setSurvol(false);
    },
    onDrop: (e: React.DragEvent) => {
      e.preventDefault();
      setSurvol(false);
      onDepot(e.dataTransfer.getData("text/plain"));
    },
  };
}

/* ---------- Vues ---------- */

interface VueProps {
  lignes: LigneTache[];
  changer: Changer;
  ouvrir: (l: LigneTache) => void;
  deplacer: (id: string, c: ChangementTache) => void;
}

function Liste({ lignes, changer, ouvrir, par, equipe }: VueProps & { par: Groupement; equipe: boolean }) {
  return (
    <div className="tc-liste">
      {grouperTaches(lignes, par, (id) => trouverMembre(id)?.nom).map((g) => (
        <section key={g.cle} aria-label={g.titre}>
          <h2 data-retard={(par === "date" && g.cle === "0") || undefined}>
            {g.titre} <span>{g.lignes.length}</span>
          </h2>
          <ul>
            {g.lignes.map((l) => (
              <li key={l.tache.id} className="tc-ligne" data-etat={l.tache.etat}>
                <BoutonFait l={l} changer={changer} />
                <button type="button" className="tc-titre" onClick={() => ouvrir(l)}>
                  <b>{l.tache.titre}</b>
                  {par !== "activite" && <small>{l.activite.nom}</small>}
                </button>
                {equipe && <span className="tc-qui">{l.tache.assigne_a && <AvatarMembre membreId={l.tache.assigne_a} taille={26} />}</span>}
                <ChoixDate l={l} changer={changer} />
                <ChoixEtat l={l} changer={changer} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

function Colonne({ etat, lignes, changer, ouvrir, deplacer, equipe, onAjouter }: VueProps & { etat: EtatTache; equipe: boolean; onAjouter?: () => void }) {
  const depot = useDepot((id) => deplacer(id, { etat }));
  return (
    <section className="tc-colonne" data-etat={etat} aria-label={LIBELLE_ETAT[etat]} {...depot}>
      <h2>
        {LIBELLE_ETAT[etat]} <span>{lignes.length}</span>
      </h2>
      <ul>
        {lignes.map((l) => (
          <li key={l.tache.id} className="tc-carte" {...glisser(l)}>
            <button type="button" className="tc-titre" onClick={() => ouvrir(l)}>
              <b>{l.tache.titre}</b>
              <small>{l.activite.nom}</small>
            </button>
            <div>
              <ChoixDate l={l} changer={changer} />
              {equipe && l.tache.assigne_a && <AvatarMembre membreId={l.tache.assigne_a} taille={24} />}
              <ChoixEtat l={l} changer={changer} />
            </div>
          </li>
        ))}
      </ul>
      {onAjouter && (
        <button type="button" className="tc-ajout" onClick={onAjouter}>
          <AddCircleIcon aria-hidden="true" /> Ajouter une tâche
        </button>
      )}
    </section>
  );
}

function Jour({ jour, numero, dansLeMois, lignes, choisi, onChoisir, onAjouter, ouvrir, deplacer }: { jour: number; numero: number; dansLeMois: boolean; lignes: LigneTache[]; choisi: boolean; onChoisir: () => void; onAjouter: () => void } & Pick<VueProps, "ouvrir" | "deplacer">) {
  const depot = useDepot((id) => deplacer(id, { debut_jour: jour }));
  const nom = dateCourte(jour);
  return (
    <div className="tc-jour" data-hors={!dansLeMois || undefined} data-aujourdhui={jour === 0 || undefined} data-choisi={choisi || undefined} {...depot}>
      <button type="button" className="tc-numero" aria-pressed={choisi} aria-label={`${nom}, ${lignes.length} tâche${lignes.length > 1 ? "s" : ""}`} onClick={onChoisir}>
        <span>{numero}</span>
        <i aria-hidden="true">
          {lignes.slice(0, 3).map((l) => (
            <em key={l.tache.id} data-etat={l.tache.etat} />
          ))}
        </i>
      </button>
      <div className="tc-puces">
        {lignes.slice(0, 3).map((l) => (
          <button key={l.tache.id} type="button" className="tc-puce" data-etat={l.tache.etat} data-retard={retardJours(l.tache) > 0 || undefined} title={`${l.tache.titre}, ${l.activite.nom}`} onClick={() => ouvrir(l)} {...glisser(l)}>
            {l.tache.titre}
          </button>
        ))}
        {lignes.length > 3 && (
          <button type="button" className="tc-plus" onClick={onChoisir}>
            {lignes.length - 3} de plus
          </button>
        )}
        <button type="button" className="tc-plus tc-plus-ajout" aria-label={`Ajouter une tâche, ${nom}`} onClick={onAjouter}>
          <AddCircleIcon aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

function Calendrier({ lignes, changer, ouvrir, deplacer, onAjouter }: VueProps & { onAjouter: (jour: number) => void }) {
  const [mois, setMois] = useState(0);
  const [choisi, setChoisi] = useState(0);
  const { titre, cases } = useMemo(() => grilleMois(mois), [mois]);
  const parJour = new Map<number, LigneTache[]>();
  for (const l of lignes) parJour.set(l.tache.debut_jour, [...(parJour.get(l.tache.debut_jour) ?? []), l]);
  const retards = lignes.filter((l) => retardJours(l.tache) > 0);
  const duJour = parJour.get(choisi) ?? [];
  return (
    <div className="tc-calendrier">
      <div className="tc-mois">
        <h2 aria-live="polite">{titre}</h2>
        <button type="button" className="tc-icone" aria-label="Mois précédent" onClick={() => setMois(mois - 1)}>
          <AltArrowLeftIcon aria-hidden="true" />
        </button>
        <button type="button" className="tc-icone" aria-label="Mois suivant" onClick={() => setMois(mois + 1)}>
          <AltArrowRightIcon aria-hidden="true" />
        </button>
        <button type="button" className="tc-btn" onClick={() => { setMois(0); setChoisi(0); }}>
          Aujourd&apos;hui
        </button>
      </div>
      {retards.length > 0 && (
        <div className="tc-retards">
          <p>
            <ClockCircleIcon aria-hidden="true" /> {retards.length} en retard
          </p>
          {retards.slice(0, 6).map((l) => (
            <button key={l.tache.id} type="button" className="tc-puce" data-retard onClick={() => ouvrir(l)} {...glisser(l)}>
              {l.tache.titre}
            </button>
          ))}
        </div>
      )}
      <div className="tc-semaine" aria-hidden="true">
        {JOURS.map((j) => (
          <span key={j}>{j}</span>
        ))}
      </div>
      <div className="tc-grille">
        {cases.map((c) => (
          <Jour key={c.jour} {...c} lignes={parJour.get(c.jour) ?? []} choisi={choisi === c.jour} onChoisir={() => setChoisi(c.jour)} onAjouter={() => onAjouter(c.jour)} ouvrir={ouvrir} deplacer={deplacer} />
        ))}
      </div>
      <section className="tc-du-jour" aria-label={`Tâches, ${dateCourte(choisi)}`}>
        <h2>
          {dateCourte(choisi)} <span>{duJour.length}</span>
        </h2>
        <ul>
          {duJour.map((l) => (
            <li key={l.tache.id} className="tc-ligne" data-etat={l.tache.etat}>
              <BoutonFait l={l} changer={changer} />
              <button type="button" className="tc-titre" onClick={() => ouvrir(l)}>
                <b>{l.tache.titre}</b>
                <small>{l.activite.nom}</small>
              </button>
              <ChoixDate l={l} changer={changer} />
              <ChoixEtat l={l} changer={changer} />
            </li>
          ))}
        </ul>
        <button type="button" className="tc-ajout" onClick={() => onAjouter(choisi)}>
          <AddCircleIcon aria-hidden="true" /> Ajouter une tâche ce jour
        </button>
      </section>
    </div>
  );
}

/* ---------- Écran ---------- */

function telecharger(contenu: string, nom: string) {
  const url = URL.createObjectURL(new Blob([contenu], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function Taches({ membre }: { membre: Membre }) {
  const { membres, optionsEntreprise } = useDemo();
  const router = useRouter();
  const basculer = useBasculerTache();
  const modifier = useModifierTache();

  const [vue, setVue] = useState<VueTaches>(() => {
    const demandee = parametre("vue") ?? getLocalItem(CLE_VUE);
    return estVue(demandee) ? demandee : "liste";
  });
  const [par, setPar] = useState<Groupement>("date");
  const [filtre, setFiltre] = useState<FiltreTaches>({ texte: "", activiteId: "", membreId: "", faites: true });
  const [ajout, setAjout] = useState<{ jour: number } | null>(() => (parametre("ajouter") ? { jour: 0 } : null));
  const [agenda, setAgenda] = useState(false);
  const [ouverteId, setOuverteId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ texte: string; erreur?: boolean } | null>(null);
  // Le changement se voit tout de suite ; il s'efface quand la base a répondu (ou refusé).
  const [attente, setAttente] = useState<Record<string, ChangementTache>>({});

  useEffect(() => {
    const ouvrir = () => setAjout({ jour: 0 });
    window.addEventListener(EVENEMENT_AJOUT_TACHE, ouvrir);
    return () => window.removeEventListener(EVENEMENT_AJOUT_TACHE, ouvrir);
  }, []);
  useEffect(() => {
    if (!message || message.erreur) return;
    const t = setTimeout(() => setMessage(null), 4000);
    return () => clearTimeout(t);
  }, [message]);

  const activites = activitesVisibles(membre);
  const cycles = cyclesEnCours();
  const toutes = lignesTaches(cycles, activites, membre.role === "ouvrier" ? membre.id : undefined).map((l) => (attente[l.tache.id] ? { ...l, tache: { ...l.tache, ...attente[l.tache.id] } } : l));
  const lignes = filtrerTaches(toutes, filtre);
  const lieux: LieuTache[] = cycles.flatMap((cycle) => {
    const activite = activites.find((a) => a.id === cycle.activite_id);
    return activite ? [{ cycle, activite }] : [];
  });
  const equipe = membres.length > 1;
  const ouverte = toutes.find((l) => l.tache.id === ouverteId) ?? null;
  const restantes = toutes.filter((l) => l.tache.etat !== "terminee").length;
  const retards = toutes.filter((l) => retardJours(l.tache) > 0).length;
  const nomEntreprise = entrepriseActive().entreprise.nom;

  const choisirVue = (v: VueTaches) => {
    setVue(v);
    setLocalItem(CLE_VUE, v);
  };

  const changer = useCallback<Changer>(
    async (l, c) => {
      const id = l.tache.id;
      setAttente((a) => ({ ...a, [id]: { ...a[id], ...c } }));
      const parBascule = c.etat === "terminee" || (c.etat === "a_faire" && l.tache.etat === "terminee");
      const erreur = parBascule
        ? await basculer({ tache: l.tache, cycle: l.cycle, faite: c.etat === "terminee", effets: c.etat === "terminee" ? evaluerAutomatismesTache(optionsEntreprise, l.tache) : [] })
        : await modifier(l.tache, c);
      setAttente((avant) => { const reste = { ...avant }; delete reste[id]; return reste; });
      setMessage(erreur ? { texte: erreur, erreur: true } : { texte: c.etat ? `${l.tache.titre} : ${LIBELLE_ETAT[c.etat].toLowerCase()}.` : `${l.tache.titre} : ${dateCourte(c.debut_jour ?? 0).toLowerCase()}.` });
    },
    [basculer, modifier, optionsEntreprise],
  );
  const deplacer = (id: string, c: ChangementTache) => {
    const l = toutes.find((x) => x.tache.id === id);
    if (!l || (c.etat && c.etat === l.tache.etat) || (c.debut_jour !== undefined && c.debut_jour === l.tache.debut_jour)) return;
    void changer(l, c);
  };

  const demanderCultisia = () => {
    const a = lieux[0]?.activite;
    garderQuestion(`Propose-moi les tâches des quatre prochaines semaines${a ? ` pour : ${a.nom.toLowerCase()}` : ""}, avec une date pour chacune.`);
    router.push("/cultisia");
  };

  const commun = { lignes, changer, deplacer, ouvrir: (l: LigneTache) => setOuverteId(l.tache.id) };
  const formulaire = { lieux, membres, moi: membre.id, activiteId: filtre.activiteId || undefined, onAjoutee: (t: string) => setMessage({ texte: `${t} : ajoutée.` }) };

  return (
    <div className="tc">
      <header className="tc-tete">
        <div>
          <h1>Tâches</h1>
          <p>{toutes.length === 0 ? "Tout ce qu'il y a à faire, au même endroit." : `${restantes} à faire${retards > 0 ? `, dont ${retards} en retard` : ""}`}</p>
        </div>
        {toutes.length > 0 && (
          <button type="button" className="tc-btn" onClick={() => setAgenda(true)}>
            <CalendarAddIcon aria-hidden="true" /> <span>Mettre dans mon agenda</span>
          </button>
        )}
        {lieux.length > 0 && (
          <button type="button" className="tc-btn tc-btn-plein" onClick={() => setAjout({ jour: 0 })}>
            <AddCircleIcon aria-hidden="true" /> <span>Ajouter une tâche</span>
          </button>
        )}
      </header>

      {toutes.length > 0 && (
        <div className="tc-barre">
          <div className="tc-vues" role="tablist" aria-label="Façon de voir les tâches">
            {VUES.map(({ cle, nom, icone: Icone }) => (
              <button key={cle} type="button" role="tab" aria-selected={vue === cle} onClick={() => choisirVue(cle)}>
                <Icone aria-hidden="true" /> {nom}
              </button>
            ))}
          </div>
          <div className="tc-filtres">
            <label className="tc-cherche">
              <MagnifierIcon aria-hidden="true" />
              <input type="search" aria-label="Chercher une tâche" placeholder="Chercher" value={filtre.texte} onChange={(e) => setFiltre({ ...filtre, texte: e.target.value })} />
            </label>
            {activites.length > 1 && (
              <select aria-label="Activité" value={filtre.activiteId} data-actif={filtre.activiteId ? "" : undefined} onChange={(e) => setFiltre({ ...filtre, activiteId: e.target.value })}>
                <option value="">Toutes les activités</option>
                {activites.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nom}
                  </option>
                ))}
              </select>
            )}
            {equipe && membre.role !== "ouvrier" && (
              <select aria-label="Personne" value={filtre.membreId} data-actif={filtre.membreId ? "" : undefined} onChange={(e) => setFiltre({ ...filtre, membreId: e.target.value })}>
                <option value="">Toute l&apos;équipe</option>
                <option value={membre.id}>Moi</option>
                {membres
                  .filter((m) => m.id !== membre.id)
                  .map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.nom}
                    </option>
                  ))}
              </select>
            )}
            {vue === "liste" && (
              <select aria-label="Ranger par" value={par} onChange={(e) => setPar(e.target.value as Groupement)}>
                <option value="date">Ranger par date</option>
                <option value="activite">Ranger par activité</option>
                {equipe && <option value="personne">Ranger par personne</option>}
              </select>
            )}
            {vue !== "tableau" && (
              <button type="button" className="tc-btn" aria-pressed={!filtre.faites} onClick={() => setFiltre({ ...filtre, faites: !filtre.faites })}>
                {filtre.faites ? "Cacher ce qui est fait" : "Montrer ce qui est fait"}
              </button>
            )}
          </div>
        </div>
      )}

      {toutes.length === 0 ? (
        <section className="tc-vide">
          <h2>{lieux.length > 0 ? "Écris ta première tâche" : "Ajoute d'abord une activité"}</h2>
          <p>{lieux.length > 0 ? "Semer, vacciner, livrer, relancer un client : note-la avec sa date, et Cultiso te la rappelle le bon jour." : "Une tâche appartient toujours à une activité : une culture, un élevage, un atelier ou un commerce."}</p>
          <div>
            {lieux.length > 0 ? (
              <button type="button" className="tc-btn tc-btn-plein" onClick={() => setAjout({ jour: 0 })}>
                Ajouter une tâche
              </button>
            ) : (
              <Link className="tc-btn tc-btn-plein" href="/gestion/activites">
                Ajouter une activité
              </Link>
            )}
            {lieux.length > 0 && membre.espaces.some((e) => e === "cultisia" || e === "experts") && (
              <button type="button" className="tc-btn" onClick={demanderCultisia}>
                Demander un calendrier à Cultisia
              </button>
            )}
          </div>
        </section>
      ) : lignes.length === 0 ? (
        <section className="tc-vide">
          <h2>Aucune tâche ne correspond</h2>
          <button type="button" className="tc-btn" onClick={() => setFiltre({ texte: "", activiteId: "", membreId: "", faites: true })}>
            Tout afficher
          </button>
        </section>
      ) : vue === "liste" ? (
        <Liste {...commun} par={par} equipe={equipe} />
      ) : vue === "tableau" ? (
        <div className="tc-tableau">
          {ETATS.map((e) => (
            <Colonne key={e} {...commun} etat={e} equipe={equipe} lignes={lignes.filter((l) => l.tache.etat === e)} onAjouter={e === "a_faire" ? () => setAjout({ jour: 0 }) : undefined} />
          ))}
        </div>
      ) : (
        <Calendrier {...commun} onAjouter={(jour) => setAjout({ jour })} />
      )}

      <p className="tc-message" role="status" data-erreur={message?.erreur || undefined} data-visible={message ? "" : undefined}>
        {message?.texte}
        {message?.erreur && (
          <button type="button" onClick={() => setMessage(null)}>
            Fermer
          </button>
        )}
      </p>

      {ajout && lieux.length > 0 && (
        <FenetreTache titre="Ajouter une tâche" onFermer={() => setAjout(null)}>
          <FormulaireTache {...formulaire} jour={ajout.jour} onFini={() => setAjout(null)} />
        </FenetreTache>
      )}
      {agenda && (
        <FenetreTache titre="Mettre dans mon agenda" onFermer={() => setAgenda(false)}>
          <div className="tc-agenda">
            <p>
              Tes {tachesPourAgenda(lignes).length} tâches à faire partent dans l&apos;agenda de ton téléphone ou de ton ordinateur : Google Agenda, Apple Calendrier ou Outlook. Il te prévient à 6 h le jour venu.
            </p>
            <ol>
              <li>Télécharge le fichier.</li>
              <li>Ouvre-le : ton agenda te propose d&apos;ajouter les tâches.</li>
              <li>Tes dates ont changé ? Télécharge-le de nouveau pour mettre l&apos;agenda à jour.</li>
            </ol>
            <button
              type="button"
              className="tc-btn tc-btn-plein"
              disabled={tachesPourAgenda(lignes).length === 0}
              onClick={() => {
                telecharger(fichierAgenda(lignes, nomEntreprise), "taches-cultiso.ics");
                setMessage({ texte: "Fichier téléchargé." });
                setAgenda(false);
              }}
            >
              Télécharger le fichier
            </button>
            <small>Aucun compte à connecter. Le fichier est préparé sur ton appareil.</small>
          </div>
        </FenetreTache>
      )}
      <TacheDrawer
        open={Boolean(ouverte)}
        onClose={() => setOuverteId(null)}
        tache={ouverte?.tache ?? null}
        cycle={ouverte?.cycle ?? null}
        activiteNom={ouverte?.activite.nom}
        tachesOrdre={lignes.map((l) => l.tache)}
        onSelectTache={(t) => setOuverteId(t.id)}
        role={membre.role}
      />
    </div>
  );
}
