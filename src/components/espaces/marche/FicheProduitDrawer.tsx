"use client";

import React, { useMemo, useState } from "react";
import { Button, Drawer, Tabs } from "antd";
import {
  AddCircleIcon,
  AltArrowLeftIcon,
  AltArrowRightIcon,
  BagCheckIcon,
  CheckCircleIcon,
  ClockCircleIcon,
  LayersMinimalisticIcon,
  MapPointIcon,
  MinusIcon,
  ShieldWarningIcon,
  StarsIcon,
} from "@solar-icons/react/linear";
import { OrigineBadge } from "@/components/espaces/Pastilles";
import { formatFcfa, formatNombre, nomSansFictif } from "@/lib/demo";
import {
  CATEGORIES_MARCHE,
  ROLES_ACTEURS_MARCHE,
  type OffreMarche,
  type VarianteOffre,
} from "@/lib/demo/marche-catalogue";
import {
  PAYS_UEMOA_CONFIG,
  construireLienWaMe,
  genererMessageWhatsAppProduit,
} from "@/lib/marche/whatsapp-kit";
import { KitWhatsAppModal } from "./KitWhatsAppModal";

interface Props {
  offre: OffreMarche | null;
  ouvert: boolean;
  estFavori: boolean;
  toutesLesOffres: readonly OffreMarche[];
  onFermer: () => void;
  onAjouterPanier: (offre: OffreMarche, variante: VarianteOffre, quantite: number) => void;
  onCommanderDirect: (offre: OffreMarche, variante: VarianteOffre, quantite: number) => void;
  onBasculerFavori: (offreId: string) => void;
  onSelectionnerOffre: (offre: OffreMarche) => void;
}

/**
 * Contenu structuré en 2 colonnes inspiré des captures Product Details (0cee3d / f197b6) :
 * galerie + vignettes à gauche, caractéristiques + conditionnement + stepper + actions à droite,
 * puis onglets Description / Traçabilité / Avis avec distribution par étoiles et produits liés.
 */
function ContenuFicheProduit({
  offre,
  estFavori,
  toutesLesOffres,
  onFermer,
  onAjouterPanier,
  onCommanderDirect,
  onBasculerFavori,
  onSelectionnerOffre,
}: Omit<Props, "ouvert"> & { offre: OffreMarche }) {
  const [imageIndex, setImageIndex] = useState(0);
  const [varianteId, setVarianteId] = useState(offre.variantes[0]?.id ?? "");
  const [quantite, setQuantite] = useState(1);
  const [kitWhatsappOuvert, setKitWhatsappOuvert] = useState(false);

  const galerie = offre.galerie.length > 0 ? offre.galerie : [offre.image];
  const imageActive = galerie[imageIndex] ?? offre.image;
  const variante =
    offre.variantes.find((v) => v.id === varianteId) ?? offre.variantes[0];

  const categorieLibelle =
    CATEGORIES_MARCHE.find((c) => c.id === offre.categorie)?.libelle ?? "Marché";

  const associes = useMemo(
    () =>
      toutesLesOffres
        .filter((o) => o.id !== offre.id && o.statutStock !== "epuise")
        .sort((a, b) => (a.categorie === offre.categorie ? -1 : b.categorie === offre.categorie ? 1 : 0))
        .slice(0, 3),
    [offre.categorie, offre.id, toutesLesOffres],
  );

  const substitut = useMemo(
    () =>
      offre.substitutionId
        ? toutesLesOffres.find((o) => o.id === offre.substitutionId)
        : undefined,
    [offre.substitutionId, toutesLesOffres],
  );

  // Distribution réaliste des avis pour la barre 5 → 1 étoiles (capture 0cee3d)
  const repartitionEtoiles = useMemo(() => {
    const counts = [0, 0, 0, 0, 0];
    offre.avis.forEach((a) => {
      const etoile = Math.min(5, Math.max(1, Math.round(a.note)));
      counts[etoile - 1] += 1;
    });
    const total = offre.avis.length || 1;
    return [5, 4, 3, 2, 1].map((note) => ({
      note,
      count: counts[note - 1],
      pct: offre.avis.length > 0 ? Math.round((counts[note - 1] / total) * 100) : note === 5 ? 82 : note === 4 ? 14 : 4,
    }));
  }, [offre.avis]);

  const prixTotal = (variante?.prixFcfa ?? 0) * quantite;
  const estIndisponible = offre.statutStock === "epuise" || offre.statutStock === "a_venir";

  return (
    <div className="flex flex-col gap-6 pb-2">
      {/* Bloc haut 2 colonnes : Galerie (5/12) + Achat (7/12) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
        {/* Galerie + Miniatures */}
        <div className="md:col-span-5 space-y-2.5">
          <div className="relative aspect-square w-full marche-product-stage p-3 border border-border overflow-hidden">
            <img
              src={imageActive}
              alt={offre.titre}
              className="w-full h-full object-cover rounded-[12px]"
            />

            {offre.remisePct && offre.remisePct > 0 && (
              <span className="absolute top-4 left-4 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-[var(--cul-brand-solid)] text-[var(--ork-use-text-on-brand-bold)] shadow-xs">
                -{offre.remisePct} %
              </span>
            )}

            {galerie.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => setImageIndex((i) => (i - 1 + galerie.length) % galerie.length)}
                  aria-label="Photo précédente"
                  className="cul-focus absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface/95 border border-border text-foreground flex items-center justify-center shadow-xs cursor-pointer hover:bg-sunken"
                >
                  <AltArrowLeftIcon className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => setImageIndex((i) => (i + 1) % galerie.length)}
                  aria-label="Photo suivante"
                  className="cul-focus absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-surface/95 border border-border text-foreground flex items-center justify-center shadow-xs cursor-pointer hover:bg-sunken"
                >
                  <AltArrowRightIcon className="w-4 h-4" />
                </button>
              </>
            )}
          </div>

          {galerie.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
              {galerie.map((src, idx) => (
                <button
                  key={src}
                  type="button"
                  onClick={() => setImageIndex(idx)}
                  aria-label={`Afficher la photo ${idx + 1}`}
                  className={`cul-focus w-16 h-14 p-1 marche-product-stage border shrink-0 transition-all cursor-pointer ${
                    idx === imageIndex
                      ? "border-[var(--cul-brand-solid)] bg-[var(--cul-pill-active-bg)]"
                      : "border-border opacity-75 hover:opacity-100"
                  }`}
                >
                  <img
                    src={src}
                    alt={`${offre.titre} vue ${idx + 1}`}
                    className="w-full h-full object-cover rounded-[8px]"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Colonne achat */}
        <div className="md:col-span-7 space-y-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-semibold text-t-brand">{categorieLibelle}</span>
              {offre.statutStock === "en_stock" && (
                <span className="cul-pastille cul-teinte-vert">
                  En stock · {formatNombre(offre.stockDisponibleKg)} kg
                </span>
              )}
              {offre.statutStock === "stock_bas" && (
                <span className="cul-pastille cul-teinte-orange">
                  Stock limité · {formatNombre(offre.stockDisponibleKg)} kg
                </span>
              )}
              {offre.statutStock === "a_venir" && (
                <span className="cul-pastille cul-teinte-proposee">
                  Récolte dans {offre.disponibleDansJours ?? 7} j
                </span>
              )}
              {offre.statutStock === "epuise" && (
                <span className="cul-pastille cul-teinte-rouge">Rupture temporaire</span>
              )}
            </div>

            <h2 className="font-title font-bold text-[21px] sm:text-[23px] leading-snug text-foreground m-0">
              {offre.titre}
            </h2>

            {/* Évaluation & Prix */}
            <div className="flex flex-wrap items-center gap-2 text-[12.5px] pt-0.5">
              <span className="inline-flex items-center gap-0.5" aria-hidden="true">
                {Array.from({ length: 5 }).map((_, i) => (
                  <span
                    key={i}
                    className={i < Math.round(offre.vendeur.note) ? "cul-etoile-or" : "text-muted/35"}
                  >
                    ★
                  </span>
                ))}
              </span>
              <span className="font-semibold font-mono-numbers tabular-nums text-foreground">
                {offre.vendeur.note.toFixed(1)}
              </span>
              <span className="text-muted">({offre.vendeur.nbAvis} avis)</span>
              <span className="text-border" aria-hidden="true">|</span>
              <span className="inline-flex items-center gap-1 text-muted">
                {offre.vendeur.verifie && (
                  <CheckCircleIcon className="w-3.5 h-3.5 text-t-brand shrink-0" />
                )}
                <strong className="text-foreground font-medium">{nomSansFictif(offre.vendeur.nom)}</strong>
              </span>
            </div>
          </div>

          {/* Prix principal + barré */}
          <div className="flex flex-wrap items-baseline gap-2.5">
            <span className="font-title font-bold text-[24px] text-foreground font-mono-numbers tabular-nums">
              {formatFcfa(variante?.prixFcfa ?? 0)}
            </span>
            {variante?.prixBarreFcfa && (
              <span className="text-[15px] text-muted line-through font-mono-numbers tabular-nums">
                {formatFcfa(variante.prixBarreFcfa)}
              </span>
            )}
            <OrigineBadge origine={offre.originePrix} />
          </div>

          <p className="text-[13.5px] leading-relaxed text-muted m-0">{offre.description}</p>

          {(offre.poidsVariable || offre.preventeJours || offre.roleActeur) && (
            <div className="flex flex-wrap gap-1.5 text-[11.5px]">
              {offre.roleActeur && (
                <span className="cul-pastille cul-teinte-vert">
                  {ROLES_ACTEURS_MARCHE[offre.roleActeur]}
                </span>
              )}
              {offre.preventeJours && (
                <span className="cul-pastille cul-teinte-estimation">
                  Pré-vente bande J-{offre.preventeJours} · Acompte 30 % possible
                </span>
              )}
              {offre.poidsVariable && (
                <span className="cul-pastille cul-teinte-orange">
                  Poids variable · Pesée confirmée avant lien Mobile Money
                </span>
              )}
            </div>
          )}

          {offre.paliersPrix && offre.paliersPrix.length > 0 && (
            <div className="rounded-[12px] border border-border bg-sunken/40 p-3 space-y-2">
              <div className="text-[11.5px] font-bold uppercase tracking-wider text-muted">
                Tarifs multi-clients (stock unique Stockage)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                {offre.paliersPrix.map((pal) => (
                  <div
                    key={pal.segment}
                    className="rounded-[9px] border border-border bg-surface px-2.5 py-2"
                  >
                    <div className="text-[11px] font-semibold text-t-brand">{pal.libelle}</div>
                    <div className="text-[14px] font-bold font-mono-numbers text-foreground">
                      {formatFcfa(pal.prixFcfa)} / kg
                    </div>
                    <div className="text-[11px] text-muted">{pal.minQuantiteLabel}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {substitut && (
            <div className="p-3 rounded-[12px] border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/50 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-wider text-t-brand m-0">
                  Substitut disponible immédiatement
                </p>
                <p className="text-[13px] font-semibold text-foreground m-0 truncate">
                  {nomSansFictif(substitut.titre)} · {nomSansFictif(substitut.vendeur.nom)}
                </p>
              </div>
              <Button size="small" onClick={() => onSelectionnerOffre(substitut)} className="shrink-0">
                Voir
              </Button>
            </div>
          )}

          {/* Conditionnement */}
          <div className="space-y-2">
            <p className="text-[12px] font-bold uppercase tracking-wider text-muted m-0">
              Conditionnement
            </p>
            <div className="flex flex-wrap gap-2">
              {offre.variantes.map((v) => {
                const actif = v.id === variante?.id;
                return (
                  <button
                    key={v.id}
                    type="button"
                    aria-pressed={actif}
                    onClick={() => setVarianteId(v.id)}
                    className={`cul-focus min-h-(--cible-tactile) px-3.5 py-1.5 rounded-full border text-left transition-colors cursor-pointer inline-flex items-center gap-2 ${
                      actif
                        ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                        : "bg-surface border-border text-foreground hover:bg-sunken"
                    }`}
                  >
                    <span className="text-[12.5px]">{v.libelle}</span>
                    <span className="text-[12px] font-mono-numbers tabular-nums opacity-85">
                      {formatFcfa(v.prixFcfa)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantité + Boutons d'action (ligne unique façon 0cee3d) */}
          <div className="pt-2 space-y-2.5">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="inline-flex items-center rounded-full border border-border bg-sunken/70 p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => setQuantite((q) => Math.max(1, q - 1))}
                  aria-label="Diminuer la quantité"
                  className="cul-focus w-(--cible-tactile) h-(--cible-tactile) rounded-full flex items-center justify-center text-foreground hover:bg-surface border-0 bg-transparent cursor-pointer"
                >
                  <MinusIcon className="w-4 h-4" />
                </button>
                <span className="w-9 text-center text-[14px] font-bold font-mono-numbers tabular-nums">
                  {quantite}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantite((q) => q + 1)}
                  aria-label="Augmenter la quantité"
                  className="cul-focus w-(--cible-tactile) h-(--cible-tactile) rounded-full flex items-center justify-center text-foreground hover:bg-surface border-0 bg-transparent cursor-pointer"
                >
                  <AddCircleIcon className="w-4 h-4" />
                </button>
              </div>

              <Button
                type="primary"
                disabled={estIndisponible || !variante}
                onClick={() => {
                  if (variante) onAjouterPanier(offre, variante, quantite);
                }}
                className="flex-1 min-h-(--cible-tactile) font-semibold"
                icon={<BagCheckIcon className="w-4 h-4" />}
              >
                {estIndisponible ? "Indisponible" : `Ajouter (${formatFcfa(prixTotal)})`}
              </Button>

              {!estIndisponible && variante && (
                <Button
                  onClick={() => {
                    onCommanderDirect(offre, variante, quantite);
                    onFermer();
                  }}
                  className="min-h-(--cible-tactile) font-semibold !bg-[var(--cul-amber-subtle)] !text-[var(--cul-amber-fg)] !border-[var(--ork-use-border-default)]"
                >
                  Commander
                </Button>
              )}

              <button
                type="button"
                onClick={() => onBasculerFavori(offre.id)}
                aria-label={estFavori ? "Retirer de ma liste d'achats" : "Ajouter à ma liste d'achats"}
                className={`cul-focus w-(--cible-tactile) h-(--cible-tactile) rounded-full border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                  estFavori
                    ? "bg-[var(--cul-amber-subtle)] text-[var(--cul-amber-fg)] border-[var(--cul-star-gold)]"
                    : "bg-surface text-foreground border-border hover:bg-sunken"
                }`}
              >
                <StarsIcon className="w-4.5 h-4.5" />
              </button>
            </div>

            {/* Actions Point B WhatsApp & Prompt Affiche Pro */}
            <div className="flex flex-wrap gap-2 pt-1">
              <a
                href={construireLienWaMe({
                  message: genererMessageWhatsAppProduit({
                    titreProduit: offre.titre,
                    categorie: offre.categorie,
                    prixFcfa: variante?.prixFcfa ?? 0,
                    unite: variante?.libelle ?? "lot",
                    prixHorecaFcfa: offre.paliersPrix?.find((p) => p.segment === "horeca")?.prixFcfa,
                    prixGrosFcfa: offre.paliersPrix?.find((p) => p.segment === "gros")?.prixFcfa,
                    quantiteDisponible:
                      offre.stockDisponibleKg > 0
                        ? `${formatNombre(offre.stockDisponibleKg)} kg (${quantite}× souhaité)`
                        : "Réservation bande",
                    ville: offre.vendeur.ville,
                    pays: offre.pays ?? offre.vendeur.pays ?? "TG",
                    vendeurNom: nomSansFictif(offre.vendeur.nom),
                    delaiLivraison: offre.delaiLivraison,
                    poidsVariable: offre.poidsVariable,
                    preventeJours: offre.preventeJours,
                  }),
                })}
                target="_blank"
                rel="noopener noreferrer"
                className="cul-focus min-h-(--cible-min) px-3 rounded-full border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)] text-[var(--cul-pill-active-fg)] text-[12px] font-semibold inline-flex items-center gap-1.5 no-underline hover:opacity-90"
              >
                <span>Commander / négocier sur WhatsApp (wa.me)</span>
              </a>
              <Button size="middle" onClick={() => setKitWhatsappOuvert(true)}>
                Kit Vendeur &amp; Prompt Affiche Pro
              </Button>
            </div>
          </div>

          <KitWhatsAppModal
            ouvert={kitWhatsappOuvert}
            onFermer={() => setKitWhatsappOuvert(false)}
            entree={{
              titreProduit: offre.titre,
              prixFcfa: variante?.prixFcfa ?? 0,
              unite: variante?.libelle ?? "lot",
              prixHorecaFcfa: offre.paliersPrix?.find((p) => p.segment === "horeca")?.prixFcfa,
              prixGrosFcfa: offre.paliersPrix?.find((p) => p.segment === "gros")?.prixFcfa,
              quantiteDisponible:
                offre.stockDisponibleKg > 0
                  ? `${formatNombre(offre.stockDisponibleKg)} kg`
                  : "Pré-vente",
              ville: offre.vendeur.ville,
              pays: offre.pays ?? offre.vendeur.pays ?? "TG",
              vendeurNom: nomSansFictif(offre.vendeur.nom),
              roleActeur: offre.roleActeur,
              delaiLivraison: offre.delaiLivraison,
              poidsVariable: offre.poidsVariable,
              preventeJours: offre.preventeJours,
            }}
          />

          {/* Métadonnées propres (style SKU / Provenance / Délai de 0cee3d) */}
          <div className="pt-3 border-t border-border/70 grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[12px] text-muted">
            <div>
              <span className="font-semibold text-foreground">Origine : </span>
              {offre.vendeur.ville}, {offre.vendeur.region} (
              {PAYS_UEMOA_CONFIG[offre.pays ?? offre.vendeur.pays ?? "TG"].nom})
            </div>
            <div className="inline-flex items-center gap-1">
              <ClockCircleIcon className="w-3.5 h-3.5 shrink-0" />
              <span>{offre.delaiLivraison}</span>
            </div>
            <div>
              <span className="font-semibold text-foreground">Réf. lot : </span>
              <span className="font-mono-numbers">{offre.id.toUpperCase()}</span>
            </div>
            <div className="inline-flex items-center gap-1">
              <ShieldWarningIcon className="w-3.5 h-3.5 text-t-brand shrink-0" />
              <span>Contrôle qualité Cultiso</span>
            </div>
          </div>
        </div>
      </div>

      {/* Onglets Description | Traçabilité & Infos | Avis (style 0cee3d / f197b6) */}
      <Tabs
        defaultActiveKey="description"
        items={[
          {
            key: "description",
            label: "Description",
            children: (
              <div className="space-y-3 text-[13.5px] leading-relaxed text-foreground">
                <p className="m-0">{offre.description}</p>
                {offre.prixUnitaireRefFcfaKg && (
                  <div className="p-3.5 rounded-[12px] bg-sunken/60 border border-border text-[13px] text-muted">
                    Prix moyen régional relevé :{" "}
                    <strong className="text-foreground font-mono-numbers">
                      {formatFcfa(offre.prixUnitaireRefFcfaKg)}/kg
                    </strong>
                    . Consultez les variations en direct dans l&apos;onglet Cours des prix.
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
                  <div className="p-3 rounded-[12px] border border-border bg-surface flex items-center gap-2.5">
                    <CheckCircleIcon className="w-5 h-5 text-t-brand shrink-0" />
                    <div className="text-[12px] font-semibold text-foreground">Producteur vérifié</div>
                  </div>
                  <div className="p-3 rounded-[12px] border border-border bg-surface flex items-center gap-2.5">
                    <MapPointIcon className="w-5 h-5 text-t-brand shrink-0" />
                    <div className="text-[12px] font-semibold text-foreground">Suivi livraison live</div>
                  </div>
                  <div className="p-3 rounded-[12px] border border-border bg-surface flex items-center gap-2.5">
                    <ShieldWarningIcon className="w-5 h-5 text-t-brand shrink-0" />
                    <div className="text-[12px] font-semibold text-foreground">Paiement sécurisé</div>
                  </div>
                </div>
              </div>
            ),
          },
          {
            key: "infos",
            label: "Traçabilité & Infos",
            children: (
              <div className="border border-border rounded-[14px] overflow-hidden bg-surface">
                <div className="px-4 py-2.5 marche-table-head flex items-center justify-between text-[11.5px] font-bold uppercase tracking-wider">
                  <span>Attribut qualité</span>
                  <span>Spécification du lot</span>
                </div>
                <dl className="m-0 divide-y divide-border bg-surface">
                  {offre.specs.map((spec, idx) => (
                    <div
                      key={spec.label}
                      className={`px-4 py-2.5 flex items-center justify-between gap-3 text-[13px] ${
                        idx % 2 === 1 ? "bg-sunken/35" : ""
                      }`}
                    >
                      <dt className="text-muted font-medium">{spec.label}</dt>
                      <dd className="m-0 font-semibold text-foreground text-right">{spec.valeur}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            ),
          },
          {
            key: "avis",
            label: `Avis (${offre.avis.length})`,
            children: (
              <div className="space-y-4">
                {/* Synthèse note + barres 5 → 1 étoiles (capture 0cee3d) */}
                <div className="p-4 rounded-[14px] border border-border bg-sunken/40 grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                  <div className="sm:col-span-4 text-center sm:border-r sm:border-border sm:pr-4">
                    <div className="font-title font-bold text-[28px] leading-none text-foreground font-mono-numbers">
                      {offre.vendeur.note.toFixed(1)}{" "}
                      <span className="text-[14px] font-normal text-muted">/ 5</span>
                    </div>
                    <div className="flex items-center justify-center gap-0.5 text-[14px] my-1.5" aria-hidden="true">
                      {Array.from({ length: 5 }).map((_, i) => (
                        <span
                          key={i}
                          className={i < Math.round(offre.vendeur.note) ? "cul-etoile-or" : "text-muted/35"}
                        >
                          ★
                        </span>
                      ))}
                    </div>
                    <div className="text-[12px] text-muted">{offre.vendeur.nbAvis} avis clients</div>
                  </div>
                  <div className="sm:col-span-8 space-y-1.5">
                    {repartitionEtoiles.map((row) => (
                      <div key={row.note} className="flex items-center gap-2.5 text-[12px]">
                        <span className="w-12 text-muted font-medium shrink-0">{row.note} ★</span>
                        <div className="flex-1 h-2 rounded-full bg-surface border border-border/60 overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[var(--cul-star-gold)]"
                            style={{ width: `${row.pct}%` }}
                          />
                        </div>
                        <span className="w-8 text-right text-muted font-mono-numbers tabular-nums">
                          {row.pct}%
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {offre.avis.length === 0 ? (
                  <p className="text-[13px] text-muted m-0 py-2">
                    Aucun avis détaillé pour ce lot pour le moment.
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {offre.avis.map((av) => (
                      <div key={av.id} className="dash-carte p-3.5 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[13px] font-semibold text-foreground">
                            {av.auteur} <span className="text-muted font-normal">· {av.ville}</span>
                          </span>
                          <span className="text-[11.5px] text-muted">{av.date}</span>
                        </div>
                        <div className="flex items-center gap-0.5 text-[12px]" aria-label={`Note ${av.note} sur 5`}>
                          {Array.from({ length: 5 }).map((_, i) => (
                            <span
                              key={i}
                              className={i < Math.round(av.note) ? "cul-etoile-or" : "text-muted/35"}
                            >
                              ★
                            </span>
                          ))}
                        </div>
                        <p className="text-[13px] text-foreground m-0">{av.commentaire}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ),
          },
        ]}
      />

      {/* Produits associés */}
      {associes.length > 0 && (
        <div className="pt-4 border-t border-border">
          <div className="flex items-center gap-1.5 mb-3">
            <LayersMinimalisticIcon className="w-4 h-4 text-t-brand" />
            <h3 className="font-title font-bold text-[14.5px] text-foreground m-0">
              Produits complémentaires
            </h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {associes.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectionnerOffre(item)}
                className="cul-focus marche-product-card text-left p-2.5 overflow-hidden transition-colors cursor-pointer"
              >
                <div className="marche-product-stage p-1.5 overflow-hidden">
                  <img
                    src={item.image}
                    alt={item.titre}
                    className="w-full h-24 object-cover rounded-[8px]"
                  />
                </div>
                <div className="pt-2 px-1">
                  <div className="text-[12.5px] font-semibold text-foreground truncate">{item.titre}</div>
                  <div className="text-[12.5px] font-bold text-t-brand font-mono-numbers mt-0.5">
                    {formatFcfa(item.variantes[0]?.prixFcfa ?? 0)}
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function FicheProduitDrawer(props: Props) {
  return (
    <Drawer
      title={props.offre ? "Détail du lot · Place de marché" : "Détail du lot"}
      open={props.ouvert && props.offre !== null}
      onClose={props.onFermer}
      size={860}
      destroyOnHidden
    >
      {props.offre && (
        <ContenuFicheProduit
          key={props.offre.id}
          offre={props.offre}
          estFavori={props.estFavori}
          toutesLesOffres={props.toutesLesOffres}
          onFermer={props.onFermer}
          onAjouterPanier={props.onAjouterPanier}
          onCommanderDirect={props.onCommanderDirect}
          onBasculerFavori={props.onBasculerFavori}
          onSelectionnerOffre={props.onSelectionnerOffre}
        />
      )}
    </Drawer>
  );
}
