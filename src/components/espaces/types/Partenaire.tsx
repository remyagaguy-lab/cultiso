"use client";

import React, { useCallback, useState } from "react";
import { Bandeau, BarrePrevuReel, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { Chargement, nombre, useLecture, type CompteMarche } from "@/components/espaces/marche/reel/outils";
import { formatFcfa } from "@/lib/demo";
import {
  creerIndicateur, creerProgramme, demanderLien, lireCode, lireDossiers, lireIndicateurs, lireLiens, lireProgrammes, lireTableau, noterEcheance, poserEcheances, releverIndicateur, repondreDossier, repondreLien, rompreLien,
  type Dossier, type Indicateur, type NatureLien, type Programme,
} from "@/domaines/reseau";
import { avancement, avantRecolte, echeancier, enCsv } from "@/domaines/reseau/regles";
import { aujourdhui, Chiffres, Formulaire, Geste, jour, Liste, nombreDe, Rangee, telecharger, texte, texteOuNul } from "./briques";
import { ETAT_DOSSIER } from "./Liens";
import { CadrePartenaire } from "./CadrePartenaire";
import { ResumeEntreprise } from "./ResumeEntreprise";

interface Props {
  compte: CompteMarche;
  orga: string;
  genre: "financeur" | "programme";
}
const natureDe = (g: Props["genre"]): NatureLien => (g === "financeur" ? "financement" : "programme");
const ORIGINES: Record<NonNullable<Indicateur["origine"]>, string> = { declare: "déclaré", constate: "constaté sur place", estime: "estimé", calcule: "calculé" };

export const AccueilPartenaire = () => <CadrePartenaire>{(p) => <Accueil {...p} />}</CadrePartenaire>;
export const DossiersPartenaire = () => <CadrePartenaire>{(p) => <Dossiers {...p} />}</CadrePartenaire>;
export const SuivisPartenaire = () => <CadrePartenaire>{(p) => <Suivis {...p} />}</CadrePartenaire>;
export const ProgrammesPartenaire = () => <CadrePartenaire>{(p) => <Programmes {...p} />}</CadrePartenaire>;
export const RapportsPartenaire = () => <CadrePartenaire>{(p) => <Rapports {...p} />}</CadrePartenaire>;

function Accueil({ compte, orga, genre }: Props) {
  const { client, entrepriseNom } = compte;
  const { donnees, erreur } = useLecture(
    useCallback(async () => {
      const [liens, dossiers, programmes] = await Promise.all([lireLiens(client, orga), genre === "financeur" ? lireDossiers(client, orga) : [], genre === "programme" ? lireProgrammes(client, orga) : []]);
      return { liens, dossiers, programmes };
    }, [client, orga, genre]),
    60000,
  );
  const d = donnees;
  const aEtudier = d?.dossiers.filter((x) => x.statut === "envoye") ?? [];
  const retards = d?.dossiers.filter((x) => x.en_retard) ?? [];
  const demandes = d?.liens.filter((l) => l.a_repondre) ?? [];
  const actifs = d?.liens.filter((l) => l.statut === "actif").length ?? 0;
  return (
    <PageEspace>
      <EnTeteEcran titre={entrepriseNom} etat={genre === "financeur" ? "Tes dossiers et les entreprises que tu suis." : "Tes programmes et leurs bénéficiaires."} />
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!d ? (
        !erreur && <Chargement />
      ) : (
        <>
          <Chiffres
            items={
              genre === "financeur"
                ? [
                    { valeur: String(aEtudier.length), quoi: "Dossiers à étudier" },
                    { valeur: formatFcfa(d.dossiers.filter((x) => x.statut === "accorde").reduce((s, x) => s + (x.montant_accorde ?? 0) - x.echeances.filter((e) => e.recue_le).reduce((t, e) => t + e.montant, 0), 0)), quoi: "Reste à rembourser", detail: "accordé moins reçu" },
                    { valeur: String(retards.length), quoi: "Prêts en retard" },
                    { valeur: String(actifs), quoi: "Entreprises suivies" },
                  ]
                : [
                    { valeur: String(d.programmes.filter((p) => p.statut === "en_cours").length), quoi: "Programmes en cours" },
                    { valeur: String(actifs), quoi: "Bénéficiaires reliés" },
                    { valeur: String(demandes.length), quoi: "Demandes à traiter" },
                  ]
            }
          />
          <section>
            <TitreSection titre="À faire" />
            <Liste vide="Rien d'urgent.">
              {[
                ...demandes.map((l) => <Rangee key={l.id} titre={l.autre} detail="Demande à être suivie." gestes={<a href="/partenaire/suivis" className="cul-focus text-[13.5px] font-semibold text-t-brand no-underline">Répondre</a>} />),
                ...retards.map((x) => <Rangee key={`r${x.id}`} titre={x.autre} detail={x.objet} etat="Échéance dépassée" />),
                ...aEtudier.map((x) => <Rangee key={x.id} titre={x.autre} droite={formatFcfa(x.montant_demande)} detail={x.objet} gestes={<a href="/partenaire/dossiers" className="cul-focus text-[13.5px] font-semibold text-t-brand no-underline">Étudier</a>} />),
              ]}
            </Liste>
          </section>
        </>
      )}
    </PageEspace>
  );
}

function Dossiers({ compte, orga }: Props) {
  const { client } = compte;
  const [reponse, setReponse] = useState<{ d: Dossier; statut: "accorde" | "refuse" | "a_completer" } | null>(null);
  const [calendrier, setCalendrier] = useState<Dossier | null>(null);
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      const [dossiers, tableau] = await Promise.all([lireDossiers(client, orga), lireTableau(client, orga, "financement")]);
      return { dossiers, tableau };
    }, [client, orga]),
  );
  const tableau = (d: Dossier) => donnees?.tableau.find((t) => t.lien_id === d.lien_id);
  return (
    <PageEspace>
      <EnTeteEcran titre="Dossiers" etat="L'entreprise envoie, tu décides. Cultiso n'avance et ne reçoit aucun argent." />
      {erreur && !reponse && !calendrier && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? (
        !erreur && <Chargement />
      ) : (
        <Liste vide="Aucun dossier reçu. Donne ton code aux entreprises pour qu'elles se relient à toi.">
          {donnees.dossiers.map((d) => {
            const t = tableau(d);
            const tot = avantRecolte(d.echeances.map((e) => ({ date: e.date, montant: e.montant })), t?.cycles?.map((c) => c.fin_prevue) ?? []);
            return (
              <Rangee
                key={d.id}
                titre={`${d.autre} : ${d.objet}`}
                droite={formatFcfa(d.montant_accorde ?? d.montant_demande)}
                etat={d.en_retard ? "En retard" : ETAT_DOSSIER[d.statut]}
                detail={
                  <>
                    {[d.ville, `reçu le ${jour(d.cree_le)}`, d.projet ? `projet joint : ${d.projet}` : "sans projet joint", d.reponse].filter(Boolean).join(" · ")}
                    {t && <ResumeEntreprise t={t} />}
                  </>
                }
                gestes={
                  d.conflit ? (
                    <span className="text-[13.5px] text-muted">Tu fais partie de cette entreprise : un collègue doit décider.</span>
                  ) : ["envoye", "a_completer"].includes(d.statut) ? (
                    <>
                      <Geste fort onClick={() => setReponse({ d, statut: "accorde" })}>Accorder</Geste>
                      <Geste onClick={() => setReponse({ d, statut: "a_completer" })}>Demander un complément</Geste>
                      <Geste onClick={() => setReponse({ d, statut: "refuse" })}>Refuser</Geste>
                    </>
                  ) : d.statut === "accorde" ? (
                    <>
                      {!d.echeances.some((e) => e.recue_le) && <Geste fort={d.echeances.length === 0} onClick={() => setCalendrier(d)}>{d.echeances.length ? "Changer les échéances" : "Poser les échéances"}</Geste>}
                      {d.echeances.length > 0 && d.echeances.every((e) => e.recue_le) && <Geste fort attente={enCours} onClick={() => void agir(() => repondreDossier(client, d.id, "solde", null))}>Solder le prêt</Geste>}
                    </>
                  ) : undefined
                }
              >
                {d.echeances.length > 0 && (
                  <ul className="m-0 p-0 list-none grid gap-1.5 border-t border-border pt-2.5">
                    {d.echeances.map((e) => (
                      <li key={e.id} className="flex flex-wrap items-center justify-between gap-2 text-[14px] text-foreground">
                        <span>
                          {jour(e.date)} · <span className="font-mono-numbers">{formatFcfa(e.montant)}</span>
                          {tot.some((x) => x.date === e.date) && !e.recue_le ? <span className="text-muted"> · avant la récolte prévue</span> : null}
                        </span>
                        {e.recue_le ? <span className="text-muted">reçue le {jour(e.recue_le)}</span> : d.statut === "accorde" && !d.conflit ? <Geste attente={enCours} onClick={() => void agir(() => noterEcheance(client, e.id))}>Noter reçue</Geste> : null}
                      </li>
                    ))}
                  </ul>
                )}
              </Rangee>
            );
          })}
        </Liste>
      )}
      {reponse && (
        <Formulaire
          titre={{ accorde: "Accorder", refuse: "Refuser", a_completer: "Demander un complément" }[reponse.statut]}
          bouton="Envoyer"
          depart={{ montant: reponse.d.montant_demande }}
          champs={[
            ...(reponse.statut === "accorde" ? [{ nom: "montant", libelle: "Montant accordé", genre: "nombre" as const, requis: true, unite: "FCFA", min: 1 }] : []),
            { nom: "reponse", libelle: reponse.statut === "accorde" ? "Tes conditions" : "Dis pourquoi", genre: "long", requis: reponse.statut !== "accorde" },
          ]}
          fermer={() => setReponse(null)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v) => agir(() => repondreDossier(client, reponse.d.id, reponse.statut, texteOuNul(v, "reponse"), nombreDe(v, "montant")))}
        />
      )}
      {calendrier && (
        <Formulaire
          titre="Poser les échéances"
          bouton="Enregistrer"
          intro={(() => {
            const fins = (tableau(calendrier)?.cycles ?? []).map((c) => c.fin_prevue).filter((f): f is string => f !== null).sort();
            return `${formatFcfa(calendrier.montant_accorde ?? 0)} à rembourser, hors intérêts. ${fins[0] ? `Première récolte prévue le ${jour(fins[0])}.` : "L'entreprise ne montre pas ses dates de récolte."}`;
          })()}
          depart={{ nombre: 1, mois: 1, total: calendrier.montant_accorde }}
          champs={[
            { nom: "total", libelle: "Total à rembourser", genre: "nombre", requis: true, unite: "FCFA", min: 1, aide: "Ajoute toi-même tes intérêts et tes frais." },
            { nom: "premiere", libelle: "Première échéance", genre: "date", requis: true },
            { nom: "nombre", libelle: "Nombre d'échéances", genre: "nombre", requis: true, min: 1, max: 120 },
            { nom: "mois", libelle: "Une tous les", genre: "nombre", requis: true, unite: "mois", min: 1, max: 24 },
          ]}
          fermer={() => setCalendrier(null)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v) => agir(() => poserEcheances(client, calendrier.id, echeancier(nombreDe(v, "total") ?? 0, texte(v, "premiere"), nombreDe(v, "nombre") ?? 1, nombreDe(v, "mois") ?? 1)))}
        />
      )}
    </PageEspace>
  );
}

function Suivis({ compte, orga, genre }: Props) {
  const { client } = compte;
  const [relier, setRelier] = useState(false);
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      const [liens, code, tableau, programmes] = await Promise.all([lireLiens(client, orga), lireCode(client, orga), lireTableau(client, orga, natureDe(genre)), genre === "programme" ? lireProgrammes(client, orga) : []]);
      return { liens, code, tableau, programmes };
    }, [client, orga, genre]),
  );
  return (
    <PageEspace>
      <EnTeteEcran titre={genre === "financeur" ? "Portefeuille" : "Bénéficiaires"} etat="Tu ne vois que ce que chaque entreprise a choisi de montrer. Elle sait quand tu regardes." action={{ libelle: "Relier une entreprise", onClick: () => setRelier(true) }} />
      {erreur && !relier && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? (
        !erreur && <Chargement />
      ) : (
        <>
          <Liste vide="Aucune entreprise reliée.">
            {donnees.liens.map((l) => {
              const t = donnees.tableau.find((x) => x.lien_id === l.id);
              return <Rangee key={l.id} titre={l.autre} detail={<>{[l.ville, l.programme].filter(Boolean).join(" · ")}{t && <ResumeEntreprise t={t} />}</>} etat={l.statut === "demande" ? (l.a_repondre ? "À répondre" : "En attente") : undefined} gestes={l.a_repondre ? <><Geste fort attente={enCours} onClick={() => void agir(() => repondreLien(client, l.id, true, null))}>Accepter</Geste><Geste onClick={() => void agir(() => repondreLien(client, l.id, false, null))}>Refuser</Geste></> : <Geste onClick={() => window.confirm(`Arrêter le suivi de ${l.autre} ?`) && void agir(() => rompreLien(client, l.id))}>{l.statut === "demande" ? "Annuler" : "Arrêter le suivi"}</Geste>} />;
            })}
          </Liste>
          <p className="m-0 text-[13.5px] text-muted">Ton code : <strong className="font-mono-numbers text-foreground">{donnees.code}</strong>. Une entreprise peut aussi l&apos;utiliser pour venir à toi.</p>
        </>
      )}
      {relier && donnees && (
        <Formulaire
          titre="Relier une entreprise"
          bouton="Envoyer la demande"
          intro="L'entreprise accepte et choisit ce qu'elle montre."
          champs={[{ nom: "code", libelle: "Son code Cultiso", requis: true, longueur: 20 }, ...(genre === "programme" ? [{ nom: "programme", libelle: "Programme", genre: "choix" as const, requis: true, options: donnees.programmes.filter((p) => p.statut !== "termine").map((p) => ({ value: p.id, label: p.nom })) }] : [])]}
          fermer={() => setRelier(false)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v) => agir(() => demanderLien(client, orga, texte(v, "code"), natureDe(genre), texteOuNul(v, "programme"), []))}
        />
      )}
    </PageEspace>
  );
}

const CALCULS = [
  { value: "saisie", label: "Relevé par mon équipe" },
  { value: "beneficiaires", label: "Nombre de bénéficiaires reliés" },
  { value: "recolte_kg", label: "Kilos récoltés, calculés" },
  { value: "ventes_fcfa", label: "Ventes en FCFA, calculées" },
  { value: "cycles_en_cours", label: "Cultures et élevages en cours, calculés" },
];
const UNITES: Record<string, string> = { recolte_kg: "kg", ventes_fcfa: "FCFA" };

/** Un indicateur dit toujours d'où vient son chiffre et combien de bénéficiaires le nourrissent. */
function LigneIndicateur({ i, relever }: { i: Indicateur; relever: (i: Indicateur) => void }) {
  const pct = avancement(i.valeur, i.cible);
  return (
    <li className="grid gap-1.5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-[14px] font-semibold text-foreground">{i.libelle}</span>
        <span className="font-mono-numbers text-[14px] text-foreground">
          {i.valeur === null ? "pas encore relevé" : `${nombre(i.valeur)} ${i.unite ?? UNITES[i.calcul] ?? ""}`}
          {i.cible ? <span className="text-muted"> sur {nombre(i.cible)}</span> : null}
        </span>
      </div>
      {pct !== null && <BarrePrevuReel pct={pct} teinte="vert" libelle={`${i.libelle} : ${pct} % de la cible`} />}
      <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-muted">
        <span>{i.calcul === "saisie" ? (i.origine ? `${ORIGINES[i.origine]} le ${jour(i.au)}` : "à relever") : i.calcul === "beneficiaires" ? "compté dans Cultiso" : `calculé sur ${i.partagent} bénéficiaire(s) sur ${i.beneficiaires} qui montrent ce chiffre`}</span>
        {i.calcul === "saisie" && <Geste onClick={() => relever(i)}>Relever</Geste>}
      </div>
    </li>
  );
}

function Programmes({ compte, orga, genre }: Props) {
  const { client } = compte;
  const [creer, setCreer] = useState(false);
  const [indicateur, setIndicateur] = useState<Programme | null>(null);
  const [relever, setRelever] = useState<Indicateur | null>(null);
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(async () => {
      const programmes = await lireProgrammes(client, orga);
      const indicateurs = await Promise.all(programmes.map((p) => lireIndicateurs(client, p.id)));
      return programmes.map((p, k) => ({ ...p, indicateurs: indicateurs[k] }));
    }, [client, orga]),
  );
  if (genre === "financeur") return <PageEspace><EnTeteEcran titre="Programmes" etat="Cette page sert aux projets, ONG et bailleurs." /></PageEspace>;
  return (
    <PageEspace>
      <EnTeteEcran titre="Programmes" etat="Chaque chiffre dit d'où il vient." action={{ libelle: "Créer un programme", onClick: () => setCreer(true) }} />
      {erreur && !creer && !indicateur && !relever && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees ? (
        !erreur && <Chargement />
      ) : (
        <Liste vide="Aucun programme.">
          {donnees.map((p) => (
            <Rangee key={p.id} titre={p.nom} detail={[p.objectif, p.debut || p.fin ? `du ${jour(p.debut)} au ${jour(p.fin)}` : null].filter(Boolean).join(" · ")} etat={{ en_preparation: "En préparation", en_cours: "En cours", termine: "Terminé" }[p.statut]} gestes={<Geste onClick={() => setIndicateur(p)}>Ajouter un indicateur</Geste>}>
              {p.indicateurs.length > 0 && <ul className="m-0 p-0 list-none grid gap-3.5 border-t border-border pt-3">{p.indicateurs.map((i) => <LigneIndicateur key={i.id} i={i} relever={setRelever} />)}</ul>}
            </Rangee>
          ))}
        </Liste>
      )}
      {creer && <Formulaire titre="Nouveau programme" bouton="Créer" champs={[{ nom: "nom", libelle: "Nom", requis: true }, { nom: "objectif", libelle: "Objectif", genre: "long" }, { nom: "debut", libelle: "Début", genre: "date" }, { nom: "fin", libelle: "Fin", genre: "date" }]} fermer={() => setCreer(false)} erreur={erreur} enCours={enCours} envoyer={(v, id) => agir(() => creerProgramme(client, orga, { id, nom: texte(v, "nom"), objectif: texteOuNul(v, "objectif"), debut: texteOuNul(v, "debut"), fin: texteOuNul(v, "fin") }))} />}
      {indicateur && <Formulaire titre="Nouvel indicateur" bouton="Ajouter" depart={{ calcul: "saisie" }} champs={[{ nom: "libelle", libelle: "Ce qu'on mesure", requis: true }, { nom: "calcul", libelle: "D'où vient le chiffre", genre: "choix", requis: true, options: CALCULS }, { nom: "unite", libelle: "Unité", longueur: 40, si: (v) => v.calcul === "saisie" }, { nom: "cible", libelle: "Cible", genre: "nombre" }]} fermer={() => setIndicateur(null)} erreur={erreur} enCours={enCours} envoyer={(v, id) => agir(() => creerIndicateur(client, { id, programme_id: indicateur.id, libelle: texte(v, "libelle"), unite: texteOuNul(v, "unite"), cible: nombreDe(v, "cible"), calcul: texte(v, "calcul") }))} />}
      {relever && <Formulaire titre={`Relever : ${relever.libelle}`} bouton="Noter" depart={{ releve_le: aujourdhui() }} champs={[{ nom: "valeur", libelle: "Valeur", genre: "nombre", requis: true, unite: relever.unite ?? undefined }, { nom: "releve_le", libelle: "Date", genre: "date", requis: true }, { nom: "origine", libelle: "Comment le sait-on", genre: "un", requis: true, options: [{ value: "constate", label: "Constaté sur place" }, { value: "declare", label: "Déclaré par les bénéficiaires" }, { value: "estime", label: "Estimé" }] }, { nom: "note", libelle: "Note", longueur: 500 }]} fermer={() => setRelever(null)} erreur={erreur} enCours={enCours} envoyer={(v) => agir(() => releverIndicateur(client, { indicateur_id: relever.id, valeur: nombreDe(v, "valeur") ?? 0, origine: texte(v, "origine"), note: texteOuNul(v, "note"), releve_le: texte(v, "releve_le") }))} />}
    </PageEspace>
  );
}

function Rapports({ compte, orga, genre }: Props) {
  const { client, entrepriseNom } = compte;
  const { donnees, erreur } = useLecture(
    useCallback(async () => {
      if (genre === "financeur") {
        const dossiers = await lireDossiers(client, orga);
        return [
          ["Entreprise", "Ville", "Objet", "Demandé (FCFA)", "Accordé (FCFA)", "Remboursé (FCFA)", "État", "En retard", "Reçu le"],
          ...dossiers.map((d) => [d.autre, d.ville, d.objet, d.montant_demande, d.montant_accorde, d.echeances.filter((e) => e.recue_le).reduce((s, e) => s + e.montant, 0), ETAT_DOSSIER[d.statut], d.en_retard ? "oui" : "non", d.cree_le.slice(0, 10)]),
        ];
      }
      const programmes = await lireProgrammes(client, orga);
      const indicateurs = await Promise.all(programmes.map((p) => lireIndicateurs(client, p.id)));
      return [
        ["Programme", "Indicateur", "Valeur", "Unité", "Cible", "Origine", "Au", "Bénéficiaires comptés", "Bénéficiaires en tout"],
        ...programmes.flatMap((p, k) => indicateurs[k].map((i) => [p.nom, i.libelle, i.valeur, i.unite ?? UNITES[i.calcul] ?? "", i.cible, i.origine ? ORIGINES[i.origine] : "pas encore relevé", i.au, i.partagent, i.beneficiaires])),
      ];
    }, [client, orga, genre]),
  );
  return (
    <PageEspace large>
      <EnTeteEcran titre="Rapport du jour" etat={`${entrepriseNom}, ${jour(aujourdhui())}. Seulement ce que les entreprises ont choisi de montrer.`} action={donnees && donnees.length > 1 ? { libelle: "Télécharger pour Excel", onClick: () => telecharger(`rapport-${aujourdhui()}.csv`, enCsv(donnees), "text/csv;charset=utf-8") } : undefined} />
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!donnees && !erreur && <Chargement />}
      {donnees && donnees.length <= 1 && <p className="m-0 text-[14px] text-muted">Rien à rapporter pour le moment.</p>}
      {donnees && donnees.length > 1 && (
        <div className="dash-carte overflow-x-auto">
          <table className="w-full border-collapse text-[13.5px] leading-5">
            <thead>
              <tr>{donnees[0].map((c) => <th key={String(c)} scope="col" className="px-3 py-2.5 text-left font-semibold text-muted border-b border-border whitespace-nowrap">{c}</th>)}</tr>
            </thead>
            <tbody>
              {donnees.slice(1).map((l, k) => (
                <tr key={k} className="border-b border-border last:border-0">
                  {l.map((c, j) => <td key={j} className={`px-3 py-2.5 text-foreground ${typeof c === "number" ? "font-mono-numbers text-right whitespace-nowrap" : ""}`}>{typeof c === "number" ? nombre(c) : (c ?? "")}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </PageEspace>
  );
}
