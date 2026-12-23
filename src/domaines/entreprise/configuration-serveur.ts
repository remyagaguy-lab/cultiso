/**
 * Écriture de la configuration post-inscription (Phase 2, socle commun) dans le schéma socle.
 * Tout passe par le client de l'utilisateur : la sécurité par ligne et les déclencheurs font foi.
 * Rien d'inventé : ni tâches, ni stocks, ni argent — l'entreprise démarre avec ce que la personne a dit.
 */
import { schema } from "@/core/schema-core";
import { modulesPourIntentions, type CodeIntention, type ConfigurationActivite, type FiliereSaisie, type ModulePersonnel } from "./intentions";
import { allumerModules, enregistrerProfil } from "./profil";

interface Reponse<T> {
  data: T | null;
  error: { message: string } | null;
}

function verifier<T>(r: Reponse<T>, quoi: string): T {
  if (r.error) throw new Error(`${quoi} : ${r.error.message}`);
  return r.data as T;
}

export interface ResultatConfiguration {
  entrepriseId: string | null;
  modules: ModulePersonnel[];
}

/** Enregistre les intentions, le profil (ce qui a été donné), allume les modules personnels et note que la configuration est terminée. */
export async function enregistrerIntentions(
  client: object,
  userId: string,
  intentions: readonly CodeIntention[],
  profil?: { nom?: string; region?: string; ville?: string; quartier?: string },
): Promise<void> {
  await enregistrerProfil(client, userId, {
    ...(profil?.nom !== undefined ? { nom: profil.nom.trim() || null } : {}),
    ...(profil?.region !== undefined ? { region: profil.region.trim() || null } : {}),
    ...(profil?.ville !== undefined ? { ville: profil.ville.trim() || null } : {}),
    ...(profil?.quartier !== undefined ? { quartier: profil.quartier.trim() || null } : {}),
    intentions: [...intentions],
  });
  await allumerModules(client, userId, modulesPourIntentions(intentions));
  // En dernier : si une écriture échoue avant, la configuration reste à terminer.
  await enregistrerProfil(client, userId, { configurationLe: new Date().toISOString() });
}

/**
 * Crée le contexte d'activité choisi (entreprise, boutique ou projet) : l'entreprise, ses
 * sites et ses filières avec leur état. En cas d'échec au milieu, l'entreprise est retirée
 * (suppression en cascade) pour ne pas laisser de moitié.
 */
export async function configurerActivite(
  client: object,
  userId: string,
  intentions: readonly CodeIntention[],
  c: ConfigurationActivite,
  /** Identifiant choisi par l'appareil : si le réseau coupe et qu'on recommence, l'essai précédent est remplacé, jamais doublé. */
  idReserve?: string,
): Promise<ResultatConfiguration> {
  const org = schema(client, "org");
  const exp = schema(client, "exploitation");
  const aUneFiliereEnCours = c.filieres.some((f) => f.etat === "en_cours");
  const statut = c.intentionPrincipale === "I5" ? "en_projet" : aUneFiliereEnCours || c.intentionPrincipale === "I3" ? "active" : "en_projet";

  if (idReserve) {
    const { error } = await org.from("entreprises").delete().eq("id", idReserve).eq("cree_par", userId);
    if (error) throw new Error(`entreprise : ${error.message}`);
  }
  const cree = await org
    .from("entreprises")
    .insert({
      ...(idReserve ? { id: idReserve } : {}),
      nom: c.nom.trim().slice(0, 160),
      statut,
      famille: "entreprise",
      forme: c.forme?.trim() || null,
      region: c.region.trim(),
      ville: c.ville.trim() || null,
      cree_par: userId,
    })
    .select("id")
    .single<{ id: string }>();
  const id = verifier(cree, "entreprise").id;

  try {
    const idsSites: string[] = [];
    for (const brut of c.intentionPrincipale === "I2" ? c.sites : []) {
      const nom = brut.trim();
      if (!nom) continue;
      const r = await exp
        .from("sites")
        .insert({ entreprise_id: id, nom: nom.slice(0, 120), type_site: "ferme", ville: c.ville.trim() || null })
        .select("id")
        .single<{ id: string }>();
      idsSites.push(verifier(r, `site ${nom}`).id);
    }

    const filieres: FiliereSaisie[] =
      c.intentionPrincipale === "I3"
        ? [{ type_activite: "negoce", libelle: c.nom.trim() || "Boutique", etat: "en_cours" }]
        : c.intentionPrincipale === "I2"
          ? c.filieres
          : [];

    for (const f of filieres) {
      const r = await exp
        .from("activites")
        .insert({
          entreprise_id: id,
          type_activite: f.type_activite,
          speculation_code: null,
          libre: true,
          libelle: f.libelle.trim().slice(0, 120),
          etat: f.etat,
          niveau_accompagnement: "guide",
          site_principal_id: idsSites[0] ?? null,
          responsable_id: userId,
        })
        .select("id")
        .single<{ id: string }>();
      const activiteId = verifier(r, `filière ${f.libelle}`).id;
      // Détail facultatif de la filière : un premier cycle avec sa taille, seulement s'il est donné.
      if (f.etat === "en_cours" && f.taille && Number.isFinite(f.taille.valeur) && f.taille.valeur > 0 && f.taille.unite) {
        const cycle = await exp
          .from("cycles")
          .insert({
            entreprise_id: id,
            activite_id: activiteId,
            nom: "Premier cycle",
            statut: "en_cours",
            taille_valeur: f.taille.valeur,
            taille_unite: f.taille.unite,
          })
          .select("id")
          .single<{ id: string }>();
        verifier(cycle, `premier cycle de ${f.libelle}`);
      }
    }

    await enregistrerIntentions(client, userId, intentions);
  } catch (erreur) {
    await org.from("entreprises").delete().eq("id", id);
    throw erreur;
  }

  return { entrepriseId: id, modules: modulesPourIntentions(intentions) };
}

/** Passe une filière de « en projet » à « en cours » (Projets → Gestion), par la fonction de la base. */
export async function lancerFiliere(client: object, activiteId: string): Promise<void> {
  const { error } = await schema(client, "exploitation").rpc("lancer_filiere", { p_activite: activiteId });
  if (error) throw new Error(error.message);
}
