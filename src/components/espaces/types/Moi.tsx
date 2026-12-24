"use client";

import React, { useCallback, useState } from "react";
import Link from "next/link";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import { Bandeau, EnTeteEcran, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { Chargement, SansCompte, useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { useRubriques } from "@/components/ui/Rubriques";
import { lireAchats, LIBELLE_STATUT_COMMANDE } from "@/domaines/marche/commerce";
import { lireCuisine, lireFormations, lireTravail } from "@/domaines/personne";
import { semaine } from "@/domaines/personne/regles";
import { candidater, lancerEntreprise, lireCandidatures, lireModules, lireSuivis, ouvrirEntreprise, quitterEntreprise, reglerModule, transmettreEntreprise, type ModuleEntreprise } from "@/domaines/reseau";
import { schema } from "@/core/schema-core";
import { demander } from "@/domaines/marche/commerce";
import { Formulaire, Geste, jour, Liste, listeDe, Rangee, texte, texteOuNul } from "./briques";

/** L'accueil de la casquette « Moi » : ce qui est en cours pour la personne, tous usages réunis. */
export function AccueilMoi() {
  const compte = useCompteMarche();
  const { userDisplayName } = useAppWorkspace();
  const { client, userId } = compte;
  const ouvert = useRubriques();
  const [achats, cuisine, travail, formation] = [ouvert("/marche/commandes"), ouvert("/moi/cuisine"), ouvert("/moi/travail"), ouvert("/moi/formations")];
  const { donnees, erreur } = useLecture(
    useCallback(async () => {
      if (!userId) return null;
      const aujourdhui = semaine(new Date()).slice(0, 1);
      const [a, c, t, f] = await Promise.all([
        achats ? lireAchats(client, { userId, entrepriseId: null }) : null,
        cuisine ? lireCuisine(client, aujourdhui) : null,
        travail ? lireTravail(client, userId) : null,
        formation ? lireFormations(client) : null,
      ]);
      return { a, c, t, f };
    }, [client, userId, achats, cuisine, travail, formation]),
  );
  if (compte.pret && !userId) return <SansCompte />;
  const enCours = donnees?.a?.filter((x) => !["recue", "annulee"].includes(x.statut)) ?? [];
  const missions = donnees?.t?.miennes.filter((m) => m.statut === "retenu" || (m.paye_le && !m.recu_le)) ?? [];
  const inscrites = donnees?.f?.filter((f) => f.inscriptions.some((i) => i.user_id === userId && !i.certificat)) ?? [];
  const menus = donnees?.c?.menus ?? [];
  return (
    <PageEspace>
      <EnTeteEcran titre={userDisplayName ? `Bonjour ${userDisplayName}` : "Mon espace"} etat="Ce qui te concerne, en dehors de tes entreprises." action={ouvert("/moi/evoluer") ? { libelle: "Faire plus", href: "/moi/evoluer" } : undefined} />
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees && !erreur && <Chargement />}
      {donnees && (
        <div className="grid gap-5 @4xl:grid-cols-2 items-start">
          {donnees.a && (
            <section>
              <TitreSection titre="Mes commandes en cours" lien={{ libelle: "Mes achats", href: "/marche/commandes" }} />
              <Liste vide="Aucune commande en cours.">{enCours.slice(0, 4).map((x) => <Rangee key={x.id} titre={x.lignes.map((l) => l.titre).join(", ")} detail={x.reference} etat={LIBELLE_STATUT_COMMANDE[x.statut]} />)}</Liste>
            </section>
          )}
          {donnees.c && (
            <section>
              <TitreSection titre="Au menu aujourd'hui" lien={{ libelle: "Cuisine", href: "/moi/cuisine" }} />
              <Liste vide="Rien de prévu. Dis ce que tu as à la maison, on te propose des plats.">
                {menus.map((m) => (
                  <Rangee key={m.moment} titre={donnees.c?.plats.find((p) => p.code === m.plat)?.nom ?? m.plat} detail={{ matin: "Matin", midi: "Midi", soir: "Soir" }[m.moment]} />
                ))}
              </Liste>
            </section>
          )}
          {donnees.t && (
            <section>
              <TitreSection titre="Mon travail" lien={{ libelle: "Offres", href: "/moi/travail" }} />
              <Liste vide="Aucune mission en cours.">{missions.map((m) => <Rangee key={m.id} titre={m.titre} detail={`${m.employeur}, ${m.ville}, à partir du ${jour(m.debut)}`} etat={m.paye_le ? "Paie à confirmer" : "Retenu"} />)}</Liste>
            </section>
          )}
          {donnees.f && (
            <section>
              <TitreSection titre="Mes formations" lien={{ libelle: "Toutes", href: "/moi/formations" }} />
              <Liste vide="Aucune formation en cours.">
                {inscrites.map((f) => {
                  const faits = f.inscriptions.find((i) => i.user_id === userId)?.devoirs.filter((d) => d.statut === "valide").length ?? 0;
                  return <Rangee key={f.id} titre={f.titre} detail={`${faits} module${faits > 1 ? "s" : ""} sur ${f.modules.length}`} />;
                })}
              </Liste>
            </section>
          )}
        </div>
      )}
    </PageEspace>
  );
}

interface Passage {
  cle: string;
  titre: string;
  detail: string;
  enProjet?: boolean;
  module: ModuleEntreprise | null;
  /** L'écran où l'on continue, et la rubrique qui doit être ouverte pour que le passage soit proposé. */
  suite: string;
}
const PASSAGES: Passage[] = [
  { cle: "projet", titre: "Me lancer", detail: "Prépare un projet sans rien engager. Tu le lances quand tu es prêt.", enProjet: true, module: null, suite: "/projets" },
  { cle: "boutique", titre: "Ouvrir ma boutique", detail: "Vends tes récoltes, tes élevages, ta transformation ou tes marchandises.", module: "boutique", suite: "/marche/boutique" },
  { cle: "restauration", titre: "Acheter pour mon restaurant, mon hôtel ou ma cantine", detail: "Listes d'achat, plusieurs acheteurs, réception par quelqu'un d'autre.", module: "restauration", suite: "/marche/listes" },
  { cle: "livraison", titre: "Ouvrir une société de livraison", detail: "Livreurs, véhicules et zones. Cultiso vérifie avant la première course.", module: "livraison", suite: "/livreur/societe" },
  { cle: "groupement", titre: "Gérer une coopérative", detail: "Membres, collecte pesée, parts de chacun et achats groupés.", module: "groupement", suite: "/gestion/cooperative" },
  { cle: "agrofourniture", titre: "Vendre des semences, des intrants ou du matériel", detail: "Cultiso contrôle l'agrément avant la mise en vente.", module: "agrofourniture", suite: "/marche/boutique" },
  { cle: "conservation", titre: "Louer de la place au froid ou au sec", detail: "Chambres, réservations et reçus d'entrée. Cultiso vérifie d'abord le lieu.", module: "conservation", suite: "/gestion/conservation" },
];

/** « Faire plus avec Cultiso » : on ajoute une casquette ou une activité, on ne convertit jamais un compte. */
export function Evoluer() {
  const compte = useCompteMarche();
  const { client, userId, entrepriseId, entrepriseNom } = compte;
  const { workspaces, activeWorkspace, refreshWorkspaceData, setActiveWorkspaceId } = useAppWorkspace();
  const ouvert = useRubriques();
  const [passage, setPassage] = useState<Passage | null>(null);
  const [transmettre, setTransmettre] = useState(false);
  const [fait, setFait] = useState<{ phrase: string; suite: string } | null>(null);
  const role = workspaces.find((w) => w.id === entrepriseId)?.role ?? null;
  const dirige = role === "proprietaire" || role === "gerant";
  const partenaire = activeWorkspace.famille === "partenaire";
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      if (!entrepriseId || !dirige) return { modules: [], equipe: [], enProjet: false };
      const [modules, equipe, ent] = await Promise.all([
        lireModules(client, entrepriseId),
        demander<{ user_id: string; role: string }[]>(schema(client, "org").from("membres").select("user_id, role").eq("entreprise_id", entrepriseId)),
        demander<{ statut: string } | null>(schema(client, "org").from("entreprises").select("statut").eq("id", entrepriseId).maybeSingle()),
      ]);
      const eligibles = equipe.filter((m) => m.user_id !== userId && !["conseiller", "observateur"].includes(m.role));
      const noms = eligibles.length === 0 ? [] : await demander<{ user_id: string; nom: string | null }[]>(schema(client, "compte").from("profils").select("user_id, nom").in("user_id", eligibles.map((m) => m.user_id))).catch(() => []);
      return { modules, equipe: eligibles.map((m) => ({ ...m, nom: noms.find((n) => n.user_id === m.user_id)?.nom ?? null })), enProjet: ent?.statut === "en_projet" };
    }, [client, entrepriseId, dirige, userId]),
  );
  if (compte.pret && !userId) return <SansCompte />;
  const surEntreprise = Boolean(entrepriseId) && dirige && !partenaire;
  const etatDe = (m: ModuleEntreprise | null) => (m && surEntreprise ? donnees?.modules.find((x) => x.module === m)?.etat : undefined);

  const choisir = async (p: Passage) => {
    if (!p.module || !surEntreprise || !entrepriseId) return setPassage(p);
    let etat = "";
    if (await agir(async () => void (etat = await reglerModule(client, entrepriseId, p.module!, true)))) setFait({ phrase: etat === "en_attente" ? "C'est noté. Cultiso vérifie, tu seras prévenu." : `${p.titre} : c'est prêt.`, suite: p.suite });
  };

  return (
    <PageEspace>
      <EnTeteEcran titre="Faire plus avec Cultiso" etat="Tu gardes tout ce que tu as déjà. On ajoute seulement ce qu'il te faut." />
      {fait && (
        <Bandeau>
          <span>
            {fait.phrase} <Link href={fait.suite} className="font-semibold text-t-brand">Continuer</Link>
          </span>
        </Bandeau>
      )}
      {erreur && !passage && !transmettre && <Bandeau ton="orange">{erreur}</Bandeau>}
      <section>
        <TitreSection titre={surEntreprise ? `Pour ${entrepriseNom}` : "Pour commencer"} />
        <Liste vide="Rien à ajouter pour le moment.">
          {PASSAGES.filter((p) => ouvert(p.suite) && !(p.enProjet && surEntreprise)).map((p) => {
            const etat = etatDe(p.module);
            return (
              <Rangee
                key={p.cle}
                titre={p.titre}
                detail={p.detail}
                etat={etat === "actif" ? "Allumé" : etat === "en_attente" ? "En vérification" : undefined}
                gestes={
                  etat === "actif" ? (
                    <>
                      <Link href={p.suite} className="cul-focus text-[13.5px] font-semibold text-t-brand no-underline min-h-(--cible-min) inline-flex items-center">Ouvrir</Link>
                      <Geste onClick={() => void agir(() => reglerModule(client, entrepriseId!, p.module!, false))} disabled={enCours}>Éteindre</Geste>
                    </>
                  ) : etat === "en_attente" ? undefined : (
                    <Geste onClick={() => void choisir(p)} disabled={enCours}>{surEntreprise ? "Allumer" : "Commencer"}</Geste>
                  )
                }
              />
            );
          })}
        </Liste>
      </section>
      {surEntreprise && (
        <section>
          <TitreSection titre="Autre activité, autre caisse ?" />
          <Liste vide="">
            {[
              <Rangee key="autre" titre="Créer une deuxième entreprise" detail="Même caisse et même équipe : ajoute une activité à ton entreprise. Caisse séparée : crée une autre entreprise." gestes={<><Link href="/gestion/activites" className="cul-focus text-[13.5px] font-semibold text-t-brand no-underline min-h-(--cible-min) inline-flex items-center">Ajouter une activité</Link><Geste onClick={() => setPassage({ ...PASSAGES[1], titre: "Créer une deuxième entreprise", module: null, suite: "/accueil" })}>Caisse séparée</Geste></>} />,
              ...(donnees?.enProjet && entrepriseId ? [<Rangee key="lancer" titre={`Lancer ${entrepriseNom}`} detail="Ton projet devient une entreprise active. Rien n'est effacé." gestes={<Geste fort attente={enCours} onClick={() => void agir(() => lancerEntreprise(client, entrepriseId)).then((ok) => ok && setFait({ phrase: `${entrepriseNom} est lancée.`, suite: "/accueil" }))}>Lancer</Geste>} />] : []),
              ...(role === "proprietaire" && (donnees?.equipe.length ?? 0) > 0 ? [<Rangee key="transmettre" titre={`Transmettre ${entrepriseNom}`} detail="Quelqu'un de l'équipe en devient propriétaire. Tu restes gérant, puis tu peux partir." gestes={<Geste onClick={() => setTransmettre(true)}>Transmettre</Geste>} />] : []),
            ]}
          </Liste>
        </section>
      )}
      {entrepriseId && role && role !== "proprietaire" && (
        <section>
          <TitreSection titre="Mon poste" />
          <Liste vide="">
            {[<Rangee key="quitter" titre={`Quitter ${entrepriseNom}`} detail="Tu n'y auras plus accès. Ton espace personnel et tes attestations restent à toi." gestes={<Geste attente={enCours} onClick={() => window.confirm(`Quitter ${entrepriseNom} ?`) && void agir(() => quitterEntreprise(client, entrepriseId)).then((ok) => ok && void refreshWorkspaceData())}>Quitter</Geste>} />]}
          </Liste>
        </section>
      )}
      {passage && (
        <Formulaire
          titre={passage.titre}
          bouton={passage.enProjet ? "Préparer mon projet" : "Créer"}
          intro={passage.enProjet ? "Un nom suffit. Tu pourras tout changer." : "On vend et on achète toujours au nom d'une entreprise, même toute petite."}
          champs={[
            { nom: "nom", libelle: passage.enProjet ? "Nom du projet" : "Nom de l'entreprise", requis: true, longueur: 120 },
            { nom: "ville", libelle: "Ville ou village", longueur: 120 },
          ]}
          fermer={() => setPassage(null)}
          erreur={erreur}
          enCours={enCours}
          envoyer={async (v, id) => {
            const ok = await agir(() => ouvrirEntreprise(client, { id, nom: texte(v, "nom"), ville: texte(v, "ville"), enProjet: Boolean(passage.enProjet), module: passage.module }));
            if (ok) {
              await refreshWorkspaceData();
              setActiveWorkspaceId(id);
              setFait({ phrase: `${texte(v, "nom")} est créée.`, suite: passage.suite });
            }
            return ok;
          }}
        />
      )}
      {transmettre && entrepriseId && (
        <Formulaire
          titre={`Transmettre ${entrepriseNom}`}
          bouton="Transmettre"
          intro="La personne choisie décidera de tout, y compris de ton accès."
          champs={[{ nom: "qui", libelle: "À qui", genre: "choix", requis: true, options: donnees?.equipe.map((m, i) => ({ value: m.user_id, label: `${m.nom ?? `Membre ${i + 1}`} (${m.role.replace("_", " ")})` })) }]}
          fermer={() => setTransmettre(false)}
          erreur={erreur}
          enCours={enCours}
          envoyer={async (v) => {
            const ok = await agir(() => transmettreEntreprise(client, entrepriseId, texte(v, "qui")));
            if (ok) await refreshWorkspaceData();
            return ok;
          }}
        />
      )}
    </PageEspace>
  );
}

const GENRES = [
  { value: "financeur", label: "Une banque ou une microfinance" },
  { value: "programme", label: "Un projet, une ONG ou un bailleur" },
  { value: "expert", label: "Moi, comme expert" },
];
export const SPECIALITES = ["Agronomie", "Élevage", "Santé animale", "Pisciculture", "Transformation", "Gestion", "Irrigation", "Capteurs et drones", "Topographie"].map((s) => ({ value: s, label: s }));

/** Devenir partenaire ou expert : une candidature que Cultiso vérifie. */
export function Devenir() {
  const compte = useCompteMarche();
  const { client, userId } = compte;
  const [formulaire, setFormulaire] = useState(false);
  const { donnees, erreur, enCours, agir } = useLecture(useCallback(() => (userId ? lireCandidatures(client, userId) : Promise.resolve([])), [client, userId]));
  if (compte.pret && !userId) return <SansCompte />;
  return (
    <PageEspace>
      <EnTeteEcran titre="Devenir partenaire ou expert" etat="Cultiso vérifie chaque demande avant d'ouvrir l'espace." action={{ libelle: "Faire une demande", onClick: () => setFormulaire(true) }} />
      {erreur && !formulaire && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? (
        <Chargement />
      ) : (
        <Liste vide="Aucune demande envoyée.">
          {donnees.map((c) => (
            <Rangee key={c.id} titre={c.nom} detail={[GENRES.find((g) => g.value === c.genre)?.label, jour(c.cree_le), c.motif].filter(Boolean).join(" · ")} etat={{ envoyee: "En vérification", acceptee: "Acceptée", refusee: "Refusée" }[c.statut]} />
          ))}
        </Liste>
      )}
      {formulaire && (
        <Formulaire
          titre="Ma demande"
          bouton="Envoyer"
          champs={[
            { nom: "genre", libelle: "Je représente", genre: "un", options: GENRES, requis: true },
            { nom: "nom", libelle: "Nom", requis: true },
            { nom: "ville", libelle: "Ville" },
            { nom: "specialites", libelle: "Mes spécialités", genre: "plusieurs", options: SPECIALITES, requis: true, si: (v) => v.genre === "expert" },
            { nom: "message", libelle: "Présente-toi", genre: "long", requis: true, aide: "Dix caractères au moins. Dis ce que tu fais et où." },
          ]}
          fermer={() => setFormulaire(false)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v) => agir(() => candidater(client, { genre: texte(v, "genre"), nom: texte(v, "nom"), ville: texteOuNul(v, "ville"), specialites: listeDe(v, "specialites"), message: texte(v, "message") }))}
        />
      )}
    </PageEspace>
  );
}

const ROLES: Record<string, string> = { comptable: "Comptable", conseiller: "Conseiller", observateur: "Observateur" };

/** « Mes suivis » : le comptable de cabinet, le conseiller ou l'associé retrouve toutes les entreprises qui l'ont invité. */
export function Suivis() {
  const compte = useCompteMarche();
  const { setActiveWorkspaceId } = useAppWorkspace();
  const { donnees, erreur } = useLecture(useCallback(() => lireSuivis(compte.client), [compte.client]));
  if (compte.pret && !compte.userId) return <SansCompte />;
  return (
    <PageEspace>
      <EnTeteEcran titre="Mes suivis" etat="Les entreprises qui t'ont donné un accès." />
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees && !erreur && <Chargement />}
      {donnees?.length === 0 && <EtatVide pourquoi="Aucune entreprise ne t'a invité comme comptable, conseiller ou observateur." action={{ libelle: "Retour à mon espace", href: "/moi" }} />}
      {donnees && donnees.length > 0 && (
        <Liste vide="">
          {donnees.map((s) => (
            <Rangee
              key={s.entreprise_id}
              titre={s.nom}
              detail={[s.ville, ROLES[s.role], s.derniere_ecriture ? `dernière écriture le ${jour(s.derniere_ecriture)}` : null, s.taches_en_retard ? `${s.taches_en_retard} tâche(s) en retard` : null].filter(Boolean).join(" · ")}
              etat={s.a_confirmer ? `${s.a_confirmer} à confirmer` : undefined}
              gestes={
                <Link href={s.role === "comptable" ? "/gestion/journal" : "/accueil"} onClick={() => setActiveWorkspaceId(s.entreprise_id)} className="cul-focus text-[13.5px] font-semibold text-t-brand no-underline min-h-(--cible-min) inline-flex items-center">
                  Ouvrir
                </Link>
              }
            />
          ))}
        </Liste>
      )}
    </PageEspace>
  );
}
