"use client";

import React, { useCallback, useState } from "react";
import { Bandeau, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { Chargement, nombre, useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { lireProduits } from "@/domaines/marche/commerce";
import { formatFcfa } from "@/lib/demo";
import { avancerReservation, creerChambre, lireChambres, lireModules, lirePlaceLibre, lireRelevesChambre, lireReservations, releverChambre, reserver, type Chambre, type Reservation } from "@/domaines/reseau";
import { aujourdhui, Formulaire, Geste, jour, Liste, nombreDe, Rangee, texte, texteOuNul } from "./briques";
import { SansEntreprise } from "./SansEntreprise";

const GENRES = [
  { value: "chambre_froide", label: "Chambre froide" },
  { value: "magasin", label: "Magasin de stockage" },
  { value: "sechoir", label: "Séchoir" },
];
const ETATS: Record<Reservation["statut"], string> = { demandee: "Demandée", confirmee: "Confirmée", entree: "En dépôt", sortie: "Sortie", refusee: "Refusée", annulee: "Annulée" };
type Fenetre = { genre: "chambre" } | { genre: "reserver"; chambre: Chambre } | { genre: "relever"; chambre: Chambre } | { genre: "peser"; r: Reservation; statut: "entree" | "sortie" } | null;

/** La conservation, des deux côtés : réserver une place pour ses produits, ou tenir une chambre et ses reçus. */
export function Conservation() {
  const compte = useCompteMarche();
  const { client, entrepriseId } = compte;
  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      if (!entrepriseId) return null;
      const [modules, chambres, reservations, produits] = await Promise.all([lireModules(client, entrepriseId), lireChambres(client), lireReservations(client, entrepriseId), lireProduits(client)]);
      const j = aujourdhui();
      const [libres, releves] = await Promise.all([Promise.all(chambres.map((c) => lirePlaceLibre(client, c.id, j, j))), lireRelevesChambre(client, chambres.filter((c) => c.organisation_id === entrepriseId).map((c) => c.id))]);
      return { etat: modules.find((m) => m.module === "conservation")?.etat, chambres: chambres.map((c, i) => ({ ...c, libre: libres[i], releve: releves.find((r) => r.chambre_id === c.id) })), reservations, produits };
    }, [client, entrepriseId]),
  );
  if (compte.pret && !entrepriseId) return <SansEntreprise pourquoi="Pour réserver ou louer une place, il te faut une entreprise." />;
  const miennes = donnees?.chambres.filter((c) => c.organisation_id === entrepriseId) ?? [];
  const autres = donnees?.chambres.filter((c) => c.organisation_id !== entrepriseId) ?? [];
  const commun = { fermer: () => setFenetre(null), erreur, enCours };
  const poids = (r: Reservation) => (r.sorti_kg !== null ? `${nombre(r.sorti_kg)} kg sortis` : r.entre_kg !== null ? `${nombre(r.entre_kg)} kg entrés` : `${nombre(r.quantite_kg)} kg`);
  return (
    <PageEspace>
      <EnTeteEcran titre="Conservation" etat="Place au froid, au sec ou au séchoir." action={donnees?.etat === "actif" ? { libelle: "Ajouter une chambre", onClick: () => setFenetre({ genre: "chambre" }) } : undefined} />
      {erreur && !fenetre && <Bandeau ton="orange">{erreur}</Bandeau>}
      {donnees?.etat === "en_attente" && <Bandeau>Ton lieu est en vérification. Tu pourras ouvrir une chambre ensuite.</Bandeau>}
      {!donnees && !erreur && <Chargement />}
      {donnees && (
        <div className="grid gap-6">
          {miennes.length > 0 && (
            <section>
              <TitreSection titre="Mes chambres" />
              <Liste vide="">
                {miennes.map((c) => {
                  const t = c.releve?.temperature ?? null;
                  const hors = t !== null && ((c.temperature_max !== null && t > c.temperature_max) || (c.temperature_min !== null && t < c.temperature_min));
                  return <Rangee key={c.id} titre={c.nom} droite={`${nombre(c.libre)} kg libres`} detail={[GENRES.find((g) => g.value === c.genre)?.label, `${nombre(c.capacite_kg)} kg en tout`, c.releve ? `relevé le ${jour(c.releve.releve_le)} : ${[t !== null ? `${nombre(t)} °C` : null, c.releve.humidite !== null ? `${nombre(c.releve.humidite)} % d'humidité` : null].filter(Boolean).join(", ")}` : "aucun relevé"].join(" · ")} etat={hors ? "Température hors limite" : undefined} gestes={<Geste onClick={() => setFenetre({ genre: "relever", chambre: c })}>Noter un relevé</Geste>} />;
                })}
              </Liste>
            </section>
          )}
          <section>
            <TitreSection titre="Réservations" />
            <Liste vide="Aucune réservation.">
              {donnees.reservations.map((r) => (
                <Rangee
                  key={r.id}
                  titre={`${r.produit}, ${r.autre}`}
                  droite={poids(r)}
                  detail={[r.chambre, `du ${jour(r.debut)} au ${jour(r.fin)}`, r.recepisse ? `reçu ${r.recepisse}` : null].filter(Boolean).join(" · ")}
                  etat={ETATS[r.statut]}
                  gestes={
                    <>
                      {r.cote === "tenant" && r.statut === "demandee" && <><Geste fort attente={enCours} onClick={() => void agir(() => avancerReservation(client, r.id, "confirmee"))}>Confirmer</Geste><Geste onClick={() => void agir(() => avancerReservation(client, r.id, "refusee"))}>Refuser</Geste></>}
                      {r.cote === "tenant" && r.statut === "confirmee" && <Geste fort onClick={() => setFenetre({ genre: "peser", r, statut: "entree" })}>Peser à l&apos;entrée</Geste>}
                      {r.cote === "tenant" && r.statut === "entree" && <Geste fort onClick={() => setFenetre({ genre: "peser", r, statut: "sortie" })}>Peser à la sortie</Geste>}
                      {["demandee", "confirmee"].includes(r.statut) && r.cote === "client" && <Geste onClick={() => void agir(() => avancerReservation(client, r.id, "annulee"))}>Annuler</Geste>}
                    </>
                  }
                />
              ))}
            </Liste>
          </section>
          <section>
            <TitreSection titre="Trouver une place" />
            <Liste vide="Aucun lieu ouvert pour le moment.">
              {autres.map((c) => (
                <Rangee key={c.id} titre={c.nom} droite={c.prix_kg_jour !== null ? `${formatFcfa(c.prix_kg_jour)} le kg par jour` : undefined} detail={[GENRES.find((g) => g.value === c.genre)?.label, c.ville, `${nombre(c.libre)} kg libres aujourd'hui`].filter(Boolean).join(" · ")} gestes={<Geste fort onClick={() => setFenetre({ genre: "reserver", chambre: c })}>Réserver</Geste>} />
              ))}
            </Liste>
          </section>
        </div>
      )}
      {fenetre?.genre === "chambre" && entrepriseId && (
        <Formulaire
          {...commun}
          titre="Ajouter une chambre"
          bouton="Ajouter"
          champs={[
            { nom: "nom", libelle: "Nom", requis: true, longueur: 120 },
            { nom: "genre", libelle: "Genre", genre: "un", requis: true, options: GENRES },
            { nom: "capacite", libelle: "Capacité", genre: "nombre", requis: true, unite: "kg", min: 1 },
            { nom: "ville", libelle: "Ville" },
            { nom: "prix", libelle: "Prix par kg et par jour", genre: "nombre", unite: "FCFA" },
            { nom: "min", libelle: "Température la plus basse admise", genre: "nombre", unite: "°C", min: -40, max: 80 },
            { nom: "max", libelle: "Température la plus haute admise", genre: "nombre", unite: "°C", min: -40, max: 80 },
          ]}
          envoyer={(v, id) => agir(() => creerChambre(client, { id, organisation_id: entrepriseId, nom: texte(v, "nom"), genre: texte(v, "genre") as Chambre["genre"], capacite_kg: nombreDe(v, "capacite") ?? 0, ville: texteOuNul(v, "ville"), prix_kg_jour: nombreDe(v, "prix"), temperature_min: nombreDe(v, "min"), temperature_max: nombreDe(v, "max") }))}
        />
      )}
      {fenetre?.genre === "reserver" && entrepriseId && <Formulaire {...commun} titre={`Réserver : ${fenetre.chambre.nom}`} bouton="Demander" depart={{ debut: aujourdhui() }} champs={[{ nom: "produit", libelle: "Produit", genre: "choix", requis: true, options: (donnees?.produits ?? []).map((p) => ({ value: p.id, label: p.nom })) }, { nom: "kg", libelle: "Poids", genre: "nombre", requis: true, unite: "kg", min: 1 }, { nom: "debut", libelle: "Du", genre: "date", requis: true }, { nom: "fin", libelle: "Au", genre: "date", requis: true }]} envoyer={(v, id) => agir(() => reserver(client, { id, chambre: fenetre.chambre.id, client: entrepriseId, produit: texte(v, "produit"), kg: nombreDe(v, "kg") ?? 0, debut: texte(v, "debut"), fin: texte(v, "fin") }))} />}
      {fenetre?.genre === "relever" && <Formulaire {...commun} titre={`Relevé : ${fenetre.chambre.nom}`} bouton="Noter" champs={[{ nom: "t", libelle: "Température", genre: "nombre", unite: "°C", min: -40, max: 90 }, { nom: "h", libelle: "Humidité", genre: "nombre", unite: "%", max: 100 }]} envoyer={(v) => agir(() => releverChambre(client, { chambre_id: fenetre.chambre.id, temperature: nombreDe(v, "t"), humidite: nombreDe(v, "h") }))} />}
      {fenetre?.genre === "peser" && <Formulaire {...commun} titre={fenetre.statut === "entree" ? "Peser à l'entrée" : "Peser à la sortie"} bouton="Enregistrer" intro={`${fenetre.r.produit}, ${fenetre.r.autre}`} depart={{ kg: fenetre.r.entre_kg ?? fenetre.r.quantite_kg }} champs={[{ nom: "kg", libelle: "Poids pesé", genre: "nombre", requis: true, unite: "kg" }]} envoyer={(v) => agir(() => avancerReservation(client, fenetre.r.id, fenetre.statut, nombreDe(v, "kg")))} />}
    </PageEspace>
  );
}
