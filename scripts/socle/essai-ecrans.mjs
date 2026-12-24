// Essaie les écrans dans un environnement ISOLÉ : une base temporaire du conteneur Supabase local (« socle_v1_ecrans »), sa propre API,
// une connexion factice et le site. Ni la base en ligne ni la base locale partagée ne sont touchées. Tout disparaît à l'arrêt.
// Usage : node scripts/socle/tester-socle.mjs (une fois, il prépare le modèle), puis node scripts/socle/essai-ecrans.mjs [--construit]
// --mobile : sans le site, pour l'application Android du téléphone simulé (adresse 10.0.2.2:55431, e-mail « vendeur@essai.test », mot de passe au choix).
// Site : http://localhost:3112. Comptes : un par type d'utilisateur, voir COMPTES.
// Se connecter dans la console du navigateur : localStorage.setItem("sb-localhost-auth-token", await (await fetch("http://localhost:55431/essai/vendeur")).text())
import { spawn, spawnSync } from "node:child_process";
import { createHmac, randomBytes } from "node:crypto";
import { readFileSync } from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

const RACINE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
const CONTENEUR = process.env.SOCLE_CONTENEUR ?? "supabase_db_cultiso.com";
const RESEAU = process.env.SOCLE_RESEAU ?? "supabase_network_cultiso.com";
const IMAGE = "public.ecr.aws/supabase/postgrest:v14.5";
const BASE = "socle_v1_ecrans";
const API = "cultiso_essai_api";
const [PORT_SITE, PORT_PASSERELLE, PORT_API] = [3112, 55431, 55432];
const COMPTES = { vendeur: 1, restaurant: 2, menage: 3, societe: 4, livreur: 5, coop: 6, banque: 7, ong: 8, expert: 9, admin: 10, travailleur: 11, froid: 12 };

const docker = (args, input) => spawnSync("docker", args, { input, encoding: "utf8" });
const psql = (base, sql) => {
  const r = docker(["exec", "-i", CONTENEUR, "psql", "-U", "supabase_admin", "-d", base, "-v", "ON_ERROR_STOP=1", "-qAt"], sql);
  if (r.status !== 0) throw new Error(r.stderr);
  return r.stdout.trim();
};
const nettoyer = () => {
  docker(["rm", "-f", API]);
  psql("postgres", `DROP DATABASE IF EXISTS ${BASE} WITH (FORCE);`);
};

const secret = randomBytes(32).toString("hex");
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString("base64url");
const jeton = (charge) => {
  const corps = `${b64({ alg: "HS256", typ: "JWT" })}.${b64({ exp: Math.floor(Date.now() / 1000) + 86400, ...charge })}`;
  return `${corps}.${createHmac("sha256", secret).update(corps).digest("base64url")}`;
};
const utilisateur = (nom) => ({ id: `e0000000-0000-0000-0000-${String(COMPTES[nom]).padStart(12, "0")}`, aud: "authenticated", role: "authenticated", email: `${nom}@essai.test`, app_metadata: {}, user_metadata: {}, created_at: new Date().toISOString() });
const session = (nom) => {
  const u = utilisateur(nom);
  return { access_token: jeton({ sub: u.id, role: "authenticated", nom }), refresh_token: nom, token_type: "bearer", expires_in: 86400, expires_at: Math.floor(Date.now() / 1000) + 86400, user: u };
};

nettoyer();
const modele = psql("postgres", "SELECT datname FROM pg_database WHERE datname LIKE 'socle\\_v1\\_complet\\_%' LIMIT 1");
if (!modele) throw new Error("Lance d'abord node scripts/socle/tester-socle.mjs : il prépare la base modèle.");
psql("postgres", `CREATE DATABASE ${BASE} TEMPLATE ${modele};`);
psql(BASE, readFileSync(path.join(RACINE, "supabase", "tests", "essai_ecrans.sql"), "utf8"));
const lancement = docker([
  "run", "-d", "--name", API, "--network", RESEAU, "-p", `127.0.0.1:${PORT_API}:3000`,
  // Mot de passe public par défaut de Supabase en local.
  "-e", `PGRST_DB_URI=postgres://authenticator:postgres@${CONTENEUR}:5432/${BASE}`,
  "-e", "PGRST_DB_ANON_ROLE=anon", "-e", `PGRST_JWT_SECRET=${secret}`,
  "-e", "PGRST_DB_SCHEMAS=socle,ref,org,exploitation,prix,plan,ops,terrain,conseil,compte,ia,partage,site,marche,livraison,reseau,personne", IMAGE,
]);
if (lancement.status !== 0) throw new Error(lancement.stderr);

const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "*", "access-control-expose-headers": "*" };
const passerelle = http.createServer((req, res) => {
  const repondre = (code, corps) => (res.writeHead(code, { ...cors, "content-type": "application/json" }), res.end(JSON.stringify(corps)));
  if (req.method === "OPTIONS") return res.writeHead(204, cors).end();
  if (req.url.startsWith("/essai/")) return repondre(200, session(req.url.slice(7)));
  // L'application Android se connecte par l'écran normal : l'e-mail d'essai suffit, aucun vrai mot de passe n'existe ici.
  if (req.url.startsWith("/auth/v1/token")) {
    let corps = "";
    req.on("data", (m) => (corps += m)).on("end", () => {
      const { email, refresh_token } = JSON.parse(corps || "{}");
      const nom = refresh_token ?? String(email ?? "").split("@")[0];
      return nom in COMPTES ? repondre(200, session(nom)) : repondre(400, { error_code: "invalid_credentials", message: "Compte d'essai inconnu" });
    });
    return;
  }
  if (req.url.startsWith("/auth/v1/user")) {
    try {
      return repondre(200, utilisateur(JSON.parse(Buffer.from((req.headers.authorization ?? "").split(".")[1], "base64url")).nom));
    } catch {
      return repondre(401, { message: "Non connecté" });
    }
  }
  if (!req.url.startsWith("/rest/v1")) return repondre(404, { message: "Absent de l'essai" });
  const entetes = { ...req.headers, host: `127.0.0.1:${PORT_API}` };
  const relais = http.request({ host: "127.0.0.1", port: PORT_API, path: req.url.slice(8) || "/", method: req.method, headers: entetes }, (r) => {
    res.writeHead(r.statusCode, { ...r.headers, ...cors });
    r.pipe(res);
  });
  relais.on("error", () => repondre(502, { message: "API en cours de démarrage" }));
  req.pipe(relais);
});
passerelle.listen(PORT_PASSERELLE, "127.0.0.1");

if (process.argv.includes("--mobile")) {
  console.log(`[essai] prêt pour le téléphone simulé : http://10.0.2.2:${PORT_PASSERELLE}`);
  const relais = setInterval(() => {
    try {
      psql(BASE, "SELECT socle.traiter_evenements(200); SELECT livraison.relancer_propositions();");
    } catch (e) {
      console.error("[relais]", e.message);
    }
  }, 5000);
  const finir = () => (clearInterval(relais), nettoyer(), process.exit(0));
  for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, finir);
  await new Promise(() => undefined);
}

const cron = randomBytes(16).toString("hex");
const next = path.join(RACINE, "node_modules/next/dist/bin/next");
const env = { ...process.env, NEXT_PUBLIC_SUPABASE_URL: `http://localhost:${PORT_PASSERELLE}`, NEXT_PUBLIC_SUPABASE_ANON_KEY: jeton({ role: "anon" }), SUPABASE_SERVICE_ROLE_KEY: jeton({ role: "service_role" }), CRON_SECRET: cron };
// « --construit » : le site est construit une fois, puis chaque page s'ouvre tout de suite. Utile pour parcourir beaucoup d'écrans.
const construit = process.argv.includes("--construit");
if (construit) {
  env.NEXT_DIST_DIR = ".next-essai-socle";
  // En tâche de fond : la passerelle de ce même programme doit répondre pendant la construction.
  const code = await new Promise((r) => spawn(process.execPath, [next, "build", "--webpack"], { cwd: RACINE, stdio: "inherit", env }).on("exit", r));
  if (code !== 0) {
    nettoyer();
    process.exit(1);
  }
}
const site = spawn(process.execPath, [next, ...(construit ? ["start"] : ["dev", "--webpack"]), "--port", String(PORT_SITE)], { cwd: RACINE, stdio: "inherit", env });
// Le relais passe toutes les 5 secondes ici (chaque minute en ligne).
const minuterie = setInterval(() => fetch(`http://localhost:${PORT_SITE}/api/socle/relais`, { headers: { Authorization: `Bearer ${cron}` } }).then(async (r) => r.ok || console.error("[relais]", r.status, await r.text()), () => undefined), 5000);

let fini = false;
const arreter = () => {
  if (fini) return;
  fini = true;
  clearInterval(minuterie);
  site.kill();
  passerelle.close();
  nettoyer();
  process.exit(0);
};
for (const s of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(s, arreter);
site.on("exit", arreter);
