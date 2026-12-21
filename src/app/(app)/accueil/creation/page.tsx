"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Input, InputNumber, Segmented, Select } from "antd";
import {
  AddCircleIcon,
  Buildings2Icon,
  CheckCircleIcon,
  CopyIcon,
  StarsIcon,
  TrashBin2Icon,
  Tuning2Icon,
} from "@solar-icons/react/linear";
import { Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import { LIBELLE_TYPE, formatFcfa, type NiveauAccompagnement, type TypeActivite } from "@/lib/demo";
import { MODELES_ENTREPRISE, type IdModeleEntreprise } from "@/lib/entreprise/modeles";

const ETAPES_CADRAGE_CULTISIA: ReadonlyArray<{ temps: string; cree: readonly string[] }> = [
  { temps: "idee", cree: ["entreprise", "profil.avancement", "profil.finalites"] },
  { temps: "existant", cree: ["sites", "profil.terre", "profil.eau", "profil.existant", "profil.apport"] },
  { temps: "menage", cree: ["profil.menage"] },
  { temps: "marche", cree: ["profil.marche", "débouchés"] },
  { temps: "contraintes", cree: ["contexte terrain", "règles d'ajustement"] },
  { temps: "retour", cree: ["point de faisabilité"] },
];

type VoieCreation = "modele" | "cultisia" | "vierge";
type FiltreNiveau = "Tous" | "Débutant" | "Intermédiaire" | "Avancé";

const TITRE_TEMPS: Record<string, { titre: string; question: string }> = {
  idee: { titre: "Ton idée", question: "Qu'est-ce que tu veux faire, ou développer ?" },
  existant: { titre: "Ce que tu as déjà", question: "Terre, eau, bâtiments, matériel : de quoi disposes-tu ?" },
  menage: { titre: "Ta famille", question: "Combien de personnes vivent de cette activité ?" },
  marche: { titre: "Tes clients", question: "À qui vends-tu, ou à qui veux-tu vendre ?" },
  contraintes: { titre: "Tes contraintes", question: "Qu'est-ce qui pourrait te bloquer : argent, temps, papiers ?" },
  retour: { titre: "Le point avec toi", question: "Cultisia te redit ce qui est solide et ce qui inquiète." },
};

const LIBELLE_OBJET: Record<string, string> = {
  entreprise: "ton entreprise",
  "profil.avancement": "où tu en es",
  "profil.finalites": "ce que tu cherches",
};

export default function PageCreation() {
  const router = useRouter();
  const {
    workspaces,
    localEnterprises,
    activeWorkspace,
    setActiveWorkspaceId,
    createWorkspace,
    deleteLocalWorkspace,
    openCultisia,
  } = useAppWorkspace();

  const [voie, setVoie] = useState<VoieCreation>("modele");
  const [filtreNiveau, setFiltreNiveau] = useState<FiltreNiveau>("Tous");
  const [modeleId, setModeleId] = useState<IdModeleEntreprise>("mod-aviculture");

  const [nom, setNom] = useState("");
  const [ville, setVille] = useState("Lomé");
  const [region, setRegion] = useState("Maritime");
  const [surfaceHa, setSurfaceHa] = useState<number>(1);
  const [accompagnement, setAccompagnement] = useState<NiveauAccompagnement>("guide");
  const [activiteLibreNom, setActiviteLibreNom] = useState("Maïs grain");
  const [activiteLibreType, setActiviteLibreType] = useState<TypeActivite>("vegetal");
  const [activiteLibreTaille, setActiviteLibreTaille] = useState<number>(2);
  const [activiteLibreUnite, setActiviteLibreUnite] = useState("ha");

  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);

  const etapes = ETAPES_CADRAGE_CULTISIA;

  const modelesFiltres = useMemo(
    () =>
      MODELES_ENTREPRISE.filter(
        (m) => m.id !== "mod-vierge" && (filtreNiveau === "Tous" || m.niveau === filtreNiveau),
      ),
    [filtreNiveau],
  );

  const modeleSelectionne =
    MODELES_ENTREPRISE.find((m) => m.id === modeleId) ?? MODELES_ENTREPRISE[0];

  const selectionnerModele = (id: IdModeleEntreprise) => {
    setModeleId(id);
    const mod = MODELES_ENTREPRISE.find((m) => m.id === id);
    if (mod) setAccompagnement(mod.accompagnementDefaut);
  };

  const lancerCreation = async (cibleVoie: VoieCreation) => {
    if (!nom.trim()) {
      setErreur("Donne un nom à ton entreprise (ex. Ferme Agbélouvé).");
      return;
    }
    setErreur(null);
    setEnCours(true);
    try {
      if (cibleVoie === "modele") {
        await createWorkspace({
          modeleId,
          nom: nom.trim(),
          ville: ville.trim() || "Lomé",
          region: region.trim() || "Maritime",
          accompagnement,
          source: "modele",
        });
      } else if (cibleVoie === "cultisia") {
        await createWorkspace({
          modeleId: "mod-vierge",
          nom: nom.trim(),
          ville: ville.trim() || "Lomé",
          region: region.trim() || "Maritime",
          surfaceHa,
          accompagnement,
          source: "cultisia",
          activitesPersonnalisees: activiteLibreNom.trim()
            ? [
                {
                  nom: activiteLibreNom.trim(),
                  type: activiteLibreType,
                  tailleValeur: activiteLibreTaille || 1,
                  tailleUnite: activiteLibreUnite.trim() || "ha",
                },
              ]
            : [],
        });
      } else {
        await createWorkspace({
          modeleId: "mod-vierge",
          nom: nom.trim(),
          ville: ville.trim() || "Lomé",
          region: region.trim() || "Maritime",
          surfaceHa,
          accompagnement: "autonome",
          source: "vierge",
        });
      }
      router.push("/accueil");
    } catch (e) {
      console.error("Création d'entreprise :", e);
      setErreur("Ton entreprise n'a pas pu être enregistrée. Vérifie ta connexion puis réessaie.");
    } finally {
      setEnCours(false);
    }
  };

  return (
    <PageEspace large>
      <EnTeteEcran
        signature="Accueil · Multi-entreprises"
        titre="Créer mon entreprise"
        etat="Choisis un modèle clé en main, un guidage Cultisia ou une structure vierge."
      />

      {/* Sélecteur des 3 parcours */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segmented<VoieCreation>
          value={voie}
          onChange={setVoie}
          aria-label="Choisir la méthode de création d'entreprise"
          options={[
            {
              value: "modele",
              label: (
                <span className="inline-flex items-center gap-1.5 px-1">
                  <CopyIcon className="w-4 h-4" aria-hidden="true" />
                  Modèles clés en main
                </span>
              ),
            },
            {
              value: "cultisia",
              label: (
                <span className="inline-flex items-center gap-1.5 px-1">
                  <StarsIcon className="w-4 h-4" aria-hidden="true" />
                  Guidé avec Cultisia
                </span>
              ),
            },
            {
              value: "vierge",
              label: (
                <span className="inline-flex items-center gap-1.5 px-1">
                  <Tuning2Icon className="w-4 h-4" aria-hidden="true" />
                  Entreprise vierge
                </span>
              ),
            },
          ]}
        />
        <span className="text-[13px] text-muted">
          Tu peux gérer plusieurs entreprises distinctes depuis le sélecteur en haut à gauche.
        </span>
      </div>

      {/* VOIE 1 : Modèles clés en main (ClickUp Template Center adapté) */}
      {voie === "modele" && (
        <div className="grid grid-cols-1 @4xl:grid-cols-[1fr_340px] gap-6 items-start">
          <div className="space-y-4 min-w-0">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="m-0 text-[16px] font-bold font-title text-foreground">
                Choisir un modèle d&apos;exploitation
              </h2>
              <div className="flex flex-wrap gap-1.5">
                {(["Tous", "Débutant", "Intermédiaire", "Avancé"] as const).map((niv) => (
                  <button
                    key={niv}
                    type="button"
                    aria-pressed={filtreNiveau === niv}
                    onClick={() => setFiltreNiveau(niv)}
                    className={`cul-focus min-h-8 px-2.5 rounded-[var(--ork-use-radius-control)] border text-[12px] font-semibold cursor-pointer transition-colors ${
                      filtreNiveau === niv
                        ? "border-primary bg-selected text-t-brand"
                        : "border-border bg-surface text-muted hover:text-foreground hover:bg-sunken"
                    }`}
                  >
                    {niv}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 @xl:grid-cols-2 gap-4">
              {modelesFiltres.map((m) => {
                const actif = modeleSelectionne.id === m.id;
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => selectionnerModele(m.id)}
                    aria-pressed={actif}
                    className={`cul-focus text-left rounded-[var(--ork-use-radius-card)] border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                      actif
                        ? "bg-selected/50 border-primary ring-1 ring-inset ring-[var(--ork-use-border-selected)]"
                        : "bg-surface border-border hover:bg-sunken/70"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sunken border border-border text-foreground">
                          {m.niveau}
                        </span>
                        {actif && <CheckCircleIcon className="w-5 h-5 text-t-brand shrink-0" />}
                      </div>
                      <div>
                        <h3 className="m-0 text-[16px] font-bold font-title text-foreground">{m.titre}</h3>
                        <p className="m-0 text-[12.5px] font-semibold text-t-brand mt-0.5">{m.sousTitre}</p>
                      </div>
                      <p className="m-0 text-[13.5px] leading-5 text-muted">{m.description}</p>
                    </div>

                    <div className="pt-2.5 border-t border-border/60 flex flex-wrap gap-1.5">
                      {m.secteurs.map((s) => (
                        <span
                          key={s}
                          className="text-[11px] px-2 py-0.5 rounded bg-sunken text-muted border border-border/70"
                        >
                          {s}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <aside className="lg:sticky lg:top-4 space-y-4">
            <Carte className="space-y-4">
              <div>
                <div className="text-[11px] font-semibold uppercase tracking-wider text-t-brand">
                  Ce que le modèle crée
                </div>
                <h2 className="m-0 text-[17px] leading-6 font-bold font-title text-foreground mt-0.5">
                  {modeleSelectionne.titre}
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-2 text-center">
                <div className="p-2.5 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[18px] font-bold text-foreground tabular-nums">
                    {modeleSelectionne.resume.sites} sites · {modeleSelectionne.resume.activites} act.
                  </div>
                  <div className="text-[11.5px] text-muted">Structure prête</div>
                </div>
                <div className="p-2.5 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border">
                  <div className="text-[18px] font-bold text-foreground tabular-nums">
                    {modeleSelectionne.resume.taches} tâches
                  </div>
                  <div className="text-[11.5px] text-muted">Feuille de route</div>
                </div>
              </div>

              <div className="p-3 rounded-[var(--ork-use-radius-control)] bg-sunken border border-border space-y-1.5">
                <div className="text-[12px] font-semibold text-foreground">Le modèle inclut :</div>
                <ul className="m-0 pl-4 space-y-1 text-[13px] text-muted">
                  {modeleSelectionne.resume.inclus.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                {modeleSelectionne.resume.budgetPrevuFcfa > 0 && (
                  <p className="m-0 pt-1 text-[12.5px] font-semibold text-t-brand tabular-nums">
                    Budget de référence : {formatFcfa(modeleSelectionne.resume.budgetPrevuFcfa)}
                  </p>
                )}
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <label htmlFor="ent-nom-modele" className="block text-[13px] font-semibold text-foreground mb-1">
                    Nom de ton entreprise
                  </label>
                  <Input
                    id="ent-nom-modele"
                    size="large"
                    placeholder="Ex. Ferme Agbélouvé"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="ent-ville-modele" className="block text-[12.5px] font-semibold text-muted mb-1">
                      Ville / village
                    </label>
                    <Input
                      id="ent-ville-modele"
                      value={ville}
                      onChange={(e) => setVille(e.target.value)}
                      placeholder="Ex. Tsévié"
                    />
                  </div>
                  <div>
                    <label htmlFor="ent-region-modele" className="block text-[12.5px] font-semibold text-muted mb-1">
                      Région
                    </label>
                    <Input
                      id="ent-region-modele"
                      value={region}
                      onChange={(e) => setRegion(e.target.value)}
                      placeholder="Ex. Maritime"
                    />
                  </div>
                </div>
                <div>
                  <span className="block text-[12.5px] font-semibold text-muted mb-1">
                    Accompagnement initial
                  </span>
                  <Segmented<NiveauAccompagnement>
                    block
                    value={accompagnement}
                    onChange={setAccompagnement}
                    options={[
                      { label: "Guidé", value: "guide" },
                      { label: "Assisté", value: "assiste" },
                      { label: "Autonome", value: "autonome" },
                    ]}
                  />
                </div>
              </div>

              {erreur && (
                <p className="m-0 text-[13px] font-medium text-[var(--cul-feu-rouge-fg)]" role="alert">
                  {erreur}
                </p>
              )}

              <Button
                type="primary"
                size="large"
                block
                loading={enCours}
                onClick={() => void lancerCreation("modele")}
              >
                Créer cette entreprise
              </Button>
            </Carte>
          </aside>
        </div>
      )}

      {/* VOIE 2 : Construire avec Cultisia */}
      {voie === "cultisia" && (
        <div className="grid grid-cols-1 @4xl:grid-cols-[1fr_340px] gap-6 items-start">
          <ol className="m-0 p-0 list-none grid grid-cols-1 @xl:grid-cols-2 gap-4">
            {etapes.map((e, i) => {
              const t = TITRE_TEMPS[e.temps] ?? { titre: e.temps, question: "" };
              return (
                <Carte as="li" key={e.temps} className="flex flex-col justify-between gap-3 h-full">
                  <div className="flex gap-3">
                    <span
                      className="w-8 h-8 rounded-full bg-selected text-t-brand font-bold flex items-center justify-center shrink-0 tabular-nums"
                      aria-hidden="true"
                    >
                      {i + 1}
                    </span>
                    <div className="min-w-0 space-y-1">
                      <h2 className="m-0 text-[15.5px] leading-6 font-bold text-foreground">
                        <span className="sr-only">Étape {i + 1} : </span>
                        {t.titre}
                      </h2>
                      <p className="m-0 text-[14.5px] leading-5 text-foreground">{t.question}</p>
                    </div>
                  </div>
                  <div className="pt-2 border-t border-border/60 space-y-1 text-[13px] leading-5 text-muted">
                    <p className="m-0">
                      <strong className="font-semibold text-foreground">Produit :</strong>{" "}
                      {e.cree.map((c) => LIBELLE_OBJET[c] ?? c.replace(/[._]/g, " ")).join(", ")}.
                    </p>
                  </div>
                </Carte>
              );
            })}
          </ol>

          <aside className="lg:sticky lg:top-4">
            <Carte className="space-y-4">
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-t-brand">
                  Démarrage rapide ou simulation complète
                </div>
                <h2 className="m-0 text-[17px] leading-6 font-bold font-title text-foreground">
                  Créer avec ta première activité
                </h2>
              </div>

              <div className="space-y-3">
                <div>
                  <label htmlFor="ent-nom-ia" className="block text-[13px] font-semibold text-foreground mb-1">
                    Nom de ton entreprise
                  </label>
                  <Input
                    id="ent-nom-ia"
                    size="large"
                    placeholder="Ex. Coopérative Akposso"
                    value={nom}
                    onChange={(e) => setNom(e.target.value)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="ent-ville-ia" className="block text-[12.5px] font-semibold text-muted mb-1">
                      Ville
                    </label>
                    <Input id="ent-ville-ia" value={ville} onChange={(e) => setVille(e.target.value)} />
                  </div>
                  <div>
                    <label htmlFor="ent-act-type" className="block text-[12.5px] font-semibold text-muted mb-1">
                      Type d&apos;activité
                    </label>
                    <Select
                      id="ent-act-type"
                      className="w-full"
                      value={activiteLibreType}
                      onChange={setActiviteLibreType}
                      options={Object.entries(LIBELLE_TYPE).map(([value, label]) => ({ value, label }))}
                    />
                  </div>
                </div>
                <div>
                  <label htmlFor="ent-act-nom" className="block text-[12.5px] font-semibold text-muted mb-1">
                    Première activité à lancer
                  </label>
                  <Input
                    id="ent-act-nom"
                    value={activiteLibreNom}
                    onChange={(e) => setActiviteLibreNom(e.target.value)}
                    placeholder="Ex. Piment fort, Tilapia, Maïs..."
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label htmlFor="ent-act-taille" className="block text-[12.5px] font-semibold text-muted mb-1">
                      Taille
                    </label>
                    <InputNumber
                      id="ent-act-taille"
                      min={0.1}
                      className="w-full"
                      value={activiteLibreTaille}
                      onChange={(v) => setActiviteLibreTaille(Number(v) || 1)}
                    />
                  </div>
                  <div>
                    <label htmlFor="ent-act-unite" className="block text-[12.5px] font-semibold text-muted mb-1">
                      Unité
                    </label>
                    <Input
                      id="ent-act-unite"
                      value={activiteLibreUnite}
                      onChange={(e) => setActiviteLibreUnite(e.target.value)}
                      placeholder="ha, sujets, kg..."
                    />
                  </div>
                </div>
              </div>

              {erreur && (
                <p className="m-0 text-[13px] font-medium text-[var(--cul-feu-rouge-fg)]" role="alert">
                  {erreur}
                </p>
              )}

              <div className="flex flex-col gap-2">
                <Button
                  type="primary"
                  block
                  loading={enCours}
                  onClick={() => void lancerCreation("cultisia")}
                >
                  Créer l&apos;entreprise et démarrer
                </Button>
                <Button
                  block
                  icon={<StarsIcon className="w-4 h-4" />}
                  onClick={() => openCultisia("projets")}
                >
                  Questionner Cultisia avant de créer
                </Button>
                <Link href="/projets/nouveau" className="text-center text-[13px] font-semibold text-t-brand no-underline pt-1 hover:underline">
                  Ou bâtir d&apos;abord un business plan chiffré →
                </Link>
              </div>
            </Carte>
          </aside>
        </div>
      )}

      {/* VOIE 3 : Entreprise vierge (pour entrepreneurs expérimentés) */}
      {voie === "vierge" && (
        <Carte className="max-w-[680px] space-y-4">
          <div className="space-y-1">
            <h2 className="m-0 text-[18px] font-bold font-title text-foreground">
              Structure vierge sur mesure
            </h2>
            <p className="m-0 text-[14px] leading-6 text-muted">
              Crée librement tes sites, activités, suivis sur mesure et automatismes dans Paramètres.
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ent-nom-vierge" className="block text-[13px] font-semibold text-foreground mb-1">
                Nom de l&apos;entreprise
              </label>
              <Input
                id="ent-nom-vierge"
                placeholder="Ex. Agro-Invest Kara"
                value={nom}
                onChange={(e) => setNom(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="ent-ville-vierge" className="block text-[13px] font-semibold text-foreground mb-1">
                Ville / zone
              </label>
              <Input
                id="ent-ville-vierge"
                value={ville}
                onChange={(e) => setVille(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="ent-region-vierge" className="block text-[13px] font-semibold text-foreground mb-1">
                Région
              </label>
              <Input
                id="ent-region-vierge"
                value={region}
                onChange={(e) => setRegion(e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="ent-surf-vierge" className="block text-[13px] font-semibold text-foreground mb-1">
                Surface principale (ha)
              </label>
              <InputNumber
                id="ent-surf-vierge"
                min={0.1}
                className="w-full"
                value={surfaceHa}
                onChange={(v) => setSurfaceHa(Number(v) || 1)}
              />
            </div>
          </div>

          {erreur && (
            <p className="m-0 text-[13px] font-medium text-[var(--cul-feu-rouge-fg)]" role="alert">
              {erreur}
            </p>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <Button
              type="primary"
              loading={enCours}
              onClick={() => void lancerCreation("vierge")}
              icon={<AddCircleIcon className="w-4 h-4" />}
            >
              Créer l&apos;entreprise vierge
            </Button>
          </div>
        </Carte>
      )}

      {/* Mes entreprises existantes : bascule rapide ou suppression d'essai */}
      {workspaces.length > 0 && (
        <section aria-labelledby="titre-mes-entreprises" className="space-y-3 pt-2 border-t border-border">
          <div className="flex items-center justify-between gap-2">
            <h2 id="titre-mes-entreprises" className="m-0 text-[16px] font-bold font-title text-foreground">
              Mes entreprises sur cet espace ({workspaces.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {workspaces.map((ws) => {
              const estCourante = ws.id === activeWorkspace.id;
              const estLocale = localEnterprises.some((l) => l.id === ws.id);
              return (
                <Carte key={ws.id} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <Buildings2Icon className="w-4 h-4 text-t-brand shrink-0" aria-hidden="true" />
                      <span className="font-bold text-[14.5px] text-foreground truncate">{ws.name}</span>
                      {ws.isDemo && (
                        <span className="text-[10.5px] font-semibold px-1.5 py-0.5 rounded bg-sunken border border-border text-muted">
                          Démo
                        </span>
                      )}
                    </div>
                    <p className="m-0 text-[12px] text-muted truncate mt-0.5">
                      {ws.location || ws.domain || "Exploitation agricole"}
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5 shrink-0">
                    {estCourante ? (
                      <span className="text-[12px] font-semibold text-t-brand px-2.5 py-1 rounded-full bg-selected">
                        Active
                      </span>
                    ) : (
                      <Button
                        size="small"
                        onClick={() => {
                          setActiveWorkspaceId(ws.id);
                          router.push("/accueil");
                        }}
                      >
                        Ouvrir
                      </Button>
                    )}
                    {estLocale && !ws.isDemo && (
                      <button
                        type="button"
                        aria-label={`Supprimer ${ws.name}`}
                        title={`Supprimer ${ws.name}`}
                        onClick={() => deleteLocalWorkspace(ws.id)}
                        className="cul-focus w-8 h-8 rounded-[var(--ork-use-radius-control)] border border-border bg-surface hover:bg-sunken text-muted hover:text-[var(--cul-feu-rouge-fg)] flex items-center justify-center cursor-pointer"
                      >
                        <TrashBin2Icon className="w-4 h-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </Carte>
              );
            })}
          </div>
        </section>
      )}
    </PageEspace>
  );
}
