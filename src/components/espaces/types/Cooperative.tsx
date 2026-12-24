"use client";

import React, { useCallback, useMemo, useState } from "react";
import { Bandeau, EnTeteEcran, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OngletsEcran } from "@/components/espaces/marche/reel/OngletsEcran";
import { Chargement, nombre, useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { enUnites, lireProduits, lireUnites } from "@/domaines/marche/commerce";
import { formatFcfa } from "@/lib/demo";
import {
  ajouterMembre, annulerApport, avancerAchat, demanderLien, lireCode, lireCooperative, lireLiens, lireModules, lireTableau, noterVersement, ouvrirAchat, partagerVente, peserApport, poserBesoin, repondreLien,
} from "@/domaines/reseau";
import { Chiffres, Formulaire, Geste, jour, Liste, nombreDe, Rangee, texte, texteOuNul } from "./briques";
import { SansEntreprise } from "./SansEntreprise";
import { ResumeEntreprise } from "./ResumeEntreprise";

type Fenetre = "membre" | "relier" | "peser" | "partager" | "achat" | { besoin: string } | null;

/** La coopérative : ses membres, avec ou sans téléphone, la collecte pesée, la part de chacun, les achats groupés. */
export function Cooperative() {
  const compte = useCompteMarche();
  const { client, entrepriseId } = compte;
  const [fenetre, setFenetre] = useState<Fenetre>(null);
  const [recu, setRecu] = useState<string | null>(null);
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      if (!entrepriseId) return null;
      if (!(await lireModules(client, entrepriseId)).some((m) => m.module === "groupement" && m.etat === "actif")) return { actif: false as const };
      const [coop, liens, code, tableau, produits, unites] = await Promise.all([lireCooperative(client, entrepriseId), lireLiens(client, entrepriseId), lireCode(client, entrepriseId), lireTableau(client, entrepriseId, "adhesion"), lireProduits(client), lireUnites(client)]);
      return { actif: true as const, ...coop, liens: liens.filter((l) => l.nature === "adhesion" && l.cote === "organisation"), code, tableau, produits, unites };
    }, [client, entrepriseId]),
  );
  const d = donnees?.actif ? donnees : null;
  const campagnes = useMemo(() => {
    const groupes = new Map<string, { produitId: string; produit: string; campagne: string; base: string; total: number; reste: number; membres: Set<string> }>();
    for (const a of d?.apports ?? []) {
      if (a.annule_le) continue;
      const cle = `${a.produit_id}|${a.campagne}`;
      const g = groupes.get(cle) ?? { produitId: a.produit_id, produit: a.produit?.nom ?? "Produit", campagne: a.campagne, base: a.unite_base, total: 0, reste: 0, membres: new Set<string>() };
      g.total += a.quantite_base;
      if (!a.vente_id) g.reste += a.quantite_base;
      g.membres.add(a.membre_id);
      groupes.set(cle, g);
    }
    return [...groupes.values()];
  }, [d?.apports]);

  if (compte.pret && !entrepriseId) return <SansEntreprise pourquoi="Pour gérer une coopérative, crée d'abord son espace." />;
  if (donnees && !donnees.actif)
    return (
      <PageEspace>
        <EtatVide pourquoi="Cette entreprise n'est pas encore une coopérative dans Cultiso." action={{ libelle: "Allumer la coopérative", href: "/moi/evoluer" }} />
      </PageEspace>
    );
  const nom = (id: string) => d?.membres.find((m) => m.id === id)?.nom ?? "Membre";
  const presents = d?.membres.filter((m) => !m.parti_le) ?? [];
  const options = presents.map((m) => ({ value: m.id, label: m.village ? `${m.nom} (${m.village})` : m.nom }));
  const fermer = () => setFenetre(null);
  const commun = { fermer, erreur, enCours };
  return (
    <PageEspace large>
      <EnTeteEcran titre="Coopérative" etat={d ? `${presents.length} membre${presents.length > 1 ? "s" : ""}` : undefined} action={d ? { libelle: "Peser un apport", onClick: () => setFenetre(presents.length > 0 ? "peser" : "membre") } : undefined} />
      {recu && <Bandeau>{recu}</Bandeau>}
      {erreur && !fenetre && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!d ? (
        !erreur && <Chargement />
      ) : (
        <OngletsEcran
          label="Coopérative"
          items={[
            {
              id: "collecte",
              label: "Collecte",
              content: (
                <div className="grid gap-5">
                  {campagnes.length > 0 && <Chiffres items={campagnes.slice(0, 4).map((c) => ({ valeur: `${nombre(c.total)} ${c.base}`, quoi: `${c.produit}, ${c.campagne}`, detail: `${c.membres.size} membre(s)` }))} />}
                  <Liste vide="Aucun apport pesé. Le reçu est numéroté et le stock suit tout seul.">
                    {d.apports.map((a) => (
                      <Rangee key={a.id} titre={`Reçu n° ${a.recu} : ${nom(a.membre_id)}`} droite={`${enUnites(a.quantite, a.unite)}`} detail={[a.produit?.nom, a.campagne, jour(a.pese_le), a.qualite].filter(Boolean).join(" · ")} etat={a.annule_le ? "Annulé" : a.vente_id ? "Partagé" : undefined} gestes={!a.annule_le && !a.vente_id && <Geste onClick={() => window.confirm(`Annuler le reçu n° ${a.recu} ?`) && void agir(() => annulerApport(client, a.id))}>Annuler ce reçu</Geste>} />
                    ))}
                  </Liste>
                </div>
              ),
            },
            {
              id: "membres",
              label: "Membres",
              count: presents.length || undefined,
              content: (
                <div className="grid gap-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Geste fort onClick={() => setFenetre("membre")}>Ajouter un membre</Geste>
                    <Geste onClick={() => setFenetre("relier")}>Relier une entreprise Cultiso</Geste>
                    <span className="text-[13.5px] text-muted">Code de la coopérative : <strong className="font-mono-numbers text-foreground">{d.code}</strong></span>
                  </div>
                  {d.liens.some((l) => l.statut === "demande") && (
                    <Liste vide="">
                      {d.liens.filter((l) => l.statut === "demande").map((l) => (
                        <Rangee key={l.id} titre={l.autre} detail={l.a_repondre ? "Demande à rejoindre la coopérative." : "Invitation envoyée, en attente de réponse."} gestes={l.a_repondre && <><Geste fort attente={enCours} onClick={() => void agir(() => repondreLien(client, l.id, true, null))}>Accepter</Geste><Geste onClick={() => void agir(() => repondreLien(client, l.id, false, null))}>Refuser</Geste></>} />
                      ))}
                    </Liste>
                  )}
                  <Liste vide="Ajoute tes membres. Ceux qui n'ont pas de téléphone comptent aussi : tu tiens leur registre.">
                    {presents.map((m) => {
                      const t = d.tableau.find((x) => x.lien_id === m.lien_id);
                      return <Rangee key={m.id} titre={m.nom} detail={<>{[m.village, m.telephone].filter(Boolean).join(" · ")}{t && <ResumeEntreprise t={t} />}</>} etat={m.lien_id ? "Relié à Cultiso" : "Sans compte"} />;
                    })}
                  </Liste>
                </div>
              ),
            },
            {
              id: "parts",
              label: "Parts",
              content: (
                <div className="grid gap-4 justify-items-start">
                  <Geste fort disabled={!campagnes.some((c) => c.reste > 0)} onClick={() => setFenetre("partager")}>Partager l&apos;argent d&apos;une vente</Geste>
                  <div className="grid gap-5 w-full">
                    {d.ventes.length === 0 && <p className="m-0 text-[14px] text-muted">Aucune vente partagée. La part de chacun suit ce qu&apos;il a apporté.</p>}
                    {d.ventes.map((v) => (
                      <section key={v.id}>
                        <TitreSection titre={`${v.campagne} : ${formatFcfa(v.montant_net)} partagés le ${jour(v.faite_le)}`} />
                        <Liste vide="">
                          {[...v.parts].sort((a, b) => b.montant - a.montant).map((p) => (
                            <Rangee key={p.membre_id} titre={nom(p.membre_id)} droite={formatFcfa(p.montant)} etat={p.verse_le ? `Versé le ${jour(p.verse_le)}` : undefined} gestes={!p.verse_le && <Geste attente={enCours} onClick={() => void agir(() => noterVersement(client, v.id, p.membre_id))}>Noter le versement</Geste>} />
                          ))}
                        </Liste>
                      </section>
                    ))}
                  </div>
                </div>
              ),
            },
            {
              id: "achats",
              label: "Achats groupés",
              content: (
                <div className="grid gap-4 justify-items-start">
                  <Geste fort onClick={() => setFenetre("achat")}>Ouvrir un achat groupé</Geste>
                  <div className="w-full">
                    <Liste vide="Rassemble les besoins des membres avant de commander.">
                      {d.achats.map((a) => (
                        <Rangee
                          key={a.id}
                          titre={a.titre}
                          droite={`${enUnites(a.besoins.reduce((s, b) => s + b.quantite, 0), a.unite)}`}
                          detail={a.besoins.length ? a.besoins.map((b) => `${nom(b.membre_id)} ${nombre(b.quantite)}`).join(", ") : `Besoins à donner avant le ${jour(a.jusqu_au)}`}
                          etat={{ ouvert: "Ouvert", commande: "Commandé", distribue: "Distribué", annule: "Annulé" }[a.statut]}
                          gestes={
                            <>
                              {a.statut === "ouvert" && <Geste onClick={() => setFenetre({ besoin: a.id })}>Noter un besoin</Geste>}
                              {a.statut === "ouvert" && a.besoins.length > 0 && <Geste fort attente={enCours} onClick={() => void agir(() => avancerAchat(client, a.id, "commande"))}>Commandé</Geste>}
                              {a.statut === "commande" && <Geste fort attente={enCours} onClick={() => void agir(() => avancerAchat(client, a.id, "distribue"))}>Distribué</Geste>}
                            </>
                          }
                        />
                      ))}
                    </Liste>
                  </div>
                </div>
              ),
            },
          ]}
        />
      )}
      {d && entrepriseId && fenetre === "membre" && <Formulaire {...commun} titre="Ajouter un membre" bouton="Ajouter" champs={[{ nom: "nom", libelle: "Nom", requis: true }, { nom: "village", libelle: "Village" }, { nom: "telephone", libelle: "Téléphone", longueur: 20 }]} envoyer={(v) => agir(() => ajouterMembre(client, entrepriseId, { nom: texte(v, "nom"), village: texteOuNul(v, "village"), telephone: texteOuNul(v, "telephone") }))} />}
      {d && entrepriseId && fenetre === "relier" && <Formulaire {...commun} titre="Relier une entreprise" bouton="Envoyer la demande" intro="L'entreprise accepte, puis choisit ce qu'elle montre." champs={[{ nom: "code", libelle: "Son code Cultiso", requis: true, longueur: 20 }]} envoyer={(v) => agir(() => demanderLien(client, entrepriseId, texte(v, "code"), "adhesion", null, []))} />}
      {d && entrepriseId && fenetre === "peser" && (
        <Formulaire
          {...commun}
          titre="Peser un apport"
          bouton="Donner le reçu"
          depart={{ campagne: d.apports[0]?.campagne, produit: d.apports[0]?.produit_id, unite: d.apports[0]?.unite ?? "kg" }}
          champs={[
            { nom: "membre", libelle: "Membre", genre: "choix", requis: true, options },
            { nom: "produit", libelle: "Produit", genre: "choix", requis: true, options: d.produits.map((p) => ({ value: p.id, label: p.nom })) },
            { nom: "campagne", libelle: "Campagne", requis: true, longueur: 60 },
            { nom: "quantite", libelle: "Quantité pesée", genre: "nombre", requis: true },
            { nom: "unite", libelle: "Mesure", genre: "choix", requis: true, options: d.unites.map((u) => ({ value: u.code, label: u.libelle })) },
            { nom: "qualite", libelle: "Qualité", longueur: 120 },
          ]}
          envoyer={(v, id) =>
            agir(async () => {
              const n = await peserApport(client, { id, coop: entrepriseId, membre: texte(v, "membre"), produit: texte(v, "produit"), campagne: texte(v, "campagne"), quantite: nombreDe(v, "quantite") ?? 0, unite: texte(v, "unite"), qualite: texteOuNul(v, "qualite") });
              setRecu(`Reçu n° ${n} pour ${nom(texte(v, "membre"))}.`);
            })
          }
        />
      )}
      {d && entrepriseId && fenetre === "partager" && (
        <Formulaire
          {...commun}
          titre="Partager l'argent d'une vente"
          bouton="Partager"
          intro="Chacun reçoit selon ce qu'il a apporté. La somme des parts est exacte au franc."
          champs={[
            { nom: "quoi", libelle: "Quels apports", genre: "choix", requis: true, options: campagnes.filter((c) => c.reste > 0).map((c) => ({ value: `${c.produitId}|${c.campagne}`, label: `${c.produit}, ${c.campagne} : ${nombre(c.reste)} ${c.base}` })) },
            { nom: "montant", libelle: "Argent de la vente", genre: "nombre", requis: true, unite: "FCFA", min: 1 },
            { nom: "frais", libelle: "Frais gardés par la coopérative", genre: "nombre", unite: "FCFA" },
          ]}
          envoyer={(v, id) => {
            const [produit, ...reste] = texte(v, "quoi").split("|");
            return agir(() => partagerVente(client, { id, coop: entrepriseId, produit, campagne: reste.join("|"), montant: nombreDe(v, "montant") ?? 0, frais: nombreDe(v, "frais") ?? 0 }));
          }}
        />
      )}
      {d && entrepriseId && fenetre === "achat" && <Formulaire {...commun} titre="Achat groupé" bouton="Ouvrir" champs={[{ nom: "titre", libelle: "Ce qu'on achète", requis: true }, { nom: "unite", libelle: "Mesure", genre: "choix", requis: true, options: d.unites.map((u) => ({ value: u.code, label: u.libelle })) }, { nom: "jusqu_au", libelle: "Besoins à donner avant le", genre: "date", requis: true }]} envoyer={(v, id) => agir(() => ouvrirAchat(client, entrepriseId, { id, titre: texte(v, "titre"), unite: texte(v, "unite"), jusqu_au: texte(v, "jusqu_au") }))} />}
      {d && fenetre && typeof fenetre === "object" && <Formulaire {...commun} titre="Noter un besoin" bouton="Noter" champs={[{ nom: "membre", libelle: "Membre", genre: "choix", requis: true, options }, { nom: "quantite", libelle: "Quantité", genre: "nombre", requis: true }]} envoyer={(v) => agir(() => poserBesoin(client, fenetre.besoin, texte(v, "membre"), nombreDe(v, "quantite") ?? 0))} />}
    </PageEspace>
  );
}
