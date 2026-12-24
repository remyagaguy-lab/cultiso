"use client";

/**
 * Mesurer sa parcelle sur place : coin par coin, en marchant le tour, avec le relevé d'un géomètre, ou au décamètre.
 * Chaque voie dit la marge d'erreur AVANT l'enregistrement.
 */
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Bandeau, Carte, TitreSection } from "@/components/espaces/Structure";
import {
  avisMesure, bilan, bilanMarche, combiner, cotesM, enPolygone, LECTURES_MIN, lireReleve, PRECISION_MAX_M, PRECISION_RECEPTEUR_M, seCroise, simplifierMarche, surfaceDecametre,
  type Lecture, type PointMesure,
} from "@/domaines/terrain/mesure";
import { compenser } from "@/domaines/terrain/compensation";
import type { GeometrieParcelle } from "@/domaines/terrain/types";
import type { MesureEnvoyee } from "@/lib/terrain/client-api";

type Voie = "coins" | "marche" | "releve" | "decametre";
const VOIES: { cle: Voie; titre: string; texte: string }[] = [
  { cle: "coins", titre: "Coin par coin", texte: "Le plus précis au téléphone. Reste immobile à chaque coin, puis vérifie les côtés au ruban." },
  { cle: "marche", titre: "En marchant le tour", texte: "Pour un grand terrain ou des bords courbes." },
  { cle: "releve", titre: "Relevé de géomètre", texte: "Les coordonnées des bornes ou un fichier. Au centimètre si le relevé l'est." },
  { cle: "decametre", titre: "Au décamètre", texte: "Pour contrôler un petit terrain à quatre côtés." },
];
const bouton =
  "cul-focus min-h-(--cible-tactile) px-3.5 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[13.5px] font-semibold text-foreground cursor-pointer hover:bg-sunken disabled:opacity-50 disabled:cursor-not-allowed";
const principal =
  "cul-focus min-h-(--cible-tactile) px-4 rounded-[var(--ork-use-radius-control)] bg-primary text-on-primary text-[14px] font-semibold border-0 cursor-pointer disabled:opacity-60";
const champ = "cul-focus min-h-(--cible-tactile) w-full px-3 rounded-[var(--ork-use-radius-control)] border border-border bg-surface text-[14px] text-foreground";
/** Au-delà, saisir les côtés un par un n'a plus de sens. */
const COINS_RUBAN_MAX = 12;
const n = (v: number, d = 2) => v.toLocaleString("fr-FR", { maximumFractionDigits: d });
const surfaceLisible = (ha: number) => (ha < 0.5 ? `${n(ha * 1e4, 0)} m²` : `${n(ha)} ha`);

interface Props {
  onApercu: (g: GeometrieParcelle | null, position: { lng: number; lat: number } | null) => void;
  onEnregistrer: (g: GeometrieParcelle, source: "gps" | "import", mesure: MesureEnvoyee) => Promise<void>;
  onControle: (surfaceHa: number) => Promise<void>;
  onFermer: () => void;
}

export function MesureTerrain({ onApercu, onEnregistrer, onControle, onFermer }: Props) {
  const [voie, setVoie] = useState<Voie>("coins");
  const [position, setPosition] = useState<Lecture | null>(null);
  const [panne, setPanne] = useState<string | null>(null);
  const [lectures, setLectures] = useState<Lecture[] | null>(null);
  const [coins, setCoins] = useState<PointMesure[]>([]);
  const [trace, setTrace] = useState<Lecture[]>([]);
  const [marche, setMarche] = useState(false);
  const [releve, setReleve] = useState("");
  const [fuseau, setFuseau] = useState(31);
  const [cotes, setCotes] = useState(["", "", "", "", ""]);
  const [ruban, setRuban] = useState<Record<number, string>>({});
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [id] = useState(() => crypto.randomUUID());
  const etat = useRef({ lit: false, marche: false });
  useEffect(() => {
    etat.current = { lit: lectures !== null, marche };
  }, [lectures, marche]);

  const gps = voie === "coins" || voie === "marche";
  useEffect(() => {
    if (!gps) return;
    if (!("geolocation" in navigator)) return;
    const suivi = navigator.geolocation.watchPosition(
      ({ coords }) => {
        const l = { lng: coords.longitude, lat: coords.latitude, precision: coords.accuracy };
        setPanne(null);
        setPosition(l);
        if (etat.current.lit) setLectures((avant) => (avant ? [...avant, l] : avant));
        if (etat.current.marche && l.precision <= PRECISION_MAX_M) setTrace((avant) => [...avant, l]);
      },
      (e) => setPanne(e.code === 1 ? "Autorise la position dans ton navigateur pour mesurer sur place." : "Position introuvable : va à ciel ouvert, loin des murs et des arbres."),
      { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 },
    );
    return () => navigator.geolocation.clearWatch(suivi);
  }, [gps]);

  // Les côtés mesurés au ruban redressent les coins lus au GPS, et resserrent la marge.
  const accord = useMemo(() => {
    const longueurs = coins.map((_, i) => Number((ruban[i] ?? "").replace(",", ".")) || null);
    return voie === "coins" && coins.length >= 3 && coins.length <= COINS_RUBAN_MAX && longueurs.some(Boolean) ? compenser(coins, longueurs) : null;
  }, [voie, coins, ruban]);

  const { points, erreurReleve } = useMemo((): { points: Lecture[]; erreurReleve: string | null } => {
    if (voie === "coins") return { points: accord?.points ?? coins, erreurReleve: null };
    if (voie === "marche") return { points: marche ? trace : simplifierMarche(trace), erreurReleve: null };
    if (voie === "releve" && releve.trim()) {
      try {
        // Précision du relevé inconnue : elle est écrite sur le procès-verbal, on ne l'invente pas.
        return { points: lireReleve(releve, fuseau).map((p) => ({ ...p, precision: 0 })), erreurReleve: null };
      } catch (e) {
        return { points: [], erreurReleve: e instanceof SyntaxError ? "Ce fichier est illisible." : (e as Error).message };
      }
    }
    return { points: [], erreurReleve: null };
  }, [voie, coins, accord, trace, marche, releve, fuseau]);

  const apercu = useRef(onApercu);
  useEffect(() => {
    apercu.current = onApercu;
  });
  const dernier = position ?? null;
  useEffect(() => {
    const premier = voie === "releve" ? (points[0] ?? null) : dernier;
    apercu.current(enPolygone(points), premier);
  }, [points, dernier, voie]);

  const coinEnCours = lectures ? combiner(lectures) : null;
  const sansRuban = marche ? null : voie === "marche" ? bilanMarche(trace) : bilan(points);
  const resultat = sansRuban && accord
    ? { ...sansRuban, surfaceHa: accord.surfaceM2 / 1e4, margeHa: accord.margeM2 / 1e4, margePct: (accord.margeM2 / accord.surfaceM2) * 100,
        perimetreM: accord.perimetreM, margePerimetreM: accord.margePerimetreM, avis: avisMesure((accord.margeM2 / accord.surfaceM2) * 100) }
    : sansRuban;
  const croise = !marche && seCroise(points);
  const m2Decametre = cotes.every((c) => Number(c.replace(",", ".")) > 0)
    ? surfaceDecametre(...(cotes.map((c) => Number(c.replace(",", "."))) as [number, number, number, number, number]))
    : null;

  async function enregistrer() {
    setEnvoi(true);
    setErreur(null);
    try {
      if (voie === "decametre") {
        if (m2Decametre) await onControle(m2Decametre / 1e4);
      } else {
        const g = enPolygone(points);
        if (!g || !resultat) return;
        const releveLu = voie === "releve";
        await onEnregistrer(g, releveLu ? "import" : "gps", {
          id,
          methode: releveLu ? "releve_geometre" : resultat.precisionM <= PRECISION_RECEPTEUR_M ? "recepteur_precis" : voie === "marche" ? "gps_marche" : "gps_coins",
          precision_m: releveLu ? null : resultat.precisionM,
          marge_ha: releveLu ? null : resultat.margeHa,
          points: points.slice(0, 2000).map(({ lng, lat, precision }) => ({ lng, lat, precision })),
        });
      }
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "L'enregistrement n'a pas abouti.");
    } finally {
      setEnvoi(false);
    }
  }

  return (
    <Carte className="grid gap-4">
      <TitreSection titre="Mesurer sur place" />
      <div role="radiogroup" aria-label="Façon de mesurer" className="grid gap-1.5 @md:grid-cols-2">
        {VOIES.map((v) => (
          <button key={v.cle} type="button" role="radio" aria-checked={voie === v.cle} disabled={marche || lectures !== null} onClick={() => setVoie(v.cle)}
            className={`cul-focus min-h-(--cible-tactile) px-3 py-2 text-left rounded-[var(--ork-use-radius-control)] border-0 cursor-pointer ${voie === v.cle ? "bg-selected" : "bg-transparent hover:bg-sunken"}`}>
            <span className="block text-[14px] font-semibold text-foreground">{v.titre}</span>
            <span className="block text-[12.5px] leading-4 text-muted">{v.texte}</span>
          </button>
        ))}
      </div>

      {gps && (
        <p className="m-0 text-[13px] text-foreground" aria-live="polite">
          {panne ?? (position
            ? <>Précision actuelle : <strong>{position.precision < 1 ? `${n(position.precision * 100, 0)} cm` : `${n(position.precision, 1)} m`}</strong>.{" "}
                {position.precision <= PRECISION_RECEPTEUR_M ? "Récepteur de précision détecté." : position.precision <= 5 ? "Tu peux mesurer." : position.precision <= PRECISION_MAX_M ? "Attends encore un peu, elle s'améliore à ciel ouvert." : "Trop faible pour mesurer : va à ciel ouvert et patiente."}</>
            : "Recherche de ta position…")}
        </p>
      )}

      {voie === "coins" && (
        <div className="grid gap-3">
          {lectures === null ? (
            <button type="button" className={`${principal} justify-self-start`} disabled={!position || position.precision > PRECISION_MAX_M} onClick={() => setLectures([])}>
              Mesurer le coin {coins.length + 1}
            </button>
          ) : (
            <div className="grid gap-2">
              <p className="m-0 text-[14px] text-foreground" aria-live="polite">
                Reste immobile, le téléphone levé. Lectures gardées : <strong>{coinEnCours?.lectures ?? 0}</strong> sur {LECTURES_MIN}
                {coinEnCours ? `, à ${n(coinEnCours.precision, 1)} m près` : ""}.
              </p>
              <div className="flex flex-wrap gap-2">
                <button type="button" className={principal} disabled={!coinEnCours || coinEnCours.lectures < LECTURES_MIN}
                  onClick={() => { if (coinEnCours) setCoins((c) => [...c, coinEnCours]); setRuban({}); setLectures(null); }}>
                  Garder ce coin
                </button>
                <button type="button" className={bouton} onClick={() => setLectures(null)}>Recommencer</button>
              </div>
            </div>
          )}
          {coins.length > 0 && (
            <ul className="m-0 p-0 list-none grid gap-1">
              {coins.map((c, i) => (
                <li key={i} className="flex items-center justify-between gap-2 text-[13px] text-foreground">
                  <span>Coin {i + 1} : à {n(c.precision, 1)} m près, {c.lectures} lectures</span>
                  <button type="button" className="cul-focus min-h-(--cible-min) px-2 border-0 bg-transparent text-[13px] text-muted underline cursor-pointer" aria-label={`Retirer le coin ${i + 1}`} onClick={() => { setCoins(coins.filter((_, k) => k !== i)); setRuban({}); }}>Retirer</button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {voie === "marche" && (
        <div className="grid gap-2">
          <p className="m-0 text-[13px] leading-5 text-muted">Pars d&apos;un coin, suis le bord à pas lents, arrête-toi trois secondes à chaque coin, et reviens au départ. Garde l&apos;écran allumé.</p>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className={principal} disabled={!marche && (!position || position.precision > PRECISION_MAX_M)} onClick={() => { if (!marche) setTrace([]); setMarche(!marche); }}>
              {marche ? "Je suis revenu au départ" : trace.length ? "Refaire le tour" : "Commencer le tour"}
            </button>
            {trace.length > 0 && <span className="text-[13px] text-muted">{trace.length} points gardés</span>}
          </div>
        </div>
      )}

      {voie === "releve" && (
        <div className="grid gap-2">
          <label className="grid gap-1 text-[13px] text-foreground">
            Fichier (GeoJSON, KML, GPX, CSV)
            <input type="file" accept=".geojson,.json,.kml,.gpx,.csv,.txt" className="text-[13px]" onChange={async (e) => { const f = e.target.files?.[0]; if (f) setReleve(f.size > 2_000_000 ? "" : await f.text()); }} />
          </label>
          <label className="grid gap-1 text-[13px] text-foreground">
            Ou les bornes, une par ligne : X et Y du plan, ou latitude et longitude
            <textarea rows={5} className={`${champ} py-2 font-mono`} placeholder={"B1 ; 300000,00 ; 685000,00\nB2 ; 300100,00 ; 685000,00"} value={releve.length > 20000 ? "Fichier chargé." : releve} onChange={(e) => setReleve(e.target.value)} />
          </label>
          <label className="grid gap-1 text-[13px] text-foreground max-w-xs">
            Fuseau UTM écrit sur le plan
            <select className={champ} value={fuseau} onChange={(e) => setFuseau(Number(e.target.value))}>
              <option value={31}>31 Nord (Togo, Bénin)</option>
              <option value={30}>30 Nord (Ghana, Burkina Faso, Côte d&apos;Ivoire)</option>
            </select>
          </label>
          <Bandeau>Vérifie que le plan est en WGS 84. Un ancien plan dans un autre système serait décalé, parfois de plus de 100 m : regarde si le contour tombe bien sur ton terrain.</Bandeau>
          {erreurReleve && <p role="alert" className="m-0 text-[13px] text-t-action">{erreurReleve}</p>}
        </div>
      )}

      {voie === "decametre" && (
        <div className="grid gap-2">
          <p className="m-0 text-[13px] leading-5 text-muted">Nomme les coins A, B, C, D en faisant le tour. Mesure les quatre côtés, puis la diagonale de A à C, ruban tendu.</p>
          <div className="grid grid-cols-2 @md:grid-cols-5 gap-2">
            {["A à B", "B à C", "C à D", "D à A", "Diagonale A à C"].map((t, i) => (
              <label key={t} className="grid gap-1 text-[12.5px] text-foreground">{t} (m)
                <input inputMode="decimal" className={champ} value={cotes[i]} onChange={(e) => setCotes(cotes.map((c, k) => (k === i ? e.target.value : c)))} />
              </label>
            ))}
          </div>
          {cotes.every(Boolean) && (m2Decametre
            ? <p className="m-0 text-[15px] text-foreground">Surface : <strong>{n(m2Decametre, 0)} m²</strong></p>
            : <p role="alert" className="m-0 text-[13px] text-t-action">Ces longueurs ne forment pas un terrain : remesure la diagonale.</p>)}
        </div>
      )}

      {resultat && (
        <div className="grid gap-1" aria-live="polite">
          <p className="m-0 text-[16px] text-foreground">
            Surface : <strong>{surfaceLisible(resultat.surfaceHa)}</strong>
            {voie !== "releve" && <>, à <strong>{surfaceLisible(resultat.margeHa)}</strong> près ({n(resultat.margePct, 1)} %)</>}
          </p>
          {!croise && (
            <p className="m-0 text-[14px] text-foreground">
              Tour : {voie === "marche" && "environ "}<strong>{n(resultat.perimetreM, 0)} m</strong>
              {voie === "coins" && resultat.margePerimetreM !== null && <>, à {n(resultat.margePerimetreM, 0)} m près</>}
              {voie === "marche" && ". Pour une clôture, mesure coin par coin."}
            </p>
          )}
          {!croise && voie === "coins" && points.length <= COINS_RUBAN_MAX && (
            <fieldset className="m-0 p-0 border-0 grid gap-2">
              <legend className="p-0 pb-1 text-[13px] text-muted">Tu as un ruban ? Mesure un ou plusieurs côtés : la marge se resserre, et une erreur se voit.</legend>
              <div className="grid grid-cols-2 @md:grid-cols-3 gap-2">
                {cotesM(points).map((c, i) => {
                  const faux = accord?.suspects.includes(i);
                  return (
                    <label key={i} className="grid gap-1 text-[12.5px] text-foreground">
                      Côté {i + 1} à {((i + 1) % points.length) + 1} : {n(c.longueur, 1)} m
                      <input inputMode="decimal" className={champ} placeholder="Au ruban (m)" aria-invalid={faux || undefined} value={ruban[i] ?? ""} onChange={(e) => setRuban({ ...ruban, [i]: e.target.value.slice(0, 8) })} />
                      {faux && <span role="alert" className="text-t-action">Ce côté contredit les autres mesures : remesure-le.</span>}
                    </label>
                  );
                })}
              </div>
            </fieldset>
          )}
          {!croise && voie === "releve" && points.length <= COINS_RUBAN_MAX && (
            <p className="m-0 text-[13px] text-muted">
              Côtés : {cotesM(points).map((c, i) => `${i + 1} à ${((i + 1) % points.length) + 1}, ${n(c.longueur, 1)} m`).join(" ; ")}.
            </p>
          )}
          {!croise && <p className="m-0 text-[13px] text-muted">{voie === "releve" ? "La précision est celle écrite par le géomètre sur son plan." : resultat.avis}</p>}
          {croise && <p role="alert" className="m-0 text-[13px] text-t-action">Deux côtés se croisent : mesure les coins dans l&apos;ordre, en faisant le tour.</p>}
        </div>
      )}
      {erreur && <p role="alert" className="m-0 text-[13px] text-t-action">{erreur}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" className={principal} disabled={envoi || lectures !== null || (voie === "decametre" ? !m2Decametre : !resultat || croise || Boolean(accord?.suspects.length))} onClick={enregistrer}>
          {envoi ? "Enregistrement…" : voie === "decametre" ? "Garder ce contrôle" : "Garder ce contour"}
        </button>
        <button type="button" className={bouton} onClick={onFermer}>Fermer</button>
      </div>
      <p className="m-0 text-[12px] leading-4 text-muted">Cette mesure sert à conduire ta ferme. Elle ne remplace pas le bornage fait par un géomètre agréé.</p>
    </Carte>
  );
}
