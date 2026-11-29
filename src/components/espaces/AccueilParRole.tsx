"use client";

import React from "react";
import {
  DEMO,
  cyclesActuels,
  LIBELLE_ROLE,
  activite,
  activitesVisibles,
  alertesPour,
  budgetPrevu,
  consommePct,
  cyclesEnCours,
  depenseReelle,
  feuCycle,
  formatFcfa,
  indicateursActivite,
  jourRelatif,
  margePrevue,
  margesPrevuesCyclesEnCours,
  tresorerieTotale,
  type Membre,
} from "@/lib/demo";
import { AujourdhuiListe, InitiativeGuide } from "./Aujourdhui";
import { CarteCycle } from "./Cycles";
import { OrigineBadge, FeuPastille } from "./Pastilles";
import { BarrePrevuReel, ChiffreCle, EnTeteEcran, PageEspace, Widget } from "./Structure";

type FabriqueWidget = (m: Membre) => React.ReactNode;

const WIDGETS: Record<string, FabriqueWidget> = {
  tresorerie: () => (
    <Widget titre="Trésorerie" origine={<OrigineBadge origine="saisie" detail="Soldes des trois comptes saisis par l'équipe." />} lien={{ libelle: "Voir les finances", href: "/gestion/finances" }} taille="petit">
      <ChiffreCle valeur={formatFcfa(tresorerieTotale())} legende="Caisse, mobile money et banque" />
    </Widget>
  ),

  marges_prevues_cycles_en_cours: () => (
    <Widget titre="Marges prévues des cycles en cours" origine={<OrigineBadge origine="calcule" detail="Revenus prévus moins charges prévues, calculés par le moteur Cultiplan." />} lien={{ libelle: "Voir les cycles", href: "/gestion" }}>
      <ChiffreCle valeur={formatFcfa(margesPrevuesCyclesEnCours())} />
      <ul className="m-0 mt-3 p-0 list-none space-y-1.5">
        {cyclesEnCours().map((c) => (
          <li key={c.id} className="flex items-baseline justify-between gap-3 text-[14px] leading-5">
            <span className="text-muted truncate">{activite(c.activite_id)?.nom}</span>
            <span className="font-mono-numbers font-semibold text-foreground shrink-0">{formatFcfa(margePrevue(c))}</span>
          </li>
        ))}
      </ul>
    </Widget>
  ),

  alertes: (m) => {
    const alertes = alertesPour(m);
    return (
      <Widget titre="Alertes" origine={<OrigineBadge origine="calcule" detail="Déclenchées par le calendrier, les stocks, la météo et les finances." />} lien={{ libelle: "Toutes les alertes", href: "/accueil/alertes" }}>
        {alertes.length === 0 ? (
          <p className="m-0 text-[15px] leading-6 text-foreground">Aucune alerte. Tout est à jour.</p>
        ) : (
          <ul className="m-0 p-0 list-none space-y-2">
            {alertes.slice(0, 4).map((a) => (
              <li key={a.id} className="text-[15px] leading-6 text-foreground flex items-start gap-2">
                <FeuPastille feu={a.niveau === "important" ? "orange" : "vert"} libelle={a.niveau === "important" ? "À traiter" : "Info"} className="shrink-0 mt-0.5" />
                <span>{a.message}</span>
              </li>
            ))}
          </ul>
        )}
      </Widget>
    );
  },

  aujourd_hui: (m) => (
    <Widget titre="Aujourd'hui" origine={<OrigineBadge origine="reference" detail="Fiches du référentiel Cultiso, selon ton niveau d'accompagnement." />} lien={{ libelle: "Ouvrir Aujourd'hui", href: "/accueil/aujourdhui" }} taille="grand">
      <AujourdhuiListe membre={m} compact />
    </Widget>
  ),

  cycles_en_cours: (m) => {
    const ids = new Set(activitesVisibles(m).map((a) => a.id));
    const cycles = cyclesEnCours().filter((c) => ids.has(c.activite_id));
    return (
      <div className="md:col-span-2 xl:col-span-3 space-y-3">
        <h2 className="m-0 font-title font-bold text-foreground text-[18px] leading-[26px]">Cycles en cours</h2>
        <div className="grid gap-4 grid-cols-1 md:grid-cols-2">
          {cycles.map((c) => (
            <CarteCycle key={c.id} cycle={c} />
          ))}
        </div>
      </div>
    );
  },

  prix_du_marche: () => (
    <Widget titre="Prix du marché" origine={<OrigineBadge origine="estimation" detail="Prix de référence en brouillon, pas encore validés." />} lien={{ libelle: "Voir les prix", href: "/marche/prix" }}>
      <ul className="m-0 p-0 list-none space-y-1.5">
        {DEMO.marche.prix_references.map((p) => (
          <li key={p.produit} className="flex items-baseline justify-between gap-3 text-[14px] leading-5">
            <span className="text-muted">{p.produit}</span>
            <span className="font-mono-numbers font-semibold text-foreground">{formatFcfa(p.prix_fcfa_kg)} le kg</span>
          </li>
        ))}
      </ul>
    </Widget>
  ),

  budget_consomme_par_cycle: (m) => {
    const ids = new Set(activitesVisibles(m).map((a) => a.id));
    return (
      <Widget titre="Budget consommé par cycle" origine={<OrigineBadge origine="calcule" detail="Dépenses saisies divisées par le budget prévu du cycle." />} lien={{ libelle: "Plan contre réel", href: "/gestion" }} taille="grand">
        <ul className="m-0 p-0 list-none space-y-4">
          {cyclesEnCours()
            .filter((c) => ids.has(c.activite_id))
            .map((c) => {
              const pct = consommePct(c);
              const { feu } = feuCycle(c);
              return (
                <li key={c.id} className="space-y-1.5">
                  <div className="flex items-baseline justify-between gap-3 text-[14px] leading-5">
                    <span className="text-foreground font-medium">{activite(c.activite_id)?.nom}</span>
                    <span className="font-mono-numbers text-muted">
                      {Math.round(pct)} % · {formatFcfa(depenseReelle(c))} sur {formatFcfa(budgetPrevu(c))}
                    </span>
                  </div>
                  <BarrePrevuReel pct={pct} libelle={`Budget consommé, ${activite(c.activite_id)?.nom}`} teinte={feu} />
                </li>
              );
            })}
        </ul>
      </Widget>
    );
  },

  indicateurs_de_mon_activite: (m) => (
    <>
      {activitesVisibles(m).map((a) => (
        <Widget key={a.id} titre={`${a.nom} : mes indicateurs`} origine={<OrigineBadge origine="calcule" />} lien={{ libelle: "Voir le cycle", href: "/gestion" }}>
          <ul className="m-0 p-0 list-none space-y-3">
            {indicateursActivite(a).map((i) => (
              <li key={i.libelle}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-[14px] leading-5 text-muted">{i.libelle}</span>
                  <OrigineBadge origine={i.origine} simple />
                </div>
                <div className="font-mono-numbers font-bold text-foreground text-[20px] leading-7">{i.valeur}</div>
                {i.detail && <div className="text-[13px] leading-5 text-muted">{i.detail}</div>}
              </li>
            ))}
          </ul>
        </Widget>
      ))}
    </>
  ),

  operations_a_rapprocher: () => {
    const ops = cyclesActuels()
      .flatMap((c) => (c.operations ?? []).filter((o) => o.type === "depense" || o.type === "recette").map((o) => ({ ...o, cycle: c.nom })))
      .sort((a, b) => b.jour - a.jour)
      .slice(0, 6);
    return (
      <Widget titre="Opérations à rapprocher" origine={<OrigineBadge origine="saisie" detail="Saisies par les équipes, à rapprocher avec les relevés." />} lien={{ libelle: "Voir le journal", href: "/gestion/journal" }} taille="grand">
        <ul className="m-0 p-0 list-none divide-y divide-[var(--ork-use-border-default)]">
          {ops.map((o) => (
            <li key={o.id} className="flex items-baseline justify-between gap-3 py-2 text-[14px] leading-5">
              <span className="min-w-0">
                <span className="block text-foreground truncate">{o.libelle}</span>
                <span className="block text-[13px] text-muted">{jourRelatif(o.jour)}</span>
              </span>
              <span className="font-mono-numbers font-semibold text-foreground shrink-0">{o.type === "recette" ? "+" : "-"}{formatFcfa(o.montant ?? 0)}</span>
            </li>
          ))}
        </ul>
      </Widget>
    );
  },
};

/** Accueil composé selon le rôle (données `accueil.vues`) : le premier widget des ouvriers est toujours « Aujourd'hui ». */
export function AccueilParRole({ membre }: { membre: Membre }) {
  const cles = DEMO.accueil.vues[membre.vue_accueil] ?? ["aujourd_hui"];
  const nbImportantes = alertesPour(membre).filter((a) => a.niveau === "important").length;
  const prenom = membre.nom.split(" ")[0];

  const etat =
    nbImportantes > 0
      ? `${nbImportantes} chose${nbImportantes > 1 ? "s demandent" : " demande"} ton attention.`
      : "Tout est à jour.";

  const aAujourdhui = cles.includes("aujourd_hui");
  const ordre = aAujourdhui ? ["aujourd_hui", ...cles.filter((c) => c !== "aujourd_hui")] : cles;

  return (
    <PageEspace large>
      <EnTeteEcran
        titre={`Bonjour ${prenom}`}
        etat={`${LIBELLE_ROLE[membre.role]} · ${DEMO.entreprise.nom}. ${etat}`}
        action={aAujourdhui ? { libelle: "Ouvrir Aujourd'hui", href: "/accueil/aujourdhui" } : undefined}
      />
      {membre.role !== "ouvrier" && membre.role !== "comptable" && membre.role !== "conseiller" && <InitiativeGuide />}
      <div className="grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3 items-start">
        {ordre.map((cle) => {
          const fabrique = WIDGETS[cle];
          return fabrique ? <React.Fragment key={cle}>{fabrique(membre)}</React.Fragment> : null;
        })}
      </div>
    </PageEspace>
  );
}
