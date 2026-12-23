"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Drawer, Input, Select } from "antd";
import {
  AltArrowLeftIcon,
  AltArrowRightIcon,
  ArrowRightIcon,
  BagCheckIcon,
  CloseCircleIcon,
  FilterIcon,
  MagnifierIcon,
  MapPointIcon,
  RestartIcon,
  StarsIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { formatFcfa, formatNombre, type Membre } from "@/lib/demo";
import {
  CATEGORIES_MARCHE,
  COMMANDES_SUIVI_DEMO,
  OFFRES_CATALOGUE_MARCHE,
  ROLES_ACTEURS_MARCHE,
  type CategorieMarcheId,
  type OffreMarche,
  type PaysUemoa,
  type RoleActeurMarche,
  type VarianteOffre,
} from "@/lib/demo/marche-catalogue";
import { LISTE_PAYS_UEMOA, PAYS_UEMOA_CONFIG } from "@/lib/marche/whatsapp-kit";
import {
  ajouterAuPanierLocal,
  basculerFavoriLocal,
  boutiqueEffective,
  marketplaceEffective,
  modifierQtePanierLocal,
  passerCommandeAcheteurLocal,
  viderPanierLocal,
  type CommandeAcheteurLocale,
} from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import { CarteProduitMarche } from "./CarteProduitMarche";
import { FicheProduitDrawer } from "./FicheProduitDrawer";
import { ListeAchatsDrawer } from "./ListeAchatsDrawer";
import { PanierCheckoutDrawer } from "./PanierCheckoutDrawer";
import { PasserelleCultiplanBandeau } from "./PasserelleCultiplanBandeau";
import "./marche.css";

type FiltreDispo = "toutes" | "en_stock" | "promo" | "a_venir";
type TriCatalogue = "recommandes" | "prix_asc" | "prix_desc" | "note" | "remise";

const LOTS_PAR_PAGE = 9;

function CatalogueContenu({ membre }: { membre: Membre }) {
  void membre;
  const { entrepriseCourante, etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const ent = entrepriseCourante;

  const [recherche, setRecherche] = useState("");
  const [categorie, setCategorie] = useState<CategorieMarcheId>("toutes");
  const [paysFiltre, setPaysFiltre] = useState<PaysUemoa | "tous">("tous");
  const [roleFiltre, setRoleFiltre] = useState<RoleActeurMarche | "tous">("tous");
  const [dispo, setDispo] = useState<FiltreDispo>("toutes");
  const [region, setRegion] = useState<string>("toutes");
  const [plafondPrix, setPlafondPrix] = useState<number | null>(null);
  const [noteMin, setNoteMin] = useState<number | null>(null);
  const [tri, setTri] = useState<TriCatalogue>("recommandes");
  const [page, setPage] = useState(1);
  const [filtresMobilesOuverts, setFiltresMobilesOuverts] = useState(false);

  const [variantesChoisies, setVariantesChoisies] = useState<Record<string, string>>({});
  const [offreDetailId, setOffreDetailId] = useState<string | null>(() => {
    if (typeof window === "undefined") return null;
    return new URLSearchParams(window.location.search).get("offre");
  });
  const [listePartageeIds, setListePartageeIds] = useState<string[]>(() => {
    if (typeof window === "undefined") return [];
    const raw = new URLSearchParams(window.location.search).get("liste");
    return raw ? raw.split(",").map((x) => x.trim()).filter(Boolean) : [];
  });
  const [panierOuvert, setPanierOuvert] = useState(false);
  const [listeOuverte, setListeOuverte] = useState(false);

  const nomEnt = ent?.entreprise?.nom ?? "Domaine de Kloto";
  const villeEnt = ent?.entreprise?.localisation?.ville ?? "Kpalimé";
  const [siteLivraisonSelectionne, setSiteLivraisonSelectionne] = useState<string>(
    marketplaceEffective(etatLocal).adresseLivraison ??
      (ent.sites[0] ? `${nomEnt} · ${ent.sites[0].nom}` : `${nomEnt} · ${villeEnt}`),
  );

  const mLocale = marketplaceEffective(etatLocal);
  const bLocale = boutiqueEffective(etatLocal);

  const sitesLivraison = useMemo(() => {
    const base = ent.sites.map((s) => `${ent.entreprise.nom} · ${s.nom}`);
    const villes = ["Kpalimé Centre", "Atakpamé Marché", "Lomé Port / Tokoin"];
    return Array.from(new Set([...base, ...villes]));
  }, [ent.entreprise.nom, ent.sites]);

  // Fusion dynamique : catalogue de base ajusté par les prix/visibilités/remises de Ma boutique + nouveaux produits ajoutés par le vendeur
  const toutesLesOffres = useMemo<OffreMarche[]>(() => {
    const base = OFFRES_CATALOGUE_MARCHE.filter((o) => {
      if (o.produitBoutiqueId && bLocale.masques[o.produitBoutiqueId]) {
        return false;
      }
      return true;
    }).map((o) => {
      if (!o.produitBoutiqueId) return o;
      const prixPerso = bLocale.prixPersonnalises[o.produitBoutiqueId];
      const remisePerso = mLocale.remises[o.produitBoutiqueId] ?? o.remisePct;
      if (!prixPerso && remisePerso === o.remisePct) return o;

      const variantes = o.variantes.map((v) => {
        const baseBrut = prixPerso ? Math.round(prixPerso * v.poidsKg) : v.prixFcfa;
        const avecRemise =
          remisePerso && remisePerso > 0
            ? Math.round(baseBrut * (1 - remisePerso / 100))
            : baseBrut;
        return {
          ...v,
          prixFcfa: avecRemise,
          prixBarreFcfa: remisePerso && remisePerso > 0 ? baseBrut : v.prixBarreFcfa,
        };
      });
      return { ...o, variantes, remisePct: remisePerso };
    });

    const ajoutsVendeur: OffreMarche[] = mLocale.produitsAjoutes
      .filter((p) => (mLocale.enVitrine[p.id] ?? p.enVitrine) && !bLocale.masques[p.id])
      .map((p) => {
        const remise = mLocale.remises[p.id] ?? p.remise_pct;
        const prix5Brut = p.prix_fcfa_kg * 5;
        const prix25Brut = p.prix_fcfa_kg * 25;
        const coef = remise && remise > 0 ? 1 - remise / 100 : 1;
        return {
          id: p.id,
          produitBoutiqueId: p.id,
          titre: p.libelle,
          categorie: p.categorie,
          description: p.description,
          image: p.image,
          galerie: [p.image],
          vendeur: {
            id: ent.entreprise.id,
            nom: ent.entreprise.nom,
            ville: ent.entreprise.localisation.ville,
            region: ent.entreprise.localisation.region,
            verifie: true,
            note: 4.9,
            nbAvis: 12,
            estMonEntreprise: true,
          },
          variantes: [
            {
              id: `${p.id}-5kg`,
              libelle: "Lot 5 kg",
              poidsKg: 5,
              prixFcfa: Math.round(prix5Brut * coef),
              prixBarreFcfa: remise && remise > 0 ? prix5Brut : undefined,
            },
            {
              id: `${p.id}-25kg`,
              libelle: "Sac 25 kg",
              poidsKg: 25,
              prixFcfa: Math.round(prix25Brut * coef),
              prixBarreFcfa: remise && remise > 0 ? prix25Brut : undefined,
            },
          ],
          prixUnitaireRefFcfaKg: p.prix_fcfa_kg,
          remisePct: remise,
          stockDisponibleKg: p.stock_kg,
          statutStock: p.stock_kg > 20 ? "en_stock" : p.stock_kg > 0 ? "stock_bas" : "epuise",
          delaiLivraison: p.delaiLivraison,
          specs: [
            { label: "Origine", valeur: `${ent.entreprise.nom} (${ent.entreprise.localisation.ville})` },
            { label: "Stock déclaré", valeur: `${formatNombre(p.stock_kg)} kg` },
            { label: "Tarif unitaire", valeur: `${formatFcfa(p.prix_fcfa_kg)}/kg` },
            ...(p.substanceActive ? [{ label: "Substance active", valeur: p.substanceActive }] : []),
            ...(p.darJours !== undefined ? [{ label: "DAR (Délai Avant Récolte)", valeur: `${p.darJours} jours` }] : []),
            ...(p.chaineFroid ? [{ label: "Transport", valeur: "Chaîne du froid requise (+4 °C)" }] : []),
            ...(p.consigneLibelle ? [{ label: "Consigne", valeur: `${p.consigneLibelle} (${formatFcfa(p.consigneFcfa ?? 0)})` }] : []),
          ],
          poidsVariable: p.poidsVariable,
          preventeJours: p.preventeJours,
          avis: [],
          originePrix: "saisie",
        };
      });

    return [...ajoutsVendeur, ...base];
  }, [
    bLocale.masques,
    bLocale.prixPersonnalises,
    ent.entreprise.id,
    ent.entreprise.localisation.region,
    ent.entreprise.localisation.ville,
    ent.entreprise.nom,
    mLocale.enVitrine,
    mLocale.produitsAjoutes,
    mLocale.remises,
  ]);

  const regionsDisponibles = useMemo(
    () => Array.from(new Set(toutesLesOffres.map((o) => o.vendeur.region))),
    [toutesLesOffres],
  );

  const offresFiltrees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    const liste = toutesLesOffres.filter((o) => {
      if (categorie !== "toutes" && o.categorie !== categorie) return false;
      const paysOffre = o.pays ?? o.vendeur.pays ?? "TG";
      if (paysFiltre !== "tous" && paysOffre !== paysFiltre) return false;
      if (roleFiltre !== "tous" && o.roleActeur !== roleFiltre) return false;
      if (region !== "toutes" && o.vendeur.region !== region) return false;
      if (dispo === "en_stock" && o.statutStock !== "en_stock" && o.statutStock !== "stock_bas") {
        return false;
      }
      if (dispo === "promo" && (!o.remisePct || o.remisePct <= 0)) return false;
      if (dispo === "a_venir" && o.statutStock !== "a_venir") return false;
      if (noteMin !== null && o.vendeur.note < noteMin) return false;
      const prixBase = o.variantes[0]?.prixFcfa ?? 0;
      if (plafondPrix !== null && prixBase > plafondPrix) return false;
      if (q) {
        const hay = `${o.titre} ${o.description} ${o.vendeur.nom} ${o.vendeur.ville}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...liste].sort((a, b) => {
      const pa = a.variantes[0]?.prixFcfa ?? 0;
      const pb = b.variantes[0]?.prixFcfa ?? 0;
      if (tri === "prix_asc") return pa - pb;
      if (tri === "prix_desc") return pb - pa;
      if (tri === "note") return b.vendeur.note - a.vendeur.note;
      if (tri === "remise") return (b.remisePct ?? 0) - (a.remisePct ?? 0);
      return 0;
    });
  }, [
    categorie,
    dispo,
    noteMin,
    paysFiltre,
    plafondPrix,
    recherche,
    region,
    roleFiltre,
    toutesLesOffres,
    tri,
  ]);

  const totalPages = Math.max(1, Math.ceil(offresFiltrees.length / LOTS_PAR_PAGE));
  const pageCourante = Math.min(page, totalPages);
  const offresPaginees = useMemo(() => {
    const debut = (pageCourante - 1) * LOTS_PAR_PAGE;
    return offresFiltrees.slice(debut, debut + LOTS_PAR_PAGE);
  }, [offresFiltrees, pageCourante]);

  const compteursCategories = useMemo(() => {
    const map: Record<string, number> = { toutes: toutesLesOffres.length };
    toutesLesOffres.forEach((o) => {
      map[o.categorie] = (map[o.categorie] ?? 0) + 1;
    });
    return map;
  }, [toutesLesOffres]);

  const nbArticlesPanier = useMemo(
    () => mLocale.panier.reduce((s, x) => s + x.quantite, 0),
    [mLocale.panier],
  );
  const totalPanier = useMemo(
    () => mLocale.panier.reduce((s, x) => s + x.prixUnitaireFcfa * x.quantite, 0),
    [mLocale.panier],
  );

  const commandesEnCoursCount = useMemo(() => {
    const activesDemo = COMMANDES_SUIVI_DEMO.filter(
      (c) => (mLocale.statutsCommandes[c.id] ?? c.statut) !== "livree",
    ).length;
    const activesLocales = mLocale.commandesAcheteur.filter((c) => c.statut !== "livree").length;
    return activesDemo + activesLocales;
  }, [mLocale.commandesAcheteur, mLocale.statutsCommandes]);

  const offreDetail = useMemo(
    () => (offreDetailId ? toutesLesOffres.find((o) => o.id === offreDetailId) ?? null : null),
    [offreDetailId, toutesLesOffres],
  );

  function ajouterLigne(offre: OffreMarche, variante: VarianteOffre, quantite: number) {
    modifier((e) =>
      ajouterAuPanierLocal(e, {
        offreId: offre.id,
        varianteId: variante.id,
        titre: offre.titre,
        image: offre.image,
        varianteLibelle: variante.libelle,
        poidsKg: variante.poidsKg,
        prixUnitaireFcfa: variante.prixFcfa,
        vendeurNom: offre.vendeur.nom,
        quantite,
      }),
    );
  }

  function reinitialiserFiltres() {
    setRecherche("");
    setCategorie("toutes");
    setPaysFiltre("tous");
    setRoleFiltre("tous");
    setDispo("toutes");
    setRegion("toutes");
    setPlafondPrix(null);
    setNoteMin(null);
    setTri("recommandes");
    setPage(1);
  }

  const nbFiltresActifs =
    (recherche.trim() ? 1 : 0) +
    (categorie !== "toutes" ? 1 : 0) +
    (paysFiltre !== "tous" ? 1 : 0) +
    (roleFiltre !== "tous" ? 1 : 0) +
    (dispo !== "toutes" ? 1 : 0) +
    (region !== "toutes" ? 1 : 0) +
    (plafondPrix !== null ? 1 : 0) +
    (noteMin !== null ? 1 : 0);

  const aFiltresActifs = nbFiltresActifs > 0;

  const panneauFacettes = (
    <div className="space-y-4">
      <div className="marche-filter-group">
        <div className="flex items-center justify-between mb-2">
          <h3 className="text-[12px] font-bold uppercase tracking-wider text-muted m-0">
            Rayons &amp; catégories
          </h3>
          {categorie !== "toutes" && (
            <button
              type="button"
              onClick={() => {
                setCategorie("toutes");
                setPage(1);
              }}
              className="text-[11.5px] font-semibold text-t-brand hover:underline bg-transparent border-0 p-0 cursor-pointer"
            >
              Tout voir
            </button>
          )}
        </div>
        <div className="space-y-1">
          {CATEGORIES_MARCHE.map((cat) => {
            const actif = categorie === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={actif}
                onClick={() => {
                  setCategorie(cat.id);
                  setPage(1);
                }}
                className={`cul-focus w-full min-h-(--cible-min) px-3 py-1.5 rounded-xl border text-left flex items-center justify-between gap-2 text-[13px] transition-colors cursor-pointer ${
                  actif
                    ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                    : "border-transparent bg-transparent text-foreground hover:bg-sunken/70"
                }`}
              >
                <span className="truncate">{cat.libelle}</span>
                <span
                  className={`text-[11px] font-mono-numbers tabular-nums shrink-0 px-1.5 py-0.5 rounded-full ${
                    actif
                      ? "bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)] font-semibold"
                      : "text-muted"
                  }`}
                >
                  {compteursCategories[cat.id] ?? 0}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="marche-filter-group">
        <h3 className="text-[12px] font-bold uppercase tracking-wider text-muted m-0 mb-2">
          Pays (UEMOA &amp; Guinée)
        </h3>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-pressed={paysFiltre === "tous"}
            onClick={() => {
              setPaysFiltre("tous");
              setPage(1);
            }}
            className={`cul-focus min-h-8 px-2.5 py-1 rounded-full text-[12px] border transition-colors cursor-pointer ${
              paysFiltre === "tous"
                ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            Tous
          </button>
          {LISTE_PAYS_UEMOA.map((p) => {
            const actif = paysFiltre === p.code;
            return (
              <button
                key={p.code}
                type="button"
                aria-pressed={actif}
                onClick={() => {
                  setPaysFiltre(p.code);
                  setPage(1);
                }}
                className={`cul-focus min-h-8 px-2.5 py-1 rounded-full text-[12px] border transition-colors cursor-pointer ${
                  actif
                    ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {p.nom}
              </button>
            );
          })}
        </div>
      </div>

      <div className="marche-filter-group">
        <h3 className="text-[12px] font-bold uppercase tracking-wider text-muted m-0 mb-2">
          Profil d&apos;acteur
        </h3>
        <div className="space-y-1">
          <button
            type="button"
            aria-pressed={roleFiltre === "tous"}
            onClick={() => {
              setRoleFiltre("tous");
              setPage(1);
            }}
            className={`cul-focus w-full min-h-8 px-2.5 py-1 rounded-xl border text-left text-[12.5px] transition-colors cursor-pointer ${
              roleFiltre === "tous"
                ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                : "border-transparent bg-transparent text-foreground hover:bg-sunken/70"
            }`}
          >
            Tous les acteurs
          </button>
          {(Object.keys(ROLES_ACTEURS_MARCHE) as RoleActeurMarche[]).map((cle) => {
            const actif = roleFiltre === cle;
            return (
              <button
                key={cle}
                type="button"
                aria-pressed={actif}
                onClick={() => {
                  setRoleFiltre(cle);
                  setPage(1);
                }}
                className={`cul-focus w-full min-h-8 px-2.5 py-1 rounded-xl border text-left text-[12.5px] transition-colors cursor-pointer ${
                  actif
                    ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                    : "border-transparent bg-transparent text-foreground hover:bg-sunken/70"
                }`}
              >
                {ROLES_ACTEURS_MARCHE[cle]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="marche-filter-group">
        <h3 className="text-[12px] font-bold uppercase tracking-wider text-muted m-0 mb-2">
          Budget par lot
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: "Tout budget", val: null },
            { label: "≤ 5 000 F", val: 5000 },
            { label: "≤ 15 000 F", val: 15000 },
            { label: "≤ 30 000 F", val: 30000 },
          ].map((b) => {
            const actif = plafondPrix === b.val;
            return (
              <button
                key={b.label}
                type="button"
                aria-pressed={actif}
                onClick={() => {
                  setPlafondPrix(b.val);
                  setPage(1);
                }}
                className={`cul-focus min-h-8 px-2.5 py-1 rounded-full text-[12px] border transition-colors cursor-pointer ${
                  actif
                    ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {b.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="marche-filter-group">
        <h3 className="text-[12px] font-bold uppercase tracking-wider text-muted m-0 mb-2">
          Disponibilité
        </h3>
        <div className="space-y-1">
          {(
            [
              { id: "toutes", label: "Toutes les offres" },
              { id: "en_stock", label: "En stock immédiat" },
              { id: "promo", label: "Promotions actives" },
              { id: "a_venir", label: "Récoltes à venir" },
            ] as const
          ).map((f) => {
            const actif = dispo === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={actif}
                onClick={() => {
                  setDispo(f.id);
                  setPage(1);
                }}
                className={`cul-focus w-full min-h-(--cible-min) px-3 py-1.5 rounded-xl border text-left text-[13px] transition-colors cursor-pointer ${
                  actif
                    ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                    : "border-transparent bg-transparent text-foreground hover:bg-sunken/70"
                }`}
              >
                {f.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="marche-filter-group">
        <h3 className="text-[12px] font-bold uppercase tracking-wider text-muted m-0 mb-2">
          Note producteur
        </h3>
        <div className="flex flex-wrap gap-1.5">
          {[
            { label: "Toutes", val: null },
            { label: "★ 4.8 et +", val: 4.8 },
            { label: "★ 4.5 et +", val: 4.5 },
          ].map((n) => {
            const actif = noteMin === n.val;
            return (
              <button
                key={n.label}
                type="button"
                aria-pressed={actif}
                onClick={() => {
                  setNoteMin(n.val);
                  setPage(1);
                }}
                className={`cul-focus min-h-8 px-2.5 py-1 rounded-full text-[12px] border transition-colors cursor-pointer ${
                  actif
                    ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {n.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="marche-filter-group">
        <h3 className="text-[12px] font-bold uppercase tracking-wider text-muted m-0 mb-2">
          Région de production
        </h3>
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            aria-pressed={region === "toutes"}
            onClick={() => {
              setRegion("toutes");
              setPage(1);
            }}
            className={`cul-focus min-h-8 px-2.5 py-1 rounded-full text-[12px] border transition-colors cursor-pointer ${
              region === "toutes"
                ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                : "border-border bg-surface text-muted hover:text-foreground"
            }`}
          >
            Toutes
          </button>
          {regionsDisponibles.map((reg) => {
            const actif = region === reg;
            return (
              <button
                key={reg}
                type="button"
                aria-pressed={actif}
                onClick={() => {
                  setRegion(reg);
                  setPage(1);
                }}
                className={`cul-focus min-h-8 px-2.5 py-1 rounded-full text-[12px] border transition-colors cursor-pointer ${
                  actif
                    ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                    : "border-border bg-surface text-muted hover:text-foreground"
                }`}
              >
                {reg}
              </button>
            );
          })}
        </div>
      </div>

      {aFiltresActifs && (
        <div className="pt-2">
          <Button block onClick={reinitialiserFiltres} icon={<RestartIcon className="w-4 h-4" />}>
            Réinitialiser les filtres
          </Button>
        </div>
      )}
    </div>
  );

  const debutAffichage = offresFiltrees.length === 0 ? 0 : (pageCourante - 1) * LOTS_PAR_PAGE + 1;
  const finAffichage = Math.min(offresFiltrees.length, pageCourante * LOTS_PAR_PAGE);

  return (
    <PageEspace large>
      {/* Barre supérieure unifiée Place de marché (façon Shop ab08f2 : Lieu + Catégorie|Recherche + Liste + Panier) */}
      <section className="marche-shell-bar p-3 sm:p-4 space-y-2.5 min-w-0" aria-label="Outils Place de marché">
        <div className="flex flex-col lg:flex-row lg:items-center gap-2.5 min-w-0">
          {/* Point de livraison */}
          <div className="flex items-center gap-2 min-w-0 lg:w-[205px] lg:shrink-0">
            <MapPointIcon className="w-4 h-4 text-t-brand shrink-0" aria-hidden="true" />
            <Select
              aria-label="Lieu de livraison"
              value={siteLivraisonSelectionne}
              onChange={setSiteLivraisonSelectionne}
              options={sitesLivraison.map((s) => ({ label: s, value: s }))}
              className="min-w-0 flex-1 w-full"
            />
          </div>

          {/* Sélecteur rayon + champ de recherche réunis */}
          <div className="marche-search-join flex-1 min-w-0">
            <div className="hidden sm:flex items-center border-r border-border shrink-0">
              <Select
                aria-label="Rayon rapide"
                value={categorie}
                onChange={(val) => {
                  setCategorie(val as CategorieMarcheId);
                  setPage(1);
                }}
                options={CATEGORIES_MARCHE.map((c) => ({ label: c.libelle, value: c.id }))}
                className="marche-search-select w-[140px]"
              />
            </div>
            <Input
              allowClear
              value={recherche}
              onChange={(e) => {
                setRecherche(e.target.value);
                setPage(1);
              }}
              placeholder="Rechercher un produit, intrant ou producteur…"
              prefix={<MagnifierIcon className="w-4 h-4 text-muted" aria-hidden="true" />}
              className="marche-search-input flex-1 min-w-0"
              aria-label="Rechercher un lot sur la place de marché"
            />
          </div>

          {/* Actions acheteur : Liste & Panier */}
          <div className="flex items-center gap-2 shrink-0">
            <Button
              onClick={() => setListeOuverte(true)}
              icon={<StarsIcon className="w-4 h-4 text-[var(--cul-amber-fg)]" />}
              className="font-semibold flex-1 sm:flex-initial min-h-(--cible-tactile)"
            >
              Ma liste ({mLocale.favoris.length})
            </Button>

            <Button
              type="primary"
              onClick={() => setPanierOuvert(true)}
              icon={<BagCheckIcon className="w-4 h-4" />}
              className="font-semibold flex-1 sm:flex-initial min-h-(--cible-tactile)"
            >
              <span>Panier ({nbArticlesPanier})</span>
              {totalPanier > 0 && (
                <span className="hidden sm:inline tabular-nums ml-1">· {formatFcfa(totalPanier)}</span>
              )}
            </Button>
          </div>
        </div>

        {/* Bandeau utilitaire discret sur 1 ligne : Remise active + suivi livraisons + lien vendeur */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-[12px]">
          <div className="flex flex-wrap items-center gap-2 text-muted">
            <span className="font-semibold text-foreground">Place de marché · Direct producteurs</span>
            <span aria-hidden="true">·</span>
            <span>
              Code avantage <strong className="text-t-brand font-semibold">CULTISO10</strong> (-10 %)
            </span>
            {commandesEnCoursCount > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <Link
                  href="/marche/commandes"
                  className="cul-focus no-underline inline-flex items-center gap-1 font-semibold text-t-brand hover:underline"
                >
                  <span>
                    {commandesEnCoursCount} livraison{commandesEnCoursCount > 1 ? "s" : ""} en direct
                  </span>
                  <ArrowRightIcon className="w-3 h-3" />
                </Link>
              </>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/marche/demandes"
              className="cul-focus no-underline inline-flex items-center gap-1 font-semibold text-[var(--cul-amber-fg)] hover:underline"
            >
              <span>Demandes #JeCherche &amp; WhatsApp</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
            <Link
              href="/marche/boutique"
              className="cul-focus no-underline inline-flex items-center gap-1 font-semibold text-t-brand hover:underline"
            >
              <span>Vendre mes récoltes (Ma boutique)</span>
              <ArrowRightIcon className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>
      </section>

      {/* Bandeau Liste d'achats partagée (?liste=id1,id2...) gérant -> propriétaire */}
      {listePartageeIds.length > 0 && (
        <Carte className="p-3.5 flex flex-wrap items-center justify-between gap-3 border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/40">
          <div className="text-[13px]">
            <strong className="text-t-brand">Liste d&apos;achats partagée ({listePartageeIds.length} article(s))</strong>{" "}
            <span className="text-muted">
              — Préparée pour validation rapide et ajout groupé au panier.
            </span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              type="primary"
              onClick={() => {
                const selection = toutesLesOffres.filter((o) => listePartageeIds.includes(o.id));
                modifier((etat) => {
                  let courant = etat;
                  for (const o of selection) {
                    const v = o.variantes[0];
                    if (!v) continue;
                    courant = ajouterAuPanierLocal(courant, {
                      offreId: o.id,
                      varianteId: v.id,
                      titre: o.titre,
                      image: o.image,
                      varianteLibelle: v.libelle,
                      poidsKg: v.poidsKg,
                      prixUnitaireFcfa: v.prixFcfa,
                      vendeurNom: o.vendeur.nom,
                      quantite: 1,
                    });
                  }
                  return courant;
                });
                setPanierOuvert(true);
              }}
            >
              Tout ajouter au panier partagé
            </Button>
            <Button onClick={() => setListePartageeIds([])}>Masquer</Button>
          </div>
        </Carte>
      )}

      {/* Passerelle Projets & Gestion → Panier en 1 clic */}
      <PasserelleCultiplanBandeau
        offres={toutesLesOffres}
        onAjouterBesoinsPanier={(lignes) => {
          modifier((etat) => {
            let courant = etat;
            for (const l of lignes) {
              courant = ajouterAuPanierLocal(courant, {
                offreId: l.offre.id,
                varianteId: l.variante.id,
                titre: l.offre.titre,
                image: l.offre.image,
                varianteLibelle: l.variante.libelle,
                poidsKg: l.variante.poidsKg,
                prixUnitaireFcfa: l.variante.prixFcfa,
                vendeurNom: l.offre.vendeur.nom,
                quantite: l.quantite,
              });
            }
            return courant;
          });
        }}
        onOuvrirPanier={() => setPanierOuvert(true)}
      />

      {/* Ruban compact de pilules Rayons (remplace les grosses tuiles tout en gardant un scan visuel immédiat) */}
      <nav aria-label="Rayons rapides" className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
        {CATEGORIES_MARCHE.map((cat) => {
          const actif = categorie === cat.id;
          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={actif}
              onClick={() => {
                setCategorie(cat.id);
                setPage(1);
              }}
              className={`cul-focus shrink-0 min-h-(--cible-tactile) pl-1.5 pr-3 py-1 rounded-full border inline-flex items-center gap-2 text-[12.5px] transition-colors cursor-pointer whitespace-nowrap ${
                actif
                  ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                  : "bg-surface border-border text-foreground hover:bg-sunken/70 font-medium"
              }`}
            >
              <img
                src={cat.image}
                alt=""
                aria-hidden="true"
                className="w-7 h-7 rounded-full object-cover border border-border/60 shrink-0"
              />
              <span>{cat.libelle}</span>
              <span
                className={`text-[11px] font-mono-numbers tabular-nums px-1.5 py-0.5 rounded-full ${
                  actif
                    ? "bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)] font-semibold"
                    : "bg-sunken text-muted"
                }`}
              >
                {compteursCategories[cat.id] ?? 0}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Corps 2 colonnes Shop (Rail Filtres Gauche + Grille Produits Droite dès le haut de l'écran) */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-5 items-start">
        <aside className="hidden lg:block sticky top-[68px]">
          <Carte className="p-4">
            <div className="flex items-center justify-between mb-3">
              <h2 className="font-title font-bold text-[15px] text-foreground m-0">
                Filtres catalogue
              </h2>
              {aFiltresActifs && (
                <button
                  type="button"
                  onClick={reinitialiserFiltres}
                  className="text-[12px] font-semibold text-t-brand hover:underline bg-transparent border-0 p-0 cursor-pointer"
                >
                  Effacer
                </button>
              )}
            </div>
            {panneauFacettes}
          </Carte>
        </aside>

        {/* Zone principale Catalogue */}
        <div className="space-y-4 min-w-0">
          {/* En-tête de résultats + tri (style ab08f2) */}
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="lg:hidden">
                <Button
                  className="min-h-(--cible-tactile) font-semibold"
                  icon={<FilterIcon className="w-4 h-4" />}
                  onClick={() => setFiltresMobilesOuverts(true)}
                >
                  Filtres{nbFiltresActifs > 0 ? ` (${nbFiltresActifs})` : ""}
                </Button>
              </div>
              <span className="text-[13.5px] text-muted">
                Affichage{" "}
                <strong className="text-foreground font-mono-numbers tabular-nums">
                  {debutAffichage}–{finAffichage}
                </strong>{" "}
                sur{" "}
                <strong className="text-foreground font-mono-numbers tabular-nums">
                  {offresFiltrees.length}
                </strong>{" "}
                lot{offresFiltrees.length > 1 ? "s" : ""}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[12.5px] text-muted hidden sm:inline">Trier par :</span>
              <Select
                aria-label="Trier les lots"
                value={tri}
                onChange={(v) => setTri(v as TriCatalogue)}
                className="min-w-[185px]"
                options={[
                  { label: "Recommandés", value: "recommandes" },
                  { label: "Prix croissant", value: "prix_asc" },
                  { label: "Prix décroissant", value: "prix_desc" },
                  { label: "Meilleures notes", value: "note" },
                  { label: "Plus fortes remises", value: "remise" },
                ]}
              />
            </div>
          </div>

          {/* Barre Filtres actifs (style ab08f2 : pilules retirables + Tout effacer) */}
          {aFiltresActifs && (
            <div className="flex flex-wrap items-center gap-2" aria-label="Filtres actifs">
              <span className="text-[12px] font-medium text-muted">Filtres actifs :</span>
              {recherche.trim() && (
                <button
                  type="button"
                  onClick={() => setRecherche("")}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>&quot;{recherche.trim()}&quot;</span>
                  <CloseCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {categorie !== "toutes" && (
                <button
                  type="button"
                  onClick={() => setCategorie("toutes")}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>{CATEGORIES_MARCHE.find((c) => c.id === categorie)?.libelle}</span>
                  <CloseCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {paysFiltre !== "tous" && (
                <button
                  type="button"
                  onClick={() => setPaysFiltre("tous")}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>{PAYS_UEMOA_CONFIG[paysFiltre].nom}</span>
                  <CloseCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {roleFiltre !== "tous" && (
                <button
                  type="button"
                  onClick={() => setRoleFiltre("tous")}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>{ROLES_ACTEURS_MARCHE[roleFiltre]}</span>
                  <CloseCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {dispo !== "toutes" && (
                <button
                  type="button"
                  onClick={() => setDispo("toutes")}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>
                    {dispo === "en_stock" ? "En stock" : dispo === "promo" ? "Promotions" : "À venir"}
                  </span>
                  <CloseCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {plafondPrix !== null && (
                <button
                  type="button"
                  onClick={() => setPlafondPrix(null)}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>≤ {formatNombre(plafondPrix)} F</span>
                  <CloseCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {noteMin !== null && (
                <button
                  type="button"
                  onClick={() => setNoteMin(null)}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>★ {noteMin.toFixed(1)}+</span>
                  <CloseCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              {region !== "toutes" && (
                <button
                  type="button"
                  onClick={() => setRegion("toutes")}
                  className="cul-focus marche-pill-filtre"
                >
                  <span>{region}</span>
                  <CloseCircleIcon className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
              <button
                type="button"
                onClick={reinitialiserFiltres}
                className="cul-focus text-[12px] font-semibold text-t-brand hover:underline bg-transparent border-0 px-1.5 py-1 cursor-pointer"
              >
                Tout effacer
              </button>
            </div>
          )}

          {/* Grille Produits */}
          {offresPaginees.length === 0 ? (
            <EtatVide
              pourquoi="Aucun lot ne correspond à ces filtres. Élargissez votre budget, changez de rayon ou réinitialisez la recherche."
              action={{ libelle: "Réinitialiser les filtres", onClick: reinitialiserFiltres }}
            />
          ) : (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
                {offresPaginees.map((offre) => {
                  const varianteActiveId =
                    variantesChoisies[offre.id] ?? offre.variantes[0]?.id;
                  const variante =
                    offre.variantes.find((v) => v.id === varianteActiveId) ?? offre.variantes[0];
                  const lignePanier = mLocale.panier.find(
                    (x) => x.offreId === offre.id && x.varianteId === variante?.id,
                  );
                  const estFavori = mLocale.favoris.includes(offre.id);

                  return (
                    <CarteProduitMarche
                      key={offre.id}
                      offre={offre}
                      variante={variante}
                      lignePanier={lignePanier}
                      estFavori={estFavori}
                      onChoisirVariante={(vid) =>
                        setVariantesChoisies((prev) => ({ ...prev, [offre.id]: vid }))
                      }
                      onOuvrirDetail={() => setOffreDetailId(offre.id)}
                      onBasculerFavori={() => modifier((e) => basculerFavoriLocal(e, offre.id))}
                      onAjouterPanier={(v) => ajouterLigne(offre, v, 1)}
                      onModifierQtePanier={(v, qte) =>
                        modifier((e) => modifierQtePanierLocal(e, offre.id, v.id, qte))
                      }
                    />
                  );
                })}
              </div>

              {totalPages > 1 && (
                <nav
                  aria-label="Pagination du catalogue"
                  className="pt-2 flex items-center justify-center gap-1.5"
                >
                  <button
                    type="button"
                    disabled={pageCourante <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    aria-label="Page précédente"
                    className="cul-focus w-(--cible-tactile) h-(--cible-tactile) rounded-full border border-border bg-surface text-foreground flex items-center justify-center disabled:opacity-40 cursor-pointer hover:bg-sunken transition-colors"
                  >
                    <AltArrowLeftIcon className="w-4 h-4" />
                  </button>
                  {Array.from({ length: totalPages }).map((_, idx) => {
                    const num = idx + 1;
                    const actif = num === pageCourante;
                    return (
                      <button
                        key={num}
                        type="button"
                        aria-current={actif ? "page" : undefined}
                        onClick={() => setPage(num)}
                        className={`cul-focus w-(--cible-tactile) h-(--cible-tactile) rounded-full text-[13px] font-mono-numbers tabular-nums border flex items-center justify-center cursor-pointer transition-colors ${
                          actif
                            ? "bg-[var(--cul-brand-solid)] border-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)] font-bold"
                            : "bg-surface border-border text-foreground hover:bg-sunken font-medium"
                        }`}
                      >
                        {num}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    disabled={pageCourante >= totalPages}
                    onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                    aria-label="Page suivante"
                    className="cul-focus w-(--cible-tactile) h-(--cible-tactile) rounded-full border border-border bg-surface text-foreground flex items-center justify-center disabled:opacity-40 cursor-pointer hover:bg-sunken transition-colors"
                  >
                    <AltArrowRightIcon className="w-4 h-4" />
                  </button>
                </nav>
              )}
            </>
          )}
        </div>
      </div>

      {/* Drawer Filtres Mobile */}
      <Drawer
        title="Filtrer la Place de marché"
        open={filtresMobilesOuverts}
        onClose={() => setFiltresMobilesOuverts(false)}
        size={340}
      >
        {panneauFacettes}
      </Drawer>

      {/* Drawer Fiche Produit large (2 colonnes style 0cee3d) */}
      <FicheProduitDrawer
        offre={offreDetail}
        ouvert={offreDetail !== null}
        estFavori={offreDetail ? mLocale.favoris.includes(offreDetail.id) : false}
        toutesLesOffres={toutesLesOffres}
        onFermer={() => setOffreDetailId(null)}
        onAjouterPanier={(offre, variante, qte) => {
          ajouterLigne(offre, variante, qte);
        }}
        onCommanderDirect={(offre, variante, qte) => {
          ajouterLigne(offre, variante, qte);
          setPanierOuvert(true);
        }}
        onBasculerFavori={(id) => modifier((e) => basculerFavoriLocal(e, id))}
        onSelectionnerOffre={(next) => setOffreDetailId(next.id)}
      />

      {/* Drawer Panier & Checkout large (2 colonnes style aa3f2f / 1fb29c / d5fd51) */}
      <PanierCheckoutDrawer
        ouvert={panierOuvert}
        panier={mLocale.panier}
        adresseInitiale={siteLivraisonSelectionne}
        sitesDisponibles={sitesLivraison}
        onFermer={() => setPanierOuvert(false)}
        onModifierQte={(offreId, varianteId, qte) =>
          modifier((e) => modifierQtePanierLocal(e, offreId, varianteId, qte))
        }
        onViderPanier={() => modifier((e) => viderPanierLocal(e))}
        onValiderCommande={(cmd: CommandeAcheteurLocale) =>
          modifier((e) => passerCommandeAcheteurLocal(e, cmd))
        }
      />

      {/* Drawer Liste d'achats & Substituts (style dd045d) */}
      <ListeAchatsDrawer
        ouvert={listeOuverte}
        favorisIds={mLocale.favoris}
        offres={toutesLesOffres}
        onFermer={() => setListeOuverte(false)}
        onRetirerFavori={(id) => modifier((e) => basculerFavoriLocal(e, id))}
        onAjouterAuPanier={(o) => {
          const v = o.variantes[0];
          if (v) ajouterLigne(o, v, 1);
        }}
        onVoirOffre={(o) => setOffreDetailId(o.id)}
      />
    </PageEspace>
  );
}

export default function CatalogueMarcheClient() {
  return <SiDemo>{(membre) => <CatalogueContenu membre={membre} />}</SiDemo>;
}
