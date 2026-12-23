/** @jest-environment node */
import { ARTICLES_LIVRES } from "@/contenu/articles";
import { AIDE } from "@/contenu/aide";
import { executer, type Membre } from "./executer";
import type { Demande, TableSite } from "./lignes";
import { ouvrirLocal } from "./local";
import type { BaseSite } from "./stockage";
import { reconnaitre } from "./fichier";

const ADMIN: Membre = { id: "a", role: "admin" };
const REDAC: Membre = { id: "r", role: "redaction" };
let base: BaseSite;
beforeEach(async () => { base = (await ouvrirLocal(":memory:")).base; });

const texte = (slug: string, plus: Record<string, unknown> = {}) => ({ slug, titre: `Titre ${slug}`, categorie: "marches", resume: "r".repeat(50), contenu: "c".repeat(250), ...plus });
const faire = (qui: Membre, d: Demande) => executer(base, qui, d);
const creer = async (l: Record<string, unknown>, qui = REDAC) => {
  const r = await faire(qui, { table: "articles", action: "creer", lignes: [l], colonnes: ["*"] });
  if (r.error) throw new Error(r.error.code);
  return r.data![0] as Record<string, unknown> & { id: string; version: number };
};
const modifier = (id: string, l: Record<string, unknown>, qui = REDAC) => faire(qui, { table: "articles", action: "modifier", lignes: [l], filtres: [["id", "eq", id]], colonnes: ["*"] });
const compter = async (table: string) => Number((await base.prepare(`SELECT count(*) AS n FROM ${table}`).all<{ n: number }>()).results[0].n);

describe("droits", () => {
  const refus: [string, Membre, Demande][] = [
    ["la rédaction ne crée pas de catégorie", REDAC, { table: "categories", action: "creer", lignes: [{ cle: "x", nom: "Xx" }] }],
    ["la rédaction ne lit pas le journal", REDAC, { table: "journal", action: "lire" }],
    ["personne n'écrit au journal", ADMIN, { table: "journal", action: "creer", lignes: [{ action: "faux" }] }],
    ["personne n'efface le journal", ADMIN, { table: "journal", action: "supprimer", filtres: [["id", "eq", 1]] }],
    ["une fiche ne naît pas sans fichier", ADMIN, { table: "medias", action: "creer", lignes: [{ nom: "a" }] }],
    ["un message reçu ne se crée pas ici", ADMIN, { table: "messages", action: "creer", lignes: [{ nom: "a" }] }],
    ["table inconnue", ADMIN, { table: "sqlite_master" as TableSite, action: "lire" }],
    ["propriété héritée", ADMIN, { table: "constructor" as TableSite, action: "lire" }],
    ["action inconnue", ADMIN, { table: "aide", action: "vider" as "lire" }],
    ["colonne réservée", ADMIN, { table: "articles", action: "creer", lignes: [texte("a", { id: "choisi" })] }],
  ];
  it.each(refus)("%s", async (_n, qui, d) => { expect((await faire(qui, d)).error?.code).toBe("42501"); });

  it.each([
    ["colonne inventée", { table: "aide", action: "lire", colonnes: ["1; DROP TABLE aide"] }],
    ["tri inventé", { table: "aide", action: "lire", ordre: [["ordre; DROP TABLE aide", "asc"]] }],
    ["filtre inventé", { table: "aide", action: "lire", filtres: [["1=1 OR id", "eq", "x"]] }],
    ["supprimer sans viser une ligne", { table: "aide", action: "supprimer" }],
    ["supprimer par une autre colonne", { table: "aide", action: "supprimer", filtres: [["rubrique", "eq", "x"]] }],
    ["modifier sans viser une ligne", { table: "aide", action: "modifier", lignes: [{ ordre: 1 }] }],
  ] as [string, Demande][])("refuse : %s", async (_n, d) => { expect((await faire(ADMIN, d)).error?.code).toBe("23514"); });
});

describe("articles", () => {
  it("pose la date à la publication, refuse un texte vide, garde les listes", async () => {
    const a = await creer(texte("en-ligne", { statut: "publie", points_cles: ["un", "deux"], a_la_une: true }));
    expect(a.publie_le).toBeTruthy(); expect(a.points_cles).toEqual(["un", "deux"]); expect(a.a_la_une).toBe(true);
    const b = await creer({ slug: "brouillon", titre: "Un brouillon", categorie: "marches" });
    expect((await modifier(b.id, { statut: "publie", version: 1 })).error?.code).toBe("23514");
  });
  it("garde l'ancienne adresse et la version précédente, refuse une version dépassée", async () => {
    const a = await creer(texte("avant", { statut: "publie" }));
    const r = await modifier(a.id, { slug: "apres", contenu: "d".repeat(250), version: 1 });
    expect(r.data?.[0]).toMatchObject({ slug: "apres", anciens_slugs: ["avant"], version: 2 });
    const v = await faire(REDAC, { table: "articles_versions", action: "lire", filtres: [["article_id", "eq", a.id]] });
    expect(v.data).toMatchObject([{ version: 1, contenu: "c".repeat(250) }]);
    expect((await modifier(a.id, { titre: "Écrasé", version: 1 })).error?.code).toBe("40001");
    expect((await modifier(a.id, { titre: "Sans version" })).error?.code).toBe("40001");
  });
  it("deux enregistrements en même temps : un seul passe, rien n'est perdu", async () => {
    const a = await creer(texte("course"));
    const r = await Promise.all([modifier(a.id, { titre: "Premier", version: 1 }), modifier(a.id, { titre: "Second", version: 1 }, ADMIN)]);
    expect(r.map((x) => x.error?.code ?? "ok").sort()).toEqual(["40001", "ok"]);
  });
  it("l'écriture automatique ne garde qu'une version par quart d'heure et une ligne de journal", async () => {
    const a = await creer(texte("auto"));
    for (let v = 1; v <= 5; v++) expect((await modifier(a.id, { contenu: "e".repeat(200 + v), version: v })).error).toBeNull();
    expect(await compter("articles_versions")).toBe(1);
    expect(await compter("journal")).toBe(2);
  });
  it("garde vingt versions au plus d'un texte en ligne", async () => {
    const a = await creer(texte("long", { statut: "publie" }));
    for (let v = 1; v <= 24; v++) await modifier(a.id, { contenu: "f".repeat(200 + v), version: v });
    expect(await compter("articles_versions")).toBe(20);
  });
  it("une seule une", async () => {
    await creer(texte("une-a", { a_la_une: true })); const b = await creer(texte("une-b"));
    await modifier(b.id, { a_la_une: true, version: 1 });
    expect((await faire(REDAC, { table: "articles", action: "lire", colonnes: ["slug"], filtres: [["a_la_une", "eq", true]] })).data).toEqual([{ slug: "une-b" }]);
  });
  it("supprime un brouillon par un admin, jamais un texte paru", async () => {
    const b = await creer(texte("jeter")); const p = await creer(texte("paru", { statut: "publie" }));
    const jeter = (id: string, qui: Membre) => faire(qui, { table: "articles", action: "supprimer", filtres: [["id", "eq", id]] });
    expect((await jeter(b.id, REDAC)).error?.code).toBe("42501");
    expect((await jeter(p.id, ADMIN)).error?.code).toBe("42501");
    expect((await jeter(b.id, ADMIN)).count).toBe(1);
  });
  it.each([["adresse", { slug: "Pas Bon" }], ["image", { image_url: "javascript:alert(1)" }], ["bouton", { appel_lien: "//ailleurs.example" }], ["points", { points_cles: ["1", "2", "3", "4", "5", "6", "7"] }], ["catégorie vide", { categorie: null }]])("refuse un champ dangereux : %s", async (_n, l) => {
    await expect(creer(texte("ok", l))).rejects.toThrow("23514");
  });
  it("dit pourquoi : adresse prise, catégorie absente ou utilisée", async () => {
    await creer(texte("prise"));
    await expect(creer(texte("prise"))).rejects.toThrow("23505");
    await expect(creer(texte("autre", { categorie: "absente" }))).rejects.toThrow("23503");
    expect((await faire(ADMIN, { table: "categories", action: "supprimer", filtres: [["cle", "eq", "marches"]] })).error?.code).toBe("23503");
  });
  it("importe tous les textes et toute l'aide livrés avec le site", async () => {
    const lignes = ARTICLES_LIVRES.map(({ modifie_le: _m, ...a }) => ({ ...a, statut: "publie", origine: "depot" }));
    expect((await faire(REDAC, { table: "articles", action: "creer", lignes })).error).toBeNull();
    expect(await compter("articles")).toBe(ARTICLES_LIVRES.length);
    expect((await faire(REDAC, { table: "aide", action: "creer", lignes: AIDE.map((q, i) => ({ ...q, ordre: i })) })).error).toBeNull();
  });
});

describe("autres contenus", () => {
  it("annonce : lien sûr seulement", async () => {
    const poser = (lien: string) => faire(REDAC, { table: "reglages", action: "poser", lignes: [{ cle: "annonce", valeur: { actif: true, texte: "Bonjour", lien } }] });
    expect((await poser("/tarifs")).error).toBeNull(); expect((await poser("https://exemple.test")).error).toBeNull();
    for (const l of ["javascript:alert(1)", "//ailleurs.example"]) expect((await poser(l)).error?.code).toBe("23514");
    expect(await compter("reglages")).toBe(1);
  });
  it("page : signée, remplacée, rétablie", async () => {
    const poser = (titre: string) => faire(REDAC, { table: "pages", action: "poser", lignes: [{ cle: "produits/gestion", titre, texte: null }] });
    await poser("Un"); await poser("Deux");
    expect((await faire(REDAC, { table: "pages", action: "lire" })).data).toMatchObject([{ titre: "Deux", modifie_par: "r" }]);
    expect((await faire(REDAC, { table: "pages", action: "supprimer", filtres: [["cle", "eq", "produits/gestion"]] })).count).toBe(1);
  });
  it("message : on le suit, on ne le réécrit pas ; le nombre seul", async () => {
    await base.prepare("INSERT INTO messages (id, nom, contact, sujet, message, cree_le) VALUES ('m', 'Visiteur', '90000000', 'question', 'Une question de test.', '2026-12-23T10:00:00.000Z')").all();
    const suivre = (l: Record<string, unknown>) => faire(REDAC, { table: "messages", action: "modifier", lignes: [l], filtres: [["id", "eq", "m"]] });
    expect((await suivre({ message: "Réécrit" })).error?.code).toBe("42501");
    expect((await suivre({ statut: "traite", note_interne: "Rappelé" })).error).toBeNull();
    expect(await faire(REDAC, { table: "messages", action: "lire", compter: true, tete: true, filtres: [["statut", "eq", "traite"]] })).toEqual({ data: null, error: null, count: 1 });
    expect((await faire(ADMIN, { table: "journal", action: "lire" })).data).toMatchObject([{ action: "statut", detail: "nouveau -> traite", cible: "Visiteur" }]);
  });
  it("le journal est figé, même en SQL direct", async () => {
    await creer(texte("trace"));
    await expect(base.prepare("DELETE FROM journal").all()).rejects.toThrow(/fige/);
    await expect(base.prepare("UPDATE journal SET par = 'x'").all()).rejects.toThrow(/fige/);
  });
  it("cherche un nom de fichier tel quel", async () => {
    await creer(texte("photo", { contenu: `${"c".repeat(220)} ![x](/medias/a_b%.webp)` })); await creer(texte("autre"));
    expect((await faire(REDAC, { table: "articles", action: "lire", colonnes: ["slug"], filtres: [["contenu", "contient", "a_b%.webp"]] })).data).toEqual([{ slug: "photo" }]);
  });
});

it("reconnaît un fichier à son contenu", () => {
  const o = (t: string) => new TextEncoder().encode(t);
  expect(reconnaitre(o("RIFF0000WEBPVP8 "))?.type).toBe("photo"); expect(reconnaitre(o("%PDF-1.7"))?.type).toBe("document");
  for (const t of ["<svg onload=alert(1)>", "<html>", "", "RIFF0000WAVE"]) expect(reconnaitre(o(t))).toBeNull();
});
