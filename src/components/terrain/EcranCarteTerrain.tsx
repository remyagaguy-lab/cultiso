"use client";

/**
 * Écran « Carte et fiches » : dessiner ou repérer ses parcelles, lire leur sol, leur climat et leur vigueur,
 * voir la météo, simuler l'effet de l'eau sur le rendement ; avec un compte, suivre alertes, règles, capteurs et drone.
 * Sans compte (ou sans site enregistré), les contours restent sur l'appareil et les calculs passent par les routes d'essai.
 */
import React, { useCallback, useEffect, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { surfaceHa } from "@/domaines/terrain/geometrie";
import type { LectureMeteo } from "@/domaines/terrain/interpretation";
import type { FicheLue } from "@/domaines/terrain/service";
import type { ContourPropose, GeometrieParcelle, Previsions } from "@/domaines/terrain/types";
import { ErreurTerrainApi, essai, jetonSession, monCompte, type MesureEnvoyee, type SiteListe, type SuiviSite } from "@/lib/terrain/client-api";
import { ecrireParcelles, lireParcelles, nomLibre, nouvelId, surface, type ParcelleLocale } from "@/lib/terrain/parcelles-locales";
import type { MagasinCles } from "@/lib/local/stockage";
import type { ModeCarte, Superposition } from "./CarteTerrain";
import { DecoupageTerrain } from "./DecoupageTerrain";
import { MesureTerrain } from "./MesureTerrain";
import { FicheParcelle, MeteoSemaine, SimulateurRendement } from "./PanneauxTerrain";
import { AlertesSite, AppareilsSite, DroneSite, ReglesSite } from "./SuiviCompte";

const CarteTerrain = dynamic(() => import("./CarteTerrain").then((m) => m.CarteTerrain), {
  ssr: false,
  loading: () => <div className="w-full h-full min-h-[320px] rounded-[var(--ork-use-radius-card)] bg-sunken animate-pulse" aria-label="Chargement de la carte" />,
});

function magasin(): MagasinCles | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

const bouton =
  "cul-focus min-h-(--cible-tactile) px-3.5 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[13.5px] font-semibold text-foreground cursor-pointer hover:bg-sunken active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed";
const boutonAction =
  "cul-focus min-h-(--cible-tactile) px-4 rounded-[var(--ork-use-radius-control)] bg-primary text-on-primary text-[14px] font-semibold border-0 cursor-pointer active:scale-[0.98] transition-transform disabled:opacity-60";

type Mode = "chargement" | "essai" | "compte";
interface EtatCharge<T> {
  chargement: boolean;
  erreur: string | null;
  valeur: T | null;
}
const VIDE = { chargement: false, erreur: null, valeur: null };
const message = (e: unknown) => (e instanceof Error ? e.message : "Une erreur est survenue.");

export function EcranCarteTerrain() {
  const { activeWorkspace } = useAppWorkspace();
  const entrepriseId = activeWorkspace.id;
  const estDemo = Boolean(activeWorkspace.isDemo);

  const [mode, setMode] = useState<Mode>("chargement");
  const [sites, setSites] = useState<SiteListe[]>([]);
  const [suivis, setSuivis] = useState<Record<string, SuiviSite>>({});
  const [locales, setLocales] = useState<ParcelleLocale[]>([]);
  const [selection, setSelection] = useState<string | null>(null);

  const [modeCarte, setModeCarte] = useState<ModeCarte>("voir");
  const [brouillon, setBrouillon] = useState<GeometrieParcelle | null>(null);
  const [proposition, setProposition] = useState<EtatCharge<ContourPropose>>(VIDE);
  const [superposition, setSuperposition] = useState<Superposition | null>(null);
  const [image, setImage] = useState<EtatCharge<{ genre: "ndvi" | "couleur"; date: string }>>(VIDE);
  const [fiche, setFiche] = useState<EtatCharge<true>>(VIDE);
  const [meteo, setMeteo] = useState<{ pour: GeometrieParcelle; erreur: string | null; valeur: { previsions: Previsions; lecture: LectureMeteo | null } | null } | null>(null);
  const [annonce, setAnnonce] = useState<string | null>(null);
  const [mesureOuverte, setMesureOuverte] = useState(false);
  const [decoupageOuvert, setDecoupageOuvert] = useState(false);
  const [apercu, setApercu] = useState<{ g: GeometrieParcelle | null; position: { lng: number; lat: number } | null }>({ g: null, position: null });
  const montrerApercu = useCallback((g: GeometrieParcelle | null, position: { lng: number; lat: number } | null) => setApercu({ g, position }), []);
  const fermerMesure = () => {
    setMesureOuverte(false);
    setApercu({ g: null, position: null });
  };

  /* ---------- Chargement : compte avec sites, sinon essai local ---------- */

  const chargerSuivi = useCallback(async (id: string) => {
    const s = await monCompte.suivi(id);
    setSuivis((avant) => ({ ...avant, [id]: s }));
    return s;
  }, []);

  useEffect(() => {
    let annule = false;
    (async () => {
      const jeton = await jetonSession();
      if (jeton) {
        try {
          const { sites: liste } = await monCompte.sites();
          if (!annule && liste.length > 0) {
            setSites(liste);
            setMode("compte");
            setSelection(liste[0].id);
            const dessines = liste.filter((s) => s.dessine).slice(0, 20);
            const lus = await Promise.allSettled(dessines.map((s) => monCompte.suivi(s.id)));
            if (!annule) {
              setSuivis(Object.fromEntries(lus.flatMap((r, i) => (r.status === "fulfilled" ? [[dessines[i].id, r.value]] : []))));
            }
            return;
          }
        } catch {
          // compte sans accès aux sites (base pas encore migrée) : on reste en essai
        }
      }
      if (annule) return;
      const parcelles = lireParcelles(magasin(), entrepriseId, estDemo);
      setLocales(parcelles);
      setSelection(parcelles[0]?.id ?? null);
      setMode("essai");
    })();
    return () => {
      annule = true;
    };
  }, [entrepriseId, estDemo]);

  const sauverLocales = useCallback(
    (suivantes: ParcelleLocale[]) => {
      setLocales(suivantes);
      if (!ecrireParcelles(magasin(), entrepriseId, suivantes)) setAnnonce("Impossible d'enregistrer sur cet appareil (stockage plein ou bloqué).");
    },
    [entrepriseId],
  );

  /* ---------- Parcelles affichées et parcelle choisie ---------- */

  const parcelles = useMemo(
    () =>
      mode === "compte"
        ? sites.map((s) => ({ id: s.id, nom: s.nom, geometrie: suivis[s.id]?.site.contour ?? null }))
        : locales.map((p) => ({ id: p.id, nom: p.nom, geometrie: p.geometrie })),
    [mode, sites, suivis, locales],
  );
  const choisie = parcelles.find((p) => p.id === selection) ?? null;
  const locale = locales.find((p) => p.id === selection) ?? null;
  const site = sites.find((s) => s.id === selection) ?? null;
  const suivi = selection ? suivis[selection] : undefined;
  const geometrie = choisie?.geometrie ?? null;

  const ficheAffichee: { fiche: FicheLue; le: string | null } | null =
    mode === "compte" ? (suivi?.fiche ? { fiche: suivi.fiche, le: suivi.fiche.calculeeLe } : null) : locale?.fiche ? { fiche: locale.fiche, le: locale.ficheLe } : null;

  function choisir(id: string) {
    fermerMesure();
    setDecoupageOuvert(false);
    setSelection(id);
    setModeCarte("voir");
    setBrouillon(null);
    setProposition(VIDE);
    setSuperposition(null);
    setImage(VIDE);
    setFiche(VIDE);
    if (mode === "compte" && !suivis[id]) void chargerSuivi(id).catch(() => undefined);
  }

  // Météo de la parcelle choisie (rapide) dès qu'elle a un contour.
  useEffect(() => {
    if (!geometrie) return;
    let annule = false;
    essai
      .meteo(geometrie)
      .then((v) => !annule && setMeteo({ pour: geometrie, erreur: null, valeur: v }))
      .catch((e) => !annule && setMeteo({ pour: geometrie, erreur: message(e), valeur: null }));
    return () => {
      annule = true;
    };
  }, [geometrie]);

  /* ---------- Contour : dessin, correction, proposition depuis les images ---------- */

  async function enregistrerContour(g: GeometrieParcelle, source: "dessin" | "gps" | "import" | "contour_propose", mesure?: MesureEnvoyee) {
    if (!selection) return;
    if (mode === "compte") {
      const r = await monCompte.contour(selection, g, source, mesure);
      await chargerSuivi(selection);
      setSites((avant) => avant.map((s) => (s.id === selection ? { ...s, dessine: true, surface_mesuree_ha: r.surface_mesuree_ha } : s)));
      setAnnonce(`Contour enregistré : ${r.surface_mesuree_ha.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} ha.`);
    } else {
      sauverLocales(locales.map((p) => (p.id === selection ? { ...p, geometrie: g, source, margeHa: mesure?.marge_ha ?? null, fiche: null, ficheLe: null } : p)));
      setAnnonce(`Contour gardé sur cet appareil : ${surfaceHa(g).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} ha.`);
    }
    setModeCarte("voir");
    setBrouillon(null);
    setProposition(VIDE);
  }

  /** Les parcelles s'ajoutent au terrain, qui garde son contour et son histoire. */
  async function creerParcelles(id: string, parts: { nom: string; geometrie: GeometrieParcelle }[]) {
    if (!selection || !choisie) return;
    if (mode === "compte") {
      try {
        await monCompte.decouper(selection, id, parts);
      } catch (e) {
        if (!(e instanceof ErreurTerrainApi) || e.statut !== 409) throw e;
        if (!window.confirm(`${e.message} Les remplacer par ces ${parts.length} parcelles ?`)) return;
        await monCompte.decouper(selection, id, parts, true);
      }
      const { sites: liste } = await monCompte.sites();
      setSites(liste);
      const nouvelles = liste.filter((s) => s.dessine && !suivis[s.id]);
      await Promise.allSettled(nouvelles.map((s) => chargerSuivi(s.id)));
    } else {
      sauverLocales([
        ...locales,
        ...parts.map((p): ParcelleLocale => ({ id: nouvelId(), nom: p.nom.slice(-80), geometrie: p.geometrie, source: locale?.source ?? "dessin", fiche: null, ficheLe: null })),
      ]);
    }
    setDecoupageOuvert(false);
    setAnnonce(`${parts.length} parcelles créées dans « ${choisie.nom} ».`);
  }

  async function garderControle(ha: number) {
    if (selection && mode === "compte" && suivi?.mesures) {
      await monCompte.controler(selection, ha);
      await chargerSuivi(selection);
    }
    const ecart = geometrie ? (surfaceHa(geometrie) / ha - 1) * 100 : null;
    setAnnonce(
      `Contrôle au décamètre : ${(ha * 1e4).toLocaleString("fr-FR", { maximumFractionDigits: 0 })} m².` +
        (ecart === null ? "" : ` Le contour donne ${Math.abs(ecart).toLocaleString("fr-FR", { maximumFractionDigits: 1 })} % ${ecart >= 0 ? "de plus" : "de moins"}.`) +
        (mode === "compte" && !suivi?.mesures ? " Note ce chiffre : il n'est pas encore gardé dans ton compte." : ""),
    );
    fermerMesure();
  }

  async function valider() {
    if (!brouillon) return;
    try {
      await enregistrerContour(brouillon, "dessin");
    } catch (e) {
      setAnnonce(message(e));
    }
  }

  async function pointChoisi(longitude: number, latitude: number) {
    setModeCarte("voir");
    setProposition({ chargement: true, erreur: null, valeur: null });
    try {
      setProposition({ chargement: false, erreur: null, valeur: await essai.contour(longitude, latitude) });
    } catch (e) {
      setProposition({ chargement: false, erreur: message(e), valeur: null });
    }
  }

  function nouvelleParcelle() {
    const p: ParcelleLocale = { id: nouvelId(), nom: nomLibre(locales), geometrie: null, source: null, fiche: null, ficheLe: null };
    sauverLocales([...locales, p]);
    choisir(p.id);
    setModeCarte("dessiner");
  }

  function renommer() {
    if (!locale) return;
    const nom = window.prompt("Nom de la parcelle", locale.nom)?.trim();
    if (nom && nom.length <= 80) sauverLocales(locales.map((p) => (p.id === locale.id ? { ...p, nom } : p)));
  }

  function retirer() {
    if (!locale || !window.confirm(`Retirer « ${locale.nom} » de cet appareil ?`)) return;
    const restantes = locales.filter((p) => p.id !== locale.id);
    sauverLocales(restantes);
    if (restantes[0]) choisir(restantes[0].id);
    else setSelection(null);
  }

  /* ---------- Fiche, image récente, rendement ---------- */

  async function lireFiche() {
    if (!selection || !geometrie) return;
    setFiche({ chargement: true, erreur: null, valeur: null });
    try {
      if (mode === "compte") {
        await monCompte.recalculer(selection);
        await chargerSuivi(selection);
        setSites((avant) => avant.map((s) => (s.id === selection ? { ...s, fiche_calculee_le: new Date().toISOString() } : s)));
      } else {
        const lue = await essai.fiche(geometrie);
        sauverLocales(locales.map((p) => (p.id === selection ? { ...p, fiche: lue, ficheLe: new Date().toISOString() } : p)));
      }
      setFiche(VIDE);
    } catch (e) {
      setFiche({ chargement: false, erreur: message(e), valeur: null });
    }
  }

  async function montrerImage(genre: "ndvi" | "couleur" | null) {
    if (!genre || !geometrie) {
      setSuperposition(null);
      setImage(VIDE);
      return;
    }
    setImage({ chargement: true, erreur: null, valeur: null });
    try {
      const i = await essai.image(geometrie, genre);
      setSuperposition({ pngBase64: i.png_base64, coins: i.coins });
      setImage({ chargement: false, erreur: null, valeur: { genre, date: i.date } });
    } catch (e) {
      setImage({ chargement: false, erreur: message(e), valeur: null });
    }
  }

  function calculerRendement(culture: Parameters<typeof essai.rendement>[1], moisSemis: number, irrigue: boolean) {
    if (!geometrie) return Promise.reject(new Error("Dessine d'abord la parcelle."));
    return essai.rendement(geometrie, culture, moisSemis, irrigue);
  }

  /* ---------- Rendu ---------- */

  const meteoCourante = meteo && meteo.pour === geometrie ? meteo : null;
  const surfaceChoisie = choisie?.geometrie ? surface(choisie) : null;
  const mesureActuelle = suivi?.mesures?.find((m) => m.actuelle);
  // Dans un compte, le découpage s'enregistre avec les tables des mesures : sans elles, il n'est pas proposé.
  const decoupagePossible = mode !== "compte" || Boolean(suivi?.mesures);
  const controle = suivi?.mesures?.find((m) => m.methode === "decametre");
  const marge = mode === "compte" ? (mesureActuelle?.marge_ha ?? null) : (locale?.margeHa ?? null);
  const origine = mode === "compte" ? (mesureActuelle?.methode === "releve_geometre" ? "import" : mesureActuelle ? "gps" : "dessin") : locale?.source;
  const enHa = (v: number) => v.toLocaleString("fr-FR", { maximumFractionDigits: 3 });
  const origineContour =
    (marge !== null
      ? `Mesuré sur place, à ${enHa(marge)} ha près.`
      : origine === "import"
        ? "Contour venu d'un relevé : sa précision est écrite sur le plan."
        : "Contour tracé sur la carte : la surface est approximative. Mesure sur place pour connaître la marge.") + (controle ? ` Contrôle au décamètre : ${enHa(controle.surface_ha)} ha.` : "");
  const enEdition = modeCarte === "dessiner" || modeCarte === "modifier";

  return (
    <PageEspace large>
      <EnTeteEcran
        signature="Gestion · Terrain"
        titre="Carte et fiches des parcelles"
        etat={
          mode === "compte"
            ? "Tes sites enregistrés : contour, sol, climat, vigueur, météo, alertes et capteurs."
            : "Dessine ou repère tes parcelles : Cultiso lit leur sol, leur climat et leur vigueur depuis le satellite."
        }
      />

      {mode === "essai" && (
        <Bandeau>
          {estDemo ? "Contours fictifs de la démo, près de Kpalimé. " : ""}
          Sans compte, tes contours restent sur cet appareil. Les mesures viennent de sources publiques (cartes des sols, satellites, météo) : elles
          complètent ce que tu vois sur place, sans le remplacer.
        </Bandeau>
      )}

      <div className="grid grid-cols-1 @4xl:grid-cols-[1.35fr_1fr] gap-5 items-start">
        <div className="space-y-3 @4xl:sticky @4xl:top-4">
          <div className="h-[52vh] @4xl:h-[68vh]">
            <CarteTerrain
              parcelles={parcelles}
              selection={selection}
              onSelection={choisir}
              mode={modeCarte}
              onBrouillon={setBrouillon}
              onPoint={pointChoisi}
              superposition={superposition}
              proposition={apercu.g ?? (proposition.valeur ? (proposition.valeur.geometrie as GeometrieParcelle) : null)}
              repere={apercu.position}
            />
          </div>

          {/* Actions sur le contour : toujours accessibles hors de la carte. */}
          <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Contour de la parcelle">
            {enEdition ? (
              <>
                <button type="button" className={boutonAction} disabled={!brouillon} onClick={valider}>
                  Valider le contour{brouillon ? ` (${surfaceHa(brouillon).toLocaleString("fr-FR", { maximumFractionDigits: 2 })} ha)` : ""}
                </button>
                <button type="button" className={bouton} onClick={() => { setModeCarte("voir"); setBrouillon(null); }}>
                  Annuler
                </button>
              </>
            ) : modeCarte === "pointer" ? (
              <button type="button" className={bouton} onClick={() => setModeCarte("voir")}>
                Annuler
              </button>
            ) : (
              <>
                {mode === "essai" && (
                  <button type="button" className={bouton} onClick={nouvelleParcelle}>
                    Nouvelle parcelle
                  </button>
                )}
                <button type="button" className={boutonAction} disabled={!selection || mesureOuverte} onClick={() => { setDecoupageOuvert(false); setMesureOuverte(true); }}>
                  Mesurer sur place
                </button>
                <button type="button" className={bouton} disabled={!selection} onClick={() => setModeCarte(geometrie ? "modifier" : "dessiner")}>
                  {geometrie ? "Corriger le contour" : "Dessiner le contour"}
                </button>
                {geometrie && decoupagePossible && (
                  <button type="button" className={bouton} disabled={decoupageOuvert} onClick={() => { fermerMesure(); setDecoupageOuvert(true); }}>
                    Découper en parcelles
                  </button>
                )}
                <button type="button" className={bouton} disabled={!selection || proposition.chargement} onClick={() => setModeCarte("pointer")}>
                  Repérer le champ depuis le satellite
                </button>
              </>
            )}
          </div>
          <p className="m-0 text-[12.5px] leading-5 text-muted" aria-live="polite">
            {modeCarte === "dessiner" && "Touche chaque coin du champ, puis le premier coin pour fermer. Ensuite, déplace les coins si besoin et valide."}
            {modeCarte === "modifier" && "Déplace les coins ; touche le milieu d'un côté pour ajouter un coin. Puis valide."}
            {modeCarte === "pointer" && "Touche le milieu de ton champ sur la carte : Cultiso cherche ses limites sur les images récentes."}
            {modeCarte === "voir" && "Le fond de carte date de 2016 et un point y fait 10 m : il sert à se repérer, pas à mesurer. Pour une surface sûre, utilise « Mesurer sur place »."}
          </p>

          {mesureOuverte && selection && (
            <MesureTerrain
              onApercu={montrerApercu}
              onFermer={fermerMesure}
              onControle={garderControle}
              onEnregistrer={async (g, source, mesure) => {
                await enregistrerContour(g, source, mesure);
                fermerMesure();
              }}
            />
          )}

          {decoupageOuvert && choisie?.geometrie && (
            <DecoupageTerrain key={`${choisie.id}-${choisie.geometrie.coordinates.flat(3).length}`} nom={choisie.nom} geometrie={choisie.geometrie} onCreer={creerParcelles} onFermer={() => setDecoupageOuvert(false)} />
          )}

          {(proposition.chargement || proposition.erreur || proposition.valeur) && (
            <Carte className="space-y-2" aria-live="polite">
              {proposition.chargement && <p className="m-0 text-[13.5px] text-muted animate-pulse">Recherche des limites du champ sur les images des derniers mois…</p>}
              {proposition.erreur && (
                <p role="alert" className="m-0 text-[13.5px] text-t-action">
                  {proposition.erreur}
                </p>
              )}
              {proposition.valeur && (
                <>
                  <p className="m-0 text-[14px] text-foreground">
                    Contour proposé (pointillés jaunes) : <strong>{proposition.valeur.surface_ha.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} ha</strong>, d&apos;après
                    l&apos;image du {new Date(proposition.valeur.date_image).toLocaleDateString("fr-FR")}. Fiabilité{" "}
                    {proposition.valeur.confiance >= 0.7 ? "bonne" : proposition.valeur.confiance >= 0.45 ? "moyenne : vérifie les bords" : "faible : corrige-le"}.
                  </p>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      className={boutonAction}
                      onClick={() => enregistrerContour(proposition.valeur!.geometrie as GeometrieParcelle, "contour_propose").catch((e) => setAnnonce(message(e)))}
                    >
                      Garder ce contour
                    </button>
                    <button type="button" className={bouton} onClick={() => setProposition(VIDE)}>
                      Écarter
                    </button>
                  </div>
                </>
              )}
            </Carte>
          )}
          {annonce && (
            <p role="status" className="m-0 text-[13px] text-t-brand">
              {annonce}
            </p>
          )}
        </div>

        <div className="space-y-4 min-w-0">
          <Carte className="space-y-3">
            <TitreSection titre={mode === "compte" ? "Mes sites" : "Mes parcelles"} />
            {mode === "chargement" ? (
              <div className="h-20 rounded bg-sunken animate-pulse" aria-label="Chargement des parcelles" />
            ) : parcelles.length === 0 ? (
              <p className="m-0 text-[13.5px] text-muted">Aucune parcelle pour l&apos;instant : ajoute-en une et dessine son contour.</p>
            ) : (
              <ul className="m-0 p-0 list-none flex flex-wrap gap-2">
                {parcelles.map((p) => {
                  const s = sites.find((x) => x.id === p.id);
                  const ha = p.geometrie ? surface(p) : null;
                  return (
                    <li key={p.id}>
                      <button
                        type="button"
                        aria-pressed={p.id === selection}
                        onClick={() => choisir(p.id)}
                        className={`cul-focus min-h-(--cible-tactile) px-3 rounded-[var(--ork-use-radius-control)] border text-[13.5px] cursor-pointer transition ${
                          p.id === selection ? "border-primary bg-selected text-foreground font-semibold" : "border-border bg-surface text-foreground hover:bg-sunken"
                        }`}
                      >
                        {p.nom}
                        <span className="text-muted font-normal"> · {ha !== null ? `${ha.toLocaleString("fr-FR")} ha` : "à dessiner"}</span>
                        {s && s.alertes_ouvertes > 0 && <span className="ml-1.5 text-[11px] font-bold text-on-danger bg-danger rounded-full px-1.5">{s.alertes_ouvertes}</span>}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            {mode === "essai" && locale && (
              <div className="flex gap-2 flex-wrap">
                <button type="button" className={bouton} onClick={renommer}>
                  Renommer
                </button>
                <button type="button" className={bouton} onClick={retirer}>
                  Retirer
                </button>
              </div>
            )}
          </Carte>

          {selection && !geometrie && mode !== "chargement" && (
            <Carte>
              <p className="m-0 text-[14px] text-foreground">
                {site?.latitude !== null && site?.latitude !== undefined
                  ? "Ce site a une position mais pas de contour : dessine-le pour mesurer sa surface et lire son sol."
                  : "Dessine le contour de la parcelle, ou repère-la depuis le satellite, pour lire son sol, son climat et sa vigueur."}
              </p>
            </Carte>
          )}

          {geometrie && (
            <>
              <Carte className="space-y-3">
                <TitreSection titre={`${choisie?.nom ?? "Parcelle"}${surfaceChoisie !== null ? ` · ${surfaceChoisie.toLocaleString("fr-FR")} ha` : ""}`} />
                <p className="m-0 text-[13px] text-muted">{origineContour}</p>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Image récente de la parcelle">
                  <button type="button" className={bouton} aria-pressed={image.valeur?.genre === "ndvi"} disabled={image.chargement} onClick={() => montrerImage("ndvi")}>
                    Vigueur récente
                  </button>
                  <button type="button" className={bouton} aria-pressed={image.valeur?.genre === "couleur"} disabled={image.chargement} onClick={() => montrerImage("couleur")}>
                    Photo satellite récente
                  </button>
                  {superposition && (
                    <button type="button" className={bouton} onClick={() => montrerImage(null)}>
                      Masquer l&apos;image
                    </button>
                  )}
                </div>
                <p className="m-0 text-[12.5px] text-muted" aria-live="polite">
                  {image.chargement && "Recherche de la dernière image sans nuages sur la parcelle…"}
                  {image.erreur}
                  {image.valeur &&
                    `Image Sentinel-2 du ${new Date(image.valeur.date).toLocaleDateString("fr-FR")} (10 m).${image.valeur.genre === "ndvi" ? " Vert foncé : culture vigoureuse ; brun : sol nu ou culture faible." : ""}`}
                </p>
                <button type="button" className={boutonAction} disabled={fiche.chargement} onClick={lireFiche}>
                  {fiche.chargement ? "Lecture en cours…" : ficheAffichee ? "Recalculer la fiche" : "Lire le sol, le climat et la vigueur"}
                </button>
                {fiche.chargement && (
                  <p className="m-0 text-[12.5px] text-muted animate-pulse" aria-live="polite">
                    Carte des sols, 20 ans de climat et un an d&apos;images satellite : compte une à trois minutes la première fois.
                  </p>
                )}
                {fiche.erreur && (
                  <p role="alert" className="m-0 text-[13px] text-t-action">
                    {fiche.erreur}
                  </p>
                )}
              </Carte>

              {ficheAffichee && <FicheParcelle fiche={ficheAffichee.fiche} calculeeLe={ficheAffichee.le} />}

              {meteoCourante?.valeur ? (
                <MeteoSemaine previsions={meteoCourante.valeur.previsions} lecture={meteoCourante.valeur.lecture} />
              ) : (
                <Carte>
                  <p className="m-0 text-[13px] text-muted" aria-live="polite">
                    {meteoCourante ? meteoCourante.erreur : "Prévisions météo en cours…"}
                  </p>
                </Carte>
              )}

              <SimulateurRendement key={selection} calculer={calculerRendement} />

              {mode === "compte" && suivi && (
                <>
                  <AlertesSite suivi={suivi} rafraichir={async () => void (await chargerSuivi(suivi.site.id))} />
                  <ReglesSite suivi={suivi} rafraichir={async () => void (await chargerSuivi(suivi.site.id))} />
                  <AppareilsSite suivi={suivi} rafraichir={async () => void (await chargerSuivi(suivi.site.id))} />
                  <DroneSite suivi={suivi} montrer={setSuperposition} />
                </>
              )}
            </>
          )}
        </div>
      </div>
    </PageEspace>
  );
}
