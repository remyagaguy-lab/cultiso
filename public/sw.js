/* Service worker minimal de Cultiso : « Aujourd'hui », les fiches de tâche et le journal s'ouvrent sans réseau.
   Enregistré seulement en production (voir EnregistrerServiceWorker). Aucune donnée d'API n'est mise en cache :
   les saisies hors ligne sont gardées par l'application dans le stockage local, pas ici.
   Changer VERSION pour vider les anciens caches. */
const VERSION = "cultiso-v1";
const CACHE_PAGES = VERSION + "-pages";
const CACHE_STATIQUE = VERSION + "-statique";
const DELAI_RESEAU_MS = 4000;

const PAGE_HORS_LIGNE =
  '<!doctype html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">' +
  "<title>Hors connexion</title></head>" +
  '<body style="font-family:system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1rem;line-height:1.5">' +
  "<h1>Tu es hors connexion</h1>" +
  "<p>Cette page n'a pas encore été ouverte avec du réseau, donc je ne l'ai pas gardée. " +
  "Ouvre « Aujourd'hui » ou le journal : ils restent disponibles sans réseau.</p>" +
  '<p><a href="/accueil/aujourdhui">Aller à Aujourd\'hui</a></p></body></html>';

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const noms = await caches.keys();
      await Promise.all(noms.filter((n) => n.startsWith("cultiso-") && !n.startsWith(VERSION)).map((n) => caches.delete(n)));
      await self.clients.claim();
    })(),
  );
});

function estStatique(url) {
  return url.pathname.startsWith("/_next/static/") || /\.(?:woff2?|png|jpe?g|svg|webp|ico)$/.test(url.pathname);
}

function reponseCachable(reponse) {
  return reponse && reponse.ok && reponse.type === "basic" && !reponse.redirected;
}

async function reseauAvecDelai(requete) {
  const controle = new AbortController();
  const minuteur = setTimeout(() => controle.abort(), DELAI_RESEAU_MS);
  try {
    return await fetch(requete, { signal: controle.signal });
  } finally {
    clearTimeout(minuteur);
  }
}

async function statique(requete) {
  const cache = await caches.open(CACHE_STATIQUE);
  const trouve = await cache.match(requete);
  if (trouve) return trouve;
  const reponse = await fetch(requete);
  if (reponseCachable(reponse)) cache.put(requete, reponse.clone());
  return reponse;
}

async function page(requete) {
  const cache = await caches.open(CACHE_PAGES);
  try {
    const reponse = await reseauAvecDelai(requete);
    if (reponseCachable(reponse)) cache.put(new Request(requete.url), reponse.clone());
    return reponse;
  } catch {
    const gardee = await cache.match(new Request(requete.url), { ignoreSearch: false });
    return gardee || new Response(PAGE_HORS_LIGNE, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8" } });
  }
}

self.addEventListener("fetch", (event) => {
  const requete = event.request;
  if (requete.method !== "GET") return;
  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith("/api/") || url.pathname === "/sw.js") return;

  if (estStatique(url)) {
    event.respondWith(statique(requete));
    return;
  }
  // Pages : réseau d'abord, copie gardée en secours. Les échanges de navigation interne (RSC) ne sont pas gardés :
  // hors réseau ils échouent, et Next recharge alors la page entière, servie depuis la copie.
  if (requete.mode === "navigate") {
    event.respondWith(page(requete));
  }
});

/* Le client demande de garder des pages (et les fichiers dont elles ont besoin) pendant que le réseau est là. */
self.addEventListener("message", (event) => {
  const donnees = event.data;
  // À la déconnexion : les pages gardées (propres à l'utilisateur) sont effacées de l'appareil.
  if (donnees && donnees.type === "VIDER") {
    event.waitUntil(caches.delete(CACHE_PAGES));
    return;
  }
  if (!donnees || donnees.type !== "PRECHARGER" || !Array.isArray(donnees.urls)) return;
  event.waitUntil(precharger(donnees.urls.filter((u) => typeof u === "string" && u.startsWith("/") && !u.startsWith("//"))));
});

async function precharger(urls) {
  const pages = await caches.open(CACHE_PAGES);
  const stat = await caches.open(CACHE_STATIQUE);
  const fichiers = new Set();
  for (const chemin of urls) {
    try {
      const reponse = await fetch(chemin, { credentials: "same-origin", headers: { Accept: "text/html" } });
      if (!reponseCachable(reponse)) continue;
      const html = await reponse.clone().text();
      await pages.put(new Request(new URL(chemin, self.location.origin).href), reponse);
      for (const m of html.matchAll(/\/_next\/static\/[^"'\\\s)<>]+/g)) fichiers.add(m[0]);
    } catch {
      // réseau coupé en route : on garde ce qui est déjà là
    }
  }
  for (const f of fichiers) {
    try {
      if (await stat.match(f)) continue;
      const r = await fetch(f);
      if (reponseCachable(r)) await stat.put(f, r);
    } catch {
      // idem
    }
  }
}
