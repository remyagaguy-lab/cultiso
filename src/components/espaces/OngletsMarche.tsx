"use client";

import React, { useMemo } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useDemo } from "@/components/app/DemoContext";
import { boutiqueEffective, marketplaceEffective } from "@/lib/local/etat";
import { COMMANDES_SUIVI_DEMO } from "@/lib/demo/marche-catalogue";
import { commandesLocalesEnBoutique, statutEffectifCommande } from "@/lib/demo/marche";
import { useRubriques } from "@/components/ui/Rubriques";
export const ONGLETS_MARCHE = [
  { href: "/marche/catalogue", libelle: "Place de marché", prefixes: ["/marche/catalogue"] },
  {
    href: "/marche/demandes",
    libelle: "Demandes & WhatsApp",
    prefixes: ["/marche/demandes", "/marche/demandes-b2b"],
  },
  { href: "/marche/commandes", libelle: "Mes achats", prefixes: ["/marche/commandes"] },
  { href: "/marche/listes", libelle: "Mes listes d'achat", prefixes: ["/marche/listes"] },
  { href: "/marche/boutique", libelle: "Ma boutique", prefixes: ["/marche/boutique"] },
  { href: "/marche/prix", libelle: "Cours des prix", prefixes: ["/marche/prix", "/marches"] },
  { href: "/marche/annuaire", libelle: "Annuaire", prefixes: ["/marche/annuaire"] },
] as const;

export function ongletActif(chemin: string | null | undefined): string | undefined {
  if (!chemin) return undefined;
  return ONGLETS_MARCHE.find((o) => o.prefixes.some((p) => chemin === p || chemin.startsWith(`${p}/`)))?.href;
}

/** Ce qu'un compte sans entreprise utilise : acheter et lire les prix. */
const SANS_ENTREPRISE: readonly string[] = ["/marche/catalogue", "/marche/commandes", "/marche/prix"];

/** Les onglets à montrer. Une entreprise de démonstration sans module Marché ne garde que les prix. */
export function ongletsMontres(cas: { entreprise: boolean; demo: boolean; moduleMarche: boolean }) {
  if (cas.entreprise && cas.moduleMarche) return [...ONGLETS_MARCHE];
  if (cas.demo) return ONGLETS_MARCHE.filter((o) => o.href === "/marche/prix");
  return ONGLETS_MARCHE.filter((o) => SANS_ENTREPRISE.includes(o.href));
}

/** Onglets du Marché, sur téléphone et tablette. Les compteurs d'exemple restent dans la démonstration. */
export function OngletsMarche({ children }: { children: React.ReactNode }) {
  const { estExploitationPrete, optionsEntreprise, entrepriseCourante, etatLocal, ecriture } = useDemo();
  const demo = estExploitationPrete && !ecriture;
  const chemin = usePathname();
  const ouvert = useRubriques();

  const { commandesATraiter, livraisonsEnCours, articlesPanier, nbAnnuaire } = useMemo(() => {
    if (!demo) return { commandesATraiter: 0, livraisonsEnCours: 0, articlesPanier: 0, nbAnnuaire: 0 };
    const bLocale = boutiqueEffective(etatLocal);
    const mLocale = marketplaceEffective(etatLocal);
    const livrees = new Set(etatLocal.livraisons.map((l) => l.commandeId));
    const confirmations = new Set(bLocale.confirmations);
    const notees = new Set(etatLocal.livraisons.filter((l) => l.recetteNotee).map((l) => l.commandeId));
    const toutesCmds = [...commandesLocalesEnBoutique(bLocale.bonsCommande), ...entrepriseCourante.marche.boutique.commandes];
    const enAttente = toutesCmds.filter((c) => statutEffectifCommande(c, livrees, confirmations, notees).statut !== "livree").length;

    const suivisActifsDemo = COMMANDES_SUIVI_DEMO.filter((c) => {
      const statutEff = mLocale.statutsCommandes[c.id] ?? c.statut;
      return statutEff !== "livree";
    }).length;
    const suivisActifsLocaux = mLocale.commandesAcheteur.filter((c) => c.statut !== "livree").length;

    return {
      commandesATraiter: enAttente,
      livraisonsEnCours: suivisActifsDemo + suivisActifsLocaux,
      articlesPanier: mLocale.panier.reduce((s, x) => s + x.quantite, 0),
      nbAnnuaire: entrepriseCourante.marche.annuaire.length,
    };
  }, [demo, entrepriseCourante, etatLocal]);

  const actif = ongletActif(chemin);
  const ongletsVisibles = ongletsMontres({ entreprise: estExploitationPrete, demo, moduleMarche: optionsEntreprise.modules.marcheBoutique }).filter((o) => ouvert(o.href) && !(demo && o.href === "/marche/listes"));
  // Un seul onglet n'aide personne : rien à montrer.
  if (ongletsVisibles.length < 2) return <>{children}</>;

  return (
    <>
      <div className="lg:hidden bg-surface border-b border-border sticky top-0 z-20">
        <div className="max-w-[1440px] mx-auto px-4 flex items-center gap-2 py-2">
          <nav aria-label="Navigation du Marché" className="min-w-0 w-full overflow-x-auto no-scrollbar">
            <ul className="m-0 p-0 list-none flex items-center gap-1.5">
              {ongletsVisibles.map((o) => {
                const courant = actif === o.href;
                const badge =
                  o.href === "/marche/catalogue" && articlesPanier > 0
                    ? articlesPanier
                    : o.href === "/marche/commandes" && livraisonsEnCours > 0
                      ? livraisonsEnCours
                      : o.href === "/marche/boutique" && commandesATraiter > 0
                        ? commandesATraiter
                        : o.href === "/marche/annuaire" && nbAnnuaire > 0
                          ? nbAnnuaire
                          : null;
                return (
                  <li key={o.href} className="shrink-0">
                    <Link
                      href={o.href}
                      aria-current={courant ? "page" : undefined}
                      className={`cul-focus relative shrink-0 inline-flex items-center gap-1.5 min-h-(--cible-min) px-3.5 rounded-full border text-[13px] no-underline whitespace-nowrap transition-colors ${
                        courant
                          ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                          : "border-transparent bg-sunken/70 text-muted hover:text-foreground hover:bg-sunken font-medium"
                      }`}
                    >
                      <span>{o.libelle}</span>
                      {badge !== null && (
                        <span
                          className={`inline-flex items-center justify-center min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold tabular-nums ${
                            courant
                              ? "bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)]"
                              : "bg-surface text-muted border border-border"
                          }`}
                        >
                          {badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </div>
      {children}
    </>
  );
}
