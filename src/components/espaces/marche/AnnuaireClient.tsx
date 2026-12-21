"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  ArrowRightIcon,
  DangerTriangleIcon,
  MapPointIcon,
  ShieldWarningIcon,
  UserCheckIcon,
} from "@solar-icons/react/linear";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, EtatVide, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { entrepriseActive, stocksSousSeuil } from "@/lib/demo";
import {
  LIBELLE_GROUPE,
  enrichirAnnuaire,
  type ContactAnnuaireEnrichi,
  type GroupeContact,
} from "@/lib/demo/marche";
import { BarreOutilsMarche, type FiltreActifChip, type ModeAffichageMarche } from "./BarreOutilsMarche";
import { PartenaireDrawer } from "./PartenaireDrawer";

type FiltreAnnuaire = GroupeContact | "tous";
type TriAnnuaire = "pertinence" | "nom" | "ville";

const AVATAR_TONS = ["dash-av-1", "dash-av-2", "dash-av-3", "dash-av-4", "dash-av-5"] as const;

function AnnuaireContenu() {
  const ent = entrepriseActive();
  const stocksBas = useMemo(() => stocksSousSeuil(), []);
  const annuaireEnrichi = useMemo(
    () => enrichirAnnuaire(ent.marche.annuaire, stocksBas),
    [ent.marche.annuaire, stocksBas],
  );

  const [filtre, setFiltre] = useState<FiltreAnnuaire>("tous");
  const [villeFiltre, setVilleFiltre] = useState<string>("toutes");
  const [tri, setTri] = useState<TriAnnuaire>("pertinence");
  const [recherche, setRecherche] = useState("");
  const [modeVue, setModeVue] = useState<ModeAffichageMarche>("grille");
  const [afficherKpis, setAfficherKpis] = useState(true);
  const [partenaireId, setPartenaireId] = useState<string | null>(null);

  const villes = useMemo(() => {
    const set = Array.from(new Set(annuaireEnrichi.map((c) => c.contact.ville))).sort();
    return [{ value: "toutes", label: "Toutes les villes" }, ...set.map((v) => ({ value: v, label: v }))];
  }, [annuaireEnrichi]);

  const nbFournisseurs = annuaireEnrichi.filter((c) => c.groupe === "fournisseurs").length;
  const nbAcheteurs = annuaireEnrichi.filter((c) => c.groupe === "acheteurs").length;
  const nbPrestataires = annuaireEnrichi.filter((c) => c.groupe === "prestataires").length;
  const nbPertinentsStock = annuaireEnrichi.filter((c) => c.pertinenceStockBas).length;

  const contactsFiltres = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return annuaireEnrichi
      .filter((c) => {
        if (filtre !== "tous" && c.groupe !== filtre) return false;
        if (villeFiltre !== "toutes" && c.contact.ville !== villeFiltre) return false;
        if (q) {
          const cible = `${c.nomAffiche} ${c.contact.ville} ${c.libelleType} ${c.specialites.join(" ")}`.toLowerCase();
          if (!cible.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (tri === "nom") return a.nomAffiche.localeCompare(b.nomAffiche, "fr");
        if (tri === "ville") return a.contact.ville.localeCompare(b.contact.ville, "fr");
        return Number(b.pertinenceStockBas) - Number(a.pertinenceStockBas);
      });
  }, [annuaireEnrichi, filtre, villeFiltre, recherche, tri]);

  const filtresActifs = useMemo<FiltreActifChip[]>(() => {
    const chips: FiltreActifChip[] = [];
    if (recherche.trim()) {
      chips.push({ cle: "q", libelle: `Recherche : "${recherche.trim()}"`, onRetirer: () => setRecherche("") });
    }
    if (filtre !== "tous") {
      chips.push({ cle: "grp", libelle: LIBELLE_GROUPE[filtre], onRetirer: () => setFiltre("tous") });
    }
    if (villeFiltre !== "toutes") {
      chips.push({ cle: "ville", libelle: `Ville : ${villeFiltre}`, onRetirer: () => setVilleFiltre("toutes") });
    }
    return chips;
  }, [recherche, filtre, villeFiltre]);

  const reinitialiser = () => {
    setRecherche("");
    setFiltre("tous");
    setVilleFiltre("toutes");
  };

  const partenaireSelectionne = useMemo(
    () => annuaireEnrichi.find((c) => c.contact.id === partenaireId) ?? null,
    [annuaireEnrichi, partenaireId],
  );

  const colonnesTableau: ColumnsType<ContactAnnuaireEnrichi> = [
    {
      title: "Partenaire",
      key: "nom",
      render: (_, c, index) => (
        <div className="flex items-center gap-2.5 min-w-0">
          <span className={`dash-avatar ${AVATAR_TONS[index % AVATAR_TONS.length]} w-8 h-8 text-[11px]`} aria-hidden="true">
            {c.initiales}
          </span>
          <div className="min-w-0">
            <p className="m-0 font-semibold text-foreground">{c.nomAffiche}</p>
            {c.pertinenceStockBas && (
              <span className="text-[11.5px] text-[var(--cul-feu-orange-fg)] font-medium">
                Pertinent pour stock bas
              </span>
            )}
          </div>
        </div>
      ),
    },
    {
      title: "Catégorie",
      dataIndex: "libelleType",
      key: "type",
      render: (val: string) => <span className="cul-pastille cul-teinte-reference">{val}</span>,
    },
    {
      title: "Localisation",
      key: "ville",
      render: (_, c) => (
        <span className="inline-flex items-center gap-1 text-[13px] text-muted">
          <MapPointIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>{c.contact.ville}</span>
        </span>
      ),
    },
    {
      title: "Spécialités",
      key: "specialites",
      responsive: ["lg"],
      render: (_, c) => <span className="text-[12.5px] text-muted">{c.specialites.slice(0, 2).join(" · ")}</span>,
    },
    {
      title: "Action",
      key: "action",
      align: "right",
      render: (_, c) => (
        <Button size="middle" onClick={() => setPartenaireId(c.contact.id)}>
          Voir la fiche
        </Button>
      ),
    },
  ];

  const phraseEtat =
    nbPertinentsStock > 0
      ? `${annuaireEnrichi.length} partenaires qualifiés autour de ton activité, dont ${nbPertinentsStock} utile${nbPertinentsStock > 1 ? "s" : ""} pour tes stocks sous seuil.`
      : `${annuaireEnrichi.length} fournisseurs, acheteurs et prestataires qualifiés autour de ton activité.`;

  return (
    <PageEspace large>
      <EnTeteEcran
        signature="Marché · Répertoire professionnel"
        titre="Annuaire Pro"
        etat={phraseEtat}
        action={{ libelle: "Demander à un expert", href: "/cultisia/experts/nouvelle" }}
      />

      {/* Rappel éthique & stock bas relié à Gestion */}
      <div className="grid gap-3 grid-cols-1 @3xl:grid-cols-2">
        <div className="rounded-[var(--ork-use-radius-control)] border border-border bg-surface px-3.5 py-2.5 flex items-center gap-2.5 text-[13px] text-muted">
          <ShieldWarningIcon className="w-4 h-4 text-t-brand shrink-0" aria-hidden="true" />
          <span>
            Fiches exemples de démonstration : aucun numéro affiché, aucune messagerie publique.
          </span>
        </div>

        {stocksBas.length > 0 && (
          <div className="rounded-[var(--ork-use-radius-control)] border border-border bg-surface px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[13px]">
            <span className="inline-flex items-center gap-2 text-foreground min-w-0">
              <DangerTriangleIcon className="w-4 h-4 text-[var(--cul-feu-orange-fg)] shrink-0" aria-hidden="true" />
              <span className="truncate">
                <strong>{stocksBas.length} stock{stocksBas.length > 1 ? "s" : ""} sous seuil</strong> dans Gestion ({stocksBas[0].libelle})
              </span>
            </span>
            <button
              type="button"
              onClick={() => setFiltre("fournisseurs")}
              className="cul-focus shrink-0 text-[12.5px] font-semibold text-t-brand bg-transparent border-0 cursor-pointer p-0"
            >
              Voir les fournisseurs →
            </button>
          </div>
        )}
      </div>

      {/* Ruban KPI Annuaire (masquable) */}
      {afficherKpis && (
        <section aria-label="Répartition des partenaires" className="grid gap-3 grid-cols-2 @3xl:grid-cols-4">
          <article className="dash-carte p-4 flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Partenaires</span>
            <p className="m-0 font-title font-bold text-[24px] leading-8 text-foreground font-mono-numbers tabular-nums">
              {annuaireEnrichi.length}
            </p>
            <OrigineBadge origine="estimation" simple />
          </article>
          <article className="dash-carte p-4 flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Fournisseurs</span>
            <p className="m-0 font-title font-bold text-[24px] leading-8 text-foreground font-mono-numbers tabular-nums">
              {nbFournisseurs}
            </p>
            <span className="text-[12px] text-muted">Aliments, couvoirs, intrants</span>
          </article>
          <article className="dash-carte p-4 flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Acheteurs</span>
            <p className="m-0 font-title font-bold text-[24px] leading-8 text-foreground font-mono-numbers tabular-nums">
              {nbAcheteurs}
            </p>
            <span className="text-[12px] text-muted">Débouchés commerciaux</span>
          </article>
          <article className="dash-carte p-4 flex flex-col gap-1.5">
            <span className="text-[12px] font-semibold uppercase tracking-[0.04em] text-muted">Prestataires</span>
            <p className="m-0 font-title font-bold text-[24px] leading-8 text-foreground font-mono-numbers tabular-nums">
              {nbPrestataires}
            </p>
            <span className="text-[12px] text-muted">Vétérinaires, transport, drone</span>
          </article>
        </section>
      )}

      {/* Barre d'outils unifiée */}
      <section aria-labelledby="titre-liste-annuaire" className="flex flex-col gap-3">
        <TitreSection titre={`Répertoire (${contactsFiltres.length})`} id="titre-liste-annuaire" />

        <BarreOutilsMarche<FiltreAnnuaire>
          recherche={recherche}
          onRecherche={setRecherche}
          placeholderRecherche="Nom, ville, spécialité (ex. aliment, Kpalimé, vétérinaire)…"
          ariaLabelRecherche="Rechercher dans l'annuaire professionnel"
          facettes={[
            { cle: "tous", libelle: "Tous", compteur: annuaireEnrichi.length },
            { cle: "fournisseurs", libelle: LIBELLE_GROUPE.fournisseurs, compteur: nbFournisseurs },
            { cle: "acheteurs", libelle: LIBELLE_GROUPE.acheteurs, compteur: nbAcheteurs },
            { cle: "prestataires", libelle: LIBELLE_GROUPE.prestataires, compteur: nbPrestataires },
          ]}
          facetteActive={filtre}
          onFacette={setFiltre}
          selectSecondaire={{
            valeur: villeFiltre,
            onChange: setVilleFiltre,
            options: villes,
            ariaLabel: "Filtrer par ville",
          }}
          tri={{
            valeur: tri,
            onChange: (v) => setTri(v as TriAnnuaire),
            ariaLabel: "Trier l'annuaire",
            options: [
              { value: "pertinence", label: "Tri : Pertinence stocks" },
              { value: "nom", label: "Tri : Nom (A → Z)" },
              { value: "ville", label: "Tri : Ville (A → Z)" },
            ],
          }}
          modeVue={modeVue}
          onModeVue={setModeVue}
          afficherKpis={afficherKpis}
          onToggleKpis={() => setAfficherKpis((v) => !v)}
          filtresActifs={filtresActifs}
          onReinitialiser={reinitialiser}
        />

        {contactsFiltres.length === 0 ? (
          <EtatVide
            icone={<UserCheckIcon className="w-8 h-8" />}
            pourquoi="Aucun partenaire ne correspond à cette recherche ou à ces filtres."
            action={{ libelle: "Réinitialiser les filtres", onClick: reinitialiser }}
          />
        ) : modeVue === "tableau" ? (
          <div className="dash-carte overflow-hidden">
            <Table
              columns={colonnesTableau}
              dataSource={contactsFiltres}
              rowKey={(r) => r.contact.id}
              pagination={false}
              scroll={{ x: "max-content" }}
            />
          </div>
        ) : (
          <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3" aria-live="polite">
            {contactsFiltres.map((c, index) => (
              <Carte as="li" key={c.contact.id} className="dash-carte-vive flex flex-col justify-between gap-3.5">
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`dash-avatar ${AVATAR_TONS[index % AVATAR_TONS.length]} w-10 h-10 text-[13px]`}
                        aria-hidden="true"
                      >
                        {c.initiales}
                      </span>
                      <div className="min-w-0">
                        <span className="cul-pastille cul-teinte-reference">{c.libelleType}</span>
                      </div>
                    </div>
                    <OrigineBadge origine="estimation" simple detail="Fiche exemple de démonstration." />
                  </div>

                  <div>
                    <h2 className="m-0 font-title text-[16.5px] leading-6 font-bold text-foreground">
                      {c.nomAffiche}
                    </h2>
                    <p className="m-0 mt-0.5 text-[13px] leading-5 text-muted inline-flex items-center gap-1">
                      <MapPointIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{c.contact.ville}</span>
                    </p>
                  </div>

                  {c.pertinenceStockBas && c.motifPertinence && (
                    <div className="rounded-[var(--ork-use-radius-control)] bg-sunken/70 border border-border/70 px-2.5 py-1.5 flex items-center gap-1.5 text-[12px] text-[var(--cul-feu-orange-fg)] font-medium">
                      <DangerTriangleIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                      <span>{c.motifPertinence}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-1.5">
                    {c.specialites.map((sp) => (
                      <span
                        key={sp}
                        className="text-[11.5px] font-medium px-2 py-0.5 rounded-full bg-sunken border border-border/70 text-muted"
                      >
                        {sp}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border/60">
                  {c.contact.type === "veterinaire" ? (
                    <Link
                      href="/cultisia/experts/nouvelle"
                      className="cul-focus text-[12.5px] font-semibold text-t-brand no-underline inline-flex items-center gap-1"
                    >
                      <span>Demander à un expert</span>
                      <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  ) : c.pertinenceStockBas ? (
                    <Link
                      href="/gestion/ressources"
                      className="cul-focus text-[12.5px] font-semibold text-t-brand no-underline inline-flex items-center gap-1"
                    >
                      <span>Voir stock bas</span>
                      <ArrowRightIcon className="w-3.5 h-3.5" aria-hidden="true" />
                    </Link>
                  ) : (
                    <span className="text-[12px] text-muted">Mise en relation pro</span>
                  )}

                  <Button size="middle" onClick={() => setPartenaireId(c.contact.id)}>
                    Voir la fiche
                  </Button>
                </div>
              </Carte>
            ))}
          </ul>
        )}
      </section>

      <PartenaireDrawer
        partenaire={partenaireSelectionne}
        stocksBas={stocksBas}
        onFermer={() => setPartenaireId(null)}
      />
    </PageEspace>
  );
}

export default function AnnuaireClient() {
  return <SiDemo>{() => <AnnuaireContenu />}</SiDemo>;
}
