"use client";

import React, { useCallback, useState } from "react";
import { Bandeau, EnTeteEcran, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { Chargement, SansCompte, useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { affecterExpert, lireExperts } from "@/domaines/personne";
import { estAdmin, lireAVerifier, lireRecoltesAVenir, verifier, type AVerifier } from "@/domaines/reseau";
import { Chiffres, Formulaire, Geste, jour, Liste, Rangee, texte, texteOuNul } from "./briques";

const GENRES: Record<AVerifier["genre"], string> = { boutique: "Boutiques", societe: "Sociétés de livraison", livreur: "Livreurs", candidature: "Partenaires et experts", module: "Activités à contrôler", demande_expert: "Demandes d'expert" };

export function CadreEquipe({ children }: { children: (client: object) => React.ReactNode }) {
  const compte = useCompteMarche();
  const { client, userId } = compte;
  const { donnees, erreur } = useLecture(useCallback(async () => (userId ? { admin: await estAdmin(client) } : null), [client, userId]));
  if (compte.pret && !userId) return <SansCompte />;
  if (!donnees) return <PageEspace>{erreur ? <Bandeau ton="orange">{erreur}</Bandeau> : <Chargement />}</PageEspace>;
  if (!donnees.admin)
    return (
      <PageEspace>
        <EtatVide pourquoi="Cette page est réservée à l'équipe Cultiso." action={{ libelle: "Retour à l'accueil", href: "/accueil" }} />
      </PageEspace>
    );
  return <>{children(client)}</>;
}

export const AccueilEquipe = () => <CadreEquipe>{(client) => <Accueil client={client} />}</CadreEquipe>;
export const VerificationsEquipe = () => <CadreEquipe>{(client) => <Verifications client={client} />}</CadreEquipe>;
export const SupervisionEquipe = () => <CadreEquipe>{(client) => <Supervision client={client} />}</CadreEquipe>;

function Accueil({ client }: { client: object }) {
  const { donnees, erreur } = useLecture(useCallback(() => lireAVerifier(client), [client]), 60000);
  const compter = (g: AVerifier["genre"]) => donnees?.filter((x) => x.genre === g).length ?? 0;
  return (
    <PageEspace>
      <EnTeteEcran titre="Équipe Cultiso" etat={donnees ? `${donnees.length} dossier(s) en attente` : undefined} action={{ libelle: "Vérifier", href: "/equipe/verifications" }} />
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? !erreur && <Chargement /> : <Chiffres items={(Object.keys(GENRES) as AVerifier["genre"][]).map((g) => ({ valeur: String(compter(g)), quoi: GENRES[g] }))} />}
      {donnees && donnees.length > 0 && (
        <section>
          <TitreSection titre="Les plus anciens" lien={{ libelle: "Tout voir", href: "/equipe/verifications" }} />
          <Liste vide="">{donnees.slice(0, 5).map((v) => <Rangee key={`${v.genre}${v.id}`} titre={v.nom} detail={v.detail} etat={v.depuis ? jour(v.depuis) : undefined} />)}</Liste>
        </section>
      )}
    </PageEspace>
  );
}

function Verifications({ client }: { client: object }) {
  const [refus, setRefus] = useState<AVerifier | null>(null);
  const [choix, setChoix] = useState<AVerifier | null>(null);
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      const [file, experts] = await Promise.all([lireAVerifier(client), lireExperts(client)]);
      return { file, experts };
    }, [client]),
    60000,
  );
  return (
    <PageEspace>
      <EnTeteEcran titre="Vérifications" etat="Une seule file, du plus ancien au plus récent. Personne ne vérifie ce qui le concerne." />
      {erreur && !refus && !choix && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? (
        !erreur && <Chargement />
      ) : donnees.file.length === 0 ? (
        <p className="m-0 text-[14px] text-muted">Tout est à jour.</p>
      ) : (
        (Object.keys(GENRES) as AVerifier["genre"][])
          .map((g) => ({ g, liste: donnees.file.filter((v) => v.genre === g) }))
          .filter((x) => x.liste.length > 0)
          .map(({ g, liste }) => (
            <section key={g}>
              <TitreSection titre={`${GENRES[g]} (${liste.length})`} />
              <Liste vide="">
                {liste.map((v) => (
                  <Rangee
                    key={v.id}
                    titre={v.nom}
                    detail={[v.detail, v.depuis ? `depuis le ${jour(v.depuis)}` : null].filter(Boolean).join(" · ")}
                    gestes={
                      v.conflit ? (
                        <span className="text-[13.5px] text-muted">Te concerne : un collègue doit la traiter.</span>
                      ) : g === "demande_expert" ? (
                        <Geste fort onClick={() => setChoix(v)}>Choisir un expert</Geste>
                      ) : (
                        <>
                          <Geste fort attente={enCours} onClick={() => void agir(() => verifier(client, v, true, null))}>Valider</Geste>
                          <Geste onClick={() => setRefus(v)}>Refuser</Geste>
                        </>
                      )
                    }
                  />
                ))}
              </Liste>
            </section>
          ))
      )}
      {refus && <Formulaire titre={`Refuser ${refus.nom}`} bouton="Refuser" champs={[{ nom: "motif", libelle: "Pourquoi", genre: "long", requis: true, longueur: 500, aide: "La personne lira cette phrase." }]} fermer={() => setRefus(null)} erreur={erreur} enCours={enCours} envoyer={(v) => agir(() => verifier(client, refus, false, texteOuNul(v, "motif")))} />}
      {choix && donnees && <Formulaire titre={choix.nom} bouton="Confier la mission" intro={choix.detail} champs={[{ nom: "expert", libelle: "Expert", genre: "choix", requis: true, options: donnees.experts.filter((e) => e.disponible).map((e) => ({ value: e.user_id, label: [e.nom, e.specialites.join(", "), e.ville].filter(Boolean).join(" · ") })), aide: "Seuls les experts vérifiés et disponibles sont proposés." }]} fermer={() => setChoix(null)} erreur={erreur} enCours={enCours} envoyer={(v) => agir(() => affecterExpert(client, choix.id, texte(v, "expert")))} />}
    </PageEspace>
  );
}

function Supervision({ client }: { client: object }) {
  const { donnees, erreur } = useLecture(useCallback(() => lireRecoltesAVenir(client), [client]));
  return (
    <PageEspace>
      <EnTeteEcran titre="Récoltes à venir" etat="Par région, sur six mois. Rien ne s'affiche sous cinq fermes, pour ne trahir personne." />
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? !erreur && <Chargement /> : <Liste vide="Pas encore assez de fermes pour une prévision anonyme.">{donnees.map((r) => <Rangee key={`${r.region}${r.activite}${r.mois}`} titre={`${r.activite}, ${r.region}`} detail={new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" }).format(new Date(`${r.mois}T12:00:00`))} droite={`${r.fermes} fermes`} />)}</Liste>}
    </PageEspace>
  );
}
