"use client";

import React, { useCallback, useState } from "react";
import { Bandeau, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { OngletsEcran } from "@/components/espaces/marche/reel/OngletsEcran";
import { Chargement, nombre, SansCompte, useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { formatFcfa } from "@/lib/demo";
import {
  changerMission, confirmerPaie, demanderMission, enregistrerProfilTravail, lireMissionsEmployeur, lireTravail, noterPaie, pointer, publierMission, repondreEngagement, retirerDemande,
  type DemandeRecue, type MaMission, type MissionPubliee,
} from "@/domaines/personne";
import { attestation } from "@/domaines/personne/regles";
import { aujourdhui, Formulaire, Geste, jour, Liste, nombreDe, Rangee, telecharger, texte, texteOuNul } from "./briques";
import { SansEntreprise } from "./SansEntreprise";

const paie = (m: { paie: number; paie_par: "jour" | "tache" }) => `${formatFcfa(m.paie)} ${m.paie_par === "jour" ? "par jour" : "la tâche"}`;
const ETATS: Record<MaMission["statut"], string> = { demande: "En attente", retenu: "Retenu", refuse: "Non retenu", retire: "Retirée", termine: "Terminée" };

/** Le travailleur à la tâche : trouver une mission, savoir ce qui est dû, garder une attestation. */
export function Travail() {
  const compte = useCompteMarche();
  const { client, userId } = compte;
  const [profilOuvert, setProfilOuvert] = useState(false);
  const { donnees, erreur, enCours, agir } = useLecture(useCallback(() => (userId ? lireTravail(client, userId) : Promise.resolve(null)), [client, userId]), 60000);
  if (compte.pret && !userId) return <SansCompte />;
  const p = donnees?.profil ?? null;
  return (
    <PageEspace>
      <EnTeteEcran titre="Travail" etat={p ? `${p.nom}, ${p.ville}` : "Remplis ton profil pour demander une mission."} action={{ libelle: p ? "Mon profil" : "Remplir mon profil", onClick: () => setProfilOuvert(true) }} />
      {erreur && !profilOuvert && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? (
        !erreur && <Chargement />
      ) : (
        <OngletsEcran
          label="Travail"
          items={[
            {
              id: "offres",
              label: "Offres",
              count: donnees.ouvertes.length || undefined,
              content: (
                <Liste vide="Aucune offre ouverte pour le moment.">
                  {donnees.ouvertes.map((m) => (
                    <Rangee
                      key={m.id}
                      titre={m.titre}
                      droite={paie(m)}
                      detail={
                        <>
                          {m.employeur}, {m.ville}. Du {jour(m.debut)} au {jour(m.fin)}. {m.places - m.prises} place{m.places - m.prises > 1 ? "s" : ""} libre{m.places - m.prises > 1 ? "s" : ""}.
                          {m.repas ? " Repas compris." : ""}
                          {m.transport ? " Transport compris." : ""}
                          {m.description && <span className="block mt-1">{m.description}</span>}
                        </>
                      }
                      etat={m.deja ? "Demandée" : undefined}
                      gestes={!m.deja && <Geste fort attente={enCours} onClick={() => (p ? void agir(() => demanderMission(client, m.id)) : setProfilOuvert(true))}>Je suis disponible</Geste>}
                    />
                  ))}
                </Liste>
              ),
            },
            {
              id: "missions",
              label: "Mes missions",
              count: donnees.miennes.length || undefined,
              content: (
                <Liste vide="Aucune mission demandée.">
                  {donnees.miennes.map((m) => (
                    <Rangee
                      key={m.id}
                      titre={m.titre}
                      droite={m.montant_paye !== null ? formatFcfa(m.montant_paye) : paie(m)}
                      etat={m.paye_le && !m.recu_le ? "Paie à confirmer" : ETATS[m.statut]}
                      detail={[`${m.employeur}, ${m.ville}`, `du ${jour(m.debut)} au ${jour(m.fin)}`, m.jours > 0 ? `${nombre(m.jours)} jour(s) pointé(s)` : null, m.note ? `noté ${m.note}/5` : null, m.avis].filter(Boolean).join(" · ")}
                      gestes={
                        <>
                          {m.paye_le && !m.recu_le && <Geste fort attente={enCours} onClick={() => void agir(() => confirmerPaie(client, m.id))}>J&apos;ai bien reçu</Geste>}
                          {m.statut === "termine" && <Geste onClick={() => telecharger(`attestation-${m.fin}.txt`, `\ufeff${attestation(p?.nom ?? "", m, aujourdhui())}`, "text/plain;charset=utf-8")}>Mon attestation</Geste>}
                          {["demande", "retenu"].includes(m.statut) && m.jours === 0 && <Geste attente={enCours} onClick={() => void agir(() => retirerDemande(client, m.id))}>Me retirer</Geste>}
                        </>
                      }
                    />
                  ))}
                </Liste>
              ),
            },
          ]}
        />
      )}
      {profilOuvert && userId && (
        <Formulaire
          titre="Mon profil de travail"
          bouton="Enregistrer"
          intro="Ton numéro n'est donné qu'à l'employeur qui te retient."
          depart={{ nom: p?.nom, telephone: p?.telephone, ville: p?.ville, competences: p?.competences.join(", "), presentation: p?.presentation, majeur: p?.majeur }}
          champs={[
            { nom: "nom", libelle: "Nom et prénom", requis: true, longueur: 120 },
            { nom: "telephone", libelle: "Téléphone", requis: true, longueur: 20 },
            { nom: "ville", libelle: "Ville ou village", requis: true, longueur: 120 },
            { nom: "competences", libelle: "Ce que tu sais faire", aide: "Sépare par des virgules : semis, récolte, abattage de volaille, conduite de tricycle…" },
            { nom: "presentation", libelle: "Quelques mots sur toi", genre: "long", longueur: 800 },
            { nom: "majeur", libelle: "J'ai 18 ans ou plus", genre: "oui", requis: true },
          ]}
          fermer={() => setProfilOuvert(false)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v) => agir(() => enregistrerProfilTravail(client, userId, { nom: texte(v, "nom"), telephone: texte(v, "telephone"), ville: texte(v, "ville"), competences: texte(v, "competences").split(",").map((x) => x.trim()).filter(Boolean).slice(0, 15), presentation: texteOuNul(v, "presentation"), majeur: v.majeur === true }))}
        />
      )}
    </PageEspace>
  );
}

const STATUTS: Record<MissionPubliee["statut"], string> = { ouverte: "Ouverte", complete: "Complète", terminee: "Terminée", annulee: "Annulée" };

/** Le même travail, vu par l'employeur : publier, choisir, pointer, payer. La paie notée entre dans ses dépenses. */
export function MissionsEmployeur() {
  const compte = useCompteMarche();
  const { client, entrepriseId } = compte;
  const [publier, setPublier] = useState(false);
  const [aPayer, setAPayer] = useState<{ d: DemandeRecue; m: MissionPubliee } | null>(null);
  const { donnees, erreur, enCours, agir } = useLecture(useCallback(() => (entrepriseId ? lireMissionsEmployeur(client, entrepriseId) : Promise.resolve(null)), [client, entrepriseId]), 60000);
  if (compte.pret && !entrepriseId) return <SansEntreprise pourquoi="Pour proposer du travail, il te faut une entreprise." />;
  const jourJ = aujourdhui();
  return (
    <PageEspace>
      <EnTeteEcran titre="Travail saisonnier" etat="Publie un besoin, choisis, pointe, paie." action={{ libelle: "Proposer une mission", onClick: () => setPublier(true) }} />
      {erreur && !publier && !aPayer && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? (
        !erreur && <Chargement />
      ) : (
        <Liste vide="Aucune mission publiée.">
          {donnees.missions.map((m) => {
            const gens = donnees.demandes.filter((d) => d.mission_id === m.id && d.statut !== "refuse");
            const pris = gens.filter((d) => d.statut !== "demande").length;
            return (
              <Rangee
                key={m.id}
                titre={m.titre}
                droite={paie(m)}
                etat={STATUTS[m.statut]}
                detail={`${m.ville}, du ${jour(m.debut)} au ${jour(m.fin)}, ${pris} personne${pris > 1 ? "s" : ""} sur ${m.places}`}
                gestes={["ouverte", "complete"].includes(m.statut) && gens.every((g) => g.statut !== "retenu") && <Geste onClick={() => void agir(() => changerMission(client, m.id, pris > 0 ? "terminee" : "annulee"))}>{pris > 0 ? "Clore la mission" : "Retirer l'offre"}</Geste>}
              >
                {gens.length > 0 && (
                  <ul className="m-0 p-0 list-none grid gap-3 border-t border-border pt-3">
                    {gens.map((d) => (
                      <li key={d.id} className="grid gap-1.5">
                        <p className="m-0 text-[14px] leading-5 text-foreground">
                          <strong>{d.nom}</strong>, {d.ville}
                          {d.telephone ? <> · <a href={`tel:${d.telephone.replace(/ /g, "")}`} className="font-semibold text-t-brand">{d.telephone}</a></> : null}
                          <span className="text-muted">
                            {" · "}
                            {d.missions_faites === 0 ? "première mission sur Cultiso" : `${d.missions_faites} mission(s)${d.note_moyenne !== null ? `, ${nombre(d.note_moyenne)}/5` : ""}`}
                            {d.competences.length ? ` · ${d.competences.join(", ")}` : ""}
                          </span>
                        </p>
                        <div className="flex flex-wrap items-center gap-2">
                          {d.statut === "demande" && (
                            <>
                              <Geste fort attente={enCours} onClick={() => void agir(() => repondreEngagement(client, d.id, true))}>Retenir</Geste>
                              <Geste onClick={() => void agir(() => repondreEngagement(client, d.id, false))}>Refuser</Geste>
                            </>
                          )}
                          {d.statut === "retenu" && (
                            <>
                              {jourJ >= m.debut && jourJ <= m.fin && (
                                <>
                                  <Geste fort={d.presences[jourJ] === 1} onClick={() => void agir(() => pointer(client, d.id, jourJ, d.presences[jourJ] === 1 ? 0 : 1))}>Présent aujourd&apos;hui</Geste>
                                  <Geste fort={d.presences[jourJ] === 0.5} onClick={() => void agir(() => pointer(client, d.id, jourJ, d.presences[jourJ] === 0.5 ? 0 : 0.5))}>Demi-journée</Geste>
                                </>
                              )}
                              <Geste onClick={() => setAPayer({ d, m })}>Noter la paie</Geste>
                            </>
                          )}
                          <span className="text-[13px] text-muted">
                            {d.jours > 0 ? `${nombre(d.jours)} jour(s) pointé(s)` : ""}
                            {d.montant_paye !== null ? ` · ${formatFcfa(d.montant_paye)} ${d.recu_le ? "reçus" : "en attente de confirmation"}` : ""}
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </Rangee>
            );
          })}
        </Liste>
      )}
      {publier && entrepriseId && (
        <Formulaire
          titre="Proposer une mission"
          bouton="Publier"
          depart={{ paie_par: "jour", places: 1 }}
          champs={[
            { nom: "titre", libelle: "Le travail à faire", requis: true },
            { nom: "ville", libelle: "Où", requis: true, longueur: 120 },
            { nom: "debut", libelle: "Premier jour", genre: "date", requis: true },
            { nom: "fin", libelle: "Dernier jour", genre: "date", requis: true },
            { nom: "places", libelle: "Combien de personnes", genre: "nombre", requis: true, min: 1, max: 500 },
            { nom: "paie_par", libelle: "Payé", genre: "un", requis: true, options: [{ value: "jour", label: "Par jour" }, { value: "tache", label: "À la tâche" }] },
            { nom: "paie", libelle: "Montant par personne", genre: "nombre", requis: true, unite: "FCFA", min: 1 },
            { nom: "repas", libelle: "Repas compris", genre: "oui" },
            { nom: "transport", libelle: "Transport compris", genre: "oui" },
            { nom: "description", libelle: "Précisions", genre: "long" },
          ]}
          fermer={() => setPublier(false)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v, id) =>
            agir(() =>
              publierMission(client, entrepriseId, {
                id, titre: texte(v, "titre"), ville: texte(v, "ville"), debut: texte(v, "debut"), fin: texte(v, "fin"), places: nombreDe(v, "places") ?? 1, paie: nombreDe(v, "paie") ?? 0,
                paie_par: texte(v, "paie_par") === "tache" ? "tache" : "jour", repas: v.repas === true, transport: v.transport === true, description: texteOuNul(v, "description"),
              }),
            )
          }
        />
      )}
      {aPayer && (
        <Formulaire
          titre={`Paie de ${aPayer.d.nom}`}
          bouton="Noter la paie"
          intro={aPayer.m.paie_par === "jour" ? `${nombre(aPayer.d.jours)} jour(s) à ${formatFcfa(aPayer.m.paie)}. Paie toi-même, Cultiso garde seulement la trace.` : "Paie toi-même, Cultiso garde seulement la trace."}
          depart={{ montant: aPayer.m.paie_par === "jour" ? Math.round(aPayer.d.jours * aPayer.m.paie) || null : aPayer.m.paie }}
          champs={[
            { nom: "montant", libelle: "Montant payé", genre: "nombre", requis: true, unite: "FCFA", min: 1 },
            { nom: "note", libelle: "Note sur 5", genre: "nombre", min: 1, max: 5 },
            { nom: "avis", libelle: "Un mot sur son travail", genre: "long", longueur: 500 },
          ]}
          fermer={() => setAPayer(null)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v) => agir(() => noterPaie(client, aPayer.d.id, nombreDe(v, "montant") ?? 0, nombreDe(v, "note"), texteOuNul(v, "avis")))}
        />
      )}
    </PageEspace>
  );
}
