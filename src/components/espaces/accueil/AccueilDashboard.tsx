"use client";

import React, { useSyncExternalStore } from "react";

const abonnerRien = () => () => {};
import { DEMO, activitesVisibles, margesPrevuesCyclesEnCours, type Activite, type Membre } from "@/lib/demo";
import {
  cyclesVisibles,
  depensesParJour,
  fcfa,
  dernieresOperations,
  depensesSurJours,
  friseCycles,
  kpiAlertes,
  kpiBudget,
  kpiTaches,
  kpiTresorerie,
  margesParCycle,
  montantCompact,
  nbOperationsSurJours,
  prevuReelParCycle,
  repartitionCharges,
} from "@/lib/demo/accueil";
import { BandeauGuide, Entete } from "./Entete";
import { GraphTresorerie } from "./GraphTresorerie";
import { Charges, Frise, Marges, PrevuReel } from "./Graphiques";
import { KpiTile } from "./KpiTile";
import { IndicateursActivite, ListeAlertes, ListeJour, ListeOperations, ListePrix } from "./Listes";
import { Origine } from "./Origine";
import { Panneau } from "./Panneau";
import { AccueilSqueleton } from "./Squelette";
import { BarreProgression, BarreSegmentee, MiniBarres, Sparkline } from "./Visuels";

/* ---------- Tuiles de chiffres clés ---------- */

function TuileTresorerie() {
  const k = kpiTresorerie();
  const baisse = k.delta7 < 0;
  return (
    <KpiTile
      label="Trésorerie"
      valeur={montantCompact(k.valeur)}
      suffixe="FCFA"
      delta={{ texte: `${baisse ? "−" : "+"}${montantCompact(Math.abs(k.delta7))} sur 7 j`, ton: baisse ? "vigilance" : "bon", sens: baisse ? "bas" : "haut" }}
      tendance={<Sparkline valeurs={k.serie.map((p) => p.valeur)} />}
      origine="calcule"
      detailOrigine="Soldes des comptes, remontés avec les opérations saisies."
      href="/gestion/finances"
    />
  );
}

function TuileMarges({ membre }: { membre: Membre }) {
  const cycles = cyclesVisibles(membre);
  const marges = margesParCycle(cycles);
  const total = membre.role === "proprietaire" ? margesPrevuesCyclesEnCours() : marges.reduce((s, m) => s + m.marge, 0);
  return (
    <KpiTile
      label="Marges prévues"
      valeur={montantCompact(total)}
      suffixe="FCFA"
      delta={{ texte: `${cycles.length} cycles en cours`, ton: "neutre" }}
      tendance={<MiniBarres valeurs={marges.map((m) => m.marge)} />}
      origine="calcule"
      detailOrigine="Revenus prévus moins charges prévues, calculés par le moteur Cultiplan."
      href="/gestion"
    />
  );
}

function TuileBudget({ membre }: { membre: Membre }) {
  const cycles = cyclesVisibles(membre);
  const k = kpiBudget(cycles);
  const aSurveiller = prevuReelParCycle(cycles).filter((l) => l.feu !== "vert").length;
  return (
    <KpiTile
      label="Budget consommé"
      valeur={`${Math.round(k.pct)}`}
      suffixe="%"
      delta={aSurveiller > 0 ? { texte: `${aSurveiller} cycle${aSurveiller > 1 ? "s" : ""} à surveiller`, ton: "vigilance" } : { texte: "Dans les temps", ton: "bon" }}
      tendance={<Sparkline valeurs={k.serie.map((p) => p.valeur)} />}
      origine="calcule"
      detailOrigine={`${fcfa(k.reel)} dépensés sur ${fcfa(k.prevu)} prévus.`}
      href="/gestion"
    />
  );
}

function TuileAlertes({ membre }: { membre: Membre }) {
  const k = kpiAlertes(membre);
  return (
    <KpiTile
      label="Alertes"
      valeur={`${k.importantes}`}
      suffixe="à traiter"
      delta={k.infos > 0 ? { texte: `${k.infos} information${k.infos > 1 ? "s" : ""}`, ton: "neutre" } : { texte: "Rien d'autre", ton: "neutre" }}
      tendance={<BarreSegmentee parts={[{ valeur: k.importantes, teinte: "var(--cul-feu-orange-fg)" }, { valeur: k.infos, teinte: "color-mix(in srgb, var(--ork-use-text-subtle) 40%, var(--ork-use-surface-raised))" }]} />}
      origine="calcule"
      detailOrigine="Déclenchées par le calendrier, les stocks, la météo et les finances."
      href="/accueil/alertes"
    />
  );
}

function TuileTaches({ membre }: { membre: Membre }) {
  const k = kpiTaches(membre);
  const pct = k.total > 0 ? (k.faites / k.total) * 100 : 0;
  return (
    <KpiTile
      label="Tâches du jour"
      valeur={`${k.aujourdhui}`}
      delta={k.enRetard > 0 ? { texte: `${k.enRetard} en retard`, ton: "vigilance" } : { texte: "Aucune en retard", ton: "bon" }}
      tendance={<BarreProgression pct={pct} />}
      origine="reference"
      detailOrigine={`Calendrier du référentiel : ${k.faites} tâches faites sur ${k.total} dans tes cycles.`}
      href="/accueil/aujourdhui"
    />
  );
}

function TuileCycles({ membre }: { membre: Membre }) {
  const lignes = prevuReelParCycle(cyclesVisibles(membre));
  const surveiller = lignes.filter((l) => l.feu !== "vert").length;
  return (
    <KpiTile
      label="Cycles en cours"
      valeur={`${lignes.length}`}
      delta={surveiller > 0 ? { texte: `${surveiller} à surveiller`, ton: "vigilance" } : { texte: "Tous dans les temps", ton: "bon" }}
      tendance={<BarreSegmentee parts={[{ valeur: lignes.length - surveiller, teinte: "var(--ork-use-text-brand)" }, { valeur: surveiller, teinte: "var(--cul-feu-orange-fg)" }]} />}
      origine="calcule"
      href="/gestion"
    />
  );
}

function TuileAvancement({ membre }: { membre: Membre }) {
  const k = kpiTaches(membre);
  const pct = k.total > 0 ? Math.round((k.faites / k.total) * 100) : 0;
  return (
    <KpiTile
      label="Avancement du cycle"
      valeur={`${pct}`}
      suffixe="%"
      delta={{ texte: `${k.faites} tâches sur ${k.total}`, ton: "neutre" }}
      tendance={<BarreProgression pct={pct} />}
      origine="reference"
      href="/gestion"
    />
  );
}

function TuileOperations() {
  const n = nbOperationsSurJours(7);
  const ops = dernieresOperations(200).filter((o) => o.jour > -7);
  const depenses = ops.filter((o) => o.type === "depense").length;
  return (
    <KpiTile
      label="Opérations à rapprocher"
      valeur={`${n}`}
      delta={{ texte: `${depenses} dépenses, ${n - depenses} recettes sur 7 j`, ton: "neutre" }}
      tendance={<BarreSegmentee parts={[{ valeur: depenses, teinte: "var(--ork-use-text-brand)" }, { valeur: n - depenses, teinte: "color-mix(in srgb, var(--ork-use-text-brand) 35%, var(--ork-use-surface-raised))" }]} />}
      origine="saisie"
      detailOrigine="Saisies par les équipes, à rapprocher avec les relevés."
      href="/gestion/journal"
    />
  );
}

function TuileDepenses() {
  return (
    <KpiTile
      label="Dépenses sur 7 jours"
      valeur={montantCompact(depensesSurJours(7))}
      suffixe="FCFA"
      delta={{ texte: "Journal de l'équipe", ton: "neutre" }}
      tendance={<MiniBarres valeurs={depensesParJour(7)} />}
      origine="saisie"
      href="/gestion/journal"
    />
  );
}

/* ---------- Grille de tuiles ---------- */

function RangeeTuiles({ enfants }: { enfants: React.ReactNode[] }) {
  const n = enfants.length;
  const colonnes =
    n >= 5 ? "grid-cols-2 md:grid-cols-6 xl:grid-cols-5" : n === 4 ? "grid-cols-2 xl:grid-cols-4" : n === 3 ? "grid-cols-2 sm:grid-cols-3" : "grid-cols-2";
  return (
    <div className={`grid gap-3 sm:gap-4 ${colonnes}`}>
      {enfants.map((e, i) => {
        const largeur = n >= 5 ? (i < 3 ? "md:col-span-2 xl:col-span-1" : i === n - 1 && n % 2 === 1 ? "col-span-2 md:col-span-3 xl:col-span-1" : "md:col-span-3 xl:col-span-1") : "";
        return (
          <div key={i} className={`min-w-0 [&>article]:h-full ${largeur}`}>
            {e}
          </div>
        );
      })}
    </div>
  );
}

/* ---------- Dispositions par rôle ---------- */

function Proprietaire({ membre }: { membre: Membre }) {
  const cycles = cyclesVisibles(membre);
  const parts = repartitionCharges(cycles);
  return (
    <>
      <BandeauGuide />
      <RangeeTuiles enfants={[<TuileTresorerie key="t" />, <TuileMarges key="m" membre={membre} />, <TuileBudget key="b" membre={membre} />, <TuileAlertes key="a" membre={membre} />, <TuileTaches key="j" membre={membre} />]} />
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-12">
        <Panneau titre="Trésorerie" note="Solde de l'entreprise, jour par jour" origine={<Origine origine="calcule" detail="Soldes des comptes, remontés avec les opérations saisies." />} lien={{ libelle: "Finances", href: "/gestion/finances" }} className="md:col-span-2 xl:col-span-8">
          <GraphTresorerie />
        </Panneau>
        <Panneau titre="Aujourd'hui" note="Tes actions du jour" origine={<Origine origine="reference" />} lien={{ libelle: "Tout voir", href: "/accueil/aujourdhui" }} className="md:col-span-2 xl:col-span-4">
          <ListeJour membre={membre} />
        </Panneau>
        <Panneau titre="Budget : prévu contre réel" note="Part dépensée de chaque cycle" origine={<Origine origine="calcule" detail="Dépenses saisies divisées par le budget de référence du cycle." />} lien={{ libelle: "Gestion", href: "/gestion" }} className="md:col-span-2 xl:col-span-7">
          <PrevuReel lignes={prevuReelParCycle(cycles)} />
        </Panneau>
        <Panneau titre="Alertes" origine={<Origine origine="calcule" />} lien={{ libelle: "Toutes", href: "/accueil/alertes" }} className="md:col-span-2 xl:col-span-5">
          <ListeAlertes membre={membre} />
        </Panneau>
        <Panneau titre="Calendrier des cycles" note="Du début à la fin prévue" origine={<Origine origine="calcule" />} className="md:col-span-2 xl:col-span-7">
          <Frise frise={friseCycles(cycles)} />
        </Panneau>
        <Panneau titre="Charges prévues" note="Par type, tous cycles confondus" origine={<Origine origine="estimation" detail="Budgets de référence en brouillon, pas encore validés par un expert." />} className="md:col-span-2 xl:col-span-5">
          <Charges parts={parts} />
        </Panneau>
        <Panneau titre="Marges prévues" note="Revenus moins charges, par cycle" origine={<Origine origine="calcule" />} className="xl:col-span-7">
          <Marges marges={margesParCycle(cycles)} />
        </Panneau>
        <Panneau titre="Prix du marché" note="Prix de référence" origine={<Origine origine="estimation" detail="Prix en brouillon, pas encore validés." />} lien={{ libelle: "Voir les prix", href: "/marche/prix" }} className="xl:col-span-5">
          <ListePrix />
        </Panneau>
      </div>
    </>
  );
}

function Gerant({ membre }: { membre: Membre }) {
  const cycles = cyclesVisibles(membre);
  return (
    <>
      <BandeauGuide />
      <RangeeTuiles enfants={[<TuileTaches key="j" membre={membre} />, <TuileAlertes key="a" membre={membre} />, <TuileCycles key="c" membre={membre} />, <TuileBudget key="b" membre={membre} />]} />
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-12">
        <Panneau titre="Aujourd'hui" note="Les actions du jour" origine={<Origine origine="reference" />} lien={{ libelle: "Tout voir", href: "/accueil/aujourdhui" }} className="xl:col-span-5">
          <ListeJour membre={membre} />
        </Panneau>
        <Panneau titre="Budget : prévu contre réel" note="Part dépensée de chaque cycle" origine={<Origine origine="calcule" />} lien={{ libelle: "Gestion", href: "/gestion" }} className="xl:col-span-7">
          <PrevuReel lignes={prevuReelParCycle(cycles)} />
        </Panneau>
        <Panneau titre="Alertes" origine={<Origine origine="calcule" />} lien={{ libelle: "Toutes", href: "/accueil/alertes" }} className="xl:col-span-5">
          <ListeAlertes membre={membre} />
        </Panneau>
        <Panneau titre="Calendrier des cycles" note="Du début à la fin prévue" origine={<Origine origine="calcule" />} className="xl:col-span-7">
          <Frise frise={friseCycles(cycles)} />
        </Panneau>
      </div>
    </>
  );
}

function ChefEquipe({ membre }: { membre: Membre }) {
  const activites: Activite[] = activitesVisibles(membre);
  const cycles = cyclesVisibles(membre);
  return (
    <>
      <RangeeTuiles enfants={[<TuileTaches key="j" membre={membre} />, <TuileAvancement key="v" membre={membre} />, <TuileBudget key="b" membre={membre} />]} />
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-12">
        <Panneau titre="Aujourd'hui" note="Les actions du jour" origine={<Origine origine="reference" />} lien={{ libelle: "Tout voir", href: "/accueil/aujourdhui" }} className="md:col-span-2 xl:col-span-7">
          <ListeJour membre={membre} />
        </Panneau>
        {activites.map((a) => (
          <Panneau key={a.id} titre={`${a.nom} : indicateurs`} className="md:col-span-2 xl:col-span-5" lien={{ libelle: "Cycle", href: `/gestion/cycles/${cycles.find((c) => c.activite_id === a.id)?.id ?? ""}` }}>
            <IndicateursActivite activite={a} />
          </Panneau>
        ))}
      </div>
    </>
  );
}

function Ouvrier({ membre }: { membre: Membre }) {
  return (
    <Panneau titre="Aujourd'hui" note="Touche une tâche pour voir comment la faire" lien={{ libelle: "Tout voir", href: "/accueil/aujourdhui" }} corpsClassName="pb-3">
      <ListeJour membre={membre} grand limite={5} />
    </Panneau>
  );
}

function Comptable({ membre }: { membre: Membre }) {
  const cycles = cyclesVisibles(membre);
  return (
    <>
      <RangeeTuiles enfants={[<TuileOperations key="o" />, <TuileBudget key="b" membre={membre} />, <TuileDepenses key="d" />]} />
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-12">
        <Panneau titre="Opérations à rapprocher" note="Dernières saisies" origine={<Origine origine="saisie" />} lien={{ libelle: "Journal", href: "/gestion/journal" }} className="md:col-span-2 xl:col-span-7">
          <ListeOperations />
        </Panneau>
        <Panneau titre="Budget : prévu contre réel" note="Part dépensée de chaque cycle" origine={<Origine origine="calcule" />} className="md:col-span-2 xl:col-span-5">
          <PrevuReel lignes={prevuReelParCycle(cycles)} />
        </Panneau>
      </div>
    </>
  );
}

/* ---------- Page ---------- */

/** Tableau de bord de l'Accueil : même charpente pour tous (en-tête, tuiles, panneaux), contenu choisi par le rôle. */
export function AccueilDashboard({ membre }: { membre: Membre }) {
  // Faux au rendu serveur et à l'hydratation (squelette), vrai ensuite : le rôle choisi vient du stockage local.
  const pret = useSyncExternalStore(abonnerRien, () => true, () => false);

  const mise = {
    proprietaire: <Proprietaire membre={membre} />,
    gerant: <Gerant membre={membre} />,
    chef_equipe: <ChefEquipe membre={membre} />,
    ouvrier: <Ouvrier membre={membre} />,
    comptable: <Comptable membre={membre} />,
    conseiller: <Ouvrier membre={membre} />,
  }[membre.role];

  return (
    <div className="mx-auto w-full max-w-[1440px] px-4 sm:px-6 lg:px-8 py-5 sm:py-8">
      {!pret ? (
        <AccueilSqueleton tuiles={membre.role === "ouvrier" ? 0 : DEMO.accueil.vues[membre.vue_accueil]?.length >= 5 ? 5 : 4} />
      ) : (
        <div className="space-y-4 sm:space-y-6">
          <Entete membre={membre} action={membre.role !== "ouvrier" && (DEMO.accueil.vues[membre.vue_accueil] ?? []).includes("aujourd_hui")} />
          {mise}
        </div>
      )}
    </div>
  );
}
