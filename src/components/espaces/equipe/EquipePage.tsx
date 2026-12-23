"use client";

import React, { useState } from "react";
import { Button, Modal } from "antd";
import { ClockCircleIcon } from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { activitesActuelles, entrepriseActive, membre as trouverMembre, type Attribution, type EquipeEtat, type Membre, type PosteId } from "@/lib/demo";
import {
  LIBELLE_POSTE,
  PLACES_INCLUSES,
  POSTES_ACTIVABLES,
  accepter,
  ajouterPlace,
  annulerInvitation,
  desactiver,
  enPause,
  equipeDeBase,
  equipeTerrain,
  etatKloto,
  externes,
  libellePoste,
  mettreEnPause,
  mettreEquipeEnPause,
  occupeUnePlace,
  peutVoirContact,
  peutVoirHeures,
  peutInviterPoste,
  peutVoirMembre,
  placesApresReactivation,
  placesTotal,
  placesUtilisees,
  reactiver,
  reglerGerantInvite,
  type EtatKloto,
} from "@/lib/demo/equipe";
import { heuresParMembre, retardsParMembre } from "@/lib/demo/metriques";
import { definirEquipe, type EtatLocal } from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import { FeuPastille, OrigineBadge } from "@/components/espaces/Pastilles";
import { Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { ActiverPoste, COMPTES_CONNUS } from "./ActiverPoste";

function nomsActivites(a: Attribution): string {
  if (a.activites === "toutes") return "Toutes les activités";
  return a.activites.map((id) => activitesActuelles().find((x) => x.id === id)?.nom).filter(Boolean).join(", ") || "Aucune activité";
}

const STATUT_TRAVAIL: Record<string, string> = { famille: "Famille", salarie: "Salarié", saisonnier: "Saisonnier", externe: "Prestataire externe" };

function Statut({ a }: { a: Attribution }) {
  if (a.statut === "actif") return <FeuPastille feu="vert" libelle="Actif" />;
  if (a.statut === "en_attente") return <FeuPastille feu="orange" libelle="En attente d'acceptation" />;
  return (
    <span className="cul-pastille">
      <ClockCircleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      {a.statut === "en_pause" ? "En pause" : "Brouillon"}
    </span>
  );
}

function Bouton({ children, onClick, primaire = false, danger = false }: { children: React.ReactNode; onClick: () => void; primaire?: boolean; danger?: boolean }) {
  return (
    <Button type={primaire ? "primary" : "default"} danger={danger} onClick={onClick} className="min-h-(--cible-tactile)">
      {children}
    </Button>
  );
}

/** Équipe et temps : postes et titulaires, places de pilotage, équipe de terrain, externes, pause saisonnière. Tout est local à l'appareil : les invitations ne partent pas. */
export function EquipePage({ membre }: { membre: Membre }) {
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const [ouvert, setOuvert] = useState<{ poste: PosteId; activiteId?: string } | null>(null);
  const [reactivation, setReactivation] = useState(false);
  const [aReactiver, setAReactiver] = useState<string[]>([]);

  const equipe: EquipeEtat = etatLocal.equipe ?? equipeDeBase();
  const change = (e: EquipeEtat) => {
    modifier((s: EtatLocal) => definirEquipe(s, e));
  };

  const estProprio = membre.role === "proprietaire";
  const estGerant = membre.role === "gerant";
  const peutGerer = estProprio || estGerant;
  const peutInviter = (poste: PosteId): boolean => peutInviterPoste(membre, poste, equipe);
  const pilotage = estProprio || estGerant;

  const utilisees = placesUtilisees(equipe);
  const total = placesTotal(equipe);
  const terrain = equipeTerrain(equipe);
  const ext = externes(equipe);
  const pauses = enPause(equipe);
  const activites = activitesActuelles();
  const heures = heuresParMembre();
  const retards = retardsParMembre();

  const confirmer = (titre: string, contenu: string, ok: string, action: () => void) => {
    Modal.confirm({ title: titre, content: contenu, okText: ok, cancelText: "Annuler", onOk: action, centered: true });
  };

  // Ce que la personne connectée a le droit de voir des autres (PLACES-ET-ABONNEMENT.md §5).
  const personnes = equipe.attributions.filter((a) => a.statut === "actif" && a.membreId && peutVoirMembre(membre, a.membreId, a.activites));

  const carteAttribution = (a: Attribution) => (
    <li key={a.id} className="py-3 first:pt-0 space-y-2 border-t border-border first:border-t-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="text-[16px] leading-6 font-bold text-foreground">{a.nom}</span>
        <Statut a={a} />
        {occupeUnePlace(a) && a.statut === "actif" && <span className="text-[12px] leading-4 text-muted">1 place de pilotage</span>}
      </div>
      <p className="m-0 text-[14px] leading-5 text-muted">
        {nomsActivites(a)} · {STATUT_TRAVAIL[a.statutTravail]}
      </p>
      {peutVoirContact(membre) && a.contact && <p className="m-0 text-[13px] leading-5 text-muted">Contact : {a.contact}</p>}
      {a.statut === "en_attente" && (
        <p className="m-0 text-[13px] leading-5 text-muted">L&apos;invitation reste valable tant que tu ne l&apos;annules pas. En attendant, ce poste est tenu par toi.</p>
      )}
      {a.statut === "en_pause" && <p className="m-0 text-[13px] leading-5 text-muted">Le compte reste, l&apos;accès est coupé, la place est libre. Le poste est tenu par toi.</p>}
      {peutInviter(a.poste) && a.poste !== "dirigeant" && (
        <div className="flex flex-wrap gap-2">
          {a.statut === "actif" && (
            <>
              <Bouton onClick={() => confirmer("Mettre en pause ?", `${a.nom} garde son compte mais perd l'accès. Sa place est libérée. Le poste revient à toi.`, "Mettre en pause", () => change(mettreEnPause(equipe, a.id)))}>Mettre en pause</Bouton>
              <Bouton danger onClick={() => confirmer("Rendre le poste à l'exploitant ?", `${a.nom} perd l'accès à ce poste. Ses saisies passées restent à son nom.`, "Désactiver le poste", () => change(desactiver(equipe, a.id)))}>
                Désactiver
              </Bouton>
            </>
          )}
          {a.statut === "en_attente" && (
            <>
              <Bouton primaire onClick={() => change(accepter(equipe, a.id))}>Démo : simuler l&apos;acceptation</Bouton>
              <Bouton onClick={() => Modal.info({ title: "Lien renvoyé", content: `Un nouveau lien d'invitation part vers ${a.nom}. Dans la démo, rien n'est envoyé.`, centered: true })}>Renvoyer le lien</Bouton>
              <Bouton danger onClick={() => change(annulerInvitation(equipe, a.id))}>Annuler l&apos;invitation</Bouton>
            </>
          )}
          {a.statut === "en_pause" && <Bouton onClick={() => { setAReactiver([a.id]); setReactivation(true); }}>Réactiver</Bouton>}
          {a.statut === "brouillon" && <Bouton danger onClick={() => change(annulerInvitation(equipe, a.id))}>Supprimer le brouillon</Bouton>}
        </div>
      )}
    </li>
  );

  /* ---------- Vue réduite : opérateur ou responsable ---------- */
  if (!pilotage && membre.role !== "comptable") {
    const miennes = Object.entries(heures).filter(([id]) => peutVoirHeures(membre, id, (entrepriseActive().temps.pointages.filter((p) => p.membre_id === id).map((p) => p.activite_id))));
    return (
      <PageEspace large>
        <EnTeteEcran titre="Équipe et temps" etat={membre.role === "ouvrier" ? "Tes heures et les personnes avec qui tu travailles." : "Les heures et les retards de ton équipe."} />
        <section aria-labelledby="titre-mon-equipe" className="space-y-3">
          <TitreSection titre={membre.role === "ouvrier" ? "Avec qui tu travailles" : "Ton équipe"} id="titre-mon-equipe" />
          <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3">
            {personnes.map((a) => (
              <Carte as="li" key={a.id} className="space-y-1">
                <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{a.nom}</h3>
                <p className="m-0 text-[14px] leading-5 text-muted">{libellePoste(a.poste, activites.find((x) => a.activites !== "toutes" && x.id === a.activites[0])?.type_activite)}</p>
                <p className="m-0 text-[14px] leading-5 text-foreground">{nomsActivites(a)}</p>
              </Carte>
            ))}
          </ul>
        </section>
        <section aria-labelledby="titre-heures" className="space-y-3">
          <TitreSection titre={membre.role === "ouvrier" ? "Tes heures" : "Heures de ton équipe"} id="titre-heures" />
          <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3">
            {miennes.map(([id, h]) => (
              <Carte as="li" key={id} className="space-y-1">
                <p className="m-0 text-[16px] leading-6 font-bold text-foreground">{id === membre.id ? "Toi" : (trouverMembre(id)?.nom ?? id)}</p>
                <p className="m-0 text-[14px] leading-5 text-foreground flex flex-wrap items-center gap-2">
                  <span className="font-mono-numbers font-semibold">{h} heures</span> sur 7 jours <OrigineBadge origine="saisie" simple auteur={id === membre.id ? undefined : trouverMembre(id)?.nom.split(" ")[0]} />
                </p>
              </Carte>
            ))}
          </ul>
          <p className="m-0 text-[13px] leading-5 text-muted">Le salaire et le téléphone des autres ne sont pas visibles ici.</p>
        </section>
      </PageEspace>
    );
  }

  const totalHeures = Object.entries(heures).filter(([id]) => peutVoirHeures(membre, id, entrepriseActive().temps.pointages.filter((p) => p.membre_id === id).map((p) => p.activite_id))).filter(([id]) => personnes.some((a) => a.membreId === id)).reduce((s, [, h]) => s + h, 0);
  const comptesPour = (poste: PosteId) =>
    COMPTES_CONNUS().filter((c) => !equipe.attributions.some((a) => a.membreId === c.id && a.poste === poste && (a.statut === "actif" || a.statut === "en_attente")) && !(poste === "administration" && c.id === "m-akouvi"));
  const postesALister = POSTES_ACTIVABLES.filter((p) => p !== "responsable_activite");

  return (
    <PageEspace large>
      <EnTeteEcran
        titre="Équipe et temps"
        etat={`${totalHeures} heures pointées sur les 7 derniers jours. ${pilotage ? `Places de pilotage : ${utilisees} sur ${total}.` : ""}`}
      />

      {pilotage && (
        <Carte aria-labelledby="titre-places" className="space-y-3">
          <h2 id="titre-places" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">
            Places de pilotage : {utilisees} sur {total}
          </h2>
          <div role="progressbar" aria-label="Places de pilotage utilisées" aria-valuemin={0} aria-valuemax={total} aria-valuenow={utilisees} aria-valuetext={`${utilisees} sur ${total} utilisées`} className="cul-barre cul-teinte-vert">
            <span style={{ width: `${Math.min(100, (utilisees / total) * 100)}%` }} />
          </div>
          <p className="m-0 text-[15px] leading-6 text-foreground">
            Qui touche à l&apos;argent ou pilote une activité occupe une place. Qui exécute ne coûte rien.
          </p>
          <ul className="m-0 p-0 list-none text-[14px] leading-6 text-muted">
            <li>
              {total - placesUtilisees(equipe) > 0 ? `${total - utilisees} place${total - utilisees > 1 ? "s" : ""} libre${total - utilisees > 1 ? "s" : ""}` : "Toutes tes places sont utilisées"} ({PLACES_INCLUSES} incluses
              {equipe.placesEnPlus > 0 ? `, ${equipe.placesEnPlus} en plus` : ""}).
            </li>
            <li>
              Équipe de terrain : {terrain.length} personne{terrain.length > 1 ? "s" : ""}, sans limite.
            </li>
            <li>Externes : gratuits pour toi.</li>
          </ul>
          <p className="m-0 text-[13px] leading-5 text-muted">Le prix d&apos;une place en plus n&apos;existe pas encore : rien n&apos;est facturé.</p>
        </Carte>
      )}

      {pilotage && (
        <section aria-labelledby="titre-postes" className="space-y-3">
          <TitreSection titre="Les postes de ton entreprise" id="titre-postes" />
          <p className="m-0 text-[14px] leading-5 text-muted">Tant qu&apos;un poste n&apos;est pas activé, c&apos;est toi qui le tiens. Activer un poste, c&apos;est inviter la personne qui le tiendra.</p>
          <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 xl:grid-cols-2">
            <Carte as="li" className="space-y-1">
              <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{LIBELLE_POSTE.dirigeant}</h3>
              {equipe.attributions.filter((a) => a.poste === "dirigeant").map((a) => (
                <p key={a.id} className="m-0 text-[14px] leading-5 text-foreground">
                  {a.nom} <span className="text-muted">· poste non activable (un associé devient un second propriétaire)</span>
                </p>
              ))}
            </Carte>

            {activites.map((act) => {
              const titulaires = equipe.attributions.filter((a) => a.poste === "responsable_activite" && (a.activites === "toutes" || a.activites.includes(act.id)));
              return (
                <Carte as="li" key={`resp-${act.id}`} className="space-y-2">
                  <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">
                    {libellePoste("responsable_activite", act.type_activite)} <span className="font-normal text-muted">· {act.nom}</span>
                  </h3>
                  {titulaires.length === 0 ? (
                    <>
                      <p className="m-0 text-[14px] leading-5 text-muted">Tenu par toi.</p>
                      {peutInviter("responsable_activite") && <Bouton primaire onClick={() => setOuvert({ poste: "responsable_activite", activiteId: act.id })}>Activer ce poste</Bouton>}
                    </>
                  ) : (
                    <ul className="m-0 p-0 list-none">{titulaires.map(carteAttribution)}</ul>
                  )}
                </Carte>
              );
            })}

            {postesALister.map((p) => {
              const titulaires = equipe.attributions.filter((a) => a.poste === p);
              const unique = p === "gerant";
              return (
                <Carte as="li" key={p} className="space-y-2">
                  <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{LIBELLE_POSTE[p]}</h3>
                  {titulaires.length === 0 ? <p className="m-0 text-[14px] leading-5 text-muted">Tenu par toi.</p> : <ul className="m-0 p-0 list-none">{titulaires.map(carteAttribution)}</ul>}
                  {peutInviter(p) && !(unique && titulaires.length > 0) && <Bouton primaire={titulaires.length === 0} onClick={() => setOuvert({ poste: p })}>{titulaires.length === 0 ? "Activer ce poste" : "Ajouter une personne"}</Bouton>}
                </Carte>
              );
            })}
          </ul>
        </section>
      )}

      {estProprio && (
        <Carte aria-labelledby="titre-saison" className="space-y-3">
          <h2 id="titre-saison" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">
            Saison
          </h2>
          <p className="m-0 text-[15px] leading-6 text-foreground">À la fin d&apos;une campagne, mets l&apos;équipe en pause : les comptes restent, les accès sont coupés, les places sont libérées.</p>
          <div className="flex flex-wrap gap-2">
            <Bouton
              onClick={() =>
                confirmer("Mettre l'équipe en pause ?", "Tous les titulaires de postes (hors prestataires externes) perdent l'accès. Leurs comptes et leurs saisies restent. Les postes reviennent à toi.", "Mettre l'équipe en pause", () => change(mettreEquipeEnPause(equipe)))
              }
            >
              Mettre l&apos;équipe en pause
            </Bouton>
            {pauses.length > 0 && (
              <Bouton primaire onClick={() => { setAReactiver(pauses.map((p) => p.id)); setReactivation(true); }}>
                Réactiver l&apos;équipe de la campagne précédente ?
              </Bouton>
            )}
          </div>
        </Carte>
      )}

      {estProprio && (
        <Carte aria-labelledby="titre-reglage" className="space-y-3">
          <h2 id="titre-reglage" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">
            Qui peut inviter
          </h2>
          <p className="m-0 text-[15px] leading-6 text-foreground">
            Toi seul actives les postes de direction et d&apos;appui. Le gérant peut inviter des opérateurs (gratuits) si tu l&apos;autorises.
          </p>
          <label className="flex items-center gap-3 min-h-(--cible-tactile) text-[15px] leading-6 text-foreground cursor-pointer">
            <input
              type="checkbox"
              className="w-5 h-5 cul-focus"
              checked={equipe.gerantInviteOperateurs !== false}
              onChange={(ev) => change(reglerGerantInvite(equipe, ev.target.checked))}
            />
            Le gérant peut inviter des opérateurs
          </label>
        </Carte>
      )}

      {pilotage && (
        <div className="grid gap-4 grid-cols-1 @4xl:grid-cols-2">
          <section aria-labelledby="titre-terrain" className="space-y-3">
            <TitreSection titre={`Équipe de terrain : ${terrain.length}, sans limite`} id="titre-terrain" />
            <ul className="m-0 p-0 list-none space-y-3">
              {terrain.map((a) => (
                <Carte as="li" key={a.id} className="space-y-2">
                  <ul className="m-0 p-0 list-none">{carteAttribution(a)}</ul>
                </Carte>
              ))}
              {terrain.length === 0 && <p className="m-0 text-[14px] leading-5 text-muted">Personne pour l&apos;instant. Les opérateurs ne coûtent rien.</p>}
            </ul>
          </section>
          <section aria-labelledby="titre-externes" className="space-y-3">
            <TitreSection titre="Externes" id="titre-externes" />
            <p className="m-0 text-[14px] leading-5 text-muted">Ils ne font pas partie de ton équipe et ne prennent aucune place.</p>
            <ul className="m-0 p-0 list-none space-y-3">
              {ext.map((a) => (
                <Carte as="li" key={a.id} className="space-y-2">
                  <ul className="m-0 p-0 list-none">{carteAttribution(a)}</ul>
                </Carte>
              ))}
              {entrepriseActive().membres
                .filter((m) => m.role === "conseiller")
                .map((m) => (
                  <Carte as="li" key={m.id} className="space-y-1">
                    <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{m.nom}</h3>
                    <p className="m-0 text-[14px] leading-5 text-muted">Conseiller extérieur · accès limité aux dossiers qu&apos;on lui confie</p>
                  </Carte>
                ))}
            </ul>
          </section>
        </div>
      )}

      <section aria-labelledby="titre-heures" className="space-y-3">
        <TitreSection titre="Heures et retards de la semaine" id="titre-heures" />
        <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
          {personnes.map((a) => {
            const id = a.membreId as string;
            const h = heures[id] ?? 0;
            const activitesCible = entrepriseActive().temps.pointages.filter((p) => p.membre_id === id).map((p) => p.activite_id);
            const montre = peutVoirHeures(membre, id, activitesCible);
            const prenom = a.nom.split(" ")[0];
            return (
              <Carte as="li" key={a.id} className="space-y-1.5">
                <h3 className="m-0 text-[16px] leading-6 font-bold text-foreground">{a.nom}</h3>
                <p className="m-0 text-[14px] leading-5 text-muted">{libellePoste(a.poste, activites.find((x) => a.activites !== "toutes" && x.id === a.activites[0])?.type_activite)}</p>
                {montre && h > 0 && (
                  <p className="m-0 text-[14px] leading-5 text-foreground flex flex-wrap items-center gap-2">
                    <span className="font-mono-numbers font-semibold">{h} heures</span> cette semaine <OrigineBadge origine="saisie" simple auteur={id === membre.id ? undefined : prenom} />
                  </p>
                )}
                {retards[id] ? <p className="m-0 text-[14px] leading-5 text-foreground">{retards[id]} tâche{retards[id] > 1 ? "s" : ""} en retard</p> : null}
              </Carte>
            );
          })}
        </ul>
      </section>

      {estProprio && (
        <Carte aria-labelledby="titre-raccourcis" className="space-y-3 border-dashed">
          <h2 id="titre-raccourcis" className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">
            Démo : raccourcis
          </h2>
          <p className="m-0 text-[14px] leading-5 text-muted">
            Réservé à la démo. Comme à la création d&apos;une entreprise, tu démarres seul : active les postes un par un ci-dessus, ou choisis un état de Kloto d&apos;un geste.
          </p>
          <div className="flex flex-wrap gap-2">
            {(
              [
                ["seule", "Akouvi seule"],
                ["gerant", "Avec Koffi gérant"],
                ["elevage", "Avec Yao responsable de l'élevage"],
                ["complet", "Équipe complète de la démo"],
              ] as [EtatKloto, string][]
            ).map(([k, l]) => (
              <Bouton key={k} onClick={() => change(etatKloto(k))}>
                {l}
              </Bouton>
            ))}
          </div>
        </Carte>
      )}

      <p className="m-0 text-[13px] leading-5 text-muted">
        Démo : les invitations et les changements de poste restent sur cet appareil ({peutGerer ? "ils ne partent nulle part" : "lecture seule"}). Les accès réels viendront avec les invitations en base.
      </p>

      {ouvert && (
        <ActiverPoste
          poste={ouvert.poste}
          activiteImposee={ouvert.activiteId}
          activites={activites}
          equipe={equipe}
          comptes={comptesPour(ouvert.poste)}
          onFermer={() => setOuvert(null)}
          onChanger={change}
        />
      )}

      <Modal
        open={reactivation}
        title="Réactiver l'équipe de la campagne précédente ?"
        onCancel={() => setReactivation(false)}
        footer={null}
        destroyOnHidden
        centered
      >
        <div className="space-y-3">
          <ul className="m-0 p-0 list-none">
            {pauses.filter((p) => aReactiver.includes(p.id)).map((p) => (
              <li key={p.id} className="text-[15px] leading-6 text-foreground">
                {p.nom} · {LIBELLE_POSTE[p.poste]}
              </li>
            ))}
          </ul>
          <p className="m-0 text-[15px] leading-6 text-foreground">
            Les invitations repartent. Places de pilotage après la réactivation : {placesApresReactivation(equipe, aReactiver)} sur {total}.
            {placesApresReactivation(equipe, aReactiver) > total ? " Au-delà de tes places, il faudra en ajouter une (prix non fixé) : rien n'est facturé aujourd'hui." : ""}
          </p>
          <div className="flex flex-wrap justify-end gap-2">
            <Bouton onClick={() => setReactivation(false)}>Annuler</Bouton>
            <Bouton
              primaire
              onClick={() => {
                let e = equipe;
                // À la limite, l'entrepreneur choisit d'ajouter les places qui manquent (aucun prix n'existe encore).
                const manque = placesApresReactivation(equipe, aReactiver) - placesTotal(equipe);
                for (let i = 0; i < manque; i++) e = ajouterPlace(e);
                change(reactiver(e, aReactiver, new Date().toISOString()));
                setReactivation(false);
              }}
            >
              {placesApresReactivation(equipe, aReactiver) > total ? "Ajouter les places et renvoyer les invitations" : "Confirmer et renvoyer les invitations"}
            </Bouton>
          </div>
        </div>
      </Modal>

    </PageEspace>
  );
}
