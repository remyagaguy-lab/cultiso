"use client";

import React from "react";
import Link from "next/link";
import { ArrowRightIcon, ClockCircleIcon, DangerTriangleIcon, InfoCircleIcon } from "@solar-icons/react/linear";
import {
  aujourdhuiPour,
  alertesPour,
  entrepriseActive,
  jourRelatif,
  membre,
  retardJours,
  type Membre,
} from "@/lib/demo";
import { dernieresOperations, fcfa } from "@/lib/demo/accueil";
import { Origine } from "./Origine";
import { AvatarMembre } from "@/components/espaces/dashboard/Avatar";
import { Vide } from "./Panneau";
import "./accueil.css";

/* ---------- Aujourd'hui ---------- */

/** Liste des actions du jour. `grand` : version de l'ouvrier, rangées hautes et texte plus gros, rien d'autre. */
export function ListeJour({ membre, limite = 4, grand = false, avatars = false }: { membre: Membre; limite?: number; grand?: boolean; /** Montre le responsable de chaque tâche (utile seulement avec une équipe). */ avatars?: boolean }) {
  // L'ouvrier ne voit que des tâches : les alertes d'argent ne le concernent pas.
  const elements = aujourdhuiPour(membre).filter((e) => !grand || e.tache).slice(0, limite);
  if (elements.length === 0) return <Vide texte="Rien de prévu aujourd'hui." />;

  const duJour = grand ? elements : elements.filter((e) => e.affichage !== "annonce");
  const aVenir = grand ? [] : elements.filter((e) => e.affichage === "annonce");

  const rendreLigne = (e: (typeof elements)[number]) => {
    const retard = e.tache ? retardJours(e.tache) : 0;
    const alerte = retard > 0 || e.affichage === "alerte_seule";
    const lien = e.tache ? `/gestion/taches/${e.tache.id}` : "/gestion/finances";
    const titre = e.tache ? e.tache.titre : e.message;
    const Icone = alerte ? DangerTriangleIcon : e.affichage === "annonce" ? ClockCircleIcon : null;
    const echeance =
      retard > 0
        ? `En retard de ${retard} jour${retard > 1 ? "s" : ""}`
        : e.tache?.recurrence
          ? "Chaque jour"
          : e.tache
            ? e.tache.etat === "en_cours"
              ? "En cours"
              : `Commence ${jourRelatif(e.tache.debut_jour)}`
            : "À encaisser";
    return (
      <li key={e.cle}>
        <Link
          href={lien}
          className={`acc-ligne cul-focus flex items-center gap-2.5 px-2 rounded-[8px] no-underline text-foreground ${grand ? "min-h-[60px] py-2.5" : "min-h-(--cible-tactile) py-1.5"}`}
        >
          <span
            aria-hidden="true"
            className={`shrink-0 rounded-full flex items-center justify-center border ${grand ? "w-6 h-6" : "w-4.5 h-4.5"}`}
            style={{
              borderColor: alerte ? "var(--cul-danger-solid)" : e.tache?.etat === "en_cours" ? "var(--cul-violet-solid)" : "var(--ork-use-border-input)",
              color: alerte ? "var(--cul-danger-fg)" : "var(--cul-violet-fg)",
            }}
          >
            {Icone && <Icone className={grand ? "w-3.5 h-3.5" : "w-2.5 h-2.5"} />}
          </span>
          <span className="min-w-0 flex-1">
            <span className={`block font-medium truncate ${grand ? "text-[16px] leading-5" : "text-[13px] leading-4.5"}`}>{titre}</span>
            <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] leading-4 text-[var(--cul-ink-muted)] truncate">
              <span className="truncate">{e.activite.nom}</span>
              <span aria-hidden="true">·</span>
              <span
                className="shrink-0 whitespace-nowrap"
                style={
                  alerte
                    ? { color: "var(--cul-danger-fg)", fontWeight: 600 }
                    : e.tache?.etat === "en_cours"
                      ? { color: "var(--cul-violet-fg)", fontWeight: 600 }
                      : undefined
                }
              >
                {echeance}
              </span>
            </span>
          </span>
          {avatars && e.tache && <AvatarMembre membreId={e.tache.assigne_a} taille={24} />}
          <ArrowRightIcon className="w-3.5 h-3.5 shrink-0 text-[var(--cul-ink-muted)]" aria-hidden="true" />
        </Link>
      </li>
    );
  };

  return (
    <div className="flex flex-col gap-2">
      {duJour.length > 0 && <ul className="m-0 p-0 list-none -mx-2 flex flex-col gap-1">{duJour.map(rendreLigne)}</ul>}
      {aVenir.length > 0 && (
        <div className={duJour.length > 0 ? "pt-2 border-t border-border" : ""}>
          <p className="m-0 mb-1 px-0.5 text-[11px] leading-4 font-semibold uppercase tracking-[0.06em] text-muted">Prochainement</p>
          <ul className="m-0 p-0 list-none -mx-2 flex flex-col gap-1">{aVenir.map(rendreLigne)}</ul>
        </div>
      )}
    </div>
  );
}

/* ---------- Alertes ---------- */

const SOURCE: Record<string, string> = { tache: "Tâche", stock: "Stock", finances: "Argent", meteo: "Prévision météo", expert: "Expert", prix: "Prix", budget: "Marge", materiel: "Matériel", credit: "Crédit" };

export function ListeAlertes({ membre, limite = 4 }: { membre: Membre; limite?: number }) {
  const alertes = alertesPour(membre).slice(0, limite);
  if (alertes.length === 0) return <Vide texte="Aucune alerte." />;
  return (
    <ul className="m-0 p-0 list-none -mx-2">
      {alertes.map((a) => {
        const importante = a.niveau === "important";
        const Icone = importante ? DangerTriangleIcon : InfoCircleIcon;
        return (
          <li key={a.id}>
            <Link
              href={a.action.href}
              className="acc-ligne cul-focus flex items-start gap-3 px-2 py-2.5 min-h-12 rounded-[var(--ork-use-radius-control)] no-underline text-foreground"
            >
              <Icone className="w-5 h-5 mt-0.5 shrink-0" style={{ color: importante ? "var(--cul-feu-orange-fg)" : "var(--ork-use-text-subtle)" }} aria-hidden="true" />
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] leading-5">{a.message}</span>
                <span className="block mt-0.5 text-[12px] leading-4 text-muted">
                  <span className="sr-only">{importante ? "À traiter. " : "Information. "}</span>
                  {SOURCE[a.source] ?? "Alerte"} · {jourRelatif(a.jour)}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

/* ---------- Prix du marché ---------- */

export function ListePrix() {
  return (
    <ul className="m-0 p-0 list-none divide-y divide-[var(--ork-use-border-default)]">
      {entrepriseActive().marche.prix_references.map((p) => (
        <li key={p.produit} className="flex items-baseline justify-between gap-3 py-2.5">
          <span className="text-[14px] leading-5 text-foreground">{p.produit}</span>
          <span className="text-[14px] leading-5 font-semibold text-foreground tabular-nums">
            {fcfa(p.prix_fcfa_kg)} <span className="font-normal text-muted">/ kg</span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/* ---------- Opérations (comptable) ---------- */

export function ListeOperations({ limite = 6, viewerId }: { limite?: number; viewerId?: string }) {
  const ops = dernieresOperations(limite);
  return (
    <div className="overflow-x-auto -mx-1 px-1">
      <table className="cul-table-clean min-w-[440px]">
        <caption className="sr-only">Dernières opérations saisies</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Opération</th>
            <th scope="col" className="text-right">Montant</th>
            <th scope="col" className="text-right">Origine</th>
          </tr>
        </thead>
        <tbody>
          {ops.map((o) => (
            <tr key={o.id}>
              <td className="text-[13px] text-muted whitespace-nowrap capitalize">{jourRelatif(o.jour)}</td>
              <td className="text-[14px] text-foreground">
                <span className="block max-w-[280px]">{o.libelle}</span>
                <span className="block text-[12px] leading-4 text-muted">{o.cycle}</span>
              </td>
              <td className="text-[14px] font-semibold text-foreground tabular-nums text-right whitespace-nowrap">
                {o.type === "recette" ? "+" : "−"}
                {fcfa(o.montant)}
              </td>
              <td className="text-right">
                <Origine compact origine="saisie" auteur={o.membreId && o.membreId !== viewerId ? membre(o.membreId)?.nom.split(" ")[0] : undefined} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
