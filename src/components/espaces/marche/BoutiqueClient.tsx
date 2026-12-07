"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Input, Select, Switch, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import {
  ArrowRightIcon,
  BagCheckIcon,
  BoxIcon,
  CheckCircleIcon,
  DocumentTextIcon,
  MagnifierIcon,
  MapPointIcon,
  PenNewSquareIcon,
  WalletMoneyIcon,
  WheelIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { SiDemo } from "@/components/espaces/SiDemo";
import {
  Bandeau,
  Carte,
  EnTeteEcran,
  EtatVide,
  PageEspace,
} from "@/components/espaces/Structure";
import {
  cyclesActuels,
  entrepriseActive,
  formatFcfa,
  formatNombre,
  jourRelatif,
  nomSansFictif,
  type CommandeBoutique,
  type Membre,
} from "@/lib/demo";
import {
  cibleRecette,
  commandesLocalesEnBoutique,
  enrichirProduitsBoutique,
  statutEffectifCommande,
  type ProduitBoutiqueEnrichi,
} from "@/lib/demo/marche";
import { imagePourProduit } from "@/lib/demo/marche-catalogue";
import {
  affecterLivraisonLocale,
  ajouterBonCommandeLocal,
  ajouterSaisie,
  boutiqueEffective,
  confirmerCommandeLocale,
  definirEnVitrineProduitLocal,
  definirPrixProduitLocal,
  definirRemiseProduitLocal,
  definirVisibiliteProduitLocal,
  majBoutiqueProConfigLocal,
  majConfigCommunauteWhatsappLocal,
  marquerLivree,
  marketplaceEffective,
  publierProduitBoutiqueLocal,
} from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";
import { useModifierEtat } from "@/lib/local/hooks";
import { appelApiMarche } from "@/lib/marche/client-api";
import {
  BarreOutilsMarche,
  type FiltreActifChip,
  type ModeAffichageMarche,
} from "./BarreOutilsMarche";
import {
  BadgeDisponibilite,
  DrawerNouveauProduitBoutique,
  StepperCommandeVendeur,
} from "./BoutiqueFormulaireModal";
import { ProduitDrawer } from "./ProduitDrawer";
import { KitWhatsAppModal, type DonneesKitWhatsApp } from "./KitWhatsAppModal";
import { NoteRapideImportModal } from "./NoteRapideImportModal";
import { PanneauWhatsappBoutique } from "./PanneauWhatsappBoutique";
import {
  SectionCapacitesEtCirculaire,
  SectionConfigurerBoutique,
  SectionPortefeuilleEtPesee,
} from "./PanneauBoutiqueProAvancee";
import "./marche.css";

type SectionBoutique =
  | "produits"
  | "whatsapp"
  | "commandes"
  | "livraisons"
  | "encaissements"
  | "configurer"
  | "capacites";
type FacetteCatalogue = "tous" | "disponibles" | "a_venir";
type TriCatalogue = "disponibilite" | "prix_desc" | "prix_asc" | "stock_desc";
type FiltreCmd = "toutes" | "a_confirmer" | "a_livrer" | "livrees";

const VEHICULES_DISPONIBLES = [
  "Tricycle cargo réfrigéré",
  "Camionnette plateau bâchée",
  "Camion 3,5 tonnes",
  "Retrait direct sur exploitation",
] as const;

function BoutiqueContenu({ membre }: { membre: Membre }) {
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const ent = entrepriseActive();
  const bLocale = useMemo(() => boutiqueEffective(etatLocal), [etatLocal]);
  const mLocale = useMemo(() => marketplaceEffective(etatLocal), [etatLocal]);
  const { produits, commandes: commandesDemo } = ent.marche.boutique;

  const livrees = useMemo(() => new Set(etatLocal.livraisons.map((l) => l.commandeId)), [etatLocal.livraisons]);
  const notees = useMemo(
    () => new Set(etatLocal.livraisons.filter((l) => l.recetteNotee).map((l) => l.commandeId)),
    [etatLocal.livraisons],
  );
  const confirmations = useMemo(() => new Set(bLocale.confirmations), [bLocale.confirmations]);
  const commandes = useMemo(
    () => [...commandesLocalesEnBoutique(bLocale.bonsCommande), ...commandesDemo],
    [bLocale.bonsCommande, commandesDemo],
  );
  const bonsIds = useMemo(() => new Set(bLocale.bonsCommande.map((b) => b.id)), [bLocale.bonsCommande]);

  const [sectionActive, setSectionActive] = useState<SectionBoutique>("produits");
  const [rechercheCat, setRechercheCat] = useState("");
  const [facetteCat, setFacetteCat] = useState<FacetteCatalogue>("tous");
  const [activiteFiltre, setActiviteFiltre] = useState<string>("toutes");
  const [triCat, setTriCat] = useState<TriCatalogue>("disponibilite");
  const [modeVue, setModeVue] = useState<ModeAffichageMarche>("grille");
  const [afficherKpis, setAfficherKpis] = useState(true);

  const [produitSelectionneId, setProduitSelectionneId] = useState<string | null>(null);
  const [ajoutProduitOuvert, setAjoutProduitOuvert] = useState(false);
  const [noteRapideOuverte, setNoteRapideOuverte] = useState(false);
  const [kitWhatsappDonnees, setKitWhatsappDonnees] = useState<DonneesKitWhatsApp | null>(null);
  const [filtreCmd, setFiltreCmd] = useState<FiltreCmd>("toutes");
  const [rechercheCmd, setRechercheCmd] = useState("");
  const [proposee, setProposee] = useState<string | null>(null);
  const [probleme, setProbleme] = useState<string | null>(null);

  const produitsEnrichisBase = useMemo(
    () => enrichirProduitsBoutique(produits, commandes, livrees, bLocale),
    [produits, commandes, livrees, bLocale],
  );

  const tousProduitsVendeur = useMemo<ProduitBoutiqueEnrichi[]>(() => {
    const ajouts = mLocale.produitsAjoutes.map((p): ProduitBoutiqueEnrichi => {
      const prixPerso = bLocale.prixPersonnalises[p.id] ?? p.prix_fcfa_kg;
      const visible = !bLocale.masques[p.id];
      return {
        produit: {
          id: p.id,
          libelle: p.libelle,
          stock_kg: p.stock_kg,
          prix_fcfa_kg: prixPerso,
          disponible_jour: 0,
        },
        titreCourt: p.libelle,
        conditionnement: "Lot 5 kg / Sac 25 kg",
        activiteNom: "Ajout boutique",
        typeActivite: "autre",
        stock: undefined,
        stockInitialKg: p.stock_kg,
        sortiKg: 0,
        stockRestantKg: p.stock_kg,
        prix: { fcfaKg: prixPerso, indicatif: false, personnalise: true },
        prixReference: undefined,
        ecartVsRef: null,
        statutDisponibilite: p.stock_kg > 20 ? "en_stock" : p.stock_kg > 0 ? "stock_bas" : "epuise",
        visible,
        valeurStockFcfa: p.stock_kg * prixPerso,
        nbCommandes: 0,
      };
    });
    return [...ajouts, ...produitsEnrichisBase];
  }, [bLocale.masques, bLocale.prixPersonnalises, mLocale.produitsAjoutes, produitsEnrichisBase]);

  const produitSelectionne = useMemo(
    () => tousProduitsVendeur.find((p) => p.produit.id === produitSelectionneId) ?? null,
    [tousProduitsVendeur, produitSelectionneId],
  );

  const optionsActivites = useMemo(() => {
    const map = new Map<string, string>();
    tousProduitsVendeur.forEach((p) => {
      if (p.produit.activite_id) map.set(p.produit.activite_id, p.activiteNom);
    });
    return [
      { value: "toutes", label: "Toutes les activités" },
      ...Array.from(map.entries()).map(([value, label]) => ({ value, label })),
    ];
  }, [tousProduitsVendeur]);

  const produitsFiltres = useMemo(() => {
    const q = rechercheCat.trim().toLowerCase();
    return tousProduitsVendeur
      .filter((p) => {
        if (facetteCat === "disponibles" && p.statutDisponibilite !== "en_stock" && p.statutDisponibilite !== "stock_bas") return false;
        if (facetteCat === "a_venir" && p.statutDisponibilite !== "a_venir") return false;
        if (activiteFiltre !== "toutes" && p.produit.activite_id !== activiteFiltre) return false;
        if (q) {
          const cible = `${p.produit.libelle} ${p.activiteNom} ${p.conditionnement}`.toLowerCase();
          if (!cible.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (triCat === "prix_desc") return (b.prix?.fcfaKg ?? 0) - (a.prix?.fcfaKg ?? 0);
        if (triCat === "prix_asc") return (a.prix?.fcfaKg ?? 0) - (b.prix?.fcfaKg ?? 0);
        if (triCat === "stock_desc") return (b.stockRestantKg ?? -1) - (a.stockRestantKg ?? -1);
        const rang = (s: ProduitBoutiqueEnrichi["statutDisponibilite"]) =>
          s === "en_stock" ? 0 : s === "stock_bas" ? 1 : s === "a_venir" ? 2 : 3;
        return rang(a.statutDisponibilite) - rang(b.statutDisponibilite);
      });
  }, [tousProduitsVendeur, facetteCat, activiteFiltre, rechercheCat, triCat]);

  const filtresActifsCat = useMemo<FiltreActifChip[]>(() => {
    const chips: FiltreActifChip[] = [];
    if (rechercheCat.trim()) {
      chips.push({ cle: "q", libelle: `Recherche : "${rechercheCat.trim()}"`, onRetirer: () => setRechercheCat("") });
    }
    if (facetteCat !== "tous") {
      chips.push({
        cle: "statut",
        libelle: facetteCat === "disponibles" ? "En stock uniquement" : "Récoltes à venir",
        onRetirer: () => setFacetteCat("tous"),
      });
    }
    if (activiteFiltre !== "toutes") {
      const lib = optionsActivites.find((o) => o.value === activiteFiltre)?.label ?? activiteFiltre;
      chips.push({ cle: "act", libelle: `Activité : ${lib}`, onRetirer: () => setActiviteFiltre("toutes") });
    }
    return chips;
  }, [rechercheCat, facetteCat, activiteFiltre, optionsActivites]);

  const reinitialiserCatalogue = () => {
    setRechercheCat("");
    setFacetteCat("tous");
    setActiviteFiltre("toutes");
  };

  const nbVisibles = tousProduitsVendeur.filter((p) => p.visible).length;
  const valeurStockTotal = tousProduitsVendeur.reduce((s, p) => s + p.valeurStockFcfa, 0);

  const cmdAvecEtat = useMemo(
    () =>
      commandes.map((c) => ({
        commande: c,
        etat: statutEffectifCommande(c, livrees, confirmations, notees),
        estLocale: bonsIds.has(c.id),
      })),
    [commandes, livrees, confirmations, notees, bonsIds],
  );

  const cmdAConfirmer = cmdAvecEtat.filter((x) => x.etat.statut === "nouvelle");
  const cmdALivrer = cmdAvecEtat.filter((x) => x.etat.statut === "a_livrer");
  const cmdLivrees = cmdAvecEtat.filter((x) => x.etat.statut === "livree");
  const caLivre = cmdLivrees.reduce((s, x) => s + x.commande.montant_fcfa, 0);
  const aTraiterCount = cmdAConfirmer.length + cmdALivrer.length;

  const commandesAffichees = useMemo(() => {
    const q = rechercheCmd.trim().toLowerCase();
    return cmdAvecEtat.filter(({ commande, etat }) => {
      if (filtreCmd === "a_confirmer" && etat.statut !== "nouvelle") return false;
      if (filtreCmd === "a_livrer" && etat.statut !== "a_livrer") return false;
      if (filtreCmd === "livrees" && etat.statut !== "livree") return false;
      if (q) {
        const prod = produits.find((p) => p.id === commande.produit)?.libelle ?? "";
        if (!`${commande.client} ${prod}`.toLowerCase().includes(q)) return false;
      }
      return true;
    });
  }, [cmdAvecEtat, filtreCmd, rechercheCmd, produits]);

  const transporteursAnnuaire = useMemo(
    () =>
      ent.marche.annuaire.filter(
        (c) =>
          c.type === "transporteur" ||
          c.nom.toLowerCase().includes("transport") ||
          c.nom.toLowerCase().includes("logistique"),
      ),
    [ent.marche.annuaire],
  );

  const cycleDeActivite = (activiteId: string) =>
    cyclesActuels().find((c) => c.activite_id === activiteId && c.statut === "en_cours")?.id;

  const confirmer = (c: CommandeBoutique) => {
    const ok = modifier((e) => confirmerCommandeLocale(e, c.id));
    setProbleme(ok ? null : "La confirmation n'a pas pu être gardée sur cet appareil.");
  };

  const livrer = (c: CommandeBoutique) => {
    const ok = modifier((e) =>
      marquerLivree(e, { commandeId: c.id, livreeLe: new Date().toISOString(), recetteNotee: false }),
    );
    setProbleme(ok ? null : "La livraison n'a pas pu être gardée sur cet appareil.");
    if (ok) setProposee(c.id);
  };

  const noterRecette = (c: CommandeBoutique) => {
    const cycleId = cibleRecette(c, cycleDeActivite);
    const produit = produits.find((p) => p.id === c.produit);
    if (!cycleId) return;
    const maintenant = new Date().toISOString();
    modifier((e) => {
      const avecSaisie = ajouterSaisie(e, {
        id: nouvelId("saisie"),
        cycleId,
        type: "recette",
        libelle: `Commande livrée : ${c.quantite_kg} kg de ${produit?.libelle.toLowerCase() ?? "produit"}, ${nomSansFictif(c.client)}`,
        montant: c.montant_fcfa,
        membreId: membre.id,
        creeLe: maintenant,
      });
      return marquerLivree(avecSaisie, {
        commandeId: c.id,
        livreeLe: e.livraisons.find((l) => l.commandeId === c.id)?.livreeLe ?? maintenant,
        recetteNotee: true,
      });
    });
    setProposee(null);
  };

  const changerVisibilite = (produitId: string, visible: boolean) => {
    modifier((e) => {
      const avecVisibilite = definirVisibiliteProduitLocal(e, produitId, visible);
      return definirEnVitrineProduitLocal(avecVisibilite, produitId, visible);
    });
  };

  const enregistrerPrix = (produitId: string, prixFcfaKg: number | null) => {
    modifier((e) => definirPrixProduitLocal(e, produitId, prixFcfaKg, new Date().toISOString()));
  };

  const ajouterBon = (bon: Parameters<typeof ajouterBonCommandeLocal>[1]) => {
    modifier((e) => ajouterBonCommandeLocal(e, bon));
  };

  const exporterCsv = () => {
    const lignes = [
      ["Produit", "Conditionnement", "Statut", "Stock kg", "Prix FCFA/kg", "Visible vitrine"].join(";"),
      ...tousProduitsVendeur.map((p) =>
        [
          p.titreCourt,
          p.conditionnement,
          p.statutDisponibilite,
          p.stockRestantKg ?? 0,
          p.prix?.fcfaKg ?? 0,
          p.visible ? "Oui" : "Non",
        ].join(";"),
      ),
    ];
    const blob = new Blob([lignes.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cultiso-ma-boutique.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const colonnesTableau: ColumnsType<ProduitBoutiqueEnrichi> = [
    {
      title: "Produit",
      key: "libelle",
      render: (_, p) => (
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={imagePourProduit(
              p.produit.libelle,
              mLocale.produitsAjoutes.find((x) => x.id === p.produit.id)?.image,
            )}
            alt={p.titreCourt}
            className="w-10 h-10 rounded-[10px] object-cover shrink-0 border border-border"
          />
          <div className="min-w-0">
            <p className="m-0 font-semibold text-foreground truncate">{p.titreCourt}</p>
            <p className="m-0 text-[12px] text-muted truncate">{p.conditionnement}</p>
          </div>
        </div>
      ),
    },
    {
      title: "Activité",
      dataIndex: "activiteNom",
      key: "activiteNom",
      responsive: ["md"],
      render: (val: string) => <span className="text-muted text-[13px]">{val}</span>,
    },
    {
      title: "Tarif",
      key: "prix",
      align: "right",
      render: (_, p) => (
        <span className="font-mono-numbers tabular-nums font-bold text-foreground">
          {p.prix ? `${formatFcfa(p.prix.fcfaKg)} / kg` : "—"}
        </span>
      ),
    },
    {
      title: "Stock",
      key: "stock",
      align: "right",
      render: (_, p) => (
        <span className="font-mono-numbers tabular-nums text-[13px]">
          {p.stockRestantKg !== null ? `${formatNombre(p.stockRestantKg)} kg` : "À venir"}
        </span>
      ),
    },
    {
      title: "Vitrine",
      key: "visible",
      align: "center",
      render: (_, p) => (
        <Switch
          size="small"
          checked={p.visible}
          onChange={(checked) => changerVisibilite(p.produit.id, checked)}
          aria-label={`Visibilité vitrine pour ${p.titreCourt}`}
        />
      ),
    },
    {
      title: "Action",
      key: "action",
      align: "right",
      render: (_, p) => (
        <div className="inline-flex items-center gap-1.5">
          <Button size="small" onClick={() => ouvrirKitPourProduit(p)}>
            Kit WA
          </Button>
          <Button size="small" onClick={() => setProduitSelectionneId(p.produit.id)}>
            Gérer
          </Button>
        </div>
      ),
    },
  ];

  const etapesBoutique = Math.min(
    7,
    4 +
      (nbVisibles >= 3 ? 1 : 0) +
      (Object.keys(mLocale.remises).length > 0 || mLocale.produitsAjoutes.length > 0 ? 1 : 0) +
      (Object.keys(mLocale.affectationsLivraison).length > 0 || cmdLivrees.length > 0 ? 1 : 0),
  );

  const sectionsMenu: {
    id: SectionBoutique;
    libelle: string;
    badge?: number;
    icone: React.ComponentType<{ className?: string }>;
  }[] = [
    { id: "produits", libelle: "Mes produits", badge: tousProduitsVendeur.length, icone: BoxIcon },
    { id: "whatsapp", libelle: "WhatsApp & Affiches", icone: DocumentTextIcon },
    { id: "commandes", libelle: "Commandes reçues", badge: aTraiterCount > 0 ? aTraiterCount : commandes.length, icone: BagCheckIcon },
    { id: "livraisons", libelle: "Livraisons & véhicules", badge: cmdALivrer.length, icone: WheelIcon },
    { id: "encaissements", libelle: "Séquestre, Pesée & Gestion", icone: WalletMoneyIcon },
    { id: "capacites", libelle: "Capacités, Froid & Circulaire", icone: BoxIcon },
    { id: "configurer", libelle: "Setup 7 étapes & KYC F3", badge: etapesBoutique, icone: CheckCircleIcon },
  ];

  const ouvrirKitPourProduit = (p: ProduitBoutiqueEnrichi) => {
    const prodAjout = mLocale.produitsAjoutes.find((x) => x.id === p.produit.id);
    const prix = p.prix?.fcfaKg ?? prodAjout?.prix_fcfa_kg ?? 500;
    setKitWhatsappDonnees({
      titreProduit: p.titreCourt,
      prixFcfa: prix,
      unite: "kg",
      prixHorecaFcfa: prodAjout?.prixHorecaFcfaKg ?? Math.round(prix * 0.93),
      prixGrosFcfa: prodAjout?.prixGrosFcfaKg ?? Math.round(prix * 0.87),
      quantiteDisponible:
        p.stockRestantKg !== null ? `${formatNombre(p.stockRestantKg)} kg` : "Pré-vente bande",
      ville: prodAjout?.ville ?? ent.entreprise.localisation.ville,
      pays: prodAjout?.pays ?? "TG",
      vendeurNom: ent.entreprise.nom,
      delaiLivraison: prodAjout?.delaiLivraison ?? "Livraison 24–48 h",
      poidsVariable:
        prodAjout?.poidsVariable ?? /poulet|volaille|poisson|tilapia/i.test(p.titreCourt),
      preventeJours: prodAjout?.preventeJours,
      lienCommunauteWhatsapp: mLocale.configWhatsapp?.lienCultisoCommunaute,
      telephoneVendeurWhatsapp: mLocale.configWhatsapp?.telephoneVendeurWhatsapp,
    });
  };

  const remiseSelectionnee = produitSelectionne
    ? mLocale.remises[produitSelectionne.produit.id] ??
      mLocale.produitsAjoutes.find((x) => x.id === produitSelectionne.produit.id)?.remise_pct ??
      0
    : 0;

  return (
    <PageEspace large>
      <div className="flex flex-col gap-3">
        <EnTeteEcran
          signature={`Espace vendeur · ${ent.entreprise.nom}`}
          titre="Ma boutique"
          etat="Publiez vos récoltes, gérez vos commandes et synchronisez vos ventes vers Gestion."
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button icon={<DocumentTextIcon className="w-4 h-4" />} onClick={exporterCsv}>
            Exporter CSV
          </Button>
          <Button onClick={() => setNoteRapideOuverte(true)}>
            Note vocale / WhatsApp
          </Button>
          <Link href="/marche/demandes" className="cul-focus cul-btn-secondary">
            <span>Demandes #JeCherche</span>
          </Link>
          <Link href="/livreur" className="cul-focus cul-btn-secondary">
            <span>Espace Livreur</span>
          </Link>
          <Link href="/stockage" className="cul-focus cul-btn-secondary">
            <span>Stockage Cultistock</span>
          </Link>
          <Link href="/admin/marche" className="cul-focus cul-btn-secondary">
            <span>Tour de contrôle Admin</span>
          </Link>
          <Link href="/marche/catalogue" className="cul-focus cul-btn-secondary">
            <span>Voir ma vitrine</span>
            <ArrowRightIcon className="w-3.5 h-3.5 text-t-brand" />
          </Link>
          <button
            type="button"
            onClick={() => setAjoutProduitOuvert(true)}
            className="cul-focus cul-btn-primary"
          >
            + Mettre en vente
          </button>
        </div>
      </div>

      {/* Ligne KPI compacte */}
      {afficherKpis && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
          <Carte className="p-3 sm:p-3.5 flex flex-col items-start sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8.5 h-8.5 sm:w-10 sm:h-10 rounded-[12px] bg-[var(--cul-pill-active-bg)] text-t-brand flex items-center justify-center shrink-0">
              <BoxIcon className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 w-full">
              <div className="text-[11.5px] text-muted truncate">En vitrine</div>
              <div className="font-title font-bold text-[15.5px] sm:text-[18px] text-foreground font-mono-numbers tabular-nums">
                {nbVisibles} / {tousProduitsVendeur.length}
              </div>
            </div>
          </Carte>

          <Carte className="p-3 sm:p-3.5 flex flex-col items-start sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8.5 h-8.5 sm:w-10 sm:h-10 rounded-[12px] bg-[var(--cul-pill-active-bg)] text-t-brand flex items-center justify-center shrink-0">
              <WalletMoneyIcon className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 w-full">
              <div className="text-[11.5px] text-muted truncate">Valeur stock</div>
              <div className="font-title font-bold text-[15.5px] sm:text-[18px] text-foreground font-mono-numbers tabular-nums">
                {formatFcfa(valeurStockTotal)}
              </div>
            </div>
          </Carte>

          <Carte className="p-3 sm:p-3.5 flex flex-col items-start sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8.5 h-8.5 sm:w-10 sm:h-10 rounded-[12px] bg-[var(--cul-pill-active-bg)] text-t-brand flex items-center justify-center shrink-0">
              <BagCheckIcon className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 w-full">
              <div className="text-[11.5px] text-muted truncate">À traiter</div>
              <div className="font-title font-bold text-[15.5px] sm:text-[18px] text-foreground font-mono-numbers tabular-nums">
                {aTraiterCount}
              </div>
            </div>
          </Carte>

          <Carte className="p-3 sm:p-3.5 flex flex-col items-start sm:flex-row sm:items-center gap-2 sm:gap-3 min-w-0">
            <div className="w-8.5 h-8.5 sm:w-10 sm:h-10 rounded-[12px] bg-[var(--cul-pill-active-bg)] text-t-brand flex items-center justify-center shrink-0">
              <CheckCircleIcon className="w-4.5 h-4.5 sm:w-5 sm:h-5" />
            </div>
            <div className="min-w-0 w-full">
              <div className="text-[11.5px] text-muted truncate">Ventes livrées</div>
              <div className="font-title font-bold text-[15.5px] sm:text-[18px] text-t-brand font-mono-numbers tabular-nums">
                {formatFcfa(caLivre)}
              </div>
            </div>
          </Carte>
        </div>
      )}

      {/* Disposition 2 colonnes façon My Account (a19096 / 3e4f30) */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-5 items-start">
        {/* Menu latéral gauche (desktop) / ruban horizontal (mobile/tablette) */}
        <aside className="space-y-3 lg:sticky lg:top-[68px] min-w-0">
          <nav
            aria-label="Sections de Ma boutique"
            className="flex lg:flex-col gap-2 overflow-x-auto pb-1 lg:pb-0 no-scrollbar"
          >
            {sectionsMenu.map((item) => {
              const Icone = item.icone;
              const actif = sectionActive === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={actif ? "page" : undefined}
                  onClick={() => setSectionActive(item.id)}
                  className="cul-focus marche-account-item shrink-0 lg:shrink whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-2.5 min-w-0">
                    <Icone className="w-4 h-4 shrink-0" />
                    <span className="truncate">{item.libelle}</span>
                  </span>
                  {item.badge !== undefined && (
                    <span
                      className={`text-[11px] font-mono-numbers tabular-nums px-2 py-0.5 rounded-full shrink-0 ${
                        actif
                          ? "bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)] font-semibold"
                          : "bg-sunken text-muted"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>

          {/* Carte synchro boutique discrète desktop */}
          <Carte className="hidden lg:block p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[12px]">
              <span className="font-semibold text-foreground">Vitrine connectée</span>
              <span className="font-mono-numbers font-bold text-t-brand">{etapesBoutique} / 7</span>
            </div>
            <div className="cul-barre w-full">
              <span style={{ width: `${Math.round((etapesBoutique / 7) * 100)}%` }} />
            </div>
            <p className="m-0 text-[12px] text-muted leading-relaxed">
              Vos prix et remises publiés s&apos;affichent instantanément sur{" "}
              <Link href="/marche/catalogue" className="text-t-brand font-semibold no-underline hover:underline">
                Place de marché
              </Link>
              .
            </p>
          </Carte>
        </aside>

        {/* Zone contenu actif */}
        <section className="min-w-0 space-y-4">
          {sectionActive === "produits" && (
            <>
              <BarreOutilsMarche
                recherche={rechercheCat}
                onRecherche={setRechercheCat}
                placeholderRecherche="Rechercher un lot, activité ou conditionnement…"
                ariaLabelRecherche="Rechercher dans le catalogue de la boutique"
                facettes={[
                  { cle: "tous", libelle: "Tous", compteur: tousProduitsVendeur.length },
                  {
                    cle: "disponibles",
                    libelle: "En stock",
                    compteur: tousProduitsVendeur.filter(
                      (p) => p.statutDisponibilite === "en_stock" || p.statutDisponibilite === "stock_bas",
                    ).length,
                  },
                  {
                    cle: "a_venir",
                    libelle: "À venir",
                    compteur: tousProduitsVendeur.filter((p) => p.statutDisponibilite === "a_venir").length,
                  },
                ]}
                facetteActive={facetteCat}
                onFacette={(v) => setFacetteCat(v)}
                selectSecondaire={{
                  valeur: activiteFiltre,
                  onChange: setActiviteFiltre,
                  options: optionsActivites,
                  ariaLabel: "Filtrer par activité",
                }}
                tri={{
                  valeur: triCat,
                  onChange: (v) => setTriCat(v as TriCatalogue),
                  options: [
                    { value: "disponibilite", label: "Disponibilité" },
                    { value: "prix_desc", label: "Prix décroissant" },
                    { value: "prix_asc", label: "Prix croissant" },
                    { value: "stock_desc", label: "Stock disponible" },
                  ],
                  ariaLabel: "Trier les produits",
                }}
                modeVue={modeVue}
                onModeVue={setModeVue}
                afficherKpis={afficherKpis}
                onToggleKpis={() => setAfficherKpis((x) => !x)}
                filtresActifs={filtresActifsCat}
                onReinitialiser={reinitialiserCatalogue}
              />

              {produitsFiltres.length === 0 ? (
                <EtatVide
                  pourquoi="Aucun produit trouvé pour ces filtres. Modifiez vos critères ou ajoutez un nouveau lot."
                  action={{ libelle: "Réinitialiser", onClick: reinitialiserCatalogue }}
                />
              ) : modeVue === "tableau" ? (
                <Carte className="overflow-hidden p-0">
                  <Table
                    rowKey={(p) => p.produit.id}
                    columns={colonnesTableau}
                    dataSource={produitsFiltres}
                    pagination={false}
                    size="middle"
                  />
                </Carte>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {produitsFiltres.map((p) => {
                    const imgCustom = mLocale.produitsAjoutes.find((x) => x.id === p.produit.id)?.image;
                    const img = imagePourProduit(p.produit.libelle, imgCustom);
                    const remise =
                      mLocale.remises[p.produit.id] ??
                      mLocale.produitsAjoutes.find((x) => x.id === p.produit.id)?.remise_pct ??
                      0;
                    const prixBrut = p.prix?.fcfaKg ?? 0;
                    const prixNet = remise > 0 ? Math.round(prixBrut * (1 - remise / 100)) : prixBrut;

                    return (
                      <article
                        key={p.produit.id}
                        className="marche-product-card p-3.5 sm:p-4 flex gap-3.5 items-start"
                      >
                        <div className="relative w-24 h-24 sm:w-28 sm:h-28 p-1 marche-product-stage overflow-hidden shrink-0">
                          <img
                            src={img}
                            alt={p.titreCourt}
                            className="w-full h-full object-cover rounded-[8px]"
                          />
                          {remise > 0 && (
                            <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[10.5px] font-bold bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)]">
                              -{remise}%
                            </span>
                          )}
                        </div>

                        <div className="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
                          <div className="space-y-1">
                            <div className="flex items-start justify-between gap-2">
                              <h3 className="font-title font-bold text-[15.5px] text-foreground m-0 truncate">
                                {p.titreCourt}
                              </h3>
                              <BadgeDisponibilite
                                statut={p.statutDisponibilite}
                                jours={p.produit.disponible_jour}
                              />
                            </div>
                            <p className="text-[12px] text-muted m-0 truncate">
                              {p.conditionnement} · {p.activiteNom}
                              {p.stockRestantKg !== null ? ` · ${formatNombre(p.stockRestantKg)} kg` : ""}
                            </p>
                            <div className="flex items-center gap-2 pt-0.5">
                              <span className="font-title font-bold text-[16px] text-foreground font-mono-numbers tabular-nums">
                                {prixNet > 0 ? `${formatFcfa(prixNet)}/kg` : "Indicatif"}
                              </span>
                              <OrigineBadge
                                origine={
                                  p.prix?.personnalise ? "ajustee" : p.prix?.indicatif ? "estimation" : "saisie"
                                }
                                simple
                              />
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/70">
                            <div className="inline-flex items-center gap-2 text-[12px] text-muted whitespace-nowrap">
                              <Switch
                                size="small"
                                checked={p.visible}
                                onChange={(checked) => changerVisibilite(p.produit.id, checked)}
                                aria-label={`Afficher ${p.titreCourt} en vitrine`}
                              />
                              <span>{p.visible ? "En vitrine" : "Masqué"}</span>
                            </div>

                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => ouvrirKitPourProduit(p)}
                                className="cul-focus min-h-8 px-2.5 rounded-full border border-border bg-surface text-foreground text-[11.5px] font-semibold cursor-pointer hover:bg-sunken transition-colors"
                              >
                                Kit WhatsApp
                              </button>
                              <button
                                type="button"
                                onClick={() => setProduitSelectionneId(p.produit.id)}
                                className="cul-focus min-h-8 px-3 rounded-full border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)] text-[var(--cul-pill-active-fg)] text-[12px] font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:opacity-90 transition-opacity"
                              >
                                <PenNewSquareIcon className="w-3.5 h-3.5" />
                                <span>Gérer</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </>
          )}

          {sectionActive === "whatsapp" && mLocale.configWhatsapp && (
            <PanneauWhatsappBoutique
              entrepriseNom={ent.entreprise.nom}
              ville={ent.entreprise.localisation.ville}
              produits={tousProduitsVendeur}
              configWhatsapp={mLocale.configWhatsapp}
              onMajConfig={(patch) =>
                modifier((e) => majConfigCommunauteWhatsappLocal(e, patch))
              }
              onOuvrirKit={(donnees) => setKitWhatsappDonnees(donnees)}
              onOuvrirNoteRapide={() => setNoteRapideOuverte(true)}
            />
          )}

          {sectionActive === "commandes" && (
            <div className="space-y-4">
              <Carte className="p-3 sm:p-3.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrer les commandes reçues">
                    {(
                      [
                        { id: "toutes", label: `Toutes (${commandes.length})` },
                        { id: "a_confirmer", label: `À confirmer (${cmdAConfirmer.length})` },
                        { id: "a_livrer", label: `À livrer (${cmdALivrer.length})` },
                        { id: "livrees", label: `Livrées (${cmdLivrees.length})` },
                      ] as const
                    ).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        aria-pressed={filtreCmd === f.id}
                        onClick={() => setFiltreCmd(f.id)}
                        className="cul-focus cul-pill-tab !min-h-9 !px-3.5 !text-[12.5px]"
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>

                  <Input
                    allowClear
                    value={rechercheCmd}
                    onChange={(e) => setRechercheCmd(e.target.value)}
                    placeholder="Filtrer par client ou produit…"
                    prefix={<MagnifierIcon className="w-4 h-4 text-muted" />}
                    className="w-full sm:w-[230px]"
                  />
                </div>
              </Carte>

              {probleme && <Bandeau ton="orange">{probleme}</Bandeau>}

              {commandesAffichees.length === 0 ? (
                <EtatVide
                  pourquoi="Aucune commande reçue pour ce filtre."
                  action={{
                    libelle: "Voir toutes les commandes",
                    onClick: () => {
                      setFiltreCmd("toutes");
                      setRechercheCmd("");
                    },
                  }}
                />
              ) : (
                <div className="space-y-3.5">
                  {commandesAffichees.map(({ commande: c, etat, estLocale }) => {
                    const produit = produits.find((p) => p.id === c.produit);
                    const img = imagePourProduit(produit?.libelle ?? "Gari");
                    const statutBadge =
                      etat.statut === "livree"
                        ? { label: "Livrée", cls: "cul-teinte-vert" }
                        : etat.statut === "a_livrer"
                          ? { label: "À livrer", cls: "cul-teinte-orange" }
                          : { label: "À confirmer", cls: "cul-teinte-estimation" };

                    return (
                      <div key={c.id} className="dash-carte overflow-hidden p-0">
                        {/* Bandeau 4 colonnes style 3e4f30 My Orders */}
                        <div className="marche-bandeau-recap px-4 py-2.5 grid grid-cols-2 sm:grid-cols-4 gap-2 text-[12px]">
                          <div className="min-w-0">
                            <div className="opacity-80">Client</div>
                            <div className="font-bold truncate">{nomSansFictif(c.client)}</div>
                          </div>
                          <div className="min-w-0">
                            <div className="opacity-80">Montant</div>
                            <div className="font-bold font-mono-numbers">{formatFcfa(c.montant_fcfa)}</div>
                          </div>
                          <div className="min-w-0">
                            <div className="opacity-80">Échéance</div>
                            <div className="font-bold truncate">{jourRelatif(c.jour)}</div>
                          </div>
                          <div className="min-w-0 sm:text-right flex sm:justify-end items-center">
                            <span className={`cul-pastille ${statutBadge.cls}`}>
                              {statutBadge.label}
                            </span>
                          </div>
                        </div>

                        {/* Corps commande */}
                        <div className="p-4 space-y-3.5">
                          <div className="flex items-center gap-3">
                            <img
                              src={img}
                              alt={produit?.libelle ?? "Produit"}
                              className="w-13 h-13 rounded-[10px] object-cover shrink-0 border border-border"
                            />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-[14.5px] font-bold text-foreground truncate">
                                  {produit?.libelle ?? "Produit"}
                                </span>
                                <OrigineBadge origine={estLocale ? "saisie" : "estimation"} simple />
                              </div>
                              <p className="m-0 text-[12.5px] text-muted">
                                <strong className="text-foreground font-mono-numbers">
                                  {formatNombre(c.quantite_kg)} kg
                                </strong>
                              </p>
                            </div>
                          </div>

                          <StepperCommandeVendeur etapeIndex={etat.etapeIndex} />

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/70">
                            <div className="flex flex-wrap items-center gap-2">
                              {etat.peutConfirmer && (
                                <Button size="middle" onClick={() => confirmer(c)}>
                                  Confirmer la disponibilité
                                </Button>
                              )}
                              {etat.peutLivrer && (
                                <Button size="middle" type="primary" onClick={() => livrer(c)}>
                                  Marquer comme livrée
                                </Button>
                              )}
                              {etat.statut === "livree" && !etat.recetteNotee && (
                                <Button
                                  size="middle"
                                  type="primary"
                                  onClick={() =>
                                    proposee === c.id ? noterRecette(c) : setProposee(c.id)
                                  }
                                >
                                  {proposee === c.id
                                    ? `Confirmer ${formatFcfa(c.montant_fcfa)} dans Gestion`
                                    : "Noter la recette dans Gestion"}
                                </Button>
                              )}
                              {etat.statut === "livree" && etat.recetteNotee && (
                                <Link
                                  href="/gestion/journal"
                                  className="text-[12.5px] font-semibold text-t-brand inline-flex items-center gap-1 no-underline"
                                >
                                  <CheckCircleIcon className="w-4 h-4" />
                                  <span>Recette notée dans Gestion</span>
                                </Link>
                              )}
                            </div>

                            <Link
                              href="/marche/commandes"
                              className="text-[12.5px] font-semibold text-t-brand hover:underline inline-flex items-center gap-1 no-underline ml-auto"
                            >
                              <MapPointIcon className="w-3.5 h-3.5" />
                              <span>Suivi live</span>
                            </Link>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {sectionActive === "livraisons" && (
            <div className="space-y-4">
              <Carte className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-title font-bold text-[15px] text-foreground m-0">
                    Affectation des transporteurs &amp; véhicules
                  </h2>
                  <p className="text-[13px] text-muted m-0">
                    Reliez chaque commande aux transporteurs vérifiés de votre{" "}
                    <Link href="/marche/annuaire" className="text-t-brand font-semibold">
                      Annuaire Pro
                    </Link>
                    .
                  </p>
                </div>
                <Link href="/marche/commandes" className="cul-focus cul-btn-primary">
                  <MapPointIcon className="w-4 h-4" />
                  <span>Voir la carte de suivi</span>
                </Link>
              </Carte>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                {cmdAvecEtat.map(({ commande: c, etat }) => {
                  const produit = produits.find((p) => p.id === c.produit);
                  const aff = mLocale.affectationsLivraison[c.id];
                  const vehiculeActuel = aff?.vehicule ?? VEHICULES_DISPONIBLES[0];
                  const livreurActuel =
                    aff?.livreur ?? transporteursAnnuaire[0]?.nom ?? "Transporteur produits frais";

                  return (
                    <Carte key={c.id} className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="font-bold text-[15px] text-foreground truncate">
                            {nomSansFictif(c.client)}
                          </div>
                          <div className="text-[12.5px] text-muted">
                            {formatNombre(c.quantite_kg)} kg · {produit?.libelle ?? "Produit"} (
                            {formatFcfa(c.montant_fcfa)})
                          </div>
                        </div>
                        <span
                          className={`cul-pastille shrink-0 ${
                            etat.statut === "livree"
                              ? "cul-teinte-vert"
                              : etat.statut === "a_livrer"
                                ? "cul-teinte-orange"
                                : "cul-teinte-estimation"
                          }`}
                        >
                          {etat.statut === "livree"
                            ? "Livrée"
                            : etat.statut === "a_livrer"
                              ? "Expédition active"
                              : "Planification"}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <label className="block text-[11.5px] font-semibold text-muted mb-1">
                            Véhicule affecté
                          </label>
                          <Select
                            className="w-full"
                            value={vehiculeActuel}
                            onChange={(v) =>
                              modifier((e) =>
                                affecterLivraisonLocale(e, {
                                  commandeId: c.id,
                                  vehicule: v,
                                  livreur: livreurActuel,
                                  affecteeLe: new Date().toISOString(),
                                }),
                              )
                            }
                            options={VEHICULES_DISPONIBLES.map((v) => ({ label: v, value: v }))}
                          />
                        </div>
                        <div>
                          <label className="block text-[11.5px] font-semibold text-muted mb-1">
                            Transporteur (Annuaire)
                          </label>
                          <Select
                            className="w-full"
                            value={livreurActuel}
                            onChange={(l) =>
                              modifier((e) =>
                                affecterLivraisonLocale(e, {
                                  commandeId: c.id,
                                  vehicule: vehiculeActuel,
                                  livreur: l,
                                  affecteeLe: new Date().toISOString(),
                                }),
                              )
                            }
                            options={[
                              ...transporteursAnnuaire.map((t) => ({
                                label: `${t.nom} (${t.ville})`,
                                value: t.nom,
                              })),
                              {
                                label: "Livraison interne Domaine de Kloto",
                                value: "Livraison interne Domaine de Kloto",
                              },
                            ]}
                          />
                        </div>
                      </div>

                      {aff && (
                        <div className="text-[12px] text-t-brand font-medium flex items-center gap-1.5">
                          <WheelIcon className="w-4 h-4 shrink-0" />
                          <span className="truncate">
                            Affecté : {aff.vehicule} · {aff.livreur}
                          </span>
                        </div>
                      )}
                    </Carte>
                  );
                })}
              </div>
            </div>
          )}

          {sectionActive === "encaissements" && (
            <div className="space-y-4">
              <SectionPortefeuilleEtPesee
                caLivre={caLivre}
                config={mLocale.boutiqueProConfig!}
                onMajConfig={(patch) => modifier((e) => majBoutiqueProConfigLocal(e, patch))}
              />
              <Carte className="p-4 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-title font-bold text-[15px] text-foreground m-0">
                    Synchronisation des recettes vers Gestion
                  </h2>
                  <p className="text-[13px] text-muted m-0">
                    Chaque vente livrée peut être imputée directement au cycle de production dans
                    votre journal financier.
                  </p>
                </div>
                <Link href="/gestion/finances" className="cul-focus cul-btn-secondary">
                  <span>Ouvrir Finances (Gestion)</span>
                  <ArrowRightIcon className="w-4 h-4 text-t-brand" />
                </Link>
              </Carte>

              <Carte className="overflow-hidden p-0">
                <div className="divide-y divide-border">
                  {cmdAvecEtat.map(({ commande: c, etat }) => {
                    const produit = produits.find((p) => p.id === c.produit);
                    return (
                      <div
                        key={c.id}
                        className="p-4 flex flex-wrap items-center justify-between gap-3"
                      >
                        <div>
                          <div className="font-semibold text-[14px] text-foreground">
                            {nomSansFictif(c.client)} · {formatNombre(c.quantite_kg)} kg{" "}
                            {produit?.libelle ?? ""}
                          </div>
                          <div className="text-[12px] text-muted">{jourRelatif(c.jour)}</div>
                        </div>

                        <div className="flex items-center gap-3">
                          <span className="font-mono-numbers font-bold text-[15px] text-foreground">
                            {formatFcfa(c.montant_fcfa)}
                          </span>
                          {etat.recetteNotee ? (
                            <span className="cul-pastille cul-teinte-vert">Imputée Gestion</span>
                          ) : etat.statut === "livree" ? (
                            <Button size="small" type="primary" onClick={() => noterRecette(c)}>
                              Noter recette
                            </Button>
                          ) : (
                            <span className="cul-pastille cul-teinte-estimation">En attente</span>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </Carte>
            </div>
          )}

          {sectionActive === "capacites" && <SectionCapacitesEtCirculaire />}

          {sectionActive === "configurer" && (
            <SectionConfigurerBoutique
              config={mLocale.boutiqueProConfig!}
              onMajConfig={(patch) => {
                modifier((e) => majBoutiqueProConfigLocal(e, patch));
                const fusion = { ...mLocale.boutiqueProConfig!, ...patch };
                void appelApiMarche("/api/marche/boutiques", {
                  method: "POST",
                  requiertSession: true,
                  body: {
                    slug: `boutique-${ent.entreprise.id.slice(0, 12).toLowerCase().replace(/[^a-z0-9-]/g, "-")}`,
                    nom: ent.entreprise.nom,
                    pays: "TG",
                    ville: ent.entreprise.localisation.ville || "Kpalimé",
                    horairesRetrait: fusion.horairesRetrait,
                    statutOuverture: fusion.statutOuverture,
                    agrementF3Numero: fusion.agrementF3Numero,
                    onboardingEtapes: fusion.etapesOnboarding,
                  },
                });
              }}
            />
          )}
        </section>
      </div>

      <ProduitDrawer
        produit={produitSelectionne}
        commandes={commandes}
        remisePct={remiseSelectionnee}
        enVitrine={
          produitSelectionne
            ? mLocale.enVitrine[produitSelectionne.produit.id] ?? produitSelectionne.visible
            : true
        }
        onFermer={() => setProduitSelectionneId(null)}
        onEnregistrerPrix={enregistrerPrix}
        onChangerRemise={(id, val) =>
          modifier((e) => definirRemiseProduitLocal(e, id, val))
        }
        onChangerEnVitrine={(id, vis) => changerVisibilite(id, vis)}
        onAjouterBon={ajouterBon}
      />

      <DrawerNouveauProduitBoutique
        ouvert={ajoutProduitOuvert}
        onFermer={() => setAjoutProduitOuvert(false)}
        onPublier={(prod) => {
          modifier((e) => publierProduitBoutiqueLocal(e, prod));
          setAjoutProduitOuvert(false);
        }}
      />

      <NoteRapideImportModal
        ouvert={noteRapideOuverte}
        onFermer={() => setNoteRapideOuverte(false)}
        onPublier={(prod) => {
          modifier((e) => publierProduitBoutiqueLocal(e, prod));
          setNoteRapideOuverte(false);
        }}
      />

      <KitWhatsAppModal
        ouvert={kitWhatsappDonnees !== null}
        entree={kitWhatsappDonnees}
        onFermer={() => setKitWhatsappDonnees(null)}
      />
    </PageEspace>
  );
}

export default function BoutiqueClient() {
  return <SiDemo>{(membre) => <BoutiqueContenu membre={membre} />}</SiDemo>;
}
