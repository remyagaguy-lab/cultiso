"use client";

/**
 * Suivi d'un site enregistré : alertes à traiter, règles « Quand… alors », capteurs (jeton montré une seule fois), orthophoto de drone.
 */
import React, { useState } from "react";
import { MODELES_REGLES } from "@/domaines/regles/moteur";
import type { AnalyseDrone } from "@/domaines/terrain/types";
import { Carte, TitreSection } from "@/components/espaces/Structure";
import { monCompte, type SuiviSite } from "@/lib/terrain/client-api";
import type { Superposition } from "./CarteTerrain";

const GRAVITE: Record<string, { mot: string; classe: string }> = {
  urgent: { mot: "Urgent", classe: "bg-danger text-on-danger" },
  attention: { mot: "À surveiller", classe: "bg-warning-container text-on-warning-container" },
  info: { mot: "Pour info", classe: "bg-sunken text-muted" },
};

const bouton =
  "cul-focus min-h-(--cible-tactile) px-3 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[13px] font-semibold text-foreground cursor-pointer hover:bg-sunken active:scale-[0.98] transition disabled:opacity-60";
const boutonAction =
  "cul-focus min-h-(--cible-tactile) px-4 rounded-[var(--ork-use-radius-control)] bg-primary text-on-primary text-[14px] font-semibold border-0 cursor-pointer active:scale-[0.98] transition-transform disabled:opacity-60";
const champ = "cul-focus w-full min-h-(--cible-tactile) px-3 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[14px] text-foreground";

function useAction() {
  const [occupe, setOccupe] = useState<string | null>(null);
  const [message, setMessage] = useState<{ ok: boolean; texte: string } | null>(null);
  async function lancer(cle: string, action: () => Promise<string | void>) {
    setOccupe(cle);
    setMessage(null);
    try {
      const texte = await action();
      if (texte) setMessage({ ok: true, texte });
    } catch (e) {
      setMessage({ ok: false, texte: e instanceof Error ? e.message : "Action impossible." });
    } finally {
      setOccupe(null);
    }
  }
  return { occupe, message, lancer };
}

function Message({ message }: { message: { ok: boolean; texte: string } | null }) {
  if (!message) return null;
  return (
    <p role={message.ok ? "status" : "alert"} className={`m-0 text-[13px] ${message.ok ? "text-t-brand" : "text-t-action"}`}>
      {message.texte}
    </p>
  );
}

export function AlertesSite({ suivi, rafraichir }: { suivi: SuiviSite; rafraichir: () => Promise<void> }) {
  const { occupe, message, lancer } = useAction();
  return (
    <Carte className="space-y-3">
      <TitreSection titre={`Alertes ouvertes (${suivi.alertes.length})`} />
      {suivi.alertes.length === 0 ? (
        <p className="m-0 text-[13.5px] text-muted">Rien à signaler sur ce site.</p>
      ) : (
        <ul className="m-0 p-0 list-none space-y-3">
          {suivi.alertes.map((a) => (
            <li key={a.id} className="rounded-[var(--ork-use-radius-control)] border border-border p-3 space-y-1.5">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${GRAVITE[a.gravite]?.classe ?? ""}`}>{GRAVITE[a.gravite]?.mot ?? a.gravite}</span>
                <span className="text-[14px] font-semibold text-foreground">{a.titre}</span>
                <span className="text-[12px] text-muted ml-auto">{new Date(a.declenchee_le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</span>
              </div>
              <p className="m-0 text-[13.5px] leading-5 text-foreground">{a.message}</p>
              {a.conseil && <p className="m-0 text-[13px] leading-5 text-muted">Conseil : {a.conseil}</p>}
              <div className="flex gap-2 flex-wrap pt-1">
                <button type="button" className={bouton} disabled={occupe !== null} onClick={() => lancer(a.id, async () => { await monCompte.traiterAlerte(a.id, "traitee"); await rafraichir(); return "Alerte marquée comme traitée."; })}>
                  C&apos;est fait
                </button>
                <button type="button" className={bouton} disabled={occupe !== null} onClick={() => lancer(a.id, async () => { await monCompte.traiterAlerte(a.id, "ignoree"); await rafraichir(); })}>
                  Ignorer
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <Message message={message} />
    </Carte>
  );
}

export function ReglesSite({ suivi, rafraichir }: { suivi: SuiviSite; rafraichir: () => Promise<void> }) {
  const { occupe, message, lancer } = useAction();
  const [modele, setModele] = useState(MODELES_REGLES[0].code);
  const choisi = MODELES_REGLES.find((m) => m.code === modele) ?? MODELES_REGLES[0];
  const [seuil, setSeuil] = useState<number>(choisi.seuil);
  return (
    <Carte className="space-y-3">
      <TitreSection titre="Règles de surveillance" />
      {suivi.regles.length > 0 ? (
        <ul className="m-0 p-0 list-none divide-y divide-border/60">
          {suivi.regles.map((r) => (
            <li key={r.id} className="py-2 flex items-center justify-between gap-3 text-[13.5px]">
              <span className="text-foreground font-medium">{r.nom}</span>
              <span className="text-muted font-mono-numbers shrink-0">
                {r.operateur} {r.seuil.toLocaleString("fr-FR")}
                {r.active ? "" : " (en pause)"}
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-[13.5px] text-muted">Aucune règle : pose-en une pour être prévenu quand une mesure dépasse un seuil.</p>
      )}
      <form
        className="grid grid-cols-1 @md:grid-cols-[1fr_8rem] gap-3 items-end"
        onSubmit={(e) => {
          e.preventDefault();
          void lancer("regle", async () => {
            await monCompte.poserRegle(suivi.site.entreprise_id, suivi.site.id, choisi.code, seuil);
            await rafraichir();
            return `Règle « ${choisi.nom} » posée.`;
          });
        }}
      >
        <label className="block text-[12.5px] font-semibold text-foreground">
          Modèle de règle
          <select
            className={`${champ} mt-1`}
            value={modele}
            onChange={(e) => {
              setModele(e.target.value);
              setSeuil(MODELES_REGLES.find((m) => m.code === e.target.value)?.seuil ?? 0);
            }}
          >
            {MODELES_REGLES.map((m) => (
              <option key={m.code} value={m.code}>
                {m.nom} ({m.pour})
              </option>
            ))}
          </select>
        </label>
        <label className="block text-[12.5px] font-semibold text-foreground">
          Seuil ({choisi.operateur})
          <input type="number" step="any" className={`${champ} mt-1`} value={seuil} onChange={(e) => setSeuil(Number(e.target.value))} required />
        </label>
        <p className="m-0 @md:col-span-2 text-[12.5px] text-muted">{choisi.message.replace("{valeur}", "…").replace("{seuil}", String(seuil))}</p>
        <button type="submit" className={`${boutonAction} @md:col-span-2`} disabled={occupe !== null}>
          {occupe === "regle" ? "Enregistrement…" : "Poser la règle"}
        </button>
      </form>
      <Message message={message} />
    </Carte>
  );
}

const TYPES_APPAREIL: Record<string, string> = {
  capteur_sol: "Capteur de sol",
  station_meteo: "Station météo",
  capteur_air: "Capteur d'air (bâtiment)",
  capteur_eau: "Capteur d'eau (bassin)",
  passerelle: "Passerelle LoRaWAN",
  autre: "Autre",
};

const GRANDEURS_PAR_TYPE: Record<string, string[]> = {
  capteur_sol: ["humidite_sol_pct", "temperature_sol_c"],
  station_meteo: ["pluie_mm", "temperature_c", "humidite_relative_pct", "vent_ms"],
  capteur_air: ["temperature_c", "humidite_relative_pct", "ammoniac_air_ppm"],
  capteur_eau: ["temperature_eau_c", "oxygene_dissous_mgl", "ph_eau_bassin"],
  passerelle: [],
  autre: [],
};

export function AppareilsSite({ suivi, rafraichir }: { suivi: SuiviSite; rafraichir: () => Promise<void> }) {
  const { occupe, message, lancer } = useAction();
  const [nom, setNom] = useState("");
  const [type, setType] = useState("capteur_sol");
  const [protocole, setProtocole] = useState("http");
  const [identifiant, setIdentifiant] = useState("");
  const [jeton, setJeton] = useState<string | null>(null);
  const [copie, setCopie] = useState(false);
  const adresse = typeof window === "undefined" ? "/api/terrain/capteurs" : `${window.location.origin}/api/terrain/capteurs`;

  return (
    <Carte className="space-y-3">
      <TitreSection titre="Capteurs et appareils" />
      {suivi.appareils.length > 0 ? (
        <ul className="m-0 p-0 list-none divide-y divide-border/60">
          {suivi.appareils.map((a) => (
            <li key={a.id} className="py-2 flex items-start justify-between gap-3">
              <span className="min-w-0">
                <span className="block text-[14px] font-semibold text-foreground">{a.nom}</span>
                <span className="block text-[12.5px] text-muted">
                  {TYPES_APPAREIL[a.type] ?? a.type} · {a.derniere_mesure_le ? `dernière mesure ${new Date(a.derniere_mesure_le).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}` : "aucune mesure reçue"}
                  {a.batterie_pct !== null ? ` · batterie ${a.batterie_pct} %` : ""}
                </span>
              </span>
              <span className="shrink-0 text-[11px] font-semibold px-2 py-0.5 rounded-full bg-sunken border border-border text-t-brand">{a.etat === "actif" ? "Actif" : a.etat}</span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="m-0 text-[13.5px] text-muted">Aucun capteur sur ce site.</p>
      )}

      {jeton ? (
        <div className="rounded-[var(--ork-use-radius-control)] border border-danger p-3 space-y-2" role="status">
          <p className="m-0 text-[13.5px] font-semibold text-foreground">Jeton de l&apos;appareil : copie-le maintenant, il ne sera plus jamais affiché.</p>
          <code className="block break-all text-[12px] bg-sunken p-2 rounded">{jeton}</code>
          <div className="flex gap-2 flex-wrap">
            <button
              type="button"
              className={bouton}
              onClick={async () => {
                await navigator.clipboard.writeText(jeton);
                setCopie(true);
              }}
            >
              {copie ? "Copié" : "Copier le jeton"}
            </button>
            <button type="button" className={bouton} onClick={() => { setJeton(null); setCopie(false); }}>
              C&apos;est noté
            </button>
          </div>
          <p className="m-0 text-[12.5px] leading-5 text-muted">
            {protocole === "lorawan"
              ? `Dans ChirpStack, ajoute une intégration HTTP vers ${adresse}/chirpstack avec l'en-tête Authorization: Bearer suivi du jeton, et un décodeur qui rend des noms de mesures Cultiso (humidite_sol_pct…).`
              : `L'appareil envoie ses mesures en POST vers ${adresse}, en-tête Authorization: Bearer suivi du jeton, corps {"mesures":[{"grandeur":"humidite_sol_pct","valeur":23.5}]}.`}
          </p>
        </div>
      ) : (
        <form
          className="grid grid-cols-1 @md:grid-cols-2 gap-3 items-end"
          onSubmit={(e) => {
            e.preventDefault();
            void lancer("appareil", async () => {
              const r = await monCompte.poserAppareil({
                entreprise_id: suivi.site.entreprise_id,
                site_id: suivi.site.id,
                nom: nom.trim(),
                type,
                protocole,
                grandeurs: GRANDEURS_PAR_TYPE[type] ?? [],
                ...(identifiant.trim() ? { identifiant_externe: identifiant.trim() } : {}),
              });
              setJeton(r.jeton);
              setNom("");
              setIdentifiant("");
              await rafraichir();
            });
          }}
        >
          <label className="block text-[12.5px] font-semibold text-foreground">
            Nom
            <input className={`${champ} mt-1`} value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Sonde planche 3" minLength={2} maxLength={120} required />
          </label>
          <label className="block text-[12.5px] font-semibold text-foreground">
            Type
            <select className={`${champ} mt-1`} value={type} onChange={(e) => setType(e.target.value)}>
              {Object.entries(TYPES_APPAREIL).map(([v, l]) => (
                <option key={v} value={v}>
                  {l}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-[12.5px] font-semibold text-foreground">
            Liaison
            <select className={`${champ} mt-1`} value={protocole} onChange={(e) => setProtocole(e.target.value)}>
              <option value="http">Internet (Wi-Fi, 4G)</option>
              <option value="lorawan">LoRaWAN (ChirpStack)</option>
              <option value="manuel">Relevé à la main</option>
            </select>
          </label>
          <label className="block text-[12.5px] font-semibold text-foreground">
            Identifiant de l&apos;appareil (facultatif)
            <input className={`${champ} mt-1`} value={identifiant} onChange={(e) => setIdentifiant(e.target.value)} placeholder="DevEUI ou numéro de série" maxLength={80} />
          </label>
          <button type="submit" className={`${boutonAction} @md:col-span-2`} disabled={occupe !== null}>
            {occupe === "appareil" ? "Enregistrement…" : "Ajouter l'appareil"}
          </button>
        </form>
      )}
      <Message message={message} />
    </Carte>
  );
}

export function DroneSite({ suivi, montrer }: { suivi: SuiviSite; montrer: (s: Superposition | null) => void }) {
  const { occupe, message, lancer } = useAction();
  const [fichier, setFichier] = useState<File | null>(null);
  const [bandePir, setBandePir] = useState("");
  const [analyse, setAnalyse] = useState<AnalyseDrone | null>(null);
  return (
    <Carte className="space-y-3">
      <TitreSection titre="Image de drone" />
      <p className="m-0 text-[13px] leading-5 text-muted">
        Dépose l&apos;orthophoto GeoTIFF de ton vol (200 Mo au plus). Cultiso repère les zones faibles et la range dans ton espace privé.
      </p>
      <form
        className="grid grid-cols-1 @md:grid-cols-[1fr_9rem] gap-3 items-end"
        onSubmit={(e) => {
          e.preventDefault();
          if (!fichier) return;
          void lancer("drone", async () => {
            const r = await monCompte.importerDrone(suivi.site.id, fichier, bandePir ? Number(bandePir) : undefined);
            setAnalyse(r.analyse);
            montrer({ pngBase64: r.analyse.apercu_png_base64, coins: r.analyse.coins });
            return "Orthophoto analysée et rangée.";
          });
        }}
      >
        <label className="block text-[12.5px] font-semibold text-foreground">
          Orthophoto (GeoTIFF)
          <input type="file" accept=".tif,.tiff,image/tiff" className={`${champ} mt-1 py-2`} onChange={(e) => setFichier(e.target.files?.[0] ?? null)} required />
        </label>
        <label className="block text-[12.5px] font-semibold text-foreground">
          Bande infrarouge
          <input type="number" min={1} max={20} className={`${champ} mt-1`} value={bandePir} onChange={(e) => setBandePir(e.target.value)} placeholder="si multispectral" />
        </label>
        <button type="submit" className={`${boutonAction} @md:col-span-2`} disabled={occupe !== null || !fichier}>
          {occupe === "drone" ? "Analyse en cours…" : "Analyser l'image"}
        </button>
      </form>
      {analyse && (
        <p className="m-0 text-[13.5px] leading-5 text-foreground">
          {analyse.indice === "ndvi" ? "Indice de vigueur (infrarouge)" : "Indice de verdure (couleurs visibles)"} moyen {analyse.statistiques.moyenne.toFixed(2)} ;{" "}
          <strong>{Math.round(analyse.zones_faibles_pct)} %</strong> de la parcelle en zone faible. Résolution {analyse.resolution_m.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} m.
        </p>
      )}
      <Message message={message} />
    </Carte>
  );
}
