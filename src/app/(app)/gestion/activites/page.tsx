"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button, Input, InputNumber, Segmented, Select } from "antd";
import { AddCircleIcon, CopyIcon } from "@solar-icons/react/linear";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Bandeau, Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { AIDE_NIVEAU } from "@/components/espaces/Pastilles";
import { useDemo } from "@/components/app/DemoContext";
import { clonerCyclePourNouvelleCampagne } from "@/lib/entreprise/modeles";
import { useModifierEtat } from "@/lib/local/hooks";
import {
  ajouterActiviteLocale,
  ajouterCycleLocal,
  definirNiveau,
} from "@/lib/local/etat";
import {
  LIBELLE_TYPE,
  activitesVisibles,
  cyclesActuels,
  entrepriseActive,
  sitePath,
  sitesActuels,
  type Activite,
  type Cycle,
  type NiveauAccompagnement,
  type TypeActivite,
} from "@/lib/demo";
import { libelleTaille } from "@/lib/demo/taille";

function CarteActivite({ a, responsableId }: { a: Activite; responsableId: string }) {
  const router = useRouter();
  const modifier = useModifierEtat();
  const { ecriture } = useDemo();
  const niveau = a.niveau_accompagnement;
  const [enregistre, setEnregistre] = useState(true);
  const [erreurBase, setErreurBase] = useState<string | null>(null);
  const choisir = (n: NiveauAccompagnement) => {
    if (ecriture) {
      setErreurBase(null);
      ecriture.definirNiveau(a.id, n).catch((erreur: unknown) => setErreurBase(`Ce choix n'a pas pu être enregistré${erreur instanceof Error ? ` (${erreur.message})` : ""}.`));
      return;
    }
    const origine = entrepriseActive().activites.find((x) => x.id === a.id) ?? a;
    setEnregistre(modifier((e) => definirNiveau(e, origine, n, new Date().toISOString())));
  };

  const cyclesActivite = cyclesActuels().filter((c) => c.activite_id === a.id);
  const cycleEnCours = cyclesActivite.find((c) => c.statut === "en_cours");
  const dernierCycle = cycleEnCours ?? cyclesActivite[0];

  const clonerDepuisActivite = () => {
    if (!dernierCycle) return;
    const { cycle: clone } = clonerCyclePourNouvelleCampagne(dernierCycle, a, undefined, responsableId);
    if (ecriture) {
      ecriture.creerCycle(clone).then(
        (id) => router.push(`/gestion/cycles/${id}`),
        (erreur: unknown) => setErreurBase(`Le cycle n'a pas pu être créé${erreur instanceof Error ? ` (${erreur.message})` : ""}.`),
      );
      return;
    }
    modifier((e) => ajouterCycleLocal(e, clone, new Date().toISOString()));
    router.push(`/gestion/cycles/${clone.id}`);
  };

  return (
    <Carte as="li" className="flex flex-col justify-between gap-4 h-full">
      <div className="space-y-3">
        <div>
          <div className="flex items-start justify-between gap-2">
            <h3 className="m-0 text-[17px] leading-6 font-bold text-foreground">{a.nom}</h3>
            <span className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sunken border border-border text-muted tabular-nums">
              {libelleTaille(a.taille) || "Taille à préciser"}
            </span>
          </div>
          <p className="m-0 text-[13.5px] leading-5 text-muted mt-0.5">
            {LIBELLE_TYPE[a.type_activite]} · {sitePath(a.site_id).slice(-1)[0] ?? "Site principal"}
          </p>
        </div>
        {a.activite_libre && (
          <Bandeau>Activité libre : estimation non validée par un expert.</Bandeau>
        )}
        <div className="space-y-1.5">
          <p className="m-0 text-[13px] leading-5 font-semibold text-muted">Ton niveau d&apos;accompagnement</p>
          <Segmented<NiveauAccompagnement>
            block
            value={niveau}
            onChange={choisir}
            aria-label={`Niveau d'accompagnement pour ${a.nom}`}
            options={[
              { label: "Guidé", value: "guide" },
              { label: "Assisté", value: "assiste" },
              { label: "Autonome", value: "autonome" },
            ]}
          />
          <p className="m-0 text-[13px] leading-5 text-muted">{AIDE_NIVEAU[niveau].aide}</p>
          {erreurBase && (
            <p className="m-0 text-[13px] leading-5 text-[var(--cul-feu-orange-fg)]" role="status">
              {erreurBase}
            </p>
          )}
          {!enregistre && (
            <p className="m-0 text-[13px] leading-5 text-[var(--cul-feu-orange-fg)]" role="status">
              Ce choix n&apos;a pas pu être gardé sur cet appareil (stockage plein ou bloqué).
            </p>
          )}
        </div>
      </div>

      <div className="pt-2 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
        {cycleEnCours ? (
          <Link
            href={`/gestion/cycles/${cycleEnCours.id}`}
            className="cul-focus text-[13.5px] font-semibold text-t-brand no-underline inline-flex min-h-(--cible-tactile) items-center hover:underline"
          >
            Voir {cycleEnCours.nom} →
          </Link>
        ) : (
          <span className="text-[12.5px] text-muted">Aucun cycle en cours</span>
        )}
        {dernierCycle && (
          <button
            type="button"
            onClick={clonerDepuisActivite}
            className="cul-focus inline-flex items-center gap-1 px-2.5 min-h-8 rounded-[var(--ork-use-radius-control)] border border-border bg-sunken hover:bg-selected text-[12px] font-semibold text-foreground cursor-pointer"
          >
            <CopyIcon className="w-3.5 h-3.5 text-t-brand" aria-hidden="true" />
            Nouvelle campagne
          </button>
        )}
      </div>
    </Carte>
  );
}

export default function PageActivites() {
  const modifier = useModifierEtat();
  const { ecriture } = useDemo();
  const [afficherAjout, setAfficherAjout] = useState(false);
  const [nomActivite, setNomActivite] = useState("");
  const [typeActivite, setTypeActivite] = useState<TypeActivite>("vegetal");
  const [tailleValeur, setTailleValeur] = useState<number>(1);
  const [tailleUnite, setTailleUnite] = useState("ha");
  const [siteId, setSiteId] = useState<string>("");
  const [erreurAjout, setErreurAjout] = useState<string | null>(null);

  return (
    <SiDemo>
      {(membre) => {
        const liste = activitesVisibles(membre);
        const sites = sitesActuels();
        const siteCible = siteId || sites[0]?.id || "site-principal";
        const nbGuide = liste.filter((a) => a.niveau_accompagnement === "guide").length;
        const nbAssiste = liste.filter((a) => a.niveau_accompagnement === "assiste").length;
        const nbAutonome = liste.filter((a) => a.niveau_accompagnement === "autonome").length;

        const creerActivite = () => {
          if (!nomActivite.trim()) {
            setErreurAjout("Indique un nom pour l'activité (ex. Soja, Porc, Pisciculture).");
            return;
          }
          setErreurAjout(null);
          const maintenant = new Date().toISOString();
          const suffixe = Date.now().toString(36);
          const actId = `act-libre-${suffixe}`;
          const cyId = `cy-libre-${suffixe}`;
          const libelleCycle =
            typeActivite === "animal"
              ? "Bande"
              : typeActivite === "transformation"
                ? "Fournée"
                : typeActivite === "services"
                  ? "Mission"
                  : "Campagne";

          const nouvelleActivite: Activite = {
            id: actId,
            nom: nomActivite.trim(),
            type_activite: typeActivite,
            site_id: siteCible,
            taille: { valeur: tailleValeur || 1, unite: tailleUnite.trim() || "ha" },
            niveau_accompagnement: "assiste",
            responsable_id: membre.id,
            statut: "en_cours",
            libelle_cycle: libelleCycle,
            profondeur_demo: "personnalise",
            activite_libre: true,
          };
          const premierCycle: Cycle = {
            id: cyId,
            activite_id: actId,
            nom: `${libelleCycle} 1`,
            statut: "en_cours",
            debut_jour: 0,
            fin_prevue_jour: 60,
            taille: { valeur: tailleValeur || 1, unite: tailleUnite.trim() || "ha" },
            lignes_charges: [],
            lignes_revenus: [],
            taches: [
              {
                id: `${cyId}-t-1`,
                ordre: 1,
                titre: `Préparer ${nomActivite.trim().toLowerCase()}`,
                categorie: "preparation",
                debut_jour: 0,
                duree_jours: 3,
                etat: "en_cours",
                assigne_a: membre.id,
              },
            ],
            operations: [],
          };

          if (ecriture) {
            ecriture.creerActivite(nouvelleActivite, premierCycle).then(
              () => {
                setNomActivite("");
                setAfficherAjout(false);
              },
              (erreur: unknown) =>
                setErreurAjout(`L'activité n'a pas pu être créée${erreur instanceof Error ? ` (${erreur.message})` : ""}.`),
            );
            return;
          }
          modifier((e) => ajouterActiviteLocale(e, nouvelleActivite, premierCycle, undefined, maintenant));
          setNomActivite("");
          setAfficherAjout(false);
        };

        return (
          <PageEspace large>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <EnTeteEcran
                signature="Gestion · Configuration des unités"
                titre="Activités et sites"
                etat="Règle le niveau d'aide par activité ou lance une activité libre."
              />
              <Button
                type="primary"
                icon={<AddCircleIcon className="w-4 h-4" />}
                onClick={() => setAfficherAjout((v) => !v)}
              >
                {afficherAjout ? "Fermer" : "Nouvelle activité libre"}
              </Button>
            </div>

            {afficherAjout && (
              <Carte className="space-y-4 bg-sunken/70">
                <h2 className="m-0 text-[16px] font-bold font-title text-foreground">
                  Ajouter une activité sur cette entreprise
                </h2>
                <div className="grid grid-cols-1 @lg:grid-cols-2 @4xl:grid-cols-5 gap-3">
                  <div className="@4xl:col-span-2">
                    <label htmlFor="nouv-act-nom" className="block text-xs font-semibold text-foreground mb-1">
                      Nom de l&apos;activité
                    </label>
                    <Input
                      id="nouv-act-nom"
                      placeholder="Ex. Oignon, Soja, Porcs charcutiers..."
                      value={nomActivite}
                      onChange={(e) => setNomActivite(e.target.value)}
                    />
                  </div>
                  <div>
                    <label htmlFor="nouv-act-type" className="block text-xs font-semibold text-muted mb-1">
                      Filière
                    </label>
                    <Select
                      id="nouv-act-type"
                      className="w-full"
                      value={typeActivite}
                      onChange={setTypeActivite}
                      options={Object.entries(LIBELLE_TYPE).map(([value, label]) => ({ value, label }))}
                    />
                  </div>
                  <div>
                    <label htmlFor="nouv-act-site" className="block text-xs font-semibold text-muted mb-1">
                      Site d&apos;attache
                    </label>
                    <Select
                      id="nouv-act-site"
                      className="w-full"
                      value={siteCible}
                      onChange={setSiteId}
                      options={sites.map((s) => ({ value: s.id, label: s.nom }))}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    <div>
                      <label htmlFor="nouv-act-taille" className="block text-xs font-semibold text-muted mb-1">
                        Taille
                      </label>
                      <InputNumber
                        id="nouv-act-taille"
                        min={0.1}
                        className="w-full"
                        value={tailleValeur}
                        onChange={(v) => setTailleValeur(Number(v) || 1)}
                      />
                    </div>
                    <div>
                      <label htmlFor="nouv-act-unite" className="block text-xs font-semibold text-muted mb-1">
                        Unité
                      </label>
                      <Input
                        id="nouv-act-unite"
                        value={tailleUnite}
                        onChange={(e) => setTailleUnite(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
                {erreurAjout && (
                  <p className="m-0 text-xs font-semibold text-[var(--cul-feu-rouge-fg)]" role="alert">
                    {erreurAjout}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button type="primary" onClick={creerActivite}>
                    Créer l&apos;activité et son premier cycle
                  </Button>
                  <Link href="/projets/nouveau" className="cul-focus inline-flex items-center px-3 text-xs font-semibold text-t-brand no-underline">
                    Ou simuler un business plan chiffré →
                  </Link>
                </div>
              </Carte>
            )}

            <div className="grid grid-cols-2 @3xl:grid-cols-4 gap-3">
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Activités actives</div>
                <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">{liste.length}</div>
              </div>
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Mode Guidé</div>
                <div className="text-2xl font-bold text-t-brand mt-1 tabular-nums">{nbGuide}</div>
              </div>
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Mode Assisté</div>
                <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">{nbAssiste}</div>
              </div>
              <div className="p-4 rounded-[var(--ork-use-radius-card)] bg-surface border border-border">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-muted">Mode Autonome</div>
                <div className="text-2xl font-bold text-foreground mt-1 tabular-nums">{nbAutonome}</div>
              </div>
            </div>

            {liste.length === 0 ? (
              <Carte className="p-6 text-center space-y-3">
                <p className="m-0 text-[15px] font-semibold text-foreground">
                  Aucune activité active sur cette entreprise pour l&apos;instant.
                </p>
                <p className="m-0 text-[13.5px] text-muted">
                  Clique sur « Nouvelle activité libre » ci-dessus pour démarrer ta première parcelle, bande ou fournée.
                </p>
              </Carte>
            ) : (
              <ul className="m-0 p-0 list-none grid gap-4 grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3">
                {liste.map((a) => (
                  <CarteActivite key={a.id} a={a} responsableId={membre.id} />
                ))}
              </ul>
            )}
          </PageEspace>
        );
      }}
    </SiDemo>
  );
}
