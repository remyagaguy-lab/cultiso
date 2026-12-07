/**
 * @jest-environment node
 *
 * Test d'intégration des seuils des contrôles, des liens modèle de charge ↔ intrant et de la fiche de la pomme de terre, sur la base LOCALE.
 * Lancement : `npm run db:start` puis `CULTISIA_BASE_LOCALE=1 npx jest src/referentiel/__tests__/controles-base-locale`. Ignoré dans `npm test`.
 */
import { createClient } from "@supabase/supabase-js";
import { execSync } from "node:child_process";
import type { Database } from "@/types/supabase";
import type { ClientBase } from "@/core/exploitation";
import { lireFichesTechniques } from "../calendrier";
import { lireLiensIntrants, lireSeuilsControles } from "../controles";

jest.setTimeout(60000);
const actif = process.env.CULTISIA_BASE_LOCALE === "1";
const decrire = actif ? describe : describe.skip;

type Insertion = { insert(v: object): PromiseLike<{ error: { message: string } | null }> };

decrire("base locale : seuils, liens d'intrants, pomme de terre", () => {
  let admin: ClientBase;
  const ref = (t: string) => (admin as unknown as { schema(s: string): { from(t: string): Insertion } }).schema("ref").from(t);

  beforeAll(() => {
    const statut = JSON.parse(execSync(`npx supabase status -o json${process.env.SUPABASE_WORKDIR ? ` --workdir "${process.env.SUPABASE_WORKDIR}"` : ""}`, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] })) as { API_URL: string; SERVICE_ROLE_KEY: string };
    if (!statut.API_URL.includes("127.0.0.1") && !statut.API_URL.includes("localhost")) throw new Error("Ce test ne tourne que sur la base locale.");
    admin = createClient<Database>(statut.API_URL, statut.SERVICE_ROLE_KEY, { auth: { persistSession: false } }) as unknown as ClientBase;
  });

  it("aucun seuil et aucun lien : le lot ne donne aucune source", async () => {
    const seuils = await lireSeuilsControles(admin);
    expect(seuils).toMatchObject({ seuilsControles: {}, retenus: [], indisponible: null });
    expect(await lireLiensIntrants(admin)).toEqual([]);
  });

  it("la fiche de la pomme de terre : seulement le chiffré, en brouillon avec source", async () => {
    const [fiche] = await lireFichesTechniques(admin, "pomme_de_terre");
    expect(fiche.variante).toBe("senegal_doc00015");
    expect(fiche.statut).toBe("brouillon_ia");
    const v = (code: string) => fiche.valeurs.filter((x) => x.code === code);
    expect(v("delai_recolte")[0]).toMatchObject({ min: 90, max: 110, unite: "jours" });
    expect(v("perte_apres_recolte")[0]).toMatchObject({ min: 0.3, max: 0.5 });
    expect(v("duree_conservation")[0]).toMatchObject({ min: 1, max: 3 });
    expect(v("fumure_fond").map((x) => x.min).sort((a, b) => a - b)).toEqual([15, 250]);
    expect(v("fumure_couverture").map((x) => x.joursApresRepere).sort()).toEqual([14, 35]);
    expect(v("densite")).toEqual([]);
    expect(fiche.sources.join(" ")).toContain("DOC-00015");
  });

  it("la base refuse un seuil sans source ou hors de 0 à 1, et un lien en forfait ou d'unités incomparables", async () => {
    const seuil = { code: "ecart_intrants", valeur: 0.2, source: "Source d'essai", date_source: "2026-11-27" };
    expect((await ref("seuils_controles").insert({ ...seuil, source: "" })).error).not.toBeNull();
    expect((await ref("seuils_controles").insert({ ...seuil, valeur: 1.5 })).error).not.toBeNull();
    expect((await ref("seuils_controles").insert({ ...seuil, code: "autre" })).error).not.toBeNull();
    const modele = "00000000-0000-0000-0000-000000000000";
    const lien = { modele_charge_id: modele, variante: "v", code_fiche: "fumure_fond", intrant: "i", unite_modele: "kg", unite_echelle: "ha", unite_fiche: "kg par ha", source: "Source d'essai", date_source: "2026-11-27" };
    expect((await ref("lien_modele_intrant").insert({ ...lien, unite_modele: "forfait", unite_fiche: "forfait par ha" })).error?.message).toContain("check");
    expect((await ref("lien_modele_intrant").insert({ ...lien, unite_fiche: "t par ha" })).error?.message).toContain("check");
  });
});
