"use client";

import React, { useCallback, useState } from "react";
import { Bandeau, EnTeteEcran, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { Chargement, nombre, SansCompte, useCompteMarche, useLecture, type CompteMarche } from "@/components/espaces/marche/reel/outils";
import { formatFcfa } from "@/lib/demo";
import { changerExpert, changerInstallation, changerMissionExpert, lireExpert, poserInstallation, type Installation, type MissionExpert } from "@/domaines/personne";
import { aujourdhui, Chiffres, Formulaire, Geste, jour, Liste, nombreDe, Rangee, texte, texteOuNul } from "./briques";

type Donnees = Awaited<ReturnType<typeof lireExpert>>;
interface Props {
  d: Donnees;
  compte: CompteMarche;
  userId: string;
  erreur: string | null;
  enCours: boolean;
  agir: (g: () => Promise<unknown>) => Promise<boolean>;
}
const ETATS: Record<MissionExpert["statut"], string> = { envoyee: "Nouvelle", acceptee: "Acceptée", en_cours: "En cours", repondue: "Rapport envoyé", cloturee: "Terminée" };
const APPAREILS: Record<Installation["etat"], string> = { relie: "Relié", muet: "Ne répond plus", a_reparer: "À réparer", retire: "Retiré" };
const quand = (d: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(d));

function CadreExpert({ children }: { children: (p: Props) => React.ReactNode }) {
  const compte = useCompteMarche();
  const { client, userId } = compte;
  const { donnees, erreur, enCours, agir } = useLecture(useCallback(() => (userId ? lireExpert(client, userId) : Promise.resolve(null)), [client, userId]), 60000);
  if (compte.pret && !userId) return <SansCompte />;
  if (!donnees || !userId) return <PageEspace>{erreur ? <Bandeau ton="orange">{erreur}</Bandeau> : <Chargement />}</PageEspace>;
  if (!donnees.profil)
    return (
      <PageEspace>
        <EtatVide pourquoi="Cette page est réservée aux experts vérifiés par Cultiso." action={{ libelle: "Devenir expert", href: "/moi/devenir" }} />
      </PageEspace>
    );
  return <>{children({ d: donnees, compte, userId, erreur, enCours, agir })}</>;
}

export const AccueilExpert = () => (
  <CadreExpert>
    {({ d, compte, userId, agir, enCours, erreur }) => {
      const nouvelles = d.missions.filter((m) => m.statut === "envoyee");
      const visites = d.missions.filter((m) => m.visite_le && ["acceptee", "en_cours"].includes(m.statut));
      const entretiens = d.installations.filter((i) => i.etat !== "retire" && i.entretien_le && i.entretien_le <= aujourdhui());
      return (
        <PageEspace>
          <EnTeteEcran titre={d.profil!.nom} etat={d.profil!.suspendu_le ? "Ton profil est suspendu." : [d.profil!.specialites.join(", "), d.profil!.ville].filter(Boolean).join(" · ")} action={{ libelle: d.profil!.disponible ? "Me mettre en pause" : "Me rendre disponible", onClick: () => void agir(() => changerExpert(compte.client, userId, !d.profil!.disponible)) }} />
          {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
          {!d.profil!.disponible && <Bandeau>Tu es en pause : Cultiso ne te propose pas de nouvelle mission.</Bandeau>}
          <Chiffres items={[{ valeur: String(nouvelles.length), quoi: "Nouvelles missions" }, { valeur: String(visites.length), quoi: "Visites prévues" }, { valeur: String(entretiens.length), quoi: "Entretiens à faire" }, { valeur: String(d.missions.filter((m) => ["repondue", "cloturee"].includes(m.statut)).length), quoi: "Missions terminées" }]} />
          <section>
            <TitreSection titre="À traiter" lien={{ libelle: "Toutes les missions", href: "/expert/missions" }} />
            <Liste vide="Rien à traiter.">{nouvelles.map((m) => <Rangee key={m.id} titre={m.objet} detail={[m.entreprise, m.ville].filter(Boolean).join(", ")} gestes={<Geste fort attente={enCours} onClick={() => void agir(() => changerMissionExpert(compte.client, m.id, { statut: "acceptee" }))}>Accepter</Geste>} />)}</Liste>
          </section>
        </PageEspace>
      );
    }}
  </CadreExpert>
);

type Fenetre = { genre: "visite" | "rapport" | "appareil"; m: MissionExpert } | null;
export const MissionsExpert = () => <CadreExpert>{(p) => <Missions {...p} />}</CadreExpert>;

function Missions({ d, compte, agir, enCours, erreur }: Props) {
  const { client } = compte;
  const [f, setF] = useState<Fenetre>(null);
  const commun = { fermer: () => setF(null), erreur, enCours };
  return (
    <PageEspace>
      <EnTeteEcran titre="Missions" etat="Tu lis seulement le dossier que l'entreprise a joint." />
      {erreur && !f && <Bandeau ton="orange">{erreur}</Bandeau>}
      <Liste vide="Aucune mission. L'équipe Cultiso te propose celles qui vont avec tes spécialités.">
        {d.missions.map((m) => (
          <Rangee
            key={m.id}
            titre={m.objet}
            etat={ETATS[m.statut]}
            droite={m.honoraires ? formatFcfa(m.honoraires) : undefined}
            detail={
              <>
                {[m.entreprise, m.ville, m.visite_le ? `visite ${quand(m.visite_le)}` : null].filter(Boolean).join(" · ")}
                {m.message && <span className="block mt-1 text-foreground whitespace-pre-line">{m.message}</span>}
                {m.pieces.length > 0 && <span className="block mt-1">Dossier joint : {m.pieces.map((p) => p.libelle ?? p.nature).join(", ")}</span>}
                {m.reponse && <span className="block mt-1 whitespace-pre-line">Mon rapport : {m.reponse}</span>}
              </>
            }
            gestes={
              <>
                {m.statut === "envoyee" && <Geste fort attente={enCours} onClick={() => void agir(() => changerMissionExpert(client, m.id, { statut: "acceptee" }))}>Accepter</Geste>}
                {["acceptee", "en_cours"].includes(m.statut) && (
                  <>
                    <Geste onClick={() => setF({ genre: "visite", m })}>{m.visite_le ? "Changer la visite" : "Fixer une visite"}</Geste>
                    <Geste fort onClick={() => setF({ genre: "rapport", m })}>Envoyer mon rapport</Geste>
                  </>
                )}
                {["acceptee", "en_cours", "repondue"].includes(m.statut) && <Geste onClick={() => setF({ genre: "appareil", m })}>Noter un appareil posé</Geste>}
              </>
            }
          />
        ))}
      </Liste>
      {f?.genre === "visite" && <Formulaire {...commun} titre="Fixer une visite" bouton="Enregistrer" depart={{ honoraires: f.m.honoraires }} champs={[{ nom: "jour", libelle: "Jour", genre: "date", requis: true }, { nom: "heure", libelle: "Heure", genre: "choix", requis: true, options: Array.from({ length: 13 }, (_, i) => ({ value: `${String(i + 6).padStart(2, "0")}:00`, label: `${i + 6} h` })) }, { nom: "honoraires", libelle: "Mes honoraires", genre: "nombre", unite: "FCFA", aide: "L'entreprise te paie directement." }]} envoyer={(v) => agir(() => changerMissionExpert(client, f.m.id, { visite_le: new Date(`${texte(v, "jour")}T${texte(v, "heure")}:00`).toISOString(), honoraires: nombreDe(v, "honoraires"), statut: "en_cours" }))} />}
      {f?.genre === "rapport" && <Formulaire {...commun} titre="Mon rapport" bouton="Envoyer" champs={[{ nom: "reponse", libelle: "Constat et conseils", genre: "long", requis: true, longueur: 10000, aide: "Sépare ce que tu as vu, ce que tu supposes et ce que tu conseilles." }]} envoyer={(v) => agir(() => changerMissionExpert(client, f.m.id, { reponse: texte(v, "reponse"), statut: "repondue" }))} />}
      {f?.genre === "appareil" && <Formulaire {...commun} titre="Appareil posé" bouton="Noter" champs={[{ nom: "appareil", libelle: "Quel appareil", requis: true }, { nom: "reference", libelle: "Numéro de série", longueur: 120 }, { nom: "entretien_le", libelle: "Prochain entretien", genre: "date" }]} envoyer={(v, id) => agir(() => poserInstallation(client, { id, entreprise_id: f.m.entreprise_id, demande_id: f.m.id, appareil: texte(v, "appareil"), reference: texteOuNul(v, "reference"), entretien_le: texteOuNul(v, "entretien_le") }))} />}
    </PageEspace>
  );
}

export const AgendaExpert = () => <CadreExpert>{(p) => <Agenda {...p} />}</CadreExpert>;

function Agenda({ d, compte, agir, erreur }: Props) {
  const [entretien, setEntretien] = useState<Installation | null>(null);
  const visites = d.missions.filter((m) => m.visite_le && ["acceptee", "en_cours"].includes(m.statut)).sort((a, b) => a.visite_le!.localeCompare(b.visite_le!));
  const chez = (i: Installation) => d.missions.find((m) => m.id === i.demande_id)?.entreprise ?? "";
  return (
    <PageEspace>
      <EnTeteEcran titre="Agenda" etat="Tes visites, puis les appareils que tu suis." />
      {erreur && !entretien && <Bandeau ton="orange">{erreur}</Bandeau>}
      <section>
        <TitreSection titre="Visites" />
        <Liste vide="Aucune visite prévue.">{visites.map((m) => <Rangee key={m.id} titre={quand(m.visite_le!)} detail={[m.objet, m.entreprise, m.ville].filter(Boolean).join(" · ")} />)}</Liste>
      </section>
      <section>
        <TitreSection titre="Appareils posés" />
        <Liste vide="Aucun appareil noté.">
          {d.installations.map((i) => (
            <Rangee key={i.id} titre={i.appareil} detail={[chez(i), i.reference, `posé le ${jour(i.pose_le)}`, i.entretien_le ? `entretien le ${jour(i.entretien_le)}` : null].filter(Boolean).join(" · ")} etat={i.etat !== "retire" && i.entretien_le && i.entretien_le <= aujourdhui() ? "Entretien à faire" : APPAREILS[i.etat]} gestes={i.etat !== "retire" && <Geste onClick={() => setEntretien(i)}>Mettre à jour</Geste>} />
          ))}
        </Liste>
      </section>
      {entretien && <Formulaire titre={entretien.appareil} bouton="Enregistrer" depart={{ etat: entretien.etat, entretien_le: entretien.entretien_le }} champs={[{ nom: "etat", libelle: "État", genre: "un", requis: true, options: Object.entries(APPAREILS).map(([value, label]) => ({ value, label })) }, { nom: "entretien_le", libelle: "Prochain entretien", genre: "date" }]} fermer={() => setEntretien(null)} erreur={erreur} envoyer={(v) => agir(() => changerInstallation(compte.client, entretien.id, { etat: texte(v, "etat") as Installation["etat"], entretien_le: texteOuNul(v, "entretien_le") }))} />}
    </PageEspace>
  );
}

export const GainsExpert = () => (
  <CadreExpert>
    {({ d, compte, agir, enCours, erreur }) => {
      const factures = d.missions.filter((m) => m.honoraires);
      const somme = (l: MissionExpert[]) => l.reduce((s, m) => s + (m.honoraires ?? 0), 0);
      const notes = d.missions.flatMap((m) => (m.note ? [m.note] : []));
      return (
        <PageEspace>
          <EnTeteEcran titre="Gains" etat="L'entreprise te paie directement. Tu notes ici ce que tu as reçu." />
          {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
          <Chiffres items={[{ valeur: formatFcfa(somme(factures.filter((m) => m.honoraires_recus_le))), quoi: "Reçu" }, { valeur: formatFcfa(somme(factures.filter((m) => !m.honoraires_recus_le))), quoi: "À recevoir" }, { valeur: notes.length ? `${nombre(notes.reduce((a, b) => a + b, 0) / notes.length)}/5` : "aucune", quoi: "Note des entreprises", detail: `${notes.length} avis` }]} />
          <Liste vide="Aucun honoraire noté.">
            {factures.map((m) => (
              <Rangee key={m.id} titre={m.entreprise} droite={formatFcfa(m.honoraires!)} detail={m.objet} etat={m.honoraires_recus_le ? `Reçu le ${jour(m.honoraires_recus_le)}` : undefined} gestes={!m.honoraires_recus_le && m.statut !== "cloturee" && <Geste attente={enCours} onClick={() => void agir(() => changerMissionExpert(compte.client, m.id, { honoraires_recus_le: aujourdhui() }))}>Noter reçu</Geste>} />
            ))}
          </Liste>
        </PageEspace>
      );
    }}
  </CadreExpert>
);
