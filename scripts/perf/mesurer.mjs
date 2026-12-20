// Mesure de vitesse par page : TTFB, LCP, octets et nombre de requêtes, JS transféré, en-têtes de cache.
// Usage : node scripts/perf/mesurer.mjs <baseUrl> [chemin ...] [--mobile] [--json=sortie.json]
import { lancerNavigateur } from "../ds/navigateur.mjs";
const args = process.argv.slice(2);
const base = args[0];
const mobile = args.includes("--mobile");
const json = args.find((a) => a.startsWith("--json="))?.slice(7);
const chemins = args.slice(1).filter((a) => !a.startsWith("--"));
const navigateur = await lancerNavigateur();
const resultats = [];
for (const chemin of chemins.length ? chemins : ["/"]) {
  const mesures = [];
  for (let passe = 0; passe < 3; passe++) {
    const ctx = await navigateur.newContext(mobile ? { viewport: { width: 375, height: 812 }, deviceScaleFactor: 2, isMobile: true } : { viewport: { width: 1440, height: 900 } });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Network.enable");
    if (mobile) {
      await cdp.send("Network.emulateNetworkConditions", { offline: false, latency: 150, downloadThroughput: (1.6 * 1024 * 1024) / 8, uploadThroughput: (750 * 1024) / 8 });
      await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
    }
    const reqs = [];
    page.on("response", async (r) => {
      const h = r.headers();
      reqs.push({ url: r.url(), type: r.request().resourceType(), status: r.status(), longueur: Number(h["content-length"] ?? 0), cache: h["cache-control"] ?? "", encodage: h["content-encoding"] ?? "", cf: h["cf-cache-status"] ?? "" });
    });
    await page.addInitScript(() => {
      window.__lcp = 0;
      new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = e.startTime; }).observe({ type: "largest-contentful-paint", buffered: true });
    });
    const t0 = Date.now();
    let ok = true;
    try { await page.goto(base + chemin, { waitUntil: "networkidle", timeout: 90000 }); } catch { ok = false; }
    await page.waitForTimeout(800);
    const nav = await page.evaluate(() => {
      const n = performance.getEntriesByType("navigation")[0];
      const res = performance.getEntriesByType("resource");
      return { ttfb: n.responseStart, dcl: n.domContentLoadedEventEnd, load: n.loadEventEnd, lcp: window.__lcp, transfert: n.transferSize + res.reduce((s, r) => s + r.transferSize, 0), js: res.filter((r) => r.initiatorType === "script" || r.name.endsWith(".js")).reduce((s, r) => s + r.transferSize, 0), jsDecode: res.filter((r) => r.name.endsWith(".js")).reduce((s, r) => s + r.decodedBodySize, 0), nb: res.length + 1 };
    });
    mesures.push({ ok, ...nav, reqs });
    await ctx.close();
  }
  mesures.sort((a, b) => a.lcp - b.lcp);
  const m = mesures[1];
  const mediane = (k) => Math.round(mesures.map((x) => x[k]).sort((a, b) => a - b)[1]);
  resultats.push({ chemin, ttfb: mediane("ttfb"), lcp: mediane("lcp"), load: mediane("load"), transfertKo: Math.round(mediane("transfert") / 1024), jsKo: Math.round(mediane("js") / 1024), jsDecodeKo: Math.round(mediane("jsDecode") / 1024), requetes: mediane("nb"), reqs: m.reqs });
  console.log(`${chemin}\tTTFB ${mediane("ttfb")} ms\tLCP ${mediane("lcp")} ms\tload ${mediane("load")} ms\t${Math.round(mediane("transfert") / 1024)} Ko transférés\tJS ${Math.round(mediane("js") / 1024)} Ko (décodé ${Math.round(mediane("jsDecode") / 1024)} Ko)\t${mediane("nb")} requêtes`);
}
if (json) (await import("node:fs")).writeFileSync(json, JSON.stringify(resultats, null, 1));
await navigateur.close();
