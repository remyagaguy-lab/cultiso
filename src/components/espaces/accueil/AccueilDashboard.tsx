"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { LightbulbBoltIcon, StarsIcon } from "@solar-icons/react/linear";
import { useEtatLocal } from "@/lib/local/hooks";
import { cyclesEnCours, nbAFaireAujourdhui, retardJours, type Membre, type PosteId } from "@/lib/demo";
import { aDeciderPour } from "@/lib/demo/alertes";
import { LIBELLE_POSTE, libellePoste, raisonSansAcces } from "@/lib/demo/equipe";
import { argentPourFinir, phraseEtat, santeActivite, santesPour, type CarteSante } from "@/lib/demo/metriques";
import { composerVue, type CarteDemandee, type Composition, type TuileId } from "@/lib/demo/vues";
import { friseCycles, cyclesVisibles } from "@/lib/demo/accueil";
import { activitesActuelles, activitesVisibles, cyclesActuels, entrepriseActive } from "@/lib/demo";
import { useAppWorkspaceOptionnel } from "@/components/app/AppWorkspaceContext";
import { CarteAstuce } from "@/components/espaces/dashboard/Cartes";
import {
  BlocArgent,
  BlocAvancement,
  BlocCredit,
  BlocDepenseCalendrier,
  BlocEncaisser,
  BlocProchaine,
  BlocProduits,
  BlocSaisieEquipe,
  BlocSansJustificatif,
  BlocStocks,
} from "./Blocs";
import { Entete } from "./Entete";
import { Frise } from "./Graphiques";
import { BentoMacro, HeroSante } from "./Hero";
import { ListeJour, ListeOperations } from "./Listes";
import { Origine } from "./Origine";
import { Panneau } from "./Panneau";
import { PremiersPas, demarrage } from "./PremiersPas";
import { CarteSanteActivite, ListeADecider } from "./Sante";
import { MembreCourant } from "./SaisieMesure";
import { AccueilSqueleton } from "./Squelette";
import "@/components/espaces/dashboard/dashboard.css";
import "./accueil-v2.css";

const abonnerRien = () => () => {};

/* ---------- Phrase d'état, écrite par le système ---------- */

function phrasePour(membre: Membre, comp: Composition, cartes: CarteSante[]): string {
  switch (comp.vue) {
    case "exploitant":
    case "proprietaire":
      return phraseEtat(cartes);
    case "gerant": {
      const retards = activitesVisibles(membre).reduce((s, a) => s + (cyclesEnCours().find((c) => c.activite_id === a.id)?.taches ?? []).filter((t) => retardJours(t) > 0).length, 0);
      const n = nbAFaireAujourdhui(membre);
      return `${n} chose${n > 1 ? "s" : ""} à faire aujourd'hui${retards > 0 ? `, dont ${retards} en retard` : ""}.`;
    }
    case "responsable": {
      const pire = cartes.find((c) => c.feu !== "vert");
      return pire ? pire.phrase : cartes.length > 1 ? "Tes activités suivent leur plan." : "Ton activité suit son plan.";
    }
    case "operateur": {
      const n = nbAFaireAujourdhui(membre);
      return n === 0 ? "Rien de prévu aujourd'hui." : `${n} chose${n > 1 ? "s" : ""} à faire aujourd'hui.`;
    }
    case "comptable": {
      const a = argentPourFinir();
      return a.feu === "vert" ? "Les comptes sont à jour." : "L'argent disponible demande de l'attention.";
    }
    case "sans_acces":
      return "Ton accès à cette entreprise n'est pas actif.";
    default:
      return "Ton espace passe par les demandes d'experts.";
  }
}

/** Le poste affiché dans l'en-tête : celui de la personne, dans les mots du type d'activité pour un responsable. */
function libellePosteAffiche(membre: Membre, comp: Composition): string {
  const poste: PosteId | undefined = comp.postes[0];
  if (!poste) return membre.poste;
  if (comp.vue === "responsable") {
    const a = activitesVisibles(membre)[0];
    return libellePoste("responsable_activite", a?.type_activite);
  }
  if (comp.vue === "exploitant") return "Exploitant";
  if (comp.vue === "proprietaire") return LIBELLE_POSTE.dirigeant;
  return LIBELLE_POSTE[poste];
}

/* ---------- Tuiles ---------- */

function Tuile({ id, membre, comp, livrees, className = "", compact = false }: { id: TuileId; membre: Membre; comp: Composition; livrees: string[]; className?: string; compact?: boolean }) {
  switch (id) {
    case "decider":
      return (
        <Panneau
          titre="À décider maintenant"
          className={className}
          origine={<Origine origine="calcule" compact detail="Établi à partir des retards, des stocks, des créances et des demandes d'expert." />}
        >
          <ListeADecider lignes={aDeciderPour(membre)} compact={compact} />
        </Panneau>
      );
    case "aujourdhui": {
      const n = nbAFaireAujourdhui(membre);
      return (
        <Panneau
          titre={n === 0 ? "À faire aujourd'hui" : `À faire aujourd'hui : ${n}`}
          note={comp.vue === "operateur" ? "Touche une tâche" : undefined}
          lien={{ libelle: "Tout voir", href: "/accueil/aujourdhui" }}
          className={className}
          origine={comp.vue === "operateur" ? undefined : <Origine origine="reference" />}
        >
          <ListeJour membre={membre} grand={comp.vue === "operateur"} limite={comp.vue === "operateur" ? 5 : 4} avatars={comp.equipe} />
        </Panneau>
      );
    }
    case "prochaine":
      return (
        <Panneau titre="Prochaine vente ou récolte" className={className} origine={<Origine origine="reference" detail="Calendrier du cycle." />}>
          <BlocProchaine membre={membre} />
        </Panneau>
      );
    case "argent":
      return (
        <Panneau titre="Argent" lien={{ libelle: "Finances", href: "/gestion/finances" }} className={className}>
          <BlocArgent detail={comp.vue === "exploitant" || comp.vue === "proprietaire"} />
        </Panneau>
      );
    case "supervision":
    case "saisie_equipe":
      return (
        <Panneau titre={id === "supervision" ? "Ton équipe" : "Saisie de l'équipe"} note="Les 7 derniers jours" className={className}>
          <BlocSaisieEquipe />
        </Panneau>
      );
    case "retards":
      return (
        <Panneau titre="À faire et en retard" lien={{ libelle: "Tout voir", href: "/accueil/aujourdhui" }} className={className} origine={<Origine origine="reference" />}>
          <ListeJour membre={membre} limite={4} avatars={comp.equipe} />
        </Panneau>
      );
    case "avancement":
      return (
        <Panneau titre="Avancement de chaque cycle" className={className} origine={<Origine origine="calcule" />}>
          <BlocAvancement membre={membre} />
        </Panneau>
      );
    case "stocks":
      return (
        <Panneau titre="Stocks et achats à prévoir" lien={{ libelle: "Ressources", href: "/gestion/ressources" }} className={className} origine={<Origine origine="saisie" auteur={comp.equipe ? "l'équipe" : undefined} />}>
          <BlocStocks membre={membre} />
        </Panneau>
      );
    case "encaisser":
      return (
        <Panneau titre="À encaisser et à livrer" className={className} origine={<Origine origine="saisie" auteur={comp.equipe ? "l'équipe" : undefined} />}>
          <BlocEncaisser membre={membre} livrees={livrees} />
        </Panneau>
      );
    case "sans_justificatif":
      return (
        <Panneau titre="Dépenses sans justificatif" className={className} origine={<Origine origine="calcule" />}>
          <BlocSansJustificatif />
        </Panneau>
      );
    case "comptes":
      return (
        <Panneau titre="Argent par compte" lien={{ libelle: "Finances", href: "/gestion/finances" }} className={className}>
          <BlocArgent detail />
        </Panneau>
      );
    case "credit":
      return (
        <Panneau titre="Échéance de crédit" className={className}>
          <BlocCredit />
        </Panneau>
      );
    case "depense_calendrier":
      return (
        <Panneau titre="Argent dépensé et temps passé" className={className} origine={<Origine origine="calcule" />}>
          <BlocDepenseCalendrier membre={membre} />
        </Panneau>
      );
    default:
      return null;
  }
}

const ORDRE_FEU = { rouge: 0, orange: 1, vert: 2 } as const;

function Cartes({ demandees, auteur }: { demandees: CarteDemandee[]; auteur?: string }) {
  const donnees = demandees
    .map((d) => ({ d, c: santeActivite(d.activiteId) }))
    .filter((x): x is { d: CarteDemandee; c: CarteSante } => x.c !== undefined)
    .sort((a, b) => ORDRE_FEU[a.c.feu] - ORDRE_FEU[b.c.feu]);
  if (donnees.length === 0) return null;
  const condense = donnees.length > 1;
  const grille =
    donnees.length >= 4
      ? "grid-cols-1 @md:grid-cols-2 @4xl:grid-cols-4 items-stretch"
      : donnees.length === 3
        ? "grid-cols-1 @lg:grid-cols-2 @3xl:grid-cols-3 items-stretch"
        : donnees.length === 2
          ? "grid-cols-1 @xl:grid-cols-2 items-stretch"
          : "grid-cols-1";
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3 px-0.5">
        <p className="m-0 text-[11.5px] leading-4 font-semibold uppercase tracking-[0.06em] text-[var(--cul-ink-muted)]">
          Activités ({donnees.length})
        </p>
        <Link href="/gestion" className="cul-focus text-[12.5px] font-semibold text-t-brand no-underline hover:underline">
          Ouvrir Gestion →
        </Link>
      </div>
      <div className={`grid gap-4 ${grille}`}>
        {donnees.map(({ d, c }) => (
          <CarteSanteActivite key={d.activiteId} carte={c} densite={d.densite} auteur={auteur} condense={condense} />
        ))}
      </div>
    </div>
  );
}

/** Pied de colonne : l'initiative de Cultisia. Aucune offre inventée : elle propose d'expliquer et de conseiller. */
function InitiativeCultisia({ cartes }: { cartes: CarteSante[] }) {
  const espace = useAppWorkspaceOptionnel();
  const pire = cartes.find((c) => c.feu !== "vert");
  return (
    <CarteAstuce
      icone={LightbulbBoltIcon}
      titre="Cultisia IA"
      texte={pire ? `« ${pire.nom} » demande attention. Analyse et plan d'action disponibles.` : "Analyse rapide d'un cycle, d'un prix ou d'une tâche."}
      action={
        espace ? (
          <button type="button" onClick={() => espace.toggleCultisia("cultisia")} className="cul-focus cul-btn-ai">
            <StarsIcon className="w-3.5 h-3.5" aria-hidden="true" />
            Demander à Cultisia
          </button>
        ) : undefined
      }
    />
  );
}

function PanneauCyclesEtMarche({ membre }: { membre: Membre }) {
  const [onglet, setOnglet] = useState<"frise" | "produits">("frise");
  const titreId = React.useId();
  const titre = onglet === "frise" ? "Calendrier des cycles" : "Prix de référence";
  return (
    <section aria-labelledby={titreId} className="dash-carte acc-entree flex flex-col">
      <header className="flex flex-wrap items-center justify-between gap-2.5 px-4 pt-4">
        <div className="flex items-center gap-2 min-w-0">
          <h2 id={titreId} className="m-0 font-title font-semibold text-foreground text-[14.5px] leading-5">
            {titre}
          </h2>
          {onglet === "frise" ? (
            <Origine origine="reference" compact />
          ) : (
            <Origine origine="estimation" compact detail="Les prix de référence sont des valeurs de départ, pas encore validées." />
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div role="tablist" aria-label="Cycles et marché" className="inline-flex items-center gap-1 rounded-full bg-sunken p-0.5">
            <button
              type="button"
              role="tab"
              aria-selected={onglet === "frise"}
              onClick={() => setOnglet("frise")}
              className="cul-focus cul-pill-tab !border-0"
            >
              Calendrier
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={onglet === "produits"}
              onClick={() => setOnglet("produits")}
              className="cul-focus cul-pill-tab !border-0"
            >
              Prix marché
            </button>
          </div>

          {onglet === "produits" && (
            <Link
              href="/marche/prix"
              aria-label="Voir les prix : Tes produits face à la référence"
              className="cul-focus shrink-0 min-h-7 px-2 inline-flex items-center gap-1 text-[12px] font-semibold text-t-brand no-underline rounded-[7px] hover:bg-sunken transition-colors"
            >
              Voir les prix →
            </Link>
          )}
        </div>
      </header>
      <div className="flex-1 min-w-0 px-4 pt-3 pb-4">
        {onglet === "frise" ? (
          <Frise frise={friseCycles(cyclesVisibles(membre))} />
        ) : (
          <BlocProduits />
        )}
      </div>
    </section>
  );
}

/* ---------- Page ---------- */

interface Element {
  cle: string;
  zone: "principal" | "lateral";
  /** Ordre sur téléphone : le plus urgent d'abord, avant la grille à deux colonnes. */
  ordre: number;
  noeud: React.ReactNode;
}

const ORDRE_TUILE: Partial<Record<TuileId, number>> = { decider: 2, aujourdhui: 3, retards: 3, prochaine: 5, argent: 6, supervision: 7, saisie_equipe: 7 };

/** Accueil : se compose selon les postes actifs de la personne et la taille de l'équipe (ROLES-ET-POSTES.md §4 bis.3). */
export function AccueilDashboard({ membre }: { membre: Membre }) {
  // Faux au rendu serveur et à l'hydratation (squelette), vrai ensuite : le rôle choisi vient du stockage local.
  const pret = useSyncExternalStore(abonnerRien, () => true, () => false);
  const etatLocal = useEtatLocal();
  if (!pret) return <Cadre><AccueilSqueleton tuiles={4} /></Cadre>;

  const comp = composerVue(membre);
  const cartes = santesPour(comp.cartes.map((c) => c.activiteId));
  const livrees = etatLocal.livraisons.map((l) => l.commandeId);
  const auteur = comp.equipe ? "l'équipe" : undefined;
  const afficheCartes = (comp.tuiles.includes("sante") || comp.tuiles.includes("technique")) && cartes.length > 0;

  if (comp.vue === "sans_acces" || comp.vue === "externe") {
    return (
      <Cadre>
        <Entete membre={membre} poste={membre.poste} phrase={phrasePour(membre, comp, cartes)} />
        <section className="dash-carte mt-6 p-5 sm:p-6 space-y-3 max-w-[640px]">
          <h2 className="m-0 font-title font-semibold text-foreground text-[18px] leading-6">{comp.vue === "externe" ? "Espace des experts" : "Accès coupé"}</h2>
          <p className="m-0 text-[15px] leading-6 text-muted">
            {comp.vue === "externe" ? "Tu vois seulement les dossiers qu'on te confie." : raisonSansAcces(membre.id).message}
          </p>
          {comp.vue === "externe" && (
            <Link href="/cultisia/experts" className="cul-focus dash-bouton">
              Ouvrir mes dossiers
            </Link>
          )}
        </section>
      </Cadre>
    );
  }

  // Une entreprise toute neuve n'a aucun chiffre à montrer : on dit par où commencer, au lieu d'afficher des zéros.
  const debut = demarrage(activitesVisibles(membre), cyclesActuels(), entrepriseActive().membres.length, membre.role === "proprietaire" || membre.role === "gerant");
  const pilote = membre.role === "proprietaire" || membre.role === "gerant";
  if (pilote && debut.vierge && activitesActuelles().length > 0) {
    return (
      <Cadre>
        <div className="flex flex-col gap-6">
          <Entete membre={membre} poste={libellePosteAffiche(membre, comp)} phrase="Ton espace est prêt. Voici par où commencer." />
          <PremiersPas membre={membre} demarrage={debut} />
        </div>
      </Cadre>
    );
  }

  const enRail = comp.vue === "exploitant" || comp.vue === "proprietaire" || comp.vue === "gerant";
  const aBentoHaut = afficheCartes && comp.tuiles.includes("decider");
  const aBandeActivites = afficheCartes && cartes.length > 1;
  const elements: Element[] = [];

  if (afficheCartes && !aBentoHaut) {
    elements.push({ cle: "hero", zone: "principal", ordre: 1, noeud: <HeroSante cartes={cartes} /> });
  }
  if (afficheCartes && !aBandeActivites) {
    elements.push({ cle: "cartes", zone: "principal", ordre: 4, noeud: <Cartes demandees={comp.cartes} auteur={auteur} /> });
  }
  const tuilesPrincipales = comp.tuiles.filter((t) => {
    if (t === "sante" || t === "technique") return false;
    if (aBentoHaut && t === "decider") return false;
    const lateral = enRail && (t === "aujourdhui" || t === "supervision" || t === "saisie_equipe");
    if (lateral) {
      elements.push({
        cle: t,
        zone: "lateral",
        ordre: ORDRE_TUILE[t] ?? 8,
        noeud: <Tuile id={t} membre={membre} comp={comp} livrees={livrees} />,
      });
      return false;
    }
    return true;
  });

  if (tuilesPrincipales.includes("prochaine") && tuilesPrincipales.includes("argent")) {
    elements.push({
      cle: "finances-echeances",
      zone: "principal",
      ordre: 5,
      noeud: (
        <div className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-3 px-0.5">
            <p className="m-0 text-[12px] leading-4 font-semibold uppercase tracking-[0.06em] text-muted">Trésorerie &amp; échéances</p>
            <Link href="/gestion/finances" className="cul-focus text-[13px] font-semibold text-t-brand no-underline hover:underline">
              Voir les finances →
            </Link>
          </div>
          <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 items-stretch">
            <Tuile id="prochaine" membre={membre} comp={comp} livrees={livrees} className="h-full" />
            <Tuile id="argent" membre={membre} comp={comp} livrees={livrees} className="h-full" />
          </div>
        </div>
      ),
    });
    tuilesPrincipales
      .filter((t) => t !== "prochaine" && t !== "argent")
      .forEach((t, i) => {
        elements.push({
          cle: t,
          zone: "principal",
          ordre: ORDRE_TUILE[t] ?? 8 + i,
          noeud: <Tuile id={t} membre={membre} comp={comp} livrees={livrees} />,
        });
      });
  } else if (comp.vue === "comptable" && tuilesPrincipales.length > 1) {
    elements.push({
      cle: "grille-comptable",
      zone: "principal",
      ordre: 5,
      noeud: (
        <div className="grid grid-cols-1 @2xl:grid-cols-2 gap-4 items-start">
          {tuilesPrincipales.map((t) => (
            <Tuile key={t} id={t} membre={membre} comp={comp} livrees={livrees} />
          ))}
        </div>
      ),
    });
  } else {
    tuilesPrincipales.forEach((t, i) => {
      elements.push({
        cle: t,
        zone: "principal",
        ordre: ORDRE_TUILE[t] ?? 8 + i,
        noeud: <Tuile id={t} membre={membre} comp={comp} livrees={livrees} />,
      });
    });
  }
  if (comp.vue === "comptable") {
    elements.push({
      cle: "operations",
      zone: "principal",
      ordre: 15,
      noeud: (
        <Panneau titre="Dernières saisies" lien={{ libelle: "Journal", href: "/gestion/journal" }}>
          <ListeOperations viewerId={membre.id} />
        </Panneau>
      ),
    });
  }
  const aFrise = comp.plusBas.includes("frise");
  const aProduits = comp.plusBas.includes("produits");
  if (aFrise && aProduits) {
    elements.push({
      cle: "frise-produits",
      zone: "principal",
      ordre: 20,
      noeud: <PanneauCyclesEtMarche membre={membre} />,
    });
  } else {
    if (aFrise) {
      elements.push({
        cle: "frise",
        zone: "principal",
        ordre: 20,
        noeud: (
          <Panneau titre="Calendrier des cycles" note="Du début à la fin prévue" origine={<Origine origine="reference" compact />}>
            <Frise frise={friseCycles(cyclesVisibles(membre))} />
          </Panneau>
        ),
      });
    }
    if (aProduits) {
      elements.push({
        cle: "produits",
        zone: "principal",
        ordre: 21,
        noeud: (
          <Panneau titre="Tes produits face à la référence" note="FCFA le kg" lien={{ libelle: "Voir les prix", href: "/marche/prix" }} origine={<Origine origine="estimation" compact detail="Les prix de référence sont des valeurs de départ, pas encore validées." />}>
            <BlocProduits />
          </Panneau>
        ),
      });
    }
  }
  if (enRail && cartes.length > 0) elements.push({ cle: "cultisia", zone: "lateral", ordre: 30, noeud: <InitiativeCultisia cartes={cartes} /> });

  const zone = (z: Element["zone"]) =>
    elements
      .filter((e) => e.zone === z)
      .sort((a, b) => a.ordre - b.ordre)
      .map((e) => (
        <div key={e.cle} className="min-w-0">
          {e.noeud}
        </div>
      ));
  const lateral = zone("lateral");

  return (
    <Cadre>
      <MembreCourant.Provider value={membre.id}>
        <div className="flex flex-col gap-6">
          <Entete membre={membre} poste={libellePosteAffiche(membre, comp)} phrase={activitesActuelles().length === 0 ? "Ton entreprise est prête : ajoute une première activité ou simule un projet." : phrasePour(membre, comp, cartes)} rapides={enRail} />

          {pilote && activitesActuelles().length > 0 && <PremiersPas membre={membre} demarrage={debut} />}

          {activitesActuelles().length === 0 && (
            <section className="dash-carte p-5 sm:p-6 space-y-4">
              <div className="space-y-1">
                <h2 className="m-0 font-title font-bold text-foreground text-[18px] leading-6">
                  Démarrer sur cette entreprise
                </h2>
                <p className="m-0 text-[14.5px] leading-6 text-muted">
                  Aucune activité pour l&apos;instant. Ajoute ce que tu fais déjà, ou calcule d&apos;abord un projet.
                </p>
              </div>
              <div className="flex flex-wrap gap-2.5">
                <Link href="/gestion/activites" className="cul-focus cul-btn-primary">
                  Ajouter une activité
                </Link>
                <Link
                  href="/projets/nouveau"
                  className="cul-focus cul-btn-secondary"
                >
                  Calculer un projet
                </Link>
                <Link
                  href="/gestion/parametres?onglet=modules"
                  className="cul-focus cul-btn-secondary text-t-brand"
                >
                  Choisir les outils visibles
                </Link>
              </div>
            </section>
          )}

          {aBentoHaut && (
            <div className="grid grid-cols-1 gap-4 @4xl:grid-cols-12 @4xl:gap-5 items-stretch">
              <div className="@4xl:col-span-7 min-w-0 flex flex-col gap-4">
                <HeroSante cartes={cartes} />
                <BentoMacro membre={membre} montreFinances={membre.finances !== "aucun"} />
              </div>
              <div className="@4xl:col-span-5 min-w-0">
                <Tuile id="decider" membre={membre} comp={comp} livrees={livrees} className="h-full" compact />
              </div>
            </div>
          )}

          {aBandeActivites && <Cartes demandees={comp.cartes} auteur={auteur} />}

          <div className="grid grid-cols-1 gap-5 @4xl:grid-cols-12 @4xl:gap-6 @4xl:items-start">
            <div className={`flex flex-col gap-6 min-w-0 ${lateral.length > 0 ? "@4xl:col-span-8" : "@4xl:col-span-12"}`}>{zone("principal")}</div>
            {lateral.length > 0 && <div className="flex flex-col gap-6 min-w-0 @4xl:col-span-4 @4xl:sticky @4xl:top-6">{lateral}</div>}
          </div>
        </div>
      </MembreCourant.Provider>
    </Cadre>
  );
}

function Cadre({ children }: { children: React.ReactNode }) {
  return (
    <div className="cul-accueil-v2">
      <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-5 sm:py-8">{children}</div>
    </div>
  );
}
