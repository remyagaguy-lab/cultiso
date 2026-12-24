"use client";

import React, { useCallback, useState } from "react";
import { Bandeau, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { Chargement, useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { useRubriques } from "@/components/ui/Rubriques";
import { enUnites } from "@/domaines/marche/commerce";
import { formatFcfa } from "@/lib/demo";
import { demanderLien, envoyerDossier, lireCode, lireDossiers, lireLiens, lireMesApports, lireVersionsPlan, reglerPortees, repondreDossier, repondreLien, rompreLien, type Dossier, type Lien, type NatureLien } from "@/domaines/reseau";
import { libellePortee, PORTEES } from "@/domaines/reseau/regles";
import { Formulaire, Geste, jour, Liste, listeDe, nombreDe, Rangee, texte, texteOuNul } from "./briques";
import { SansEntreprise } from "./SansEntreprise";

const NATURES: Record<NatureLien, string> = { adhesion: "Coopérative", programme: "Programme", financement: "Banque ou microfinance" };
export const ETAT_DOSSIER: Record<Dossier["statut"], string> = { envoye: "À l'étude", a_completer: "À compléter", accorde: "Accordé", refuse: "Refusé", retire: "Retiré", solde: "Soldé" };
const portees = PORTEES.map((p) => ({ value: p.value as string, label: p.label }));

/** « Mes partages » : qui est relié à l'entreprise, ce que chacun voit, quand il a regardé, et comment arrêter. */
export function Partages() {
  const compte = useCompteMarche();
  const { client, entrepriseId, entrepriseNom } = compte;
  const ouvert = useRubriques();
  const [coopOuverte, banqueOuverte] = [ouvert("/gestion/cooperative"), ouvert("/partenaire")];
  const [demande, setDemande] = useState(false);
  const [choix, setChoix] = useState<{ lien: Lien; accepter: boolean } | null>(null);
  const [dossier, setDossier] = useState<Lien | null>(null);
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      if (!entrepriseId) return null;
      const [liens, code, dossiers, apports, versions] = await Promise.all([
        lireLiens(client, entrepriseId),
        lireCode(client, entrepriseId),
        banqueOuverte ? lireDossiers(client, entrepriseId) : [],
        coopOuverte ? lireMesApports(client) : null,
        lireVersionsPlan(client, entrepriseId).catch(() => []),
      ]);
      return { liens: liens.filter((l) => l.cote === "entreprise"), code, dossiers: dossiers.filter((d) => d.cote === "entreprise"), apports, versions };
    }, [client, entrepriseId, banqueOuverte, coopOuverte]),
  );
  if (compte.pret && !entrepriseId) return <SansEntreprise pourquoi="Les partages concernent une entreprise." />;
  return (
    <PageEspace>
      <EnTeteEcran titre="Mes partages" etat="Tu choisis ce que tu montres, et tu arrêtes quand tu veux." action={{ libelle: "Me relier", onClick: () => setDemande(true) }} />
      {erreur && !demande && !choix && !dossier && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees && !erreur && <Chargement />}
      {donnees && (
        <div className="grid gap-6">
          <section>
            <TitreSection titre="Reliés à mon entreprise" />
            <Liste vide={`Personne n'est relié à ${entrepriseNom}.`}>
              {donnees.liens.map((l) => (
                <Rangee
                  key={l.id}
                  titre={l.autre}
                  etat={l.a_repondre ? "À toi de répondre" : l.statut === "demande" ? "En attente" : NATURES[l.nature]}
                  detail={
                    <>
                      {[l.ville, l.programme].filter(Boolean).join(" · ")}
                      <span className="block">{l.statut === "demande" ? (l.a_repondre ? `${NATURES[l.nature]} : veut se relier à toi.` : "Ta demande est envoyée.") : l.portees.length === 0 ? "Ne voit que ton nom." : `Voit : ${l.portees.map((p) => libellePortee(p).toLowerCase()).join(", ")}.`}</span>
                      {l.derniere_lecture && <span className="block">A regardé le {jour(l.derniere_lecture)}.</span>}
                    </>
                  }
                  gestes={
                    l.a_repondre ? (
                      <>
                        <Geste fort onClick={() => setChoix({ lien: l, accepter: true })}>Accepter</Geste>
                        <Geste onClick={() => void agir(() => repondreLien(client, l.id, false, null))}>Refuser</Geste>
                      </>
                    ) : (
                      <>
                        {l.statut === "actif" && l.nature === "financement" && <Geste fort onClick={() => setDossier(l)}>Demander un financement</Geste>}
                        {l.statut === "actif" && <Geste onClick={() => setChoix({ lien: l, accepter: false })}>Changer ce qui est montré</Geste>}
                        <Geste onClick={() => window.confirm(`Arrêter le lien avec ${l.autre} ?`) && void agir(() => rompreLien(client, l.id))}>{l.statut === "demande" ? "Annuler" : "Arrêter"}</Geste>
                      </>
                    )
                  }
                />
              ))}
            </Liste>
            <p className="m-0 mt-2 text-[13.5px] leading-5 text-muted">
              Ton code : <strong className="font-mono-numbers text-foreground">{donnees.code}</strong>. Donne-le à une organisation pour qu&apos;elle te trouve. Rien n&apos;est montré sans ton accord.
            </p>
          </section>
          {donnees.dossiers.length > 0 && (
            <section>
              <TitreSection titre="Mes demandes de financement" />
              <Liste vide="">
                {donnees.dossiers.map((d) => {
                  const prochaine = d.echeances.find((e) => !e.recue_le);
                  return (
                    <Rangee key={d.id} titre={d.objet} droite={formatFcfa(d.montant_accorde ?? d.montant_demande)} etat={d.en_retard ? "En retard" : ETAT_DOSSIER[d.statut]} detail={[d.autre, d.reponse, prochaine ? `prochaine échéance : ${formatFcfa(prochaine.montant)} le ${jour(prochaine.date)}` : null].filter(Boolean).join(" · ")} gestes={["envoye", "a_completer"].includes(d.statut) && <>{d.statut === "a_completer" && <Geste fort onClick={() => void agir(() => repondreDossier(client, d.id, "envoye", null))}>C&apos;est complété</Geste>}<Geste onClick={() => void agir(() => repondreDossier(client, d.id, "retire", null))}>Retirer</Geste></>} />
                  );
                })}
              </Liste>
            </section>
          )}
          {donnees.apports && donnees.apports.apports.length > 0 && (
            <section>
              <TitreSection titre="Mes apports à la coopérative" />
              <Liste vide="">
                {[
                  ...donnees.apports.parts.map((p) => <Rangee key={p.vente_id} titre="Ma part de la vente" droite={formatFcfa(p.montant)} etat={p.verse_le ? `Versée le ${jour(p.verse_le)}` : "À recevoir"} />),
                  ...donnees.apports.apports.map((a) => <Rangee key={a.id} titre={`Reçu n° ${a.recu} : ${donnees.apports?.produits.get(a.produit_id) ?? "produit"}`} droite={`${enUnites(a.quantite, a.unite)}`} detail={`${a.campagne}, pesé le ${jour(a.pese_le)}`} etat={a.annule_le ? "Annulé" : undefined} />),
                ]}
              </Liste>
            </section>
          )}
        </div>
      )}
      {demande && entrepriseId && (
        <Formulaire
          titre="Me relier à une organisation"
          bouton="Envoyer la demande"
          champs={[
            { nom: "nature", libelle: "C'est", genre: "un", requis: true, options: [...(coopOuverte ? [{ value: "adhesion", label: "Ma coopérative" }] : []), ...(banqueOuverte ? [{ value: "financement", label: "Ma banque ou ma microfinance" }, { value: "programme", label: "Un programme" }] : [])] },
            { nom: "code", libelle: "Le code qu'elle t'a donné", requis: true, longueur: 20 },
            { nom: "portees", libelle: "Ce que tu lui montres", genre: "plusieurs", options: portees, aide: "Rien de coché : elle ne voit que ton nom." },
          ]}
          fermer={() => setDemande(false)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v) => agir(() => demanderLien(client, entrepriseId, texte(v, "code"), texte(v, "nature") as NatureLien, null, listeDe(v, "portees")))}
        />
      )}
      {choix && (
        <Formulaire
          titre={choix.accepter ? `Accepter ${choix.lien.autre}` : `Ce que voit ${choix.lien.autre}`}
          bouton={choix.accepter ? "Accepter" : "Enregistrer"}
          depart={{ portees: choix.lien.portees }}
          champs={[{ nom: "portees", libelle: "Ce que tu montres", genre: "plusieurs", options: portees, aide: "Rien de coché : elle ne voit que ton nom." }]}
          fermer={() => setChoix(null)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v) => agir(() => (choix.accepter ? repondreLien(client, choix.lien.id, true, listeDe(v, "portees")) : reglerPortees(client, choix.lien.id, listeDe(v, "portees"))))}
        />
      )}
      {dossier && (
        <Formulaire
          titre={`Demander un financement à ${dossier.autre}`}
          bouton="Envoyer"
          intro="La banque lit ce que tu montres dans « Mes partages » et le projet que tu joins. Elle seule décide."
          champs={[
            { nom: "objet", libelle: "Pour quoi faire", requis: true },
            { nom: "montant", libelle: "Montant demandé", genre: "nombre", requis: true, unite: "FCFA", min: 1 },
            { nom: "version", libelle: "Joindre un projet", genre: "choix", options: (donnees?.versions ?? []).map((v) => ({ value: v.id, label: v.libelle })) },
          ]}
          fermer={() => setDossier(null)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v, id) => agir(() => envoyerDossier(client, { id, lien: dossier.id, objet: texte(v, "objet"), montant: nombreDe(v, "montant") ?? 0, version: texteOuNul(v, "version") }))}
        />
      )}
    </PageEspace>
  );
}
