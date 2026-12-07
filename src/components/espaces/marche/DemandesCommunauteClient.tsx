"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Drawer, Input, InputNumber, Select, Switch } from "antd";
import {
  AddCircleIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  CopyIcon,
  MapPointIcon,
  StarsIcon,
  UsersGroupTwoRoundedIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { entrepriseActive, formatFcfa, formatNombre } from "@/lib/demo";
import {
  CATEGORIES_MARCHE,
  DEMANDES_MARCHE_DEMO,
  type CategorieMarcheId,
  type DemandeMarche,
  type PaysUemoa,
} from "@/lib/demo/marche-catalogue";
import {
  ajouterDemandeMarcheLocal,
  contribuerGroupementDemandeLocal,
  marketplaceEffective,
  type CategorieProduitLocal,
} from "@/lib/local/etat";
import { nouvelId } from "@/lib/local/file-synchro";
import { useModifierEtat } from "@/lib/local/hooks";
import { appelApiMarche } from "@/lib/marche/client-api";
import {
  COMMUNAUTES_WHATSAPP_DEFAUT,
  LISTE_PAYS_UEMOA,
  PAYS_UEMOA_CONFIG,
  construireLienWaMe,
  genererMessageReponseDemande,
} from "@/lib/marche/whatsapp-kit";
import "./marche.css";

interface DemandeAffichee extends DemandeMarche {
  estLocale: boolean;
}

function DemandesContenu() {
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const ent = entrepriseActive();
  const mLocale = marketplaceEffective(etatLocal);

  const [paysFiltre, setPaysFiltre] = useState<PaysUemoa | "tous">("tous");
  const [categorieFiltre, setCategorieFiltre] = useState<CategorieMarcheId>("toutes");
  const [seulementGroupement, setSeulementGroupement] = useState(false);
  const [recherche, setRecherche] = useState("");

  // Drawer nouvelle demande
  const [nouvelleOuverte, setNouvelleOuverte] = useState(false);
  const [titre, setTitre] = useState("");
  const [catNouvelle, setCatNouvelle] = useState<CategorieProduitLocal>("elevage");
  const [paysNouvelle, setPaysNouvelle] = useState<PaysUemoa>("TG");
  const [villeNouvelle, setVilleNouvelle] = useState("Lomé");
  const [acheteurNom, setAcheteurNom] = useState(ent.entreprise.nom);
  const [typeAcheteur, setTypeAcheteur] = useState<DemandeMarche["typeAcheteur"]>(
    "HORECA & Restauration",
  );
  const [volumeKg, setVolumeKg] = useState<number>(300);
  const [budgetFcfaKg, setBudgetFcfaKg] = useState<number>(1800);
  const [delaiSouhaite, setDelaiSouhaite] = useState("Sous 7 jours");
  const [groupementOk, setGroupementOk] = useState(true);

  // Drawer réponse WhatsApp
  const [demandeReponse, setDemandeReponse] = useState<DemandeAffichee | null>(null);
  const [volumePropose, setVolumePropose] = useState("150 kg disponibles");
  const [prixPropose, setPrixPropose] = useState<number>(1950);
  const [statutCopie, setStatutCopie] = useState("");

  const toutesDemandes = useMemo<DemandeAffichee[]>(() => {
    const locales: DemandeAffichee[] = (mLocale.demandesAjoutees ?? []).map((d) => ({
      id: d.id,
      titre: d.titre,
      categorie: d.categorie,
      acheteurNom: d.acheteurNom,
      typeAcheteur:
        d.typeAcheteur === "Agro-transformateur" ||
        d.typeAcheteur === "Éleveur" ||
        d.typeAcheteur === "Grossiste / Export"
          ? d.typeAcheteur
          : "HORECA & Restauration",
      ville: d.ville,
      pays: d.pays,
      volumeCibleKg: d.volumeCibleKg,
      engagementsKg: d.engagementsKg,
      budgetPlafondFcfaKg: d.budgetPlafondFcfaKg,
      delaiSouhaite: d.delaiSouhaite,
      frequence: "Demande publiée",
      groupementEligible: d.groupementEligible,
      notesQualite: "Publiée directement depuis Cultiso Marché.",
      publieeIlYa: "À l'instant",
      estLocale: true,
    }));

    return [
      ...locales,
      ...DEMANDES_MARCHE_DEMO.map((d) => ({ ...d, estLocale: false })),
    ];
  }, [mLocale.demandesAjoutees]);

  const demandesFiltrees = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    return toutesDemandes.filter((d) => {
      if (paysFiltre !== "tous" && d.pays !== paysFiltre) return false;
      if (categorieFiltre !== "toutes" && d.categorie !== categorieFiltre) return false;
      if (seulementGroupement && !d.groupementEligible) return false;
      if (q) {
        const bloc = `${d.titre} ${d.acheteurNom} ${d.ville} ${d.typeAcheteur}`.toLowerCase();
        if (!bloc.includes(q)) return false;
      }
      return true;
    });
  }, [toutesDemandes, paysFiltre, categorieFiltre, seulementGroupement, recherche]);

  const messageReponsePreview = useMemo(() => {
    if (!demandeReponse) return "";
    return genererMessageReponseDemande({
      demandeTitre: demandeReponse.titre,
      acheteurNom: demandeReponse.acheteurNom,
      villeAcheteur: demandeReponse.ville,
      paysAcheteur: demandeReponse.pays,
      vendeurNom: ent.entreprise.nom,
      prixProposeFcfaKg: prixPropose,
      volumeDisponible: volumePropose,
    });
  }, [demandeReponse, ent.entreprise.nom, prixPropose, volumePropose]);

  const lienWaReponse = useMemo(() => {
    if (!messageReponsePreview) return "#";
    return construireLienWaMe({
      telephone: mLocale.configWhatsapp?.telephoneVendeurWhatsapp,
      message: messageReponsePreview,
    });
  }, [mLocale.configWhatsapp?.telephoneVendeurWhatsapp, messageReponsePreview]);

  useEffect(() => {
    void appelApiMarche("/api/marche/demandes");
  }, []);

  function publierDemande() {
    if (!titre.trim()) return;
    const payloadDemande = {
      id: nouvelId("dem"),
      titre: titre.trim(),
      categorie: catNouvelle,
      volumeCibleKg: Math.max(10, volumeKg),
      budgetPlafondFcfaKg: budgetFcfaKg > 0 ? budgetFcfaKg : undefined,
      acheteurNom: acheteurNom.trim() || ent.entreprise.nom,
      typeAcheteur,
      ville: villeNouvelle.trim() || "Lomé",
      pays: paysNouvelle,
      delaiSouhaite: delaiSouhaite.trim() || "Sous 7 jours",
      groupementEligible: groupementOk,
      engagementsKg: 0,
      creeLe: new Date().toISOString(),
    };
    modifier((e) => ajouterDemandeMarcheLocal(e, payloadDemande));
    void appelApiMarche("/api/marche/demandes", {
      method: "POST",
      body: {
        titre: payloadDemande.titre,
        categorie: payloadDemande.categorie,
        volumeCibleKg: payloadDemande.volumeCibleKg,
        budgetPlafondFcfaKg: payloadDemande.budgetPlafondFcfaKg ?? 500,
        acheteurNom: payloadDemande.acheteurNom,
        typeAcheteur: payloadDemande.typeAcheteur,
        ville: payloadDemande.ville,
        pays: payloadDemande.pays,
        delaiSouhaite: payloadDemande.delaiSouhaite,
        groupementEligible: payloadDemande.groupementEligible,
      },
    });
    setTitre("");
    setNouvelleOuverte(false);
  }

  async function copierReponse() {
    if (!messageReponsePreview) return;
    try {
      await navigator.clipboard.writeText(messageReponsePreview);
      setStatutCopie("Réponse WhatsApp copiée dans le presse-papiers.");
    } catch {
      setStatutCopie("Copie manuelle nécessaire sur ce navigateur.");
    }
  }

  return (
    <PageEspace large>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <EnTeteEcran
          signature="Liquidité Point B · BIFERA × Cultiso (Togo, Bénin, Côte d'Ivoire, Sénégal, Guinée)"
          titre="Demandes #JeCherche & Communauté WhatsApp"
          etat="Trouvez des acheteurs vérifiés (HORECA, transformateurs, éleveurs) ou groupez vos volumes pour livrer un contrat."
        />
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link href="/marche/demandes-b2b" className="cul-focus cul-btn-secondary">
            <span>Contrats B2B &amp; Prévisions 12 sem.</span>
          </Link>
          <Link href="/marche/boutique" className="cul-focus cul-btn-secondary">
            <span>Mon Kit WhatsApp</span>
          </Link>
          <button
            type="button"
            onClick={() => setNouvelleOuverte(true)}
            className="cul-focus cul-btn-primary"
          >
            <AddCircleIcon className="w-4 h-4" />
            <span>Publier un #JeCherche</span>
          </button>
        </div>
      </div>

      {/* Hub Communautés Partenaires : BIFERA + Cultiso (marques distinctes) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
        <Carte className="p-4 flex flex-col justify-between gap-3 border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/30">
          <div className="space-y-1">
            <div className="text-[11.5px] font-bold uppercase tracking-wider text-t-brand">
              Partenaire fondateur · Prospection active
            </div>
            <h2 className="font-title font-bold text-[15.5px] text-foreground m-0">
              {COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.nom}
            </h2>
            <p className="text-[12.5px] text-muted m-0">
              {COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.relation}.{" "}
              {COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.noteGouvernance}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={COMMUNAUTES_WHATSAPP_DEFAUT.partenaireBifera.lienInvitation}
              target="_blank"
              rel="noopener noreferrer"
              className="cul-focus cul-btn-primary no-underline"
            >
              <span>Ouvrir le groupe WhatsApp BIFERA</span>
              <ArrowRightIcon className="w-4 h-4" />
            </a>
          </div>
        </Carte>

        <Carte className="p-4 flex flex-col justify-between gap-3">
          <div className="space-y-1">
            <div className="text-[11.5px] font-bold uppercase tracking-wider text-muted">
              Votre communauté &amp; chaîne Cultiso
            </div>
            <h2 className="font-title font-bold text-[15.5px] text-foreground m-0">
              {COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.nom}
            </h2>
            <p className="text-[12.5px] text-muted m-0">
              <strong>Groupe Marché Agricole</strong> pour vos ventes/achats (#Vends, #JeCherche,
              paiement Mobile Money) + <strong>Chaîne officielle</strong> pour les mercuriales et
              annonces.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={
                mLocale.configWhatsapp?.lienCultisoCommunaute ||
                COMMUNAUTES_WHATSAPP_DEFAUT.cultisoCommunaute.lienInvitation
              }
              target="_blank"
              rel="noopener noreferrer"
              className="cul-focus cul-btn-secondary no-underline"
            >
              <span>Groupe Marché Agricole</span>
              <ArrowRightIcon className="w-3.5 h-3.5 text-t-brand" />
            </a>
            <a
              href={
                mLocale.configWhatsapp?.lienChaineWhatsapp ||
                COMMUNAUTES_WHATSAPP_DEFAUT.chaineOfficielle.lienInvitation
              }
              target="_blank"
              rel="noopener noreferrer"
              className="cul-focus cul-btn-secondary no-underline"
            >
              <span>Chaîne officielle</span>
              <ArrowRightIcon className="w-3.5 h-3.5 text-t-brand" />
            </a>
            <Link href="/marche/boutique" className="text-[12.5px] font-semibold text-t-brand no-underline hover:underline">
              Configurer
            </Link>
          </div>
        </Carte>
      </div>

      {/* Barre de filtres sous-régionaux */}
      <Carte className="p-3.5 space-y-3">
        <div className="flex flex-col md:flex-row gap-2.5 md:items-center justify-between">
          <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filtrer par pays">
            <button
              type="button"
              aria-pressed={paysFiltre === "tous"}
              onClick={() => setPaysFiltre("tous")}
              className={`cul-focus min-h-9 px-3 rounded-full text-[12px] border cursor-pointer ${
                paysFiltre === "tous"
                  ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                  : "bg-surface border-border text-muted hover:text-foreground"
              }`}
            >
              Tous pays ({toutesDemandes.length})
            </button>
            {LISTE_PAYS_UEMOA.map((p) => (
              <button
                key={p.code}
                type="button"
                aria-pressed={paysFiltre === p.code}
                onClick={() => setPaysFiltre(p.code)}
                className={`cul-focus min-h-9 px-3 rounded-full text-[12px] border cursor-pointer ${
                  paysFiltre === p.code
                    ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-[var(--cul-pill-active-fg)] font-semibold"
                    : "bg-surface border-border text-muted hover:text-foreground"
                }`}
              >
                {p.nom}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Select
              aria-label="Filtrer par catégorie"
              value={categorieFiltre}
              onChange={(v) => setCategorieFiltre(v as CategorieMarcheId)}
              className="min-w-[190px]"
              options={CATEGORIES_MARCHE.map((c) => ({ label: c.libelle, value: c.id }))}
            />
            <Input
              allowClear
              value={recherche}
              onChange={(e) => setRecherche(e.target.value)}
              placeholder="Rechercher produit, ville…"
              className="w-48"
            />
            <label className="inline-flex items-center gap-1.5 text-[12px] font-medium text-foreground cursor-pointer">
              <Switch
                size="small"
                checked={seulementGroupement}
                onChange={setSeulementGroupement}
              />
              <span>Groupement coopératif</span>
            </label>
          </div>
        </div>
      </Carte>

      {/* Mur des demandes */}
      {demandesFiltrees.length === 0 ? (
        <EtatVide
          pourquoi="Aucune demande #JeCherche pour ces filtres."
          action={{
            libelle: "Tout afficher",
            onClick: () => {
              setPaysFiltre("tous");
              setCategorieFiltre("toutes");
              setSeulementGroupement(false);
              setRecherche("");
            },
          }}
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {demandesFiltrees.map((d) => {
            const ajoutLocalKg = mLocale.engagementsGroupement?.[d.id] ?? 0;
            const totalEngage = Math.min(d.volumeCibleKg, d.engagementsKg + ajoutLocalKg);
            const pctGroupement =
              d.volumeCibleKg > 0 ? Math.min(100, Math.round((totalEngage / d.volumeCibleKg) * 100)) : 0;
            const resteKg = Math.max(0, d.volumeCibleKg - totalEngage);
            const paysNom = PAYS_UEMOA_CONFIG[d.pays].nom;

            return (
              <Carte key={d.id} className="p-4 flex flex-col justify-between gap-3.5">
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px]">
                    <span className="cul-pastille cul-teinte-estimation">
                      #JeCherche · {d.typeAcheteur}
                    </span>
                    <span className="text-muted">
                      {d.publieeIlYa}
                      {d.estLocale ? " · Nouveau" : ""}
                    </span>
                  </div>

                  <h3 className="font-title font-bold text-[16px] text-foreground m-0 leading-snug">
                    {d.titre}
                  </h3>

                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12.5px] text-muted">
                    <span className="inline-flex items-center gap-1 text-foreground font-medium">
                      <MapPointIcon className="w-3.5 h-3.5 text-t-brand" />
                      {d.ville}, {paysNom}
                    </span>
                    <span>
                      Demandeur : <strong className="text-foreground">{d.acheteurNom}</strong>
                    </span>
                    {d.budgetPlafondFcfaKg && (
                      <span>
                        Budget max :{" "}
                        <strong className="text-t-brand font-mono-numbers">
                          {formatFcfa(d.budgetPlafondFcfaKg)} / kg
                        </strong>
                      </span>
                    )}
                  </div>

                  <p className="text-[12.5px] text-muted m-0">
                    {d.delaiSouhaite} · {d.frequence}. {d.notesQualite}
                  </p>

                  {d.groupementEligible && (
                    <div className="rounded-[12px] border border-border bg-sunken/50 p-3 space-y-2">
                      <div className="flex items-center justify-between gap-2 text-[12px]">
                        <span className="font-semibold text-foreground inline-flex items-center gap-1">
                          <UsersGroupTwoRoundedIcon className="w-4 h-4 text-t-brand" />
                          <span>Groupement coopératif virtuel</span>
                        </span>
                        <span className="font-mono-numbers font-bold text-t-brand">
                          {formatNombre(totalEngage)} / {formatNombre(d.volumeCibleKg)} kg ({pctGroupement} %)
                        </span>
                      </div>
                      <div className="cul-barre w-full">
                        <span style={{ width: `${pctGroupement}%` }} />
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-muted">
                        <span>
                          {resteKg > 0
                            ? `Reste ${formatNombre(resteKg)} kg à couvrir à plusieurs vendeurs`
                            : "Volume cible atteint — prêt pour expédition groupée"}
                        </span>
                        {resteKg > 0 && (
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="small"
                              onClick={() =>
                                modifier((e) =>
                                  contribuerGroupementDemandeLocal(e, d.id, Math.min(50, resteKg)),
                                )
                              }
                            >
                              +50 kg
                            </Button>
                            <Button
                              size="small"
                              onClick={() =>
                                modifier((e) =>
                                  contribuerGroupementDemandeLocal(e, d.id, Math.min(100, resteKg)),
                                )
                              }
                            >
                              +100 kg
                            </Button>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-2 border-t border-border/70 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12px] text-muted font-mono-numbers">
                    Cible : {formatNombre(d.volumeCibleKg)} kg
                  </span>
                  <Button
                    type="primary"
                    onClick={() => {
                      setDemandeReponse(d);
                      setPrixPropose(d.budgetPlafondFcfaKg ?? 1800);
                      setVolumePropose(`${Math.min(150, Math.max(50, resteKg || d.volumeCibleKg))} kg prêts`);
                      setStatutCopie("");
                    }}
                    icon={<StarsIcon className="w-4 h-4" />}
                    className="font-semibold"
                  >
                    Répondre sur WhatsApp avec mon offre
                  </Button>
                </div>
              </Carte>
            );
          })}
        </div>
      )}

      {/* Drawer Publier une demande #JeCherche */}
      <Drawer
        title="Publier une demande d'achat #JeCherche"
        open={nouvelleOuverte}
        onClose={() => setNouvelleOuverte(false)}
        size={520}
        styles={{ wrapper: { maxWidth: "100vw" } }}
        destroyOnHidden
      >
        <div className="space-y-3.5 pb-4">
          <div>
            <label htmlFor="dem-titre" className="block text-[12.5px] font-semibold text-foreground mb-1">
              Produit &amp; quantité recherchée
            </label>
            <Input
              id="dem-titre"
              size="large"
              value={titre}
              onChange={(e) => setTitre(e.target.value)}
              placeholder="Ex. 500 kg maïs jaune sec ou 100 poulets plumés vendredi"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-foreground mb-1">Catégorie</label>
              <Select
                size="large"
                className="w-full"
                value={catNouvelle}
                onChange={(v) => setCatNouvelle(v as CategorieProduitLocal)}
                options={CATEGORIES_MARCHE.filter((c) => c.id !== "toutes").map((c) => ({
                  label: c.libelle,
                  value: c.id,
                }))}
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-foreground mb-1">Pays</label>
              <Select
                size="large"
                className="w-full"
                value={paysNouvelle}
                onChange={(v) => setPaysNouvelle(v as PaysUemoa)}
                options={LISTE_PAYS_UEMOA.map((p) => ({ label: p.nom, value: p.code }))}
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-foreground mb-1">Ville</label>
              <Input size="large" value={villeNouvelle} onChange={(e) => setVilleNouvelle(e.target.value)} />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-foreground mb-1">
                Profil acheteur
              </label>
              <Select
                size="large"
                className="w-full"
                value={typeAcheteur}
                onChange={(v) => setTypeAcheteur(v as DemandeMarche["typeAcheteur"])}
                options={[
                  { label: "HORECA & Restauration", value: "HORECA & Restauration" },
                  { label: "Agro-transformateur", value: "Agro-transformateur" },
                  { label: "Éleveur", value: "Éleveur" },
                  { label: "Grossiste / Export", value: "Grossiste / Export" },
                ]}
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-foreground mb-1">
                Volume total (kg)
              </label>
              <InputNumber
                size="large"
                min={10}
                className="!w-full"
                value={volumeKg}
                onChange={(v) => setVolumeKg(Number(v ?? 100))}
              />
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-foreground mb-1">
                Budget plafond (FCFA/kg)
              </label>
              <InputNumber
                size="large"
                min={50}
                className="!w-full"
                value={budgetFcfaKg}
                onChange={(v) => setBudgetFcfaKg(Number(v ?? 500))}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-semibold text-foreground mb-1">
                Nom / Structure
              </label>
              <Input size="large" value={acheteurNom} onChange={(e) => setAcheteurNom(e.target.value)} />
            </div>
            <div>
              <label className="block text-[12px] font-semibold text-foreground mb-1">
                Délai souhaité
              </label>
              <Input size="large" value={delaiSouhaite} onChange={(e) => setDelaiSouhaite(e.target.value)} />
            </div>
          </div>

          <div className="p-3 rounded-[12px] border border-border bg-sunken/50 flex items-center justify-between gap-2">
            <div>
              <div className="text-[13px] font-semibold text-foreground">
                Autoriser le groupement de plusieurs petits producteurs
              </div>
              <div className="text-[11.5px] text-muted">
                Permet d&apos;atteindre plus vite les gros volumes HORECA / usines.
              </div>
            </div>
            <Switch checked={groupementOk} onChange={setGroupementOk} />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button size="large" onClick={() => setNouvelleOuverte(false)}>
              Annuler
            </Button>
            <Button
              type="primary"
              size="large"
              disabled={!titre.trim()}
              onClick={publierDemande}
              className="font-semibold"
            >
              Publier la demande
            </Button>
          </div>
        </div>
      </Drawer>

      {/* Drawer Réponse WhatsApp à une demande */}
      <Drawer
        title="Répondre sur WhatsApp avec votre offre"
        open={demandeReponse !== null}
        onClose={() => setDemandeReponse(null)}
        size={560}
        styles={{ wrapper: { maxWidth: "100vw" } }}
        destroyOnHidden
      >
        {demandeReponse && (
          <div className="space-y-4 pb-4">
            <div className="rounded-[12px] border border-border bg-sunken/50 p-3.5 space-y-1">
              <div className="text-[12px] font-bold text-t-brand">
                {demandeReponse.acheteurNom} · {demandeReponse.ville} (
                {PAYS_UEMOA_CONFIG[demandeReponse.pays].nom})
              </div>
              <div className="text-[14.5px] font-bold text-foreground">{demandeReponse.titre}</div>
            </div>

            {statutCopie && (
              <div
                role="status"
                aria-live="polite"
                className="rounded-[12px] border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)] px-3.5 py-2 flex items-center gap-2 text-[13px] font-semibold text-[var(--cul-pill-active-fg)]"
              >
                <CheckCircleIcon className="w-4 h-4 shrink-0" />
                <span>{statutCopie}</span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[12px] font-semibold text-foreground mb-1">
                  Votre volume disponible
                </label>
                <Input
                  size="large"
                  value={volumePropose}
                  onChange={(e) => setVolumePropose(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-[12px] font-semibold text-foreground mb-1">
                  Votre prix proposé (FCFA/kg)
                </label>
                <InputNumber
                  size="large"
                  min={50}
                  className="!w-full"
                  value={prixPropose}
                  onChange={(v) => setPrixPropose(Number(v ?? 1500))}
                />
              </div>
            </div>

            <div>
              <label className="block text-[12px] font-semibold text-foreground mb-1">
                Message WhatsApp pré-rempli
              </label>
              <Input.TextArea value={messageReponsePreview} readOnly rows={7} className="bg-sunken/40 text-[12.5px]" />
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <Button size="large" icon={<CopyIcon className="w-4 h-4" />} onClick={copierReponse}>
                Copier la réponse
              </Button>
              <a
                href={lienWaReponse}
                target="_blank"
                rel="noopener noreferrer"
                className="cul-focus cul-btn-primary flex-1 justify-center no-underline min-h-11"
              >
                <span>Envoyer sur WhatsApp (wa.me)</span>
                <ArrowRightIcon className="w-4 h-4" />
              </a>
            </div>
          </div>
        )}
      </Drawer>
    </PageEspace>
  );
}

export default function DemandesCommunauteClient() {
  return <SiDemo>{() => <DemandesContenu />}</SiDemo>;
}
