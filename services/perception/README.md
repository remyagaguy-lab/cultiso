# Service de perception de Cultiso

Service Python (FastAPI) appelé par le serveur Next.js, jamais par le navigateur. Il lit les données publiques
sur le sol, le climat, la météo, le satellite et le radar, et fait tourner les modèles (contour automatique,
effet de l'eau sur le rendement, analyse d'orthophoto de drone).

## Lancer en local

```powershell
cd services/perception
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
$env:PERCEPTION_MODE = "dev"   # sans clé, réservé au poste de développement
.\.venv\Scripts\python -m uvicorn perception.app:app --port 8787
```

Côté Next.js : `PERCEPTION_URL=http://127.0.0.1:8787` (et `PERCEPTION_CLE` identique des deux côtés hors développement). Liste complète des variables : `2_Pilotage/03_Produit-et-technologie/TABLES-V03.md` §15.4.

Tests hors ligne : `.\.venv\Scripts\python -m pytest -q`.

## Routes

| Route | Ce qu'elle rend | Sources |
|---|---|---|
| `GET /sante` | état du service | |
| `POST /sol` | pH, matière organique, N, P, K, texture, densité, CEC, cailloux (0-20 et 20-50 cm) | iSDAsoil 30 m (Afrique), SoilGrids 250 m (ailleurs) |
| `POST /climat` | normales mensuelles (pluie, températures, humidité, ensoleillement, vent), pluie des 12 derniers mois | NASA POWER, CHIRPS (Digital Earth Africa) |
| `POST /meteo` | prévisions 7 jours (pluie, températures, ET0, vent) | MET Norway par défaut ; Open-Meteo (ECMWF au choix) avec `OPEN_METEO_CLE` |
| `POST /satellite/serie` | vigueur (NDVI) et eau de la végétation (NDMI) par date, nuages retirés | Sentinel-2 L2A via Earth Search |
| `POST /satellite/image` | image PNG de la dernière scène claire (vigueur ou couleurs naturelles) et ses coins | Sentinel-2 L2A |
| `POST /radar/serie` | rétrodiffusion VV, VH (dB) par date, même sous les nuages | Sentinel-1 RTC via Planetary Computer |
| `POST /contour/proposer` | contour proposé autour d'un point (brouillon à corriger) | Sentinel-2, croissance de région |
| `POST /rendement` | indice eau par année (0 à 1), besoin d'irrigation, années sèches | AquaCrop-OSPy + NASA POWER |
| `POST /fiche` | sol, climat et vigueur récente en un appel (parties manquantes signalées) | toutes |
| `POST /drone/analyser` | vigueur (VARI ou NDVI), zones faibles, aperçu | orthophoto GeoTIFF |

## Choix et limites

- GDAL lit les fichiers distants par un ouvreur Python (fsspec) : sur Windows, son client HTTP interne s'arrête quand un
  chemin contient un accent. Chaque fichier est ouvert et lu dans le même fil (contrainte de rasterio).
- Earth Search a déjà retiré le décalage de réflectance de 1000 des scènes récentes : il n'est pas réappliqué.
- Les variétés d'AquaCrop sont calibrées hors d'Afrique de l'Ouest : seul le rapport « sous pluie / sans manque d'eau »
  est utilisé ; les kilos viennent du référentiel Cultiso. Le manioc attend des paramètres complets.
- Open-Meteo gratuit est réservé à l'usage non commercial : en production, MET Norway (CC-BY 4.0) ou la clé Open-Meteo.
- Le serveur CHIRPS d'origine refuse les lectures répétées : la copie Digital Earth Africa (COG sur AWS) est utilisée.
- Cache disque (`PERCEPTION_CACHE`) : sol 180 jours, normales 1 an, scène Sentinel-2 mesurée une fois pour toutes.
