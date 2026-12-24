"use client";

/**
 * Carte des parcelles : fond satellite (Sentinel-2 cloudless 2016, EOX, CC BY 4.0), routes et lieux (OpenStreetMap via OpenFreeMap),
 * contours, image récente de la parcelle, dessin et correction du contour (Terra Draw).
 * Chargée seulement dans le navigateur ; tout ce qui se fait au doigt sur la carte a aussi un bouton hors carte.
 */
import { roles } from "@/design-system/jetons";
import React, { useEffect, useRef, useState } from "react";
import "maplibre-gl/dist/maplibre-gl.css";
import type { GeoJSONSource, Map as CarteMapLibre, MapMouseEvent, Marker, StyleSpecification } from "maplibre-gl";
import type { TerraDraw } from "terra-draw";
import { emprise } from "@/domaines/terrain/geometrie";
import type { GeometrieParcelle } from "@/domaines/terrain/types";

export type ModeCarte = "voir" | "dessiner" | "modifier" | "pointer";
type Coin = [number, number];

export interface ParcelleCarte {
  id: string;
  nom: string;
  geometrie: GeometrieParcelle | null;
}

export interface Superposition {
  pngBase64: string;
  coins: [Coin, Coin, Coin, Coin];
}

interface Props {
  parcelles: ParcelleCarte[];
  selection: string | null;
  onSelection: (id: string) => void;
  mode: ModeCarte;
  /** Contour en cours (dessiné puis ajusté) : le parent le valide ou l'abandonne. */
  onBrouillon: (g: GeometrieParcelle | null) => void;
  /** Point touché en mode « pointer » (proposition de contour). */
  onPoint: (longitude: number, latitude: number) => void;
  superposition: Superposition | null;
  proposition: GeometrieParcelle | null;
  /** Repère posé sur la carte (lieu de retrait, adresse de livraison). */
  repere?: { lng: number; lat: number } | null;
  /** En mode « pointer », toucher la carte de trop loin la rapproche au lieu de poser un point imprécis. */
  zoomPourPointer?: number;
}

// Maplibre ne lit pas les variables CSS : couleurs prises dans les rôles du design system (thème Clair, fond satellite).
const SARCELLE = roles.light.primary;
const TERRE_CUITE = roles.light.tertiary;

const STYLE: StyleSpecification = {
  version: 8,
  glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
  sources: {
    imagerie: {
      type: "raster",
      tiles: ["https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless_3857/default/g/{z}/{y}/{x}.jpg"],
      tileSize: 256,
      maxzoom: 15,
      attribution:
        '<a href="https://s2maps.eu" target="_blank" rel="noopener">Sentinel-2 cloudless 2016</a> par EOX IT Services (données Copernicus Sentinel modifiées 2016, CC BY 4.0)',
    },
    osm: {
      type: "vector",
      url: "https://tiles.openfreemap.org/planet",
      attribution:
        '<a href="https://openfreemap.org" target="_blank" rel="noopener">OpenFreeMap</a> · © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">contributeurs OpenStreetMap</a>',
    },
  },
  layers: [
    { id: "fond", type: "background", paint: { "background-color": "#e9e5dc" } },
    { id: "imagerie", type: "raster", source: "imagerie" },
    {
      id: "routes",
      type: "line",
      source: "osm",
      "source-layer": "transportation",
      minzoom: 9,
      filter: ["in", ["get", "class"], ["literal", ["motorway", "trunk", "primary", "secondary", "tertiary", "minor", "track", "path"]]],
      paint: { "line-color": "rgba(255,255,255,0.6)", "line-width": ["interpolate", ["linear"], ["zoom"], 9, 0.4, 17, 3] },
    },
    {
      id: "cours-eau",
      type: "line",
      source: "osm",
      "source-layer": "waterway",
      minzoom: 10,
      paint: { "line-color": "rgba(150,205,255,0.75)", "line-width": 1.2 },
    },
    {
      id: "lieux",
      type: "symbol",
      source: "osm",
      "source-layer": "place",
      layout: {
        "text-field": ["coalesce", ["get", "name:fr"], ["get", "name"]],
        "text-font": ["Noto Sans Regular"],
        "text-size": ["interpolate", ["linear"], ["zoom"], 5, 11, 14, 15],
      },
      paint: { "text-color": "#ffffff", "text-halo-color": "rgba(0,0,0,0.75)", "text-halo-width": 1.4 },
    },
  ],
};

/** Afrique de l'Ouest, à défaut de parcelle. */
const VUE_DEPART = { center: [1.2, 8.2] as [number, number], zoom: 5.2 };

function enEntites(parcelles: ParcelleCarte[], selection: string | null): GeoJSON.FeatureCollection {
  return {
    type: "FeatureCollection",
    features: parcelles
      .filter((p): p is ParcelleCarte & { geometrie: GeometrieParcelle } => p.geometrie !== null)
      .map((p) => ({ type: "Feature", id: p.id, properties: { id: p.id, nom: p.nom, choisi: p.id === selection }, geometry: p.geometrie })),
  };
}

function premierPolygone(g: GeometrieParcelle): GeoJSON.Polygon {
  return g.type === "Polygon" ? { type: "Polygon", coordinates: g.coordinates } : { type: "Polygon", coordinates: g.coordinates[0] };
}

export function CarteTerrain({ parcelles, selection, onSelection, mode, onBrouillon, onPoint, superposition, proposition, repere = null, zoomPourPointer = 0 }: Props) {
  const conteneur = useRef<HTMLDivElement>(null);
  const carte = useRef<CarteMapLibre | null>(null);
  const dessin = useRef<TerraDraw | null>(null);
  const [pret, setPret] = useState(false);
  const [panne, setPanne] = useState<string | null>(null);
  // Références vers les derniers rappels et le mode : les écouteurs de la carte sont posés une seule fois.
  const marque = useRef<Marker | null>(null);
  const creerMarque = useRef<(() => Marker) | null>(null);
  const [posee, setPosee] = useState(false);
  const rappels = useRef({ onSelection, onBrouillon, onPoint, mode, zoomPourPointer });
  useEffect(() => {
    rappels.current = { onSelection, onBrouillon, onPoint, mode, zoomPourPointer };
  });

  // Création de la carte et de l'outil de dessin (une fois).
  useEffect(() => {
    let annule = false;
    (async () => {
      try {
        const [{ Map, NavigationControl, GeolocateControl, ScaleControl, AttributionControl, Marker, setWorkerUrl }, td, { TerraDrawMapLibreGLAdapter }] = await Promise.all([
          import("maplibre-gl"),
          import("terra-draw"),
          import("terra-draw-maplibre-gl-adapter"),
        ]);
        if (annule || !conteneur.current) return;
        // Travailleur copié par scripts/copier-carte.mjs (le bundler ne le sert pas depuis node_modules).
        setWorkerUrl("/vendor/maplibre-gl-worker.mjs");
        const m = new Map({ container: conteneur.current, style: STYLE, ...VUE_DEPART, maxZoom: 19, attributionControl: false });
        carte.current = m;
        creerMarque.current = () => new Marker({ color: TERRE_CUITE });
        setPosee(true);
        // Posé avant la fin du chargement : sur un réseau faible, le point se place sans attendre toutes les images.
        m.on("click", (e: MapMouseEvent) => {
          const { mode: actuel, zoomPourPointer: seuil, onPoint: poser } = rappels.current;
          if (actuel !== "pointer") return;
          if (m.getZoom() < seuil) m.easeTo({ center: e.lngLat, zoom: Math.min(m.getZoom() + 4, seuil), duration: 400 });
          else poser(e.lngLat.lng, e.lngLat.lat);
        });
        m.addControl(new AttributionControl({ compact: true }), "bottom-right");
        m.addControl(new NavigationControl({ showCompass: false }), "top-right");
        m.addControl(new GeolocateControl({ positionOptions: { enableHighAccuracy: true }, trackUserLocation: false }), "top-right");
        m.addControl(new ScaleControl({ unit: "metric" }), "bottom-left");
        m.on("load", () => {
          if (annule) return;
          // Crédits repliés derrière le bouton « i » : ils restent à un geste, sans cacher la parcelle sur mobile.
          conteneur.current?.querySelector(".maplibregl-ctrl-attrib")?.classList.remove("maplibregl-compact-show");
          m.addSource("parcelles", { type: "geojson", data: enEntites([], null) });
          m.addSource("proposition", { type: "geojson", data: { type: "FeatureCollection", features: [] } });
          m.addLayer({ id: "parcelles-fond", type: "fill", source: "parcelles", paint: { "fill-color": ["case", ["get", "choisi"], TERRE_CUITE, SARCELLE], "fill-opacity": 0.14 } });
          m.addLayer({
            id: "parcelles-bord",
            type: "line",
            source: "parcelles",
            paint: { "line-color": ["case", ["get", "choisi"], TERRE_CUITE, "#ffffff"], "line-width": ["case", ["get", "choisi"], 3, 1.6] },
          });
          m.addLayer({
            id: "parcelles-nom",
            type: "symbol",
            source: "parcelles",
            layout: { "text-field": ["get", "nom"], "text-font": ["Noto Sans Regular"], "text-size": 13 },
            paint: { "text-color": "#ffffff", "text-halo-color": "rgba(0,0,0,0.8)", "text-halo-width": 1.5 },
          });
          m.addLayer({ id: "proposition", type: "line", source: "proposition", paint: { "line-color": roles.light.tertiary, "line-width": 3, "line-dasharray": [2, 1.5] } });
          m.on("click", "parcelles-fond", (e) => {
            if (rappels.current.mode !== "voir") return;
            const id = e.features?.[0]?.properties?.id;
            if (typeof id === "string") rappels.current.onSelection(id);
          });
          m.on("mouseenter", "parcelles-fond", () => {
            if (rappels.current.mode === "voir") m.getCanvas().style.cursor = "pointer";
          });
          m.on("mouseleave", "parcelles-fond", () => {
            if (rappels.current.mode === "voir") m.getCanvas().style.cursor = "";
          });

          const draw = new td.TerraDraw({
            adapter: new TerraDrawMapLibreGLAdapter({ map: m }),
            modes: [
              new td.TerraDrawPolygonMode({
                styles: { fillColor: TERRE_CUITE, fillOpacity: 0.18, outlineColor: TERRE_CUITE, outlineWidth: 3, closingPointColor: TERRE_CUITE, closingPointWidth: 6 },
              }),
              new td.TerraDrawSelectMode({
                flags: { polygon: { feature: { draggable: true, coordinates: { midpoints: true, draggable: true, deletable: true } } } },
                styles: {
                  selectedPolygonColor: TERRE_CUITE,
                  selectedPolygonFillOpacity: 0.18,
                  selectedPolygonOutlineColor: TERRE_CUITE,
                  selectedPolygonOutlineWidth: 3,
                  selectionPointColor: "#ffffff",
                  selectionPointOutlineColor: TERRE_CUITE,
                  selectionPointWidth: 7,
                  midPointColor: SARCELLE,
                  midPointWidth: 5,
                },
              }),
            ],
          });
          draw.start();
          const signaler = () => {
            const polygone = draw.getSnapshot().find((f) => f.geometry.type === "Polygon");
            rappels.current.onBrouillon(polygone ? (polygone.geometry as GeometrieParcelle) : null);
          };
          draw.on("finish", (id) => {
            signaler();
            // Le contour fermé reste ajustable : coins à déplacer, points à ajouter au milieu des côtés.
            draw.setMode("select");
            draw.selectFeature(id);
          });
          draw.on("change", (_ids, type) => {
            if (draw.getMode() === "select" && (type === "update" || type === "delete")) signaler();
          });
          dessin.current = draw;
          setPret(true);
        });
        m.on("error", (e) => {
          // Une tuile du fond qui manque ne bloque rien ; on ne le signale qu'une fois, sans détail technique.
          if (e.error?.message?.includes("Failed to fetch")) setPanne("Le fond de carte charge mal : vérifie ta connexion.");
        });
      } catch (erreur) {
        console.error("[terrain] carte indisponible", erreur);
        if (!annule) setPanne("La carte ne peut pas s'afficher sur cet appareil.");
      }
    })();
    return () => {
      annule = true;
      try {
        dessin.current?.stop();
      } catch {
        // déjà arrêté
      }
      carte.current?.remove();
      carte.current = null;
      marque.current = null;
      dessin.current = null;
    };
  }, []);

  // Repère : la carte y va quand il vient d'ailleurs (position du téléphone).
  const [lng, lat] = [repere?.lng, repere?.lat];
  useEffect(() => {
    const m = carte.current;
    if (!posee || !m) return;
    marque.current?.remove();
    marque.current = null;
    if (lng === undefined || lat === undefined) return;
    marque.current = creerMarque.current?.().setLngLat([lng, lat]).addTo(m) ?? null;
    if (!m.getBounds().contains([lng, lat]) || m.getZoom() < 12) m.jumpTo({ center: [lng, lat], zoom: 15 });
  }, [posee, lng, lat]);

  // Contours affichés.
  useEffect(() => {
    if (!pret) return;
    (carte.current?.getSource("parcelles") as GeoJSONSource | undefined)?.setData(enEntites(parcelles, selection));
  }, [pret, parcelles, selection]);

  // Cadrage : sur la parcelle choisie, sinon sur toutes.
  const geometrieChoisie = parcelles.find((p) => p.id === selection)?.geometrie ?? null;
  const toutes = parcelles.filter((p) => p.geometrie).length;
  useEffect(() => {
    const m = carte.current;
    if (!pret || !m) return;
    const cibles = geometrieChoisie ? [geometrieChoisie] : parcelles.flatMap((p) => (p.geometrie ? [p.geometrie] : []));
    if (cibles.length === 0) return;
    const bornes = cibles.map(emprise);
    const o = Math.min(...bornes.map((b) => b[0]));
    const s = Math.min(...bornes.map((b) => b[1]));
    const e = Math.max(...bornes.map((b) => b[2]));
    const n = Math.max(...bornes.map((b) => b[3]));
    m.fitBounds([[o, s], [e, n]], { padding: 70, maxZoom: 17, duration: 600 });
    // Recadrer seulement quand la parcelle choisie ou le nombre de contours change, pas à chaque fiche reçue.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, selection, toutes, geometrieChoisie]);

  // Mode de dessin.
  useEffect(() => {
    const m = carte.current;
    const draw = dessin.current;
    if (!pret || !m || !draw) return;
    draw.clear();
    m.getCanvas().style.cursor = mode === "pointer" ? "crosshair" : "";
    if (mode === "dessiner") {
      draw.setMode("polygon");
    } else if (mode === "modifier" && geometrieChoisie) {
      const id = crypto.randomUUID();
      const [valide] = draw.addFeatures([{ id, type: "Feature", geometry: premierPolygone(geometrieChoisie), properties: { mode: "polygon" } }]);
      draw.setMode("select");
      if (valide?.valid) draw.selectFeature(id);
    } else {
      draw.setMode("static");
    }
    // geometrieChoisie est lue à l'entrée du mode « modifier » seulement.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pret, mode]);

  // Image récente de la parcelle (vigueur ou couleurs) ou orthophoto de drone.
  useEffect(() => {
    const m = carte.current;
    if (!pret || !m) return;
    if (m.getLayer("superposition")) m.removeLayer("superposition");
    if (m.getSource("superposition")) m.removeSource("superposition");
    if (!superposition) return;
    m.addSource("superposition", { type: "image", url: `data:image/png;base64,${superposition.pngBase64}`, coordinates: superposition.coins });
    m.addLayer({ id: "superposition", type: "raster", source: "superposition", paint: { "raster-opacity": 0.9, "raster-resampling": "nearest" } }, "parcelles-fond");
  }, [pret, superposition]);

  // Contour proposé par l'analyse des images.
  useEffect(() => {
    if (!pret) return;
    (carte.current?.getSource("proposition") as GeoJSONSource | undefined)?.setData({
      type: "FeatureCollection",
      features: proposition ? [{ type: "Feature", properties: {}, geometry: proposition }] : [],
    });
  }, [pret, proposition]);

  return (
    <div className="relative w-full h-full min-h-[320px] rounded-[var(--ork-use-radius-card)] overflow-hidden border border-border bg-sunken">
      <div
        ref={conteneur}
        // MapLibre impose position: relative à son conteneur : on le dimensionne en pleine taille plutôt qu'en absolu.
        className="w-full h-full min-h-[320px]"
        role="application"
        aria-label="Carte des parcelles. Les mêmes actions sont disponibles avec les boutons à côté de la carte."
      />
      {!pret && !panne && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center text-[13px] text-muted animate-pulse" aria-live="polite">
          Chargement de la carte…
        </div>
      )}
      {panne && (
        <div role="status" className="absolute left-3 right-3 top-3 rounded-[var(--ork-use-radius-control)] bg-surface/95 border border-border px-3 py-2 text-[13px] text-foreground">
          {panne}
        </div>
      )}
    </div>
  );
}
