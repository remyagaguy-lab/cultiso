"use client";

import React, { useCallback, useState } from "react";
import { Bandeau, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { Chargement, SansCompte, useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { lireProduits, lireUnites, uneUnite } from "@/domaines/marche/commerce";
import { demanderReleve, lireReleves, prendreReleve, rendreReleve, type MissionPrix } from "@/domaines/personne";
import { aujourdhui, Formulaire, Geste, jour, Liste, nombreDe, Rangee, texte } from "./briques";
import { CadreEquipe } from "./Equipe";

/** Le contributeur de prix : choisir un marché, relever le jour dit, un modérateur valide. */
export function RelevesContributeur() {
  const compte = useCompteMarche();
  const { client, userId } = compte;
  const [rendre, setRendre] = useState<MissionPrix | null>(null);
  const { donnees, erreur, enCours, agir } = useLecture(useCallback(() => lireReleves(client), [client]));
  if (compte.pret && !userId) return <SansCompte />;
  const j = aujourdhui();
  const titre = (m: MissionPrix) => `${donnees?.produits.get(m.produit_id) ?? "Produit"}, ${donnees?.marches.get(m.marche_id) ?? "marché"}`;
  const miennes = donnees?.missions.filter((m) => m.pris_par === userId) ?? [];
  const libres = donnees?.missions.filter((m) => m.statut === "ouverte" && m.jour >= j) ?? [];
  return (
    <PageEspace>
      <EnTeteEcran titre="Relevés de prix" etat="Un prix relevé par toi devient public après la vérification d'un modérateur." />
      {erreur && !rendre && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees && !erreur && <Chargement />}
      {donnees && (
        <div className="grid gap-6">
          <section>
            <TitreSection titre="Mes relevés" />
            <Liste vide="Aucun relevé choisi.">{miennes.map((m) => <Rangee key={m.id} titre={titre(m)} detail={`Prix ${uneUnite(m.unite)}, le ${jour(m.jour)}`} etat={m.statut === "faite" ? "Envoyé" : m.jour > j ? "À venir" : "À faire"} gestes={m.statut === "prise" && m.jour <= j && <Geste fort onClick={() => setRendre(m)}>Donner le prix</Geste>} />)}</Liste>
          </section>
          <section>
            <TitreSection titre="Relevés à prendre" />
            <Liste vide="Aucun relevé demandé pour le moment.">{libres.map((m) => <Rangee key={m.id} titre={titre(m)} detail={`Prix ${uneUnite(m.unite)}, le ${jour(m.jour)}`} gestes={<Geste fort attente={enCours} onClick={() => void agir(() => prendreReleve(client, m.id))}>Je m&apos;en occupe</Geste>} />)}</Liste>
          </section>
        </div>
      )}
      {rendre && <Formulaire titre={titre(rendre)} bouton="Envoyer" champs={[{ nom: "prix", libelle: `Prix constaté, ${uneUnite(rendre.unite)}`, genre: "nombre", requis: true, unite: "FCFA", min: 1 }]} fermer={() => setRendre(null)} erreur={erreur} enCours={enCours} envoyer={(v) => agir(() => rendreReleve(client, rendre.id, nombreDe(v, "prix") ?? 0))} />}
    </PageEspace>
  );
}

export const RelevesEquipe = () => <CadreEquipe>{(client) => <Demandes client={client} />}</CadreEquipe>;

function Demandes({ client }: { client: object }) {
  const [creer, setCreer] = useState(false);
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      const [r, produits, unites] = await Promise.all([lireReleves(client), lireProduits(client), lireUnites(client)]);
      return { ...r, liste: produits, unites };
    }, [client]),
  );
  return (
    <PageEspace>
      <EnTeteEcran titre="Relevés de prix" etat="Demande un prix là où il manque." action={{ libelle: "Demander un relevé", onClick: () => setCreer(true) }} />
      {erreur && !creer && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? !erreur && <Chargement /> : <Liste vide="Aucun relevé demandé.">{donnees.missions.map((m) => <Rangee key={m.id} titre={`${donnees.produits.get(m.produit_id) ?? "Produit"}, ${donnees.marches.get(m.marche_id) ?? "marché"}`} detail={`Prix ${uneUnite(m.unite)}, le ${jour(m.jour)}`} etat={{ ouverte: "À prendre", prise: "Pris", faite: "Envoyé", annulee: "Annulé" }[m.statut]} />)}</Liste>}
      {creer && donnees && <Formulaire titre="Demander un relevé" bouton="Publier" depart={{ jour: aujourdhui() }} champs={[{ nom: "marche", libelle: "Marché", genre: "choix", requis: true, options: [...donnees.marches].map(([value, label]) => ({ value, label })) }, { nom: "produit", libelle: "Produit", genre: "choix", requis: true, options: donnees.liste.map((p) => ({ value: p.id, label: p.nom })) }, { nom: "unite", libelle: "Mesure", genre: "choix", requis: true, options: donnees.unites.map((u) => ({ value: u.code, label: u.libelle })) }, { nom: "jour", libelle: "Jour", genre: "date", requis: true }]} fermer={() => setCreer(false)} erreur={erreur} enCours={enCours} envoyer={(v, id) => agir(() => demanderReleve(client, { id, marche_id: texte(v, "marche"), produit_id: texte(v, "produit"), unite: texte(v, "unite"), jour: texte(v, "jour") }))} />}
    </PageEspace>
  );
}
