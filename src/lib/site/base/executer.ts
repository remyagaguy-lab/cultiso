/**
 * Exécute une demande de l'administration sur la base du site. Toutes les règles sont ici, côté serveur :
 * qui peut quoi, quelles colonnes s'écrivent, deux personnes sur le même texte, historique, journal.
 * Aucun nom reçu n'entre dans le SQL sans être dans la liste ci-dessous ; les valeurs passent toujours en paramètres.
 */
import type { Demande, ErreurSite, Reponse, TableSite } from "./lignes";
import type { BaseSite, Requete } from "./stockage";

export interface Membre { id: string; role: "admin" | "redaction" }
type Sorte = "texte" | "nombre" | "booleen" | "json" | "date";
type Droit = "equipe" | "admin" | "personne";
interface Table {
  cle: string;
  colonnes: Record<string, Sorte>;
  ecrit: string[];
  droits: { lire: Droit; creer: Droit; modifier: Droit; supprimer: Droit };
  signe?: boolean;
  verifie?: (l: Record<string, unknown>) => boolean;
}

const LIEN = /^(\/($|[^/])|https:\/\/)/;
const CLE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const vide = (v: unknown) => v === undefined || v === null || v === "";
const lien = (v: unknown) => vide(v) || LIEN.test(String(v));
const cle = (v: unknown) => v === undefined || CLE.test(String(v));
const listeTextes = (v: unknown) => v === undefined || (Array.isArray(v) && v.every((x) => typeof x === "string"));
const TOUS: Table["droits"] = { lire: "equipe", creer: "equipe", modifier: "equipe", supprimer: "equipe" };

const TABLES: Record<TableSite, Table> = {
  articles: {
    cle: "id", droits: { ...TOUS, supprimer: "admin" },
    colonnes: { id: "texte", type: "texte", slug: "texte", anciens_slugs: "json", titre: "texte", resume: "texte", contenu: "texte", points_cles: "json", categorie: "texte", image_url: "texte", image_alt: "texte", auteur: "texte", appel_titre: "texte", appel_label: "texte", appel_lien: "texte", seo_titre: "texte", seo_description: "texte", a_la_une: "booleen", origine: "texte", statut: "texte", publie_le: "date", version: "nombre", cree_le: "date", modifie_le: "date" },
    ecrit: ["type", "slug", "anciens_slugs", "titre", "resume", "contenu", "points_cles", "categorie", "image_url", "image_alt", "auteur", "appel_titre", "appel_label", "appel_lien", "seo_titre", "seo_description", "a_la_une", "origine", "statut", "publie_le"],
    verifie: (l) => cle(l.slug) && lien(l.image_url) && lien(l.appel_lien) && listeTextes(l.anciens_slugs) && listeTextes(l.points_cles),
  },
  articles_versions: { cle: "article_id", droits: { lire: "equipe", creer: "personne", modifier: "personne", supprimer: "personne" }, colonnes: { article_id: "texte", version: "nombre", titre: "texte", resume: "texte", contenu: "texte", enregistree_le: "date" }, ecrit: [] },
  categories: { cle: "cle", droits: { lire: "equipe", creer: "admin", modifier: "admin", supprimer: "admin" }, colonnes: { cle: "texte", nom: "texte", description: "texte", ordre: "nombre" }, ecrit: ["cle", "nom", "description", "ordre"], verifie: (l) => cle(l.cle) },
  pages: {
    cle: "cle", droits: TOUS, signe: true, colonnes: { cle: "texte", titre: "texte", texte: "texte", photo_url: "texte", photo_alt: "texte", seo_titre: "texte", seo_description: "texte", modifie_le: "date", modifie_par: "texte" },
    ecrit: ["cle", "titre", "texte", "photo_url", "photo_alt", "seo_titre", "seo_description"],
    verifie: (l) => (l.cle === undefined || /^[a-z0-9/-]{1,80}$/.test(String(l.cle))) && (vide(l.photo_url) || /^(\/images\/|\/medias\/|https:\/\/)/.test(String(l.photo_url))),
  },
  reglages: {
    cle: "cle", droits: { ...TOUS, supprimer: "personne" }, signe: true, colonnes: { cle: "texte", valeur: "json", modifie_le: "date", modifie_par: "texte" }, ecrit: ["cle", "valeur"],
    verifie: (l) => !!l.valeur && typeof l.valeur === "object" && !Array.isArray(l.valeur) && lien((l.valeur as Record<string, unknown>).lien),
  },
  aide: { cle: "id", droits: TOUS, signe: true, colonnes: { id: "texte", rubrique: "texte", question: "texte", reponse: "texte", ordre: "nombre", publie: "booleen", modifie_le: "date", modifie_par: "texte" }, ecrit: ["rubrique", "question", "reponse", "ordre", "publie"] },
  // Une fiche naît avec son fichier, dans /api/site/fichiers, jamais seule.
  medias: { cle: "id", droits: { ...TOUS, creer: "personne" }, colonnes: { id: "texte", type: "texte", url: "texte", chemin: "texte", nom: "texte", alt: "texte", credit: "texte", largeur: "nombre", hauteur: "nombre", poids: "nombre", cree_le: "date", cree_par: "texte" }, ecrit: ["nom", "alt", "credit"] },
  // On suit un message reçu, on ne le réécrit pas.
  messages: { cle: "id", droits: { lire: "equipe", creer: "personne", modifier: "equipe", supprimer: "personne" }, colonnes: { id: "texte", nom: "texte", contact: "texte", sujet: "texte", message: "texte", statut: "texte", note_interne: "texte", cree_le: "date" }, ecrit: ["statut", "note_interne"] },
  journal: { cle: "id", droits: { lire: "admin", creer: "personne", modifier: "personne", supprimer: "personne" }, colonnes: { id: "nombre", le: "date", par: "texte", action: "texte", objet: "texte", cible: "texte", detail: "texte" }, ecrit: [] },
};

class Refus extends Error { constructor(readonly code: string, message: string) { super(message); } }
const INTERDIT = () => new Refus("42501", "Accès refusé.");
const INVALIDE = () => new Refus("23514", "Un champ ne respecte pas les règles.");

const versBase = (sorte: Sorte, v: unknown): string | number | null => {
  if (v === null || v === undefined) return null;
  switch (sorte) {
    case "booleen": return v ? 1 : 0;
    case "json": return JSON.stringify(v);
    case "nombre": { const n = Number(v); if (!Number.isFinite(n)) throw INVALIDE(); return n; }
    // Une seule écriture des dates : elles se comparent alors comme du texte.
    case "date": { const d = new Date(String(v)); if (Number.isNaN(d.getTime())) throw INVALIDE(); return d.toISOString(); }
    default: if (typeof v !== "string") throw INVALIDE(); return v;
  }
};
export function lireLigne(table: TableSite, l: Record<string, unknown>): Record<string, unknown> {
  const { colonnes } = TABLES[table];
  return Object.fromEntries(Object.entries(l).map(([c, v]) => [c, v === null ? null : colonnes[c] === "booleen" ? v === 1 : colonnes[c] === "json" ? JSON.parse(String(v)) : v]));
}

const NOMS = ["titre", "question", "nom", "cle", "id"];
const nommer = (l: Record<string, unknown>) => String(NOMS.map((c) => l[c]).find((v) => typeof v === "string" && v) ?? "").slice(0, 200);
const noter = (base: BaseSite, qui: Membre, action: string, objet: string, cible: string, detail = "") =>
  base.prepare("INSERT INTO journal (le, par, action, objet, cible, detail) VALUES (?, ?, ?, ?, ?, ?)").bind(new Date().toISOString(), qui.id, action, objet, cible.slice(0, 200), detail.slice(0, 500));

function traduire(e: unknown): ErreurSite {
  if (e instanceof Refus) return { code: e.code, message: e.message };
  const m = e instanceof Error ? e.message : String(e);
  if (/UNIQUE constraint/i.test(m)) return { code: "23505", message: "Déjà pris." };
  if (/FOREIGN KEY constraint/i.test(m)) return { code: "23503", message: "Encore utilisé." };
  if (/(CHECK|NOT NULL) constraint/i.test(m)) return { code: "23514", message: "Un champ ne respecte pas les règles." };
  if (/no such table/i.test(m)) return { code: "42P01", message: "La base du site n'est pas installée." };
  console.error("[site] base", m);
  return { code: "XX000", message: "La base du site ne répond pas." };
}

export async function executer(base: BaseSite, qui: Membre, d: Demande): Promise<Reponse> {
  try {
    return await lancer(base, qui, d);
  } catch (e) {
    return { data: null, error: traduire(e), count: null };
  }
}

async function lancer(base: BaseSite, qui: Membre, d: Demande): Promise<Reponse> {
  const t = Object.hasOwn(TABLES, d.table) ? TABLES[d.table] : null;
  if (!t || !["lire", "creer", "modifier", "poser", "supprimer"].includes(d.action)) throw INTERDIT();
  const actions = d.action === "poser" ? (["creer", "modifier"] as const) : ([d.action] as const);
  for (const a of actions) if (t.droits[a] === "personne" || (t.droits[a] === "admin" && qui.role !== "admin")) throw INTERDIT();
  const connue = (c: unknown): string => { if (typeof c !== "string" || !Object.hasOwn(t.colonnes, c)) throw INVALIDE(); return c; };
  const colonnes = d.colonnes?.length && d.colonnes[0] !== "*" ? d.colonnes.map(connue) : Object.keys(t.colonnes);

  // Filtres
  const valeurs: (string | number | null)[] = [];
  const ou = (d.filtres ?? []).map(([c, sorte, v]) => {
    connue(c);
    if (sorte === "contient") { valeurs.push(String(v)); return `instr(${c}, ?) > 0`; }
    if (sorte === "in") { if (!Array.isArray(v) || !v.length || v.length > 50) throw INVALIDE(); valeurs.push(...v.map((x) => versBase(t.colonnes[c], x))); return `${c} IN (${v.map(() => "?").join(", ")})`; }
    if (sorte !== "eq") throw INVALIDE();
    valeurs.push(versBase(t.colonnes[c], v));
    return `${c} = ?`;
  });
  const filtre = ou.length ? ` WHERE ${ou.join(" AND ")}` : "";
  const lireLignes = async (sql: string, v: unknown[]) => (await base.prepare(sql).bind(...v).all()).results.map((l) => lireLigne(d.table, l));

  if (d.action === "lire") {
    const count = d.compter ? Number((await base.prepare(`SELECT count(*) AS n FROM ${d.table}${filtre}`).bind(...valeurs).all<{ n: number }>()).results[0]?.n ?? 0) : null;
    if (d.tete) return { data: null, error: null, count };
    const ordre = d.ordre?.length ? ` ORDER BY ${d.ordre.map(([c, s]) => `${connue(c)} ${s === "desc" ? "DESC" : "ASC"}`).join(", ")}` : "";
    const entier = (n: unknown, defaut: number) => (Number.isInteger(n) && (n as number) >= 0 ? (n as number) : defaut);
    const data = await lireLignes(`SELECT ${colonnes.join(", ")} FROM ${d.table}${filtre}${ordre} LIMIT ? OFFSET ?`, [...valeurs, Math.min(entier(d.limite, 1000), 1000), entier(d.depart, 0)]);
    return { data, error: null, count };
  }

  const maintenant = new Date().toISOString();
  const preparer = (l: Record<string, unknown>) => {
    if (!l || typeof l !== "object") throw INVALIDE();
    const propre = Object.fromEntries(Object.entries(l).filter(([c, v]) => v !== undefined && !(d.table === "articles" && c === "version")));
    for (const c of Object.keys(propre)) if (!t.ecrit.includes(c)) throw INTERDIT();
    if (t.verifie && !t.verifie(propre)) throw INVALIDE();
    return propre;
  };

  if (d.action === "creer" || d.action === "poser") {
    const recues = d.lignes ?? [];
    if (!recues.length || recues.length > 100) throw INVALIDE();
    const completes = recues.map(preparer).map((l): Record<string, unknown> => ({
      ...l,
      ...("id" in t.colonnes ? { id: crypto.randomUUID() } : {}),
      ...(t.signe ? { modifie_le: maintenant, modifie_par: qui.id } : {}),
      ...(d.table === "articles" ? { cree_le: maintenant, modifie_le: maintenant, ...(l.statut === "publie" && !l.publie_le ? { publie_le: maintenant } : {}) } : {}),
    }));
    const inserer = (l: Record<string, unknown>): Requete => {
      const cs = Object.keys(l);
      const suite = d.action === "poser" ? ` ON CONFLICT (${t.cle}) DO UPDATE SET ${cs.filter((c) => c !== t.cle).map((c) => `${c} = excluded.${c}`).join(", ")}` : "";
      return base.prepare(`INSERT INTO ${d.table} (${cs.join(", ")}) VALUES (${cs.map(() => "?").join(", ")})${suite}`).bind(...cs.map((c) => versBase(t.colonnes[c], l[c])));
    };
    const requetes = completes.map(inserer);
    const une = d.table === "articles" ? completes.filter((l) => l.a_la_une).at(-1) : undefined;
    if (une) requetes.push(base.prepare("UPDATE articles SET a_la_une = 0 WHERE a_la_une = 1 AND id <> ?").bind(une.id));
    requetes.push(noter(base, qui, d.action === "poser" ? "modifie" : "cree", d.table, completes.length > 1 ? `${completes.length} éléments` : nommer(completes[0])));
    await base.batch(requetes);
    if (!d.colonnes) return { data: null, error: null, count: completes.length };
    const cles = completes.map((l) => l[t.cle]);
    return { data: await lireLignes(`SELECT ${colonnes.join(", ")} FROM ${d.table} WHERE ${t.cle} IN (${cles.map(() => "?").join(", ")})`, cles), error: null, count: cles.length };
  }

  // Modifier et supprimer visent une ligne précise, jamais une table entière.
  const vise = d.filtres?.length === 1 && d.filtres[0][0] === t.cle && d.filtres[0][1] === "eq" ? String(d.filtres[0][2]) : null;
  if (vise === null) throw INVALIDE();
  const [avant] = await lireLignes(`SELECT * FROM ${d.table} WHERE ${t.cle} = ?`, [vise]);
  if (!avant) return { data: d.colonnes ? [] : null, error: null, count: 0 };

  if (d.action === "supprimer") {
    // Un texte déjà paru s'archive : son adresse circule peut-être.
    if (d.table === "articles" && avant.publie_le) throw INTERDIT();
    const [r] = await base.batch([
      base.prepare(`DELETE FROM ${d.table} WHERE ${t.cle} = ?${d.table === "articles" ? " AND publie_le IS NULL" : ""}`).bind(vise),
      noter(base, qui, "supprime", d.table, nommer(avant)),
    ]);
    return { data: d.colonnes ? [avant] : null, error: null, count: r.meta.changes };
  }

  if (d.lignes?.length !== 1) throw INVALIDE();
  const champs = preparer(d.lignes[0]);
  const change = Object.keys(champs).filter((c) => JSON.stringify(champs[c]) !== JSON.stringify(avant[c]));
  const apres = { ...avant, ...champs };
  const statut = "statut" in champs && champs.statut !== avant.statut;
  const ligneJournal = (recente: boolean): Requete[] =>
    !change.length || (recente && !statut) ? [] : [noter(base, qui, statut ? "statut" : "modifie", d.table, nommer(apres), statut ? `${String(avant.statut)} -> ${String(champs.statut)}` : "")];
  const poser = (l: Record<string, unknown>, condition: string, suite: unknown[]) => {
    const cs = Object.keys(l);
    return base.prepare(`UPDATE ${d.table} SET ${cs.map((c) => `${c} = ?`).join(", ")} WHERE ${t.cle} = ?${condition}`).bind(...cs.map((c) => versBase(t.colonnes[c], l[c])), vise, ...suite);
  };

  if (d.table === "articles") {
    const version = Number(avant.version);
    const depasse = () => new Refus("40001", "Cet article a été modifié entre-temps.");
    // Deux personnes ouvrent le même texte : la seconde ne doit pas effacer le travail de la première.
    if (d.lignes[0].version !== version) throw depasse();
    const suite: Record<string, unknown> = { ...champs, version: version + 1, modifie_le: maintenant };
    if (apres.statut === "publie" && !apres.publie_le) suite.publie_le = maintenant;
    // Une adresse déjà parue continue de répondre après un changement.
    if (apres.slug !== avant.slug && avant.publie_le) {
      suite.anciens_slugs = [...(apres.anciens_slugs as string[]).filter((s) => s !== avant.slug), avant.slug].filter((s) => s !== apres.slug);
    }
    const [r] = await base.prepare("SELECT (SELECT max(enregistree_le) FROM articles_versions WHERE article_id = ?) AS version_le, (SELECT max(le) FROM journal WHERE objet = 'articles' AND action = 'modifie' AND cible = ? AND par = ?) AS note_le")
      .bind(vise, nommer(apres), qui.id).all<{ version_le: string | null; note_le: string | null }>().then((x) => x.results);
    const depuis = (le: string | null | undefined, minutes: number) => !!le && Date.now() - Date.parse(le) < minutes * 60_000;
    const requetes: Requete[] = [];
    // L'éditeur enregistre tout seul : une version par quart d'heure suffit, sauf quand le texte est en ligne.
    if (["titre", "resume", "contenu"].some((c) => change.includes(c)) && (avant.statut === "publie" || !depuis(r?.version_le, 15))) {
      requetes.push(
        base.prepare("INSERT INTO articles_versions (article_id, version, titre, resume, contenu, enregistree_le) SELECT id, version, titre, resume, contenu, ? FROM articles WHERE id = ? AND version = ?").bind(maintenant, vise, version),
        base.prepare("DELETE FROM articles_versions WHERE article_id = ? AND version NOT IN (SELECT version FROM articles_versions WHERE article_id = ? ORDER BY version DESC LIMIT 20)").bind(vise, vise),
      );
    }
    const place = requetes.length;
    requetes.push(poser(suite, " AND version = ?", [version]));
    if (champs.a_la_une) requetes.push(base.prepare("UPDATE articles SET a_la_une = 0 WHERE a_la_une = 1 AND id <> ? AND EXISTS (SELECT 1 FROM articles WHERE id = ? AND a_la_une = 1)").bind(vise, vise));
    const res = await base.batch(requetes);
    if (!res[place].meta.changes) throw depasse();
    // Après coup, pour ne pas noter un changement refusé. Une seule ligne par demi-heure d'écriture.
    await Promise.all(ligneJournal(depuis(r?.note_le, 30)).map((q) => q.all()));
  } else {
    await base.batch([poser({ ...champs, ...(t.signe ? { modifie_le: maintenant, modifie_par: qui.id } : {}) }, "", []), ...ligneJournal(false)]);
  }
  return { data: d.colonnes ? await lireLignes(`SELECT ${colonnes.join(", ")} FROM ${d.table} WHERE ${t.cle} = ?`, [champs[t.cle] ?? vise]) : null, error: null, count: 1 };
}
