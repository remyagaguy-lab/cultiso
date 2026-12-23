"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Checkbox, Input, InputNumber, Modal, Select, Tag } from "antd";
import {
  CheckCircleIcon,
  ShieldCheckIcon,
  StarsIcon,
  WalletMoneyIcon,
  WheelIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { Carte } from "@/components/espaces/Structure";
import { formatFcfa } from "@/lib/demo";
import {
  ajouterReservationCapaciteLocal,
  marketplaceEffective,
  publierProduitBoutiqueLocal,
  type BoutiqueProConfigLocale,
} from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import { appelApiMarche } from "@/lib/marche/client-api";
import {
  calculerComparatifBordChamp,
  recalculerMontantPeseeReelle,
} from "@/lib/marche/calculs";

const ETAPES_ONBOARDING = [
  { key: "profil", libelle: "1. Profil acteur multi-rôles (Vendeur / Transformateur / Prestataire)" },
  { key: "identite", libelle: "2. Identité visuelle, bio & slogan" },
  { key: "depots", libelle: "3. Multi-dépôts & zones de livraison desservies" },
  { key: "horaires", libelle: "4. Horaires d'ouverture & créneaux de retrait" },
  { key: "kyc", libelle: "5. Dossier KYC & Agrément F3 (phyto / véto / hygiène)" },
  { key: "logistique", libelle: "6. Modes logistiques (Cluster, Express, Retrait)" },
  { key: "paiement", libelle: "7. Compte d'encaissement Mobile Money / IBAN" },
] as const;

export function SectionConfigurerBoutique({
  config,
  onMajConfig,
}: {
  config: BoutiqueProConfigLocale;
  onMajConfig: (patch: Partial<BoutiqueProConfigLocale>) => void;
}) {
  const [nouveauDepot, setNouveauDepot] = useState("");
  const [numeroF3, setNumeroF3] = useState(config.agrementF3Numero ?? "");
  const [horaires, setHoraires] = useState(config.horairesRetrait);

  const nbCompletees = ETAPES_ONBOARDING.filter((e) => config.etapesOnboarding[e.key]).length;

  return (
    <div className="space-y-4">
      <Carte className="p-4 sm:p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-title font-bold text-[16px] m-0">
              Setup Boutique Pro ({nbCompletees} / 7 étapes validées)
            </h2>
            <p className="text-[12.5px] text-muted m-0">
              Complétez votre profil vendeur, vos dépôts et votre conformité F3 pour débloquer le badge Vérifié.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-semibold text-muted">Statut en direct :</span>
            <Select
              aria-label="Statut d'ouverture de la boutique"
              value={config.statutOuverture}
              onChange={(v) => onMajConfig({ statutOuverture: v })}
              options={[
                { label: "Ouvert (commandes actives)", value: "ouvert" },
                { label: "En pause (rupture temporaire)", value: "en_pause" },
                { label: "Fermé", value: "ferme" },
              ]}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {ETAPES_ONBOARDING.map((etape) => {
            const coche = Boolean(config.etapesOnboarding[etape.key]);
            return (
              <div
                key={etape.key}
                className="rounded-xl border border-border bg-sunken/30 px-3 py-2.5 flex items-center justify-between gap-2"
              >
                <Checkbox
                  checked={coche}
                  onChange={(e) =>
                    onMajConfig({
                      etapesOnboarding: {
                        ...config.etapesOnboarding,
                        [etape.key]: e.target.checked,
                      },
                    })
                  }
                >
                  <span className="text-[12.5px] font-medium text-foreground">{etape.libelle}</span>
                </Checkbox>
              </div>
            );
          })}
        </div>
      </Carte>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Agrément F3 & Conformité Phyto/Véto */}
        <Carte className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <ShieldCheckIcon className="w-5 h-5 text-t-brand" />
            <h3 className="font-title font-bold text-[15px] m-0">
              Dossier KYC &amp; Agrément F3 (Phyto / Véto / Transfo)
            </h3>
          </div>
          <p className="text-[12.5px] text-muted m-0">
            Requis pour vendre des molécules phytosanitaires, vaccins/médicaments vétérinaires ou produits transformés certifiés.
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Input
              value={numeroF3}
              onChange={(e) => setNumeroF3(e.target.value)}
              placeholder="N° Agrément / Licence F3"
            />
            <Select
              value={config.agrementF3Statut}
              onChange={(v) => onMajConfig({ agrementF3Statut: v })}
              options={[
                { label: "Non requis (produits bruts)", value: "non_requis" },
                { label: "En attente de vérification", value: "en_attente" },
                { label: "Homologué F3", value: "homologue" },
              ]}
            />
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button
              type="primary"
              onClick={() =>
                onMajConfig({
                  agrementF3Numero: numeroF3.trim(),
                  etapesOnboarding: { ...config.etapesOnboarding, kyc: true },
                })
              }
            >
              Enregistrer la conformité
            </Button>
            <Link href="/cultisia/experts" className="text-[12px] font-semibold text-t-brand no-underline hover:underline">
              Validation par Expert / Vétérinaire →
            </Link>
          </div>
        </Carte>

        {/* Multi-dépôts & Horaires de retrait */}
        <Carte className="p-4 space-y-3">
          <h3 className="font-title font-bold text-[15px] m-0">
            Multi-dépôts &amp; Points de retrait fixes
          </h3>
          <div className="flex flex-wrap gap-1.5">
            {config.depots.map((dep) => (
              <Tag key={dep} className="!rounded-full !px-3 !py-0.5">
                {dep}
              </Tag>
            ))}
          </div>
          <div className="flex gap-2">
            <Input
              value={nouveauDepot}
              onChange={(e) => setNouveauDepot(e.target.value)}
              placeholder="Ex. Atakpamé · Magasin coopérative"
            />
            <Button
              onClick={() => {
                if (!nouveauDepot.trim()) return;
                onMajConfig({ depots: [...config.depots, nouveauDepot.trim()] });
                setNouveauDepot("");
              }}
            >
              Ajouter dépôt
            </Button>
          </div>
          <div className="flex gap-2">
            <Input
              value={horaires}
              onChange={(e) => setHoraires(e.target.value)}
              placeholder="Horaires retrait (ex. Vendredi 16h–19h)"
            />
            <Button onClick={() => onMajConfig({ horairesRetrait: horaires })}>Maj horaires</Button>
          </div>
        </Carte>
      </div>
    </div>
  );
}

export function SectionPortefeuilleEtPesee({
  caLivre,
  config,
  onMajConfig,
}: {
  caLivre: number;
  config: BoutiqueProConfigLocale;
  onMajConfig: (patch: Partial<BoutiqueProConfigLocale>) => void;
}) {
  const [montantRetrait, setMontantRetrait] = useState<number>(25000);
  const [operateur, setOperateur] = useState("Mixx by Yas (T-Money)");

  const [qteEstimee, setQteEstimee] = useState<number>(20);
  const [qtePesee, setQtePesee] = useState<number>(21.4);
  const [prixUnit, setPrixUnit] = useState<number>(2100);
  const [humidite, setHumidite] = useState<number>(12.5);

  const resultatPesee = recalculerMontantPeseeReelle({
    quantiteEstimee: qteEstimee,
    quantitePeseeReelle: qtePesee,
    prixUnitaireFcfa: prixUnit,
    tauxHumiditePct: humidite,
  });

  const dejaRetire = config.retraitsDemandes.reduce((s, r) => s + r.montantFcfa, 0);
  const soldeDisponible = Math.max(0, Math.round(caLivre * 0.96) - dejaRetire);
  const soldeSequestre = Math.round(caLivre * 0.18);

  return (
    <div className="space-y-4">
      {/* KPIs Portefeuille Séquestre & Consignes */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        <Carte className="p-4 space-y-1">
          <div className="text-[12px] text-muted">Sous séquestre (en transit)</div>
          <div className="font-title font-bold text-[20px] text-foreground tabular-nums">
            {formatFcfa(soldeSequestre)}
          </div>
          <div className="text-[11.5px] text-muted">Libéré dès saisie OTP acheteur</div>
        </Carte>
        <Carte className="p-4 space-y-1">
          <div className="text-[12px] text-muted">Solde disponible (net commission 4 %)</div>
          <div className="font-title font-bold text-[20px] text-t-brand tabular-nums">
            {formatFcfa(soldeDisponible)}
          </div>
          <div className="text-[11.5px] text-muted">Retirable sur Mobile Money</div>
        </Carte>
        <Carte className="p-4 space-y-1">
          <div className="text-[12px] text-muted">Emballages / caisses consignés dehors</div>
          <div className="font-title font-bold text-[20px] text-foreground tabular-nums">
            {config.caissesConsigneesDehors} caisses
          </div>
          <Button
            size="small"
            onClick={() =>
              onMajConfig({
                caissesConsigneesDehors: Math.max(0, config.caissesConsigneesDehors - 1),
              })
            }
          >
            Enregistrer 1 caisse retournée
          </Button>
        </Carte>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Demande de reversement Mobile Money */}
        <Carte className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <WalletMoneyIcon className="w-5 h-5 text-t-brand" />
            <h3 className="font-title font-bold text-[15px] m-0">
              Retrait Mobile Money / Reversement vendeur
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <InputNumber
              min={1000}
              max={Math.max(1000, soldeDisponible)}
              value={montantRetrait}
              onChange={(v) => setMontantRetrait(Number(v ?? 1000))}
              className="w-full"
            />
            <Select
              value={operateur}
              onChange={setOperateur}
              options={[
                { label: "Mixx by Yas (T-Money)", value: "Mixx by Yas (T-Money)" },
                { label: "Flooz (Moov Togo)", value: "Flooz (Moov Togo)" },
                { label: "MTN MoMo / Wave", value: "MTN MoMo / Wave" },
              ]}
            />
          </div>
          <Button
            type="primary"
            disabled={soldeDisponible < 1000}
            onClick={() => {
              const montant = Math.min(soldeDisponible, Math.max(1000, montantRetrait));
              onMajConfig({
                retraitsDemandes: [
                  {
                    id: `ret-${Date.now().toString(36)}`,
                    montantFcfa: montant,
                    operateur,
                    date: new Date().toLocaleDateString("fr-FR"),
                  },
                  ...config.retraitsDemandes,
                ],
              });
            }}
          >
            Demander le versement ({formatFcfa(Math.min(soldeDisponible, montantRetrait))})
          </Button>
          {config.retraitsDemandes.length > 0 && (
            <div className="text-[12px] text-muted space-y-1 pt-1">
              {config.retraitsDemandes.slice(0, 3).map((r) => (
                <div key={r.id} className="flex justify-between">
                  <span>
                    {r.date} · {r.operateur}
                  </span>
                  <strong className="text-t-brand">{formatFcfa(r.montantFcfa)}</strong>
                </div>
              ))}
            </div>
          )}
        </Carte>

        {/* Bon de pesée exacte / Humidité (Scale Ticket Bushel/Barn2Door) */}
        <Carte className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircleIcon className="w-5 h-5 text-t-brand" />
            <h3 className="font-title font-bold text-[15px] m-0">
              Bon de pesée exacte &amp; Humidité (lots vrac / volaille)
            </h3>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <div>
              <span className="text-[11px] text-muted block">Estimé (kg)</span>
              <InputNumber min={1} value={qteEstimee} onChange={(v) => setQteEstimee(Number(v ?? 1))} className="w-full" />
            </div>
            <div>
              <span className="text-[11px] text-muted block">Pesé réel (kg)</span>
              <InputNumber min={0.5} step={0.1} value={qtePesee} onChange={(v) => setQtePesee(Number(v ?? 0.5))} className="w-full" />
            </div>
            <div>
              <span className="text-[11px] text-muted block">Prix / kg</span>
              <InputNumber min={50} value={prixUnit} onChange={(v) => setPrixUnit(Number(v ?? 50))} className="w-full" />
            </div>
            <div>
              <span className="text-[11px] text-muted block">Humidité (%)</span>
              <InputNumber min={5} max={40} step={0.5} value={humidite} onChange={(v) => setHumidite(Number(v ?? 12))} className="w-full" />
            </div>
          </div>
          <div className="rounded-xl bg-sunken/50 border border-border px-3 py-2 flex flex-wrap justify-between items-center text-[13px]">
            <span>
              Montant exact lien Mobile Money :{" "}
              <strong className="text-t-brand font-mono-numbers">
                {formatFcfa(resultatPesee.montantFinalFcfa)}
              </strong>
            </span>
            <span className="text-[12px] text-muted">
              Écart pesée : {resultatPesee.ecartFcfa >= 0 ? "+" : ""}
              {formatFcfa(resultatPesee.ecartFcfa)}
            </span>
          </div>
        </Carte>
      </div>
    </div>
  );
}

export function SectionCapacitesEtCirculaire() {
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const mLocale = marketplaceEffective(etatLocal);
  const reservations = useMemo(() => mLocale.capacitesReservations ?? [], [mLocale.capacitesReservations]);

  const [qteKg, setQteKg] = useState<number>(1500);
  const [prixFerme, setPrixFerme] = useState<number>(240);
  const [prixGros, setPrixGros] = useState<number>(320);
  const [coutTransp, setCoutTransp] = useState<number>(55000);

  const [modalResaOuvert, setModalResaOuvert] = useState(false);
  const [typeCap, setTypeCap] = useState<
    "machine_agricole" | "drone_traitement" | "chambre_froide" | "atelier_transformation"
  >("machine_agricole");
  const [titreCap, setTitreCap] = useState("Tracteur 75 CV + herse · Canton Kloto");
  const [qteCap, setQteCap] = useState<number>(5);
  const [tarifCap, setTarifCap] = useState<number>(35000);
  const [parcelleGps, setParcelleGps] = useState("6.9012, 0.6295 · Kpalimé");
  const [retourAction, setRetourAction] = useState<string | null>(null);

  const cmp = calculerComparatifBordChamp({
    quantiteKg: qteKg,
    prixBordChampFcfaKg: prixFerme,
    prixMarcheGrosFcfaKg: prixGros,
    coutTransportEstimeTotalFcfa: coutTransp,
  });

  function enregistrerReservationCapacite() {
    const montantFcfa = Math.max(0, Math.round(qteCap * tarifCap));
    const debut = new Date().toISOString().slice(0, 10);
    const fin = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);
    const unite = typeCap === "chambre_froide" ? "caisses/j" : "ha";
    const id = `cap-${Date.now().toString(36)}`;

    modifier((e) =>
      ajouterReservationCapaciteLocal(e, {
        id,
        type: typeCap,
        titre: titreCap.trim() || "Prestation machine / froid",
        parcelleGps: parcelleGps.trim() || undefined,
        dateDebut: debut,
        dateFin: fin,
        quantite: qteCap,
        unite,
        montantFcfa,
        statut: "confirmee",
        creeLe: new Date().toISOString(),
      }),
    );

    void appelApiMarche("/api/marche/stockage", {
      method: "POST",
      requiertSession: true,
      body: {
        typeReservation: typeCap,
        dateDebut: debut,
        dateFin: fin,
        quantite: qteCap,
        unite,
        parcelleGps: parcelleGps.trim() || undefined,
        montantFcfa,
        warrantageDemande: false,
      },
    });

    setRetourAction(`Créneau confirmé : ${titreCap} (${qteCap} ${unite} · ${formatFcfa(montantFcfa)}).`);
    setModalResaOuvert(false);
  }

  function publierOffreCirculaire(libelle: string, prixFcfaKg: number) {
    const id = `circ-${Date.now().toString(36)}`;
    modifier((e) =>
      publierProduitBoutiqueLocal(e, {
        id,
        libelle,
        categorie: "economie_circulaire",
        description:
          "Lot issu de la bourse Économie Circulaire Cultiso (traçabilité NPK / protéines brutes vérifiée).",
        image: "/images/site/champ-manioc-640.webp",
        stock_kg: 500,
        prix_fcfa_kg: prixFcfaKg,
        delaiLivraison: "Sous 48 h (départ atelier)",
        chaineFroid: false,
        enVitrine: true,
        creeLe: new Date().toISOString(),
      }),
    );
    setRetourAction(`Offre circulaire « ${libelle} » publiée dans votre catalogue vitrine.`);
  }

  return (
    <div className="space-y-4">
      {retourAction && (
        <div
          role="status"
          className="rounded-xl border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/50 px-3.5 py-2 text-[12.5px] font-semibold text-t-brand"
        >
          {retourAction}
        </div>
      )}

      {/* Calculateur Départ Ferme vs Marché de gros */}
      <Carte className="p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-2">
          <StarsIcon className="w-5 h-5 text-t-brand" />
          <div>
            <h2 className="font-title font-bold text-[15.5px] m-0">
              Calculateur « Vendre départ ferme vs Acheminer au marché de gros »
            </h2>
            <p className="text-[12px] text-muted m-0">
              Arbitrage net après transport estimé et 2 % de freinte/perte route.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div>
            <span className="text-[11.5px] text-muted block mb-1">Volume lot (kg)</span>
            <InputNumber min={50} value={qteKg} onChange={(v) => setQteKg(Number(v ?? 50))} className="w-full" />
          </div>
          <div>
            <span className="text-[11.5px] text-muted block mb-1">Prix bord-champ (FCFA/kg)</span>
            <InputNumber min={50} value={prixFerme} onChange={(v) => setPrixFerme(Number(v ?? 50))} className="w-full" />
          </div>
          <div>
            <span className="text-[11.5px] text-muted block mb-1">Prix gros ville (FCFA/kg)</span>
            <InputNumber min={50} value={prixGros} onChange={(v) => setPrixGros(Number(v ?? 50))} className="w-full" />
          </div>
          <div>
            <span className="text-[11.5px] text-muted block mb-1">Transport total (FCFA)</span>
            <InputNumber min={0} value={coutTransp} onChange={(v) => setCoutTransp(Number(v ?? 0))} className="w-full" />
          </div>
        </div>

        <div className="rounded-xl bg-[var(--cul-pill-active-bg)]/50 border border-[var(--cul-pill-active-border)] p-3 flex flex-wrap items-center justify-between gap-3 text-[13px]">
          <div>
            Départ ferme : <strong>{formatFcfa(cmp.recetteBordChampFcfa)}</strong> · Net marché gros :{" "}
            <strong className="text-t-brand">{formatFcfa(cmp.recetteNetteGrosFcfa)}</strong>
          </div>
          <span className="font-bold text-t-brand">
            Recommandation :{" "}
            {cmp.optionRecommandee === "marche_gros"
              ? `Acheminer (+${formatFcfa(cmp.gainNetGrosFcfa)} net)`
              : "Vendre départ ferme"}
          </span>
        </div>
      </Carte>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Capacités Machines, Drones & Froid solaire */}
        <Carte className="p-4 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <WheelIcon className="w-5 h-5 text-t-brand" />
              <h3 className="font-title font-bold text-[15px] m-0">
                Capacités réservables (Machines, Drones &amp; Froid)
              </h3>
            </div>
            <Button size="small" type="primary" onClick={() => setModalResaOuvert(true)}>
              Réserver un créneau
            </Button>
          </div>
          <p className="text-[12.5px] text-muted m-0">
            Mutualisez vos prestations tracteur / drone à l&apos;hectare ou louez vos casiers de chambre froide solaire.
          </p>
          <div className="space-y-2 text-[12.5px]">
            <div className="rounded-lg border border-border p-2.5 flex justify-between items-center gap-2">
              <span>Tracteur 75 CV + herse · Canton Kloto (groupement 5 ha)</span>
              <strong className="text-t-brand shrink-0">35 000 FCFA / ha</strong>
            </div>
            <div className="rounded-lg border border-border p-2.5 flex justify-between items-center gap-2">
              <span>Drone pulvérisation précision (cartographie NDVI incl.)</span>
              <strong className="text-t-brand shrink-0">12 500 FCFA / ha</strong>
            </div>
            {reservations.slice(0, 3).map((r) => (
              <div
                key={r.id}
                className="rounded-lg border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/35 p-2.5 flex justify-between items-center gap-2"
              >
                <span className="truncate">
                  {r.titre} ({r.quantite} {r.unite} · {r.dateDebut})
                </span>
                <strong className="text-t-brand shrink-0">{formatFcfa(r.montantFcfa)}</strong>
              </div>
            ))}
          </div>
          <Link href="/stockage" className="text-[12.5px] font-semibold text-t-brand no-underline hover:underline inline-block">
            Ouvrir le module Stockage Stockage →
          </Link>
        </Carte>

        {/* Bourse Économie Circulaire */}
        <Carte className="p-4 space-y-2.5">
          <h3 className="font-title font-bold text-[15px] m-0">
            Bourse Économie Circulaire (BSF, Compost &amp; Biodéchets)
          </h3>
          <p className="text-[12.5px] text-muted m-0">
            Connectez biodéchets HORECA / drêches / fientes aux éleveurs de mouches BSF et composteurs certifiés.
          </p>
          <div className="space-y-2 text-[12.5px]">
            <div className="rounded-lg border border-border p-2.5 flex justify-between items-center gap-2">
              <span>Farine larves BSF séchées · 42 % protéines brutes (950 FCFA/kg)</span>
              <Button
                size="small"
                onClick={() =>
                  publierOffreCirculaire("Farine larves BSF séchées 42 % protéines", 950)
                }
              >
                Publier
              </Button>
            </div>
            <div className="rounded-lg border border-border p-2.5 flex justify-between items-center gap-2">
              <span>Compost organique criblé + frass BSF (190 FCFA/kg)</span>
              <Button
                size="small"
                onClick={() =>
                  publierOffreCirculaire("Compost organique criblé + frass BSF", 190)
                }
              >
                Publier
              </Button>
            </div>
          </div>
          <Link href="/marche/demandes" className="text-[12.5px] font-semibold text-t-brand no-underline hover:underline inline-block">
            Publier un gisement / besoin circulaire →
          </Link>
        </Carte>
      </div>

      <Modal
        open={modalResaOuvert}
        onCancel={() => setModalResaOuvert(false)}
        onOk={enregistrerReservationCapacite}
        title="Réserver une capacité (Machine, Drone ou Atelier)"
        okText="Confirmer le créneau"
        cancelText="Annuler"
      >
        <div className="space-y-3 pt-2">
          <div>
            <span className="text-[12px] text-muted block mb-1">Type de ressource</span>
            <Select
              className="w-full"
              value={typeCap}
              onChange={(v) => setTypeCap(v)}
              options={[
                { value: "machine_agricole", label: "Tracteur / Moissonneuse (prestation ha)" },
                { value: "drone_traitement", label: "Drone agricole pulvérisation / NDVI" },
                { value: "chambre_froide", label: "Casier chambre froide solaire (+4 °C)" },
                { value: "atelier_transformation", label: "Atelier transformation / séchoir solaire" },
              ]}
            />
          </div>
          <div>
            <span className="text-[12px] text-muted block mb-1">Prestation &amp; secteur</span>
            <Input value={titreCap} onChange={(e) => setTitreCap(e.target.value)} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <span className="text-[12px] text-muted block mb-1">Quantité (ha ou caisses)</span>
              <InputNumber min={1} className="w-full" value={qteCap} onChange={(v) => setQteCap(Number(v ?? 1))} />
            </div>
            <div>
              <span className="text-[12px] text-muted block mb-1">Tarif unitaire (FCFA)</span>
              <InputNumber min={500} className="w-full" value={tarifCap} onChange={(v) => setTarifCap(Number(v ?? 500))} />
            </div>
          </div>
          <div>
            <span className="text-[12px] text-muted block mb-1">Coordonnées GPS / Parcelle</span>
            <Input value={parcelleGps} onChange={(e) => setParcelleGps(e.target.value)} />
          </div>
          <div className="rounded-xl bg-sunken/60 border border-border p-3 flex justify-between text-[13px]">
            <span>Estimation engagement</span>
            <strong className="text-t-brand">{formatFcfa(qteCap * tarifCap)}</strong>
          </div>
        </div>
      </Modal>
    </div>
  );
}
