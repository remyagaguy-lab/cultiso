"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import { Bandeau, Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { Chargement, SansCompte, useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { ajouterModule, certifier, corrigerDevoir, creerFormation, lireFormations, ouvrirFormation, rendreDevoir, sInscrire, type Devoir, type Formation, type ModuleFormation } from "@/domaines/personne";
import { Formulaire, Geste, jour, Liste, Rangee, texte, texteOuNul } from "./briques";
import { SansEntreprise } from "./SansEntreprise";

const parOrdre = (f: Formation) => [...f.modules].sort((a, b) => a.ordre - b.ordre);
const ETAT_DEVOIR: Record<Devoir["statut"], string> = { rendu: "Rendu", a_reprendre: "À reprendre", valide: "Validé" };

/** L'apprenant : lire un module, faire le devoir dans Cultiso, recevoir un retour, obtenir le certificat du formateur. */
export function FormationsApprenant() {
  const compte = useCompteMarche();
  const { userDisplayName } = useAppWorkspace();
  const { client, userId } = compte;
  const [ouverte, setOuverte] = useState<string | null>(null);
  const [inscrire, setInscrire] = useState<Formation | null>(null);
  const [devoir, setDevoir] = useState<ModuleFormation | null>(null);
  const { donnees, erreur, enCours, agir } = useLecture(useCallback(() => lireFormations(client), [client]));
  if (compte.pret && !userId) return <SansCompte />;
  const mienne = (f: Formation) => f.inscriptions.find((i) => i.user_id === userId);
  const f = donnees?.find((x) => x.id === ouverte);
  const i = f ? mienne(f) : undefined;
  return (
    <PageEspace>
      <EnTeteEcran titre={f?.titre ?? "Formations"} etat={f ? f.resume : "Apprends en faisant : chaque devoir se fait dans Cultiso."} action={f ? { libelle: "Toutes les formations", onClick: () => setOuverte(null) } : undefined} />
      {erreur && !devoir && !inscrire && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees && !erreur && <Chargement />}
      {donnees && !f && (
        <Liste vide="Aucune formation ouverte pour le moment.">
          {donnees.map((x) => {
            const m = mienne(x);
            return (
              <Rangee
                key={x.id}
                titre={x.titre}
                detail={<>{x.resume}{x.formateur ? ` Avec ${x.formateur}.` : ""}{x.debut ? ` Début le ${jour(x.debut)}.` : ""}</>}
                etat={m?.certificat ? "Certifié" : m ? "Inscrit" : undefined}
                gestes={m ? <Geste fort onClick={() => setOuverte(x.id)}>{m.certificat ? "Revoir" : "Continuer"}</Geste> : <Geste onClick={() => setInscrire(x)}>M&apos;inscrire</Geste>}
              />
            );
          })}
        </Liste>
      )}
      {f && i && (
        <div className="grid gap-3">
          {i.certificat && <Bandeau>Certificat {i.certificat}, donné par le formateur le {jour(i.certifie_le)}.</Bandeau>}
          {parOrdre(f).map((m) => {
            const d = i.devoirs.find((x) => x.module_id === m.id);
            return (
              <Carte key={m.id} as="article" className="grid gap-2">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="m-0 text-[15.5px] leading-6 font-bold text-foreground">{m.ordre}. {m.titre}</h2>
                  {d && <span className="cul-pastille shrink-0">{ETAT_DEVOIR[d.statut]}</span>}
                </div>
                <p className="m-0 max-w-[70ch] text-[15px] leading-6 text-foreground whitespace-pre-line">{m.contenu}</p>
                {m.devoir && <p className="m-0 max-w-[70ch] text-[15px] leading-6 text-foreground"><strong>À faire :</strong> {m.devoir}</p>}
                {d?.retour && <Bandeau>Retour du formateur : {d.retour}</Bandeau>}
                <div className="flex flex-wrap gap-2 items-center">
                  {m.lien && <Link href={m.lien} className="cul-focus text-[13.5px] font-semibold text-t-brand no-underline min-h-(--cible-min) inline-flex items-center">Le faire dans Cultiso</Link>}
                  {d?.statut !== "valide" && (m.devoir ? <Geste fort onClick={() => setDevoir(m)}>{d ? "Corriger mon devoir" : "Rendre mon devoir"}</Geste> : <Geste fort attente={enCours} onClick={() => void agir(() => rendreDevoir(client, m.id, null))}>J&apos;ai lu</Geste>)}
                </div>
              </Carte>
            );
          })}
        </div>
      )}
      {inscrire && <Formulaire titre={`M'inscrire : ${inscrire.titre}`} bouton="M'inscrire" depart={{ nom: userDisplayName ?? "" }} champs={[{ nom: "nom", libelle: "Nom à écrire sur le certificat", requis: true, longueur: 120 }]} fermer={() => setInscrire(null)} erreur={erreur} enCours={enCours} envoyer={async (v) => { const ok = await agir(() => sInscrire(client, inscrire.id, texte(v, "nom"))); if (ok) setOuverte(inscrire.id); return ok; }} />}
      {devoir && <Formulaire titre={devoir.titre} bouton="Rendre" intro={devoir.devoir} depart={{ reponse: i?.devoirs.find((d) => d.module_id === devoir.id)?.reponse }} champs={[{ nom: "reponse", libelle: "Raconte ce que tu as fait", genre: "long", requis: true, longueur: 5000 }]} fermer={() => setDevoir(null)} erreur={erreur} enCours={enCours} envoyer={(v) => agir(() => rendreDevoir(client, devoir.id, texte(v, "reponse")))} />}
    </PageEspace>
  );
}

/** Le formateur : écrire les modules, lire les devoirs, donner le certificat. */
export function FormationsFormateur() {
  const compte = useCompteMarche();
  const { client, entrepriseId, userId } = compte;
  const [creer, setCreer] = useState(false);
  const [module, setModule] = useState<Formation | null>(null);
  const [corriger, setCorriger] = useState<{ inscription: string; nom: string; d: Devoir; m: ModuleFormation } | null>(null);
  const { donnees, erreur, enCours, agir } = useLecture(useCallback(() => (entrepriseId ? lireFormations(client, entrepriseId) : Promise.resolve(null)), [client, entrepriseId]));
  if (compte.pret && !entrepriseId) return <SansEntreprise pourquoi="Les formations sont données par une organisation partenaire." />;
  return (
    <PageEspace>
      <EnTeteEcran titre="Formations" etat="Le certificat vient de toi, une fois tous les modules validés." action={{ libelle: "Créer une formation", onClick: () => setCreer(true) }} />
      {erreur && !creer && !module && !corriger && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? (
        !erreur && <Chargement />
      ) : (
        <Liste vide="Aucune formation. Commence par un titre et un résumé.">
          {donnees.map((f) => (
            <Rangee
              key={f.id}
              titre={f.titre}
              detail={`${f.modules.length} module(s), ${f.inscriptions.length} inscrit(s)`}
              etat={f.ouverte ? "Ouverte" : "Fermée"}
              gestes={<><Geste onClick={() => setModule(f)}>Ajouter un module</Geste><Geste fort={!f.ouverte} attente={enCours} disabled={!f.ouverte && f.modules.length === 0} onClick={() => void agir(() => ouvrirFormation(client, f.id, !f.ouverte))}>{f.ouverte ? "Fermer les inscriptions" : "Ouvrir les inscriptions"}</Geste></>}
            >
              {f.inscriptions.length > 0 && (
                <ul className="m-0 p-0 list-none grid gap-2.5 border-t border-border pt-3">
                  {f.inscriptions.map((i) => {
                    const valides = i.devoirs.filter((d) => d.statut === "valide").length;
                    const aLire = i.devoirs.filter((d) => d.statut === "rendu");
                    return (
                      <li key={i.id} className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-foreground">
                        <span>{i.nom} <span className="text-muted">· {valides} sur {f.modules.length}{i.certificat ? ` · ${i.certificat}` : ""}</span></span>
                        <span className="flex flex-wrap gap-2">
                          {i.user_id !== userId && aLire.map((d) => {
                            const m = f.modules.find((x) => x.id === d.module_id);
                            return m ? <Geste key={d.module_id} onClick={() => setCorriger({ inscription: i.id, nom: i.nom, d, m })}>Lire « {m.titre} »</Geste> : null;
                          })}
                          {i.user_id !== userId && !i.certificat && f.modules.length > 0 && valides === f.modules.length && <Geste fort attente={enCours} onClick={() => void agir(() => certifier(client, i.id))}>Donner le certificat</Geste>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Rangee>
          ))}
        </Liste>
      )}
      {creer && entrepriseId && <Formulaire titre="Nouvelle formation" bouton="Créer" champs={[{ nom: "titre", libelle: "Titre", requis: true }, { nom: "resume", libelle: "Ce qu'on y apprend", genre: "long", requis: true, longueur: 1500 }, { nom: "formateur", libelle: "Formateur", longueur: 120 }, { nom: "debut", libelle: "Début", genre: "date" }]} fermer={() => setCreer(false)} erreur={erreur} enCours={enCours} envoyer={(v, id) => agir(() => creerFormation(client, entrepriseId, { id, titre: texte(v, "titre"), resume: texte(v, "resume"), formateur: texteOuNul(v, "formateur"), debut: texteOuNul(v, "debut") }))} />}
      {module && (
        <Formulaire
          titre={`Module ${module.modules.length + 1}`}
          bouton="Ajouter"
          champs={[
            { nom: "titre", libelle: "Titre", requis: true },
            { nom: "contenu", libelle: "Le cours", genre: "long", requis: true, longueur: 20000 },
            { nom: "devoir", libelle: "Le devoir de terrain", genre: "long" },
            { nom: "lien", libelle: "Où le faire dans Cultiso", genre: "choix", options: [{ value: "/gestion/journal", label: "Journal" }, { value: "/gestion/taches", label: "Tâches" }, { value: "/projets/nouveau", label: "Simuler un projet" }, { value: "/marche/prix", label: "Cours des prix" }] },
          ]}
          fermer={() => setModule(null)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v, id) => agir(() => ajouterModule(client, { id, formation_id: module.id, ordre: Math.max(0, ...module.modules.map((m) => m.ordre)) + 1, titre: texte(v, "titre"), contenu: texte(v, "contenu"), devoir: texteOuNul(v, "devoir"), lien: texteOuNul(v, "lien") }))}
        />
      )}
      {corriger && <Formulaire titre={`${corriger.nom} : ${corriger.m.titre}`} bouton="Envoyer" intro={<span className="whitespace-pre-line text-foreground">{corriger.d.reponse}</span>} champs={[{ nom: "avis", libelle: "Ta décision", genre: "un", requis: true, options: [{ value: "oui", label: "Validé" }, { value: "non", label: "À reprendre" }] }, { nom: "retour", libelle: "Ton retour", genre: "long", requis: true, si: (v) => v.avis === "non" }, { nom: "mot", libelle: "Un mot", genre: "long", si: (v) => v.avis === "oui" }]} fermer={() => setCorriger(null)} erreur={erreur} enCours={enCours} envoyer={(v) => agir(() => corrigerDevoir(client, corriger.inscription, corriger.m.id, v.avis === "oui", texteOuNul(v, v.avis === "oui" ? "mot" : "retour")))} />}
    </PageEspace>
  );
}
