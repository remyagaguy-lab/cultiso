// Chargement de la démo « Domaine de Kloto » dans la base, pour le seul compte qui la présente.
// - La clé de service ne sert qu'à ce qu'un compte ne peut pas faire : le statut « demo » et la remise à zéro.
// - Tout le reste est écrit avec la session du propriétaire (les droits de la base s'appliquent) ; les simulations
//   passent par les services de Cultiplan.
// - Les dates sont relatives à aujourd'hui. Relancer le script efface la démo et la recharge.
import type { SupabaseClient } from "@supabase/supabase-js";
import { ajouterAtelier, type ClientBase } from "@/core/exploitation";
import { ecrireBudgetCycle } from "@/modules/exploitation/budget-cycle";
import donnees from "@/lib/demo/donnees/entreprise-demo.json";
import calculs from "@/lib/demo/donnees/entreprise-demo.calculs.json";
import type { CalculsDemo, EntrepriseDemo } from "@/lib/demo/types";
import { dupliquerPlan, genererPlan } from "@/modules/cultiplan/service";
import type { Database } from "@/types/supabase";

const DEMO = donnees as unknown as EntrepriseDemo;

const TYPE_SITE: Record<string, string> = { ferme: "ferme", parcelle: "parcelle", batiment: "batiment_elevage", entrepot: "entrepot", unite_transformation: "atelier", boutique: "boutique" };
const TYPE_COMPTE: Record<string, string> = { "cpt-caisse": "caisse", "cpt-momo": "mobile_money", "cpt-banque": "banque" };
const TYPE_OPERATION = { depense: "depense", recette: "recette", observation: "observation", transfert_interne: "cession_interne" } as const;
const ETAT_TACHE = { terminee: "faite", en_cours: "en_cours", a_faire: "a_faire" } as const;
/** Activité de la démo → spéculation du référentiel (absente : activité libre). */
const SPECULATION: Record<string, string> = { "act-tomate": "tomate", "act-poulet": "poulet_chair", "act-gari": "gari" };
/** Ateliers simulés, dans les unités du référentiel. */
const SIMULATION = [
  { speculationCode: "tomate", taille: 1 },
  { speculationCode: "poulet_chair", taille: 500 },
];

export interface OptionsDemo {
  /** Client à la clé de service. */
  service: SupabaseClient<Database>;
  /** Client connecté avec le compte propriétaire de la démo. */
  proprietaire: ClientBase;
  proprietaireId: string;
  aujourdhui?: Date;
}

export interface BilanDemo {
  entrepriseId: string;
  sites: number;
  activites: number;
  cycles: number;
  taches: number;
  operations: number;
  plans: number;
  /** Ce qui n'a pas pu être chargé, et pourquoi. */
  remarques: string[];
}

function verifier<T>(reponse: { data: T; error: { message: string } | null }, quoi: string): NonNullable<T> {
  if (reponse.error) throw new Error(`${quoi} : ${reponse.error.message}`);
  return reponse.data as NonNullable<T>;
}

export async function chargerDemo({ service, proprietaire, proprietaireId, aujourdhui = new Date() }: OptionsDemo): Promise<BilanDemo> {
  const jour = (n: number) => new Date(aujourdhui.getTime() + n * 86_400_000).toISOString().slice(0, 10);
  const remarques: string[] = [];
  const org = service.schema("org");

  // Remise à zéro : seule la démo de ce compte est effacée.
  verifier(await org.from("entreprises").delete().eq("statut", "demo").eq("cree_par", proprietaireId).select("id"), "remise à zéro");
  const entreprise = verifier(
    await org
      .from("entreprises")
      .insert({
        nom: DEMO.entreprise.nom,
        statut: "demo",
        cree_par: proprietaireId,
        forme: null,
        region: DEMO.entreprise.localisation.region,
        ville: DEMO.entreprise.localisation.ville,
      })
      .select("id")
      .single(),
    "entreprise",
  );
  const entrepriseId = entreprise.id;
  verifier(await org.from("membres").insert({ entreprise_id: entrepriseId, user_id: proprietaireId, role: "proprietaire" }), "propriétaire");

  const lieux = proprietaire.schema("exploitation");
  const sites = new Map<string, string>();
  // Les parents d'abord : la démo les liste avant leurs enfants.
  for (const s of DEMO.sites) {
    const cree = verifier(
      await lieux
        .from("sites")
        .insert({
          entreprise_id: entrepriseId,
          parent_id: s.parent_id ? sites.get(s.parent_id) : null,
          nom: s.nom,
          type_site: TYPE_SITE[s.type] ?? "autre",
          unite_production: s.type !== "ferme",
          surface_ha: s.surface_ha ?? null,
          ville: s.ville ?? null,
          note: s.note ?? null,
        })
        .select("id")
        .single(),
      `site ${s.nom}`,
    );
    sites.set(s.id, cree.id);
  }

  // Le profil de départ (sept repères), tel que le moteur l'a calculé : une réponse de l'entreprise, lue par « Le point avec toi ».
  const profilFeux = (calculs as unknown as CalculsDemo).profil_feux as unknown as Database["exploitation"]["Tables"]["contexte_terrain"]["Insert"]["valeur"];
  verifier(await lieux.from("contexte_terrain").insert({ entreprise_id: entrepriseId, cle: "profil_feux", valeur: profilFeux }), "profil de départ");

  const codes = verifier(await proprietaire.schema("ref").from("speculations").select("code").in("code", Object.values(SPECULATION)), "référentiel");
  const connus = new Set(codes.map((c) => c.code));
  const activites = new Map<string, string>();
  for (const a of DEMO.activites) {
    const code = SPECULATION[a.id] && connus.has(SPECULATION[a.id]) ? SPECULATION[a.id] : null;
    const cree = verifier(
      await lieux
        .from("activites")
        .insert({
          entreprise_id: entrepriseId,
          type_activite: a.type_activite,
          speculation_code: code,
          libelle: a.nom,
          libre: code === null,
          niveau_accompagnement: a.niveau_accompagnement,
          libelle_cycle: a.libelle_cycle,
          site_principal_id: sites.get(a.site_id) ?? null,
        })
        .select("id")
        .single(),
      `activité ${a.nom}`,
    );
    activites.set(a.id, cree.id);
  }

  const argent = proprietaire.schema("ops");
  const comptes = new Map<string, string>();
  for (const c of DEMO.finances.comptes) {
    const cree = verifier(
      await argent
        .from("comptes")
        .insert({ entreprise_id: entrepriseId, nom: c.libelle, type_compte: TYPE_COMPTE[c.id] ?? "caisse", solde_initial: c.solde_fcfa, ouvert_le: jour(-120) })
        .select("id")
        .single(),
      `compte ${c.libelle}`,
    );
    comptes.set(c.id, cree.id);
  }

  let nbCycles = 0;
  let nbTaches = 0;
  let nbOperations = 0;
  for (const c of DEMO.cycles) {
    const activiteId = activites.get(c.activite_id);
    if (!activiteId) continue;
    const cycle = verifier(
      await lieux
        .from("cycles")
        .insert({
          entreprise_id: entrepriseId,
          activite_id: activiteId,
          nom: c.nom,
          statut: c.statut === "cloture" ? "termine" : "en_cours",
          debut: jour(c.debut_jour),
          fin_prevue: jour(c.fin_prevue_jour),
          fin_reelle: c.statut === "cloture" ? jour(c.fin_prevue_jour) : null,
          bilan: c.bilan ? (c.bilan as unknown as NonNullable<Database["exploitation"]["Tables"]["cycles"]["Insert"]["bilan"]>) : null,
        })
        .select("id")
        .single(),
      `cycle ${c.nom}`,
    );
    nbCycles++;

    // Le budget prévu du cycle : un plan lancé et figé, dont les lignes sont les charges et les revenus du cycle.
    let lignesBudget = new Map<string, string>();
    if (c.lignes_charges?.length || c.lignes_revenus?.length) {
      const activite = DEMO.activites.find((a) => a.id === c.activite_id)!;
      const code = SPECULATION[activite.id] && connus.has(SPECULATION[activite.id]) ? SPECULATION[activite.id] : null;
      const budget = await ecrireBudgetCycle(proprietaire, {
        titre: `${activite.nom} · ${c.nom}`,
        entrepriseId,
        activite: { id: activiteId, type_activite: activite.type_activite, libelle: activite.nom, speculation_code: code, libre: code === null },
        taille: c.taille,
        budget: { charges: c.lignes_charges ?? [], revenus: c.lignes_revenus ?? [] },
      });
      verifier(await lieux.from("cycles").update({ reference_id: budget.referenceId }).eq("id", cycle.id).select("id"), `budget de ${c.nom}`);
      lignesBudget = budget.lignesCharge;
    }
    if (c.taches?.length) {
      verifier(
        await argent.from("taches").insert(
          c.taches.map((t) => ({
            entreprise_id: entrepriseId,
            activite_id: activiteId,
            cycle_id: cycle.id,
            ordre: t.ordre,
            titre: t.titre,
            categorie: t.categorie,
            debut: jour(t.debut_jour),
            duree_jours: t.duree_jours,
            etat: ETAT_TACHE[t.etat],
            criticite: t.criticite === "critique" ? "critique" : "normale",
            note: t.note ?? null,
          })),
        ),
        `tâches de ${c.nom}`,
      );
      nbTaches += c.taches.length;
    }
    if (c.operations?.length) {
      verifier(
        await argent.from("operations").insert(
          c.operations.map((o) => ({
            entreprise_id: entrepriseId,
            activite_id: activiteId,
            cycle_id: cycle.id,
            type_operation: TYPE_OPERATION[o.type],
            date_operation: jour(o.jour),
            libelle: o.libelle,
            montant: o.montant ?? null,
            compte_id: o.type === "depense" || o.type === "recette" ? (comptes.get("cpt-caisse") ?? null) : null,
            plan_ligne_id: o.ligne_cle ? (lignesBudget.get(o.ligne_cle) ?? null) : null,
            note: o.note ?? null,
            source: "demo",
          })),
        ),
        `opérations de ${c.nom}`,
      );
      nbOperations += c.operations.length;
    }
  }

  // Les simulations, par les services : les chiffres sont ceux des moteurs et du référentiel.
  let plans = 0;
  const speculations = verifier(await proprietaire.schema("ref").from("speculations").select("code, unite_echelle").in("code", SIMULATION.map((s) => s.speculationCode)), "référentiel");
  const unites = new Map(speculations.map((s) => [s.code, s.unite_echelle]));
  const simulables = SIMULATION.filter((s) => unites.has(s.speculationCode));
  if (simulables.length === 0) {
    remarques.push("Aucune simulation : le référentiel ne connaît pas ces spéculations (importer le référentiel d'abord).");
  } else {
    for (const s of simulables) await ajouterAtelier(proprietaire, entrepriseId, { ...s, unite: unites.get(s.speculationCode)! });
    const plan = await genererPlan(proprietaire, entrepriseId, { titre: "Tomate de contre-saison et bandes de poulets" }, { aujourdhui });
    await dupliquerPlan(proprietaire, plan.id, "Et si le prix de vente baisse ?");
    plans = 2;
  }
  remarques.push("Non chargés (pas encore d'écran qui les lise en base) : équipe, stocks, matériel, terrain, boutique et demandes d'expert.");

  return { entrepriseId, sites: sites.size, activites: activites.size, cycles: nbCycles, taches: nbTaches, operations: nbOperations, plans, remarques };
}
