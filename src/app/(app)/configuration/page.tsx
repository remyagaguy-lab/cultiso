"use client";

/**
 * Configuration obligatoire après l'inscription (Phase 2, socle commun).
 * Écran 1 : les dix intentions. Puis, selon l'intention la plus lourde :
 *   I2 → entreprise, filières, détail, sites ; I3 → boutique ; I5 → projet.
 * Rien n'est inventé : filières, états et sites viennent de la personne.
 * Références : ARCHITECTURE-ESPACES.md §4 ; NAVIGATION-ET-INSCRIPTION-PAR-PROFIL.md §6.
 */
import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Button, Input, Select } from "antd";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import { createClient } from "@/lib/supabase/client";
import { configurerActivite, enregistrerIntentions } from "@/domaines/entreprise/configuration-serveur";
import { lirePhraseConfiguration } from "@/domaines/entreprise/phrase-configuration";
import {
  FORMES_ENTREPRISE,
  GROUPES_INTENTIONS,
  INTENTIONS,
  LIBELLE_ETAT_FILIERE,
  LIBELLE_MODULE,
  LIBELLE_TYPE_ACTIVITE,
  TYPES_ACTIVITE,
  UNITES_TAILLE,
  UNITE_PAR_DEFAUT,
  contexteActiviteAConfigurer,
  erreursConfigurationActivite,
  intentionEnAttente,
  modulesPourIntentions,
  planConfiguration,
  type CodeIntention,
  type ConfigurationActivite,
  type EtapeConfiguration,
  type EtatFiliere,
  type FiliereSaisie,
  type ModulePersonnel,
  type TypeActivite,
} from "@/domaines/entreprise/intentions";

const LIBELLE_ETAPE: Record<EtapeConfiguration, string> = {
  intentions: "Ce que tu veux faire",
  entreprise: "Ton entreprise",
  filieres: "Tes filières",
  details: "Le détail des filières",
  sites: "Tes sites",
  boutique: "Ta boutique",
  projet: "Ton projet",
  pret: "Ton espace est prêt",
};

const OPTIONS_TYPE = TYPES_ACTIVITE.map((t) => ({ value: t, label: LIBELLE_TYPE_ACTIVITE[t] }));
const OPTIONS_FORME = FORMES_ENTREPRISE.map((f) => ({ value: f.valeur, label: f.libelle }));
const CODE_INTENTION_ACTIVITE = { entreprise: "I2", boutique: "I3", projet: "I5" } as const;

function LigneChamp({ label, children, aide }: { label: string; children: React.ReactNode; aide?: string }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm font-semibold text-foreground">{label}</span>
      {children}
      {aide && <span className="block text-xs text-muted">{aide}</span>}
    </label>
  );
}

export default function PageConfiguration() {
  const { user, loadingData, refreshWorkspaceData, profilPersonnel, profilCharge } = useAppWorkspace();
  const supabase = useMemo(() => createClient(), []);
  const router = useRouter();

  const [etapes, setEtapes] = useState<EtapeConfiguration[]>(["intentions"]);
  const [index, setIndex] = useState(0);
  const [intentions, setIntentions] = useState<CodeIntention[]>([]);
  const [nom, setNom] = useState("");
  const [region, setRegion] = useState("");
  const [ville, setVille] = useState("");
  const [forme, setForme] = useState("individuelle");
  const [filieres, setFilieres] = useState<FiliereSaisie[]>([{ type_activite: "vegetal", libelle: "", etat: "en_cours" }]);
  const [sites, setSites] = useState<string[]>([""]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState(false);
  const [resultat, setResultat] = useState<{ entrepriseId: string | null; modules: ModulePersonnel[] } | null>(null);
  const [phrase, setPhrase] = useState("");
  const [echoPhrase, setEchoPhrase] = useState<string | null>(null);

  const etape = etapes[index] ?? "intentions";

  // Un compte dont la configuration est déjà terminée repart vers son espace
  // (sauf s'il vient de la terminer à l'instant : il voit d'abord « Ton espace est prêt »).
  useEffect(() => {
    if (user && profilCharge && profilPersonnel?.configurationLe && !resultat) {
      router.replace("/accueil");
    }
  }, [user, profilCharge, profilPersonnel, resultat, router]);

  const modulesChoisis = useMemo(() => modulesPourIntentions(intentions), [intentions]);
  const activiteAConfigurer = useMemo(() => contexteActiviteAConfigurer(intentions), [intentions]);
  const intentionsEnAttente = intentions.filter(intentionEnAttente);

  function basculerIntention(code: CodeIntention) {
    setErreur(null);
    setIntentions((precedent) => (precedent.includes(code) ? precedent.filter((c) => c !== code) : [...precedent, code]));
  }

  /** « Raconte-le en une phrase » : pré-remplit ce que la phrase dit clairement, sans rien enregistrer. */
  function preRemplirParPhrase() {
    setErreur(null);
    const lecture = lirePhraseConfiguration(phrase);
    if (lecture.intentions.length === 0 && lecture.filieres.length === 0) {
      setEchoPhrase("Je n'ai rien reconnu dans cette phrase. Coche directement ce qui te correspond ci-dessous.");
      return;
    }
    if (lecture.intentions.length > 0) setIntentions(lecture.intentions);
    if (lecture.filieres.length > 0) setFilieres(lecture.filieres);
    if (lecture.region) setRegion(lecture.region);
    if (lecture.ville) setVille(lecture.ville);
    setEchoPhrase(`J'ai reconnu : ${lecture.echos.join(", ")}. Vérifie et corrige ci-dessous.`);
  }

  async function continuerIntentions() {
    setErreur(null);
    if (intentions.length === 0) {
      setErreur("Choisis au moins une chose que tu veux faire sur Cultiso.");
      return;
    }
    const plan = planConfiguration(intentions);
    setEtapes(plan);
    if (plan.length === 2 && plan[1] === "pret") {
      // Aucun contexte d'activité : on enregistre les intentions et les modules personnels, puis « prêt ».
      if (!user) return;
      setEnCours(true);
      try {
        await enregistrerIntentions(supabase, user.id, intentions);
        setResultat({ entrepriseId: null, modules: modulesChoisis });
        await refreshWorkspaceData();
        setIndex(1);
      } catch (e) {
        setErreur(e instanceof Error ? e.message : "La configuration n'a pas pu être enregistrée.");
      } finally {
        setEnCours(false);
      }
      return;
    }
    setIndex(1);
  }

  function continuerEntreprise() {
    setErreur(null);
    if (!nom.trim()) return setErreur("Le nom de l'entreprise est obligatoire.");
    if (!region.trim()) return setErreur("La région est obligatoire.");
    setIndex(index + 1);
  }

  function continuerFilieres() {
    setErreur(null);
    if (filieres.length === 0) return setErreur("Choisis au moins une filière.");
    if (filieres.some((f) => !f.libelle.trim())) return setErreur("Chaque filière a besoin d'un nom.");
    setIndex(index + 1);
  }

  function majFiliere(i: number, changement: Partial<FiliereSaisie>) {
    setFilieres((precedent) => precedent.map((f, j) => (j === i ? { ...f, ...changement } : f)));
  }

  async function enregistrerEtContinuer() {
    setErreur(null);
    if (!user) return;
    const principale = activiteAConfigurer;
    if (!principale) return setErreur("Choisis d'abord ce que tu veux faire.");
    const c: ConfigurationActivite = {
      intentionPrincipale: CODE_INTENTION_ACTIVITE[principale],
      nom,
      region,
      ville,
      forme: principale === "entreprise" ? forme : undefined,
      filieres: principale === "entreprise" ? filieres : [],
      sites: principale === "entreprise" ? sites : [],
    };
    const erreurs = erreursConfigurationActivite(c);
    if (erreurs.length > 0) return setErreur(erreurs[0]);
    setEnCours(true);
    try {
      const r = await configurerActivite(supabase, user.id, intentions, c);
      setResultat({ entrepriseId: r.entrepriseId, modules: r.modules });
      await refreshWorkspaceData();
      setIndex(index + 1);
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "La configuration n'a pas pu être enregistrée.");
    } finally {
      setEnCours(false);
    }
  }

  if (!user && !loadingData) {
    return (
      <div className="max-w-xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold font-title text-foreground">Configurer ton espace</h1>
        <p className="text-muted">Connecte-toi pour configurer ton espace Cultiso.</p>
        <Link className="cul-btn-primary cul-btn-lg cul-btn-pill inline-block no-underline" href="/login?suite=%2Fconfiguration">
          Se connecter
        </Link>
      </div>
    );
  }

  const progression = etapes.length > 1 ? Math.round(((index + 1) / etapes.length) * 100) : 0;

  return (
    <div className="max-w-3xl mx-auto px-4 md:px-6 py-8 space-y-5">
      <header className="space-y-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-t-brand m-0">Configuration de ton espace</p>
        <h1 className="text-2xl md:text-3xl font-bold font-title text-foreground m-0">
          {etape === "intentions" ? "Qu'est-ce que tu veux faire sur Cultiso ?" : LIBELLE_ETAPE[etape]}
        </h1>
        {etape !== "pret" && etape !== "intentions" && (
          <p className="text-sm text-muted m-0">
            Étape {index + 1} sur {etapes.length}
          </p>
        )}
        {etape !== "pret" && etape !== "intentions" && (
          <div className="h-1.5 w-full rounded-full bg-sunken overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progression} aria-label="Progression de la configuration">
            <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${progression}%` }} />
          </div>
        )}
      </header>

      {erreur && <Alert title={erreur} type="error" showIcon className="rounded-lg" />}

      {etape === "intentions" && (
        <div className="space-y-6">
          <p className="text-muted m-0">
            Tu peux en cocher plusieurs. On commence par ce qui te sert tout de suite ; le reste peut s&apos;ajouter plus tard.
          </p>
          <div className="rounded-2xl border border-border bg-surface p-4 space-y-2">
            <label className="block space-y-1.5">
              <span className="block text-sm font-semibold text-foreground">Raconte-le en une phrase (facultatif)</span>
              <Input.TextArea
                rows={2}
                value={phrase}
                onChange={(e) => setPhrase(e.target.value)}
                maxLength={400}
                placeholder="Ex. Je cultive de la tomate à Tsévié et j'élève des poules pondeuses."
              />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <Button onClick={preRemplirParPhrase} disabled={!phrase.trim() || enCours}>
                Pré-remplir avec ma phrase
              </Button>
              {echoPhrase && <span className="text-xs text-muted">{echoPhrase}</span>}
            </div>
          </div>
          {GROUPES_INTENTIONS.map((groupe) => (
            <section key={groupe.cle} aria-labelledby={`groupe-${groupe.cle}`} className="space-y-2.5">
              <h2 id={`groupe-${groupe.cle}`} className="text-sm font-semibold text-muted uppercase tracking-wider m-0">
                {groupe.titre}
              </h2>
              <div className="grid gap-2.5 sm:grid-cols-2">
                {INTENTIONS.filter((i) => i.groupe === groupe.cle).map((i) => {
                  const choisie = intentions.includes(i.code);
                  return (
                    <button
                      key={i.code}
                      type="button"
                      aria-pressed={choisie}
                      onClick={() => basculerIntention(i.code)}
                      className={`cul-focus text-left rounded-2xl border p-4 transition-colors cursor-pointer ${
                        choisie ? "border-primary bg-primary/5" : "border-border bg-surface hover:bg-sunken"
                      }`}
                    >
                      <span className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 w-5 h-5 shrink-0 rounded-md border flex items-center justify-center text-xs font-bold ${
                            choisie ? "bg-primary text-on-primary border-primary" : "border-border bg-surface"
                          }`}
                        >
                          {choisie ? "✓" : ""}
                        </span>
                        <span>
                          <span className="block font-semibold text-foreground">{i.libelle}</span>
                          {i.precision && <span className="block text-sm text-muted mt-1">{i.precision}</span>}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </section>
          ))}

          <section aria-labelledby="groupe-autres" className="space-y-2.5">
            <h2 id="groupe-autres" className="text-sm font-semibold text-muted uppercase tracking-wider m-0">
              Autres situations
            </h2>
            <div className="flex flex-wrap gap-2">
              {INTENTIONS.filter((i) => i.groupe === "autres").map((i) => {
                const choisie = intentions.includes(i.code);
                return (
                  <button
                    key={i.code}
                    type="button"
                    aria-pressed={choisie}
                    onClick={() => basculerIntention(i.code)}
                    className={`cul-focus rounded-full border px-4 py-2 text-sm cursor-pointer transition-colors ${
                      choisie ? "border-primary bg-primary/5 text-foreground" : "border-border bg-surface text-muted hover:bg-sunken"
                    }`}
                  >
                    {i.libelle}
                  </button>
                );
              })}
            </div>
          </section>

          {intentionsEnAttente.length > 0 && (
            <Alert
              type="info"
              showIcon
              title="Certains parcours ne sont pas encore ouverts"
              description="Ton choix est enregistré. Les écrans détaillés de Acheter pour un commerce (I4), Livrer (I8), Invitation (I9) et Partenaire (I10) arrivent avec la Phase 3. Pour une invitation, ouvre directement le lien reçu."
            />
          )}

          {modulesChoisis.length > 0 && (
            <p className="text-sm text-muted m-0">
              Ta casquette « Moi » s&apos;allume avec : {modulesChoisis.map((m) => LIBELLE_MODULE[m]).join(" · ")}.
            </p>
          )}

          <div className="flex justify-end pt-2">
            <Button type="primary" size="large" loading={enCours} onClick={continuerIntentions} className="!rounded-full">
              Continuer
            </Button>
          </div>
        </div>
      )}

      {etape === "entreprise" && (
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 md:p-6">
          <p className="text-muted m-0">
            Ton entreprise est le cadre où tu vas gérer tes filières. Une même personne peut gérer plusieurs entreprises.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <LigneChamp label="Nom de l'entreprise">
                <Input size="large" value={nom} onChange={(e) => setNom(e.target.value)} maxLength={160} placeholder="Ex. Ferme Akpé" autoFocus />
              </LigneChamp>
            </div>
            <LigneChamp label="Région">
              <Input size="large" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Ex. Maritime" />
            </LigneChamp>
            <LigneChamp label="Ville ou commune">
              <Input size="large" value={ville} onChange={(e) => setVille(e.target.value)} placeholder="Ex. Tsévié" />
            </LigneChamp>
            <LigneChamp label="Forme de l'entreprise">
              <Select className="w-full" size="large" value={forme} onChange={(v) => setForme(v)} options={OPTIONS_FORME} />
            </LigneChamp>
          </div>
        </div>
      )}

      {etape === "filieres" && (
        <div className="space-y-4">
          <p className="text-muted m-0">
            Une filière, c&apos;est ce que tu produis, transformes ou vends : tomate, poulet de chair, tilapia, gari… Pour chacune, dis si elle est
            <strong> en cours</strong> ou <strong>en projet</strong>.
          </p>
          {filieres.map((f, i) => (
            <div key={i} className="rounded-2xl border border-border bg-surface p-4 space-y-3">
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs font-semibold uppercase tracking-wider text-muted">Filière {i + 1}</span>
                {filieres.length > 1 && (
                  <button
                    type="button"
                    className="cul-focus text-xs text-muted underline cursor-pointer"
                    onClick={() => setFilieres((precedent) => precedent.filter((_, j) => j !== i))}
                  >
                    Retirer
                  </button>
                )}
              </div>
              <div className="grid gap-3 sm:grid-cols-2">
                <LigneChamp label="Type">
                  <Select
                    className="w-full"
                    size="large"
                    value={f.type_activite}
                    onChange={(v) => majFiliere(i, { type_activite: v as TypeActivite })}
                    options={OPTIONS_TYPE}
                  />
                </LigneChamp>
                <LigneChamp label="Nom de la filière">
                  <Input size="large" value={f.libelle} onChange={(e) => majFiliere(i, { libelle: e.target.value })} placeholder="Ex. Tomate" maxLength={120} />
                </LigneChamp>
              </div>
              <div className="flex flex-wrap gap-2" role="group" aria-label={`État de la filière ${i + 1}`}>
                {(["en_cours", "en_projet"] as EtatFiliere[]).map((etat) => (
                  <button
                    key={etat}
                    type="button"
                    aria-pressed={f.etat === etat}
                    onClick={() => majFiliere(i, { etat })}
                    className={`cul-focus rounded-full border px-4 py-2 text-sm cursor-pointer transition-colors ${
                      f.etat === etat ? "border-primary bg-primary/5 text-foreground font-semibold" : "border-border text-muted hover:bg-sunken"
                    }`}
                  >
                    {LIBELLE_ETAT_FILIERE[etat]}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            className="cul-focus rounded-full border border-dashed border-border px-4 py-2 text-sm text-t-brand cursor-pointer hover:bg-sunken"
            onClick={() => setFilieres((precedent) => [...precedent, { type_activite: "vegetal", libelle: "", etat: "en_cours" }])}
          >
            + Ajouter une filière
          </button>
        </div>
      )}

      {etape === "details" && (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 md:p-6">
          <p className="text-muted m-0">
            Pour chaque filière en cours, tu peux déjà donner la taille de son premier cycle (facultatif) : hectares, têtes, kilogrammes… La date
            de début, le budget et les tâches se complètent ensuite dans Gestion. Rien n&apos;est inventé à ta place.
          </p>
          <ul className="space-y-2.5 m-0 p-0 list-none">
            {filieres.map((f, i) => (
              <li key={i} className="rounded-xl bg-sunken px-3.5 py-3 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-foreground">{f.libelle}</span>
                  <span className="text-sm text-muted">
                    {LIBELLE_TYPE_ACTIVITE[f.type_activite]} · {LIBELLE_ETAT_FILIERE[f.etat]}
                  </span>
                </div>
                {f.etat === "en_cours" && (
                  <div className="grid gap-2 sm:grid-cols-2">
                    <LigneChamp label="Taille du premier cycle (facultatif)">
                      <Input
                        type="number"
                        min={0}
                        size="large"
                        value={f.taille?.valeur ?? ""}
                        placeholder="Ex. 2"
                        onChange={(e) => {
                          const brut = e.target.value;
                          if (brut.trim() === "") {
                            majFiliere(i, { taille: undefined });
                            return;
                          }
                          const valeur = Number(brut);
                          majFiliere(i, {
                            taille: {
                              valeur: Number.isFinite(valeur) ? valeur : 0,
                              unite: f.taille?.unite ?? UNITE_PAR_DEFAUT[f.type_activite],
                            },
                          });
                        }}
                      />
                    </LigneChamp>
                    <LigneChamp label="Unité">
                      <Select
                        className="w-full"
                        size="large"
                        value={f.taille?.unite ?? UNITE_PAR_DEFAUT[f.type_activite]}
                        options={UNITES_TAILLE.map((u) => ({ value: u.valeur, label: u.libelle }))}
                        onChange={(u) =>
                          majFiliere(i, {
                            taille: { valeur: f.taille?.valeur ?? 0, unite: u as string },
                          })
                        }
                      />
                    </LigneChamp>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}

      {etape === "sites" && (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 md:p-6">
          <p className="text-muted m-0">
            Où se trouve ton activité ? Une ferme, une parcelle, un bâtiment d&apos;élevage, un atelier… Indique au moins un site pour les filières
            en cours. Tu pourras ajouter les autres plus tard.
          </p>
          {sites.map((s, i) => (
            <div key={i} className="flex items-end gap-2">
              <div className="flex-1">
                <LigneChamp label={i === 0 ? "Premier site" : `Site ${i + 1}`}>
                  <Input
                    size="large"
                    value={s}
                    onChange={(e) => setSites((precedent) => precedent.map((x, j) => (j === i ? e.target.value : x)))}
                    placeholder={i === 0 ? "Ex. Ferme de Tsévié" : "Nom du site"}
                    maxLength={120}
                  />
                </LigneChamp>
              </div>
              {sites.length > 1 && (
                <button
                  type="button"
                  className="cul-focus h-10 px-3 text-xs text-muted underline cursor-pointer"
                  onClick={() => setSites((precedent) => precedent.filter((_, j) => j !== i))}
                >
                  Retirer
                </button>
              )}
            </div>
          ))}
          <button
            type="button"
            className="cul-focus rounded-full border border-dashed border-border px-4 py-2 text-sm text-t-brand cursor-pointer hover:bg-sunken"
            onClick={() => setSites((precedent) => [...precedent, ""])}
          >
            + Ajouter un site
          </button>
        </div>
      )}

      {etape === "boutique" && (
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 md:p-6">
          <p className="text-muted m-0">
            Une boutique pour vendre tes produits. Elle devient une entreprise avec l&apos;activité « Commerce et revente » déjà allumée.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <LigneChamp label="Nom de la boutique">
                <Input size="large" value={nom} onChange={(e) => setNom(e.target.value)} maxLength={160} placeholder="Ex. Chez Akouvi" autoFocus />
              </LigneChamp>
            </div>
            <LigneChamp label="Région">
              <Input size="large" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Ex. Maritime" />
            </LigneChamp>
            <LigneChamp label="Ville ou commune">
              <Input size="large" value={ville} onChange={(e) => setVille(e.target.value)} placeholder="Ex. Lomé" />
            </LigneChamp>
          </div>
          <p className="text-xs text-muted m-0">Ce que tu vends et la livraison se règlent dans la boutique, après la création.</p>
        </div>
      )}

      {etape === "projet" && (
        <div className="space-y-5 rounded-2xl border border-border bg-surface p-5 md:p-6">
          <p className="text-muted m-0">
            Ton projet devient une entreprise « en projet ». Il vit dans Projets jusqu&apos;à son lancement, puis passe dans Gestion sans ressaisie.
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <LigneChamp label="Nom du projet">
                <Input size="large" value={nom} onChange={(e) => setNom(e.target.value)} maxLength={160} placeholder="Ex. Atelier de gari à Tsévié" autoFocus />
              </LigneChamp>
            </div>
            <LigneChamp label="Région">
              <Input size="large" value={region} onChange={(e) => setRegion(e.target.value)} placeholder="Ex. Maritime" />
            </LigneChamp>
            <LigneChamp label="Ville ou commune">
              <Input size="large" value={ville} onChange={(e) => setVille(e.target.value)} placeholder="Ex. Tsévié" />
            </LigneChamp>
          </div>
          <p className="text-xs text-muted m-0">La simulation, le budget et le calendrier se construisent dans Projets.</p>
        </div>
      )}

      {etape === "pret" && resultat && (
        <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 md:p-6">
          <p className="text-foreground m-0 text-lg font-semibold">Ton espace est prêt.</p>
          <ul className="space-y-2 m-0 p-0 list-none text-sm text-muted">
            {resultat.entrepriseId && (
              <li>
                Ton entreprise <strong className="text-foreground">{nom}</strong> est créée{activiteAConfigurer === "entreprise" ? " avec ses filières et ses sites." : "."}
              </li>
            )}
            {resultat.modules.length > 0 && (
              <li>
                La casquette « Moi » est allumée : {resultat.modules.map((m) => LIBELLE_MODULE[m]).join(" · ")}.
              </li>
            )}
            {intentionsEnAttente.length > 0 && (
              <li>Les parcours encore en préparation sont notés dans ton profil ; ils s&apos;ouvriront avec la suite de la refonte.</li>
            )}
            {resultat.entrepriseId && (
              <li>Tu peux maintenant compléter ta taille, ton budget et tes premiers gestes dans Gestion et Projets.</li>
            )}
          </ul>
          <div className="flex flex-wrap gap-2 pt-2">
            <Button type="primary" size="large" className="!rounded-full" onClick={() => { router.push("/accueil"); router.refresh(); }}>
              Aller à mon espace
            </Button>
            {resultat.entrepriseId && (
              <Button size="large" className="!rounded-full" onClick={() => router.push("/gestion/activites")}>
                Voir mes filières
              </Button>
            )}
          </div>
        </div>
      )}

      {etape !== "pret" && etape !== "intentions" && (
        <div className="flex items-center justify-between gap-3 pt-1">
          <Button size="large" className="!rounded-full" disabled={enCours || index === 0} onClick={() => { setErreur(null); setIndex(index - 1); }}>
            Précédent
          </Button>
          {etape === "entreprise" ? (
            <Button type="primary" size="large" className="!rounded-full" onClick={continuerEntreprise}>
              Continuer
            </Button>
          ) : etape === "filieres" ? (
            <Button type="primary" size="large" className="!rounded-full" onClick={continuerFilieres}>
              Continuer
            </Button>
          ) : etape === "details" ? (
            <Button type="primary" size="large" className="!rounded-full" onClick={() => setIndex(index + 1)}>
              Continuer
            </Button>
          ) : (
            <Button type="primary" size="large" className="!rounded-full" loading={enCours} onClick={enregistrerEtContinuer}>
              {activiteAConfigurer === "boutique" ? "Créer ma boutique" : activiteAConfigurer === "projet" ? "Créer mon projet" : "Créer mon entreprise"}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
