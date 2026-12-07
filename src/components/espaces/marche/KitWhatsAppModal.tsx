"use client";

import { useMemo, useState } from "react";
import { Button, Drawer, Input } from "antd";
import { ArrowRightIcon, CheckCircleIcon, CopyIcon, StarsIcon } from "@solar-icons/react/linear";
import type { PaysUemoa, RoleActeurMarche } from "@/lib/demo/marche-catalogue";
import {
  COMMUNAUTES_WHATSAPP_DEFAUT,
  FORMATS_AFFICHE_PRO,
  PAYS_UEMOA_CONFIG,
  STYLES_AFFICHE_PRO,
  construireLienWaMe,
  formatFcfaEntier,
  genererMessageWhatsAppProduit,
  genererPromptAffichePro,
  type FormatAffichePro,
  type StyleAffichePro,
} from "@/lib/marche/whatsapp-kit";

export interface DonneesKitWhatsApp {
  titreProduit: string;
  prixFcfa: number;
  unite: string;
  prixHorecaFcfa?: number;
  prixGrosFcfa?: number;
  quantiteDisponible: string;
  ville: string;
  pays: PaysUemoa;
  vendeurNom: string;
  roleActeur?: RoleActeurMarche | string;
  delaiLivraison: string;
  poidsVariable?: boolean;
  preventeJours?: number;
  lienProduitCultiso?: string;
  lienCommunauteWhatsapp?: string;
  telephoneVendeurWhatsapp?: string;
}

async function copierTexteFiable(texte: string): Promise<boolean> {
  if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(texte);
      return true;
    } catch {
      // Fallback ci-dessous
    }
  }
  if (typeof document === "undefined") return false;
  try {
    const area = document.createElement("textarea");
    area.value = texte;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.left = "-9999px";
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

export function KitWhatsAppModal({
  ouvert,
  entree,
  onFermer,
}: {
  ouvert: boolean;
  entree: DonneesKitWhatsApp | null;
  onFermer: () => void;
}) {
  const [format, setFormat] = useState<FormatAffichePro>("statut_9_16");
  const [style, setStyle] = useState<StyleAffichePro>("marche_terroir");
  const [copieEtat, setCopieEtat] = useState<{ cle: string; msg: string } | null>(null);

  const cleActive = `${ouvert ? "1" : "0"}-${entree?.titreProduit ?? ""}-${format}-${style}`;
  const statutCopie = copieEtat?.cle === cleActive ? copieEtat.msg : "";

  const promptAffiche = useMemo(() => {
    if (!entree) return "";
    return genererPromptAffichePro({
      titreProduit: entree.titreProduit,
      prixFcfa: entree.prixFcfa,
      unite: entree.unite,
      prixHorecaFcfa: entree.prixHorecaFcfa,
      prixGrosFcfa: entree.prixGrosFcfa,
      quantiteDisponible: entree.quantiteDisponible,
      ville: entree.ville,
      pays: entree.pays,
      vendeurNom: entree.vendeurNom,
      roleActeur: entree.roleActeur,
      poidsVariable: entree.poidsVariable,
      preventeJours: entree.preventeJours,
      format,
      style,
      referenceBoutique: entree.vendeurNom,
    });
  }, [entree, format, style]);

  const messageWhatsapp = useMemo(() => {
    if (!entree) return "";
    return genererMessageWhatsAppProduit({
      titreProduit: entree.titreProduit,
      prixFcfa: entree.prixFcfa,
      unite: entree.unite,
      prixHorecaFcfa: entree.prixHorecaFcfa,
      prixGrosFcfa: entree.prixGrosFcfa,
      quantiteDisponible: entree.quantiteDisponible,
      ville: entree.ville,
      pays: entree.pays,
      vendeurNom: entree.vendeurNom,
      delaiLivraison: entree.delaiLivraison,
      poidsVariable: entree.poidsVariable,
      preventeJours: entree.preventeJours,
      lienProduitCultiso: entree.lienProduitCultiso,
    });
  }, [entree]);

  const lienWaMe = useMemo(() => {
    if (!messageWhatsapp) return "#";
    return construireLienWaMe({
      telephone: entree?.telephoneVendeurWhatsapp,
      message: messageWhatsapp,
    });
  }, [entree?.telephoneVendeurWhatsapp, messageWhatsapp]);

  async function copierAvecFeedback(texte: string, messageConfirmation: string) {
    const ok = await copierTexteFiable(texte);
    setCopieEtat({
      cle: cleActive,
      msg: ok
        ? messageConfirmation
        : "Sélectionnez et copiez le texte manuellement (accès presse-papiers restreint).",
    });
  }

  return (
    <Drawer
      title="Kit Vente WhatsApp & Prompt Affiche Pro"
      open={ouvert}
      onClose={onFermer}
      size={660}
      styles={{ wrapper: { maxWidth: "100vw" } }}
      destroyOnHidden
    >
      {entree && (
        <div className="space-y-5 pb-4">
          {/* En-tête produit & zone Point B */}
          <div className="rounded-[14px] border border-border bg-sunken/50 p-3.5 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[12px] font-bold uppercase tracking-wider text-t-brand">
                Point B · Zéro API Meta payante requise
              </span>
              <span className="text-[12px] font-semibold text-foreground font-mono-numbers">
                {formatFcfaEntier(entree.prixFcfa)} / {entree.unite}
              </span>
            </div>
            <h3 className="font-title font-bold text-[16px] text-foreground m-0">
              {entree.titreProduit}
            </h3>
            <p className="text-[12.5px] text-muted m-0">
              {entree.vendeurNom} · {entree.ville} ({PAYS_UEMOA_CONFIG[entree.pays].nom}) ·{" "}
              {entree.quantiteDisponible}
            </p>
          </div>

          {statutCopie && (
            <div
              role="status"
              aria-live="polite"
              className="rounded-[12px] border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)] px-3.5 py-2.5 flex items-center gap-2 text-[13px] font-semibold text-[var(--cul-pill-active-fg)]"
            >
              <CheckCircleIcon className="w-4 h-4 shrink-0" />
              <span>{statutCopie}</span>
            </div>
          )}

          {/* Bloc 1 : Générateur de Prompt Affiche Pro (ChatGPT / Gemini) */}
          <section
            aria-labelledby="titre-prompt-affiche-pro"
            className="rounded-[14px] border border-border bg-surface p-4 space-y-3"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4
                  id="titre-prompt-affiche-pro"
                  className="font-title font-bold text-[15px] text-foreground m-0 flex items-center gap-1.5"
                >
                  <StarsIcon className="w-4 h-4 text-[var(--cul-amber-fg)] shrink-0" />
                  <span>Prompt Affiche Design Pro (ChatGPT / Gemini)</span>
                </h4>
                <p className="text-[12.5px] text-muted m-0 mt-0.5">
                  Cultiso prépare le brief photo &amp; typographie exact en FCFA à coller dans
                  ChatGPT Images ou Gemini — aucune image générée côté Cultiso.
                </p>
              </div>
            </div>

            <div className="space-y-2">
              <div className="text-[12px] font-semibold text-foreground">Format de diffusion</div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Format de l'affiche">
                {(Object.keys(FORMATS_AFFICHE_PRO) as FormatAffichePro[]).map((cle) => {
                  const actif = format === cle;
                  return (
                    <button
                      key={cle}
                      type="button"
                      aria-pressed={actif}
                      onClick={() => setFormat(cle)}
                      className={`cul-focus min-h-9 px-3 py-1 rounded-full text-[12px] border cursor-pointer transition-colors ${
                        actif
                          ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                          : "bg-surface border-border text-muted hover:text-foreground"
                      }`}
                    >
                      {FORMATS_AFFICHE_PRO[cle].libelle}
                    </button>
                  );
                })}
              </div>
              <p className="text-[11.5px] text-muted m-0">
                {FORMATS_AFFICHE_PRO[format].zoneSecurite}
              </p>
            </div>

            <div className="space-y-2">
              <div className="text-[12px] font-semibold text-foreground">Style visuel</div>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Style artistique">
                {(Object.keys(STYLES_AFFICHE_PRO) as StyleAffichePro[]).map((cle) => {
                  const actif = style === cle;
                  return (
                    <button
                      key={cle}
                      type="button"
                      aria-pressed={actif}
                      onClick={() => setStyle(cle)}
                      className={`cul-focus min-h-9 px-3 py-1 rounded-full text-[12px] border cursor-pointer transition-colors ${
                        actif
                          ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                          : "bg-surface border-border text-muted hover:text-foreground"
                      }`}
                    >
                      {STYLES_AFFICHE_PRO[cle].libelle}
                    </button>
                  );
                })}
              </div>
            </div>

            <Input.TextArea
              value={promptAffiche}
              readOnly
              rows={9}
              aria-label="Prompt Design Pro prêt à copier dans ChatGPT ou Gemini"
              className="font-mono text-[12px] leading-relaxed bg-sunken/40"
            />

            <div className="flex flex-wrap gap-2">
              <Button
                type="primary"
                size="large"
                icon={<CopyIcon className="w-4 h-4" />}
                onClick={() =>
                  copierAvecFeedback(
                    promptAffiche,
                    "Prompt Affiche Pro copié : collez-le directement dans ChatGPT ou Gemini.",
                  )
                }
                className="min-h-11 font-semibold"
              >
                Copier le prompt ChatGPT / Gemini
              </Button>
            </div>
          </section>

          {/* Bloc 2 : Message prêt pour BIFERA / Cultiso & lien wa.me */}
          <section
            aria-labelledby="titre-partage-wa"
            className="rounded-[14px] border border-border bg-surface p-4 space-y-3"
          >
            <div>
              <h4
                id="titre-partage-wa"
                className="font-title font-bold text-[15px] text-foreground m-0"
              >
                Publication Groupe &amp; Statut WhatsApp
              </h4>
              <p className="text-[12.5px] text-muted m-0 mt-0.5">
                Texte structuré prêt pour la communauté partenaire BIFERA (&gt; 500 membres) ou
                votre propre liste de clients WhatsApp Business.
              </p>
            </div>

            <Input.TextArea
              value={messageWhatsapp}
              readOnly
              rows={7}
              aria-label="Message WhatsApp prêt à publier"
              className="text-[12.5px] leading-relaxed bg-sunken/40"
            />

            <div className="flex flex-col sm:flex-row gap-2">
              <Button
                size="large"
                icon={<CopyIcon className="w-4 h-4" />}
                onClick={() =>
                  copierAvecFeedback(
                    messageWhatsapp,
                    "Annonce WhatsApp copiée : prête à coller dans BIFERA ou votre statut.",
                  )
                }
                className="min-h-11 font-semibold"
              >
                Copier le texte WhatsApp
              </Button>

              <a
                href={lienWaMe}
                target="_blank"
                rel="noopener noreferrer"
                className="cul-focus cul-btn-primary flex-1 justify-center no-underline min-h-11"
              >
                <span>Publier via WhatsApp (wa.me)</span>
                <ArrowRightIcon className="w-4 h-4" />
              </a>
            </div>

            <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-2 text-[12px] text-muted">
              <span>
                Relais :{" "}
                <strong className="text-foreground">
                  {COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.nom}
                </strong>{" "}
                &amp;{" "}
                <strong className="text-foreground">BIFERA</strong>
              </span>
              <div className="flex flex-wrap items-center gap-3">
                <a
                  href={
                    entree.lienCommunauteWhatsapp ||
                    COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.lienInvitation
                  }
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-t-brand font-semibold no-underline hover:underline inline-flex items-center gap-1"
                >
                  <span>Groupe Marché Cultiso</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </a>
                <a
                  href={COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.lienInvitation}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted font-semibold no-underline hover:text-foreground hover:underline inline-flex items-center gap-1"
                >
                  <span>Partenaire BIFERA</span>
                  <ArrowRightIcon className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </section>
        </div>
      )}
    </Drawer>
  );
}
