/**
 * Les cadres de l'application (INTERFACES-PAR-TYPE-D-UTILISATEUR.md §3) : cinq onglets au plus, Cultisia au milieu.
 * On n'invente pas un cadre par métier : le métier décide de ce qui est dedans, le cadre reste le même.
 * Données pures, testées sans rendu.
 */
import type { CleEspace } from "./navigation";

export type NomCoquille = "moi" | "entreprise" | "financeur" | "programme" | "expert" | "equipe";
export type IconeCoquille = CleEspace | "cuisine" | "moi" | "dossiers" | "portefeuille" | "rapports" | "missions" | "agenda" | "gains" | "verifications" | "supervision";

export interface LienCoquille {
  href: string;
  libelle: string;
  exact?: boolean;
}

export interface EspaceCoquille {
  cle: string;
  nom: string;
  href: string;
  icone: IconeCoquille;
  prefixes: string[];
  liens: LienCoquille[];
}

export type NomAutreCoquille = Exclude<NomCoquille, "entreprise">;

const cultisia: EspaceCoquille = { cle: "cultisia", nom: "Cultisia", href: "/cultisia", icone: "cultisia", prefixes: ["/cultisia"], liens: [{ href: "/cultisia", libelle: "Conversation", exact: true }] };

/** « Entreprise » garde ses cinq espaces dans `navigation.ts`. */
export const COQUILLES: Record<NomAutreCoquille, EspaceCoquille[]> = {
  moi: [
    { cle: "accueil", nom: "Accueil", href: "/moi", icone: "accueil", prefixes: ["/moi", "/accueil"], liens: [{ href: "/moi", libelle: "Vue d'ensemble", exact: true }] },
    {
      cle: "marche",
      nom: "Marché",
      href: "/marche/catalogue",
      icone: "marche",
      prefixes: ["/marche", "/livreur"],
      liens: [
        { href: "/marche/catalogue", libelle: "Place de marché" },
        { href: "/marche/commandes", libelle: "Mes achats" },
        { href: "/marche/prix", libelle: "Cours des prix" },
        { href: "/livreur", libelle: "Livrer" },
      ],
    },
    cultisia,
    { cle: "cuisine", nom: "Cuisine", href: "/moi/cuisine", icone: "cuisine", prefixes: ["/moi/cuisine"], liens: [{ href: "/moi/cuisine", libelle: "Qu'est-ce que je cuisine ?" }] },
    {
      cle: "moi",
      nom: "Mon espace",
      href: "/moi/evoluer",
      icone: "moi",
      prefixes: ["/moi/evoluer", "/moi/travail", "/moi/formations", "/moi/releves", "/moi/suivis", "/moi/devenir"],
      liens: [
        { href: "/moi/evoluer", libelle: "Faire plus" },
        { href: "/moi/travail", libelle: "Travail" },
        { href: "/moi/formations", libelle: "Formations" },
        { href: "/moi/releves", libelle: "Relevés de prix" },
        { href: "/moi/suivis", libelle: "Mes suivis" },
        { href: "/moi/devenir", libelle: "Partenaire ou expert" },
      ],
    },
  ],
  financeur: [
    { cle: "accueil", nom: "Accueil", href: "/partenaire", icone: "accueil", prefixes: ["/partenaire", "/accueil"], liens: [{ href: "/partenaire", libelle: "Vue d'ensemble", exact: true }] },
    { cle: "dossiers", nom: "Dossiers", href: "/partenaire/dossiers", icone: "dossiers", prefixes: ["/partenaire/dossiers"], liens: [{ href: "/partenaire/dossiers", libelle: "Dossiers reçus" }] },
    cultisia,
    { cle: "portefeuille", nom: "Portefeuille", href: "/partenaire/suivis", icone: "portefeuille", prefixes: ["/partenaire/suivis"], liens: [{ href: "/partenaire/suivis", libelle: "Entreprises suivies" }] },
    { cle: "rapports", nom: "Rapports", href: "/partenaire/rapports", icone: "rapports", prefixes: ["/partenaire/rapports"], liens: [{ href: "/partenaire/rapports", libelle: "Rapport du jour" }] },
  ],
  programme: [
    { cle: "accueil", nom: "Accueil", href: "/partenaire", icone: "accueil", prefixes: ["/partenaire", "/accueil"], liens: [{ href: "/partenaire", libelle: "Vue d'ensemble", exact: true }] },
    {
      cle: "programmes",
      nom: "Programmes",
      href: "/partenaire/programmes",
      icone: "dossiers",
      prefixes: ["/partenaire/programmes", "/partenaire/formations"],
      liens: [
        { href: "/partenaire/programmes", libelle: "Programmes et indicateurs" },
        { href: "/partenaire/formations", libelle: "Formations" },
      ],
    },
    cultisia,
    { cle: "beneficiaires", nom: "Bénéficiaires", href: "/partenaire/suivis", icone: "portefeuille", prefixes: ["/partenaire/suivis"], liens: [{ href: "/partenaire/suivis", libelle: "Bénéficiaires" }] },
    { cle: "rapports", nom: "Rapports", href: "/partenaire/rapports", icone: "rapports", prefixes: ["/partenaire/rapports"], liens: [{ href: "/partenaire/rapports", libelle: "Rapport du jour" }] },
  ],
  expert: [
    { cle: "accueil", nom: "Accueil", href: "/expert", icone: "accueil", prefixes: ["/expert", "/accueil"], liens: [{ href: "/expert", libelle: "Vue d'ensemble", exact: true }] },
    { cle: "missions", nom: "Missions", href: "/expert/missions", icone: "missions", prefixes: ["/expert/missions"], liens: [{ href: "/expert/missions", libelle: "Mes missions" }] },
    cultisia,
    { cle: "agenda", nom: "Agenda", href: "/expert/agenda", icone: "agenda", prefixes: ["/expert/agenda"], liens: [{ href: "/expert/agenda", libelle: "Visites et entretiens" }] },
    { cle: "gains", nom: "Gains", href: "/expert/gains", icone: "gains", prefixes: ["/expert/gains"], liens: [{ href: "/expert/gains", libelle: "Honoraires et avis" }] },
  ],
  equipe: [
    { cle: "accueil", nom: "Accueil", href: "/equipe", icone: "accueil", prefixes: ["/equipe", "/accueil"], liens: [{ href: "/equipe", libelle: "Vue d'ensemble", exact: true }] },
    { cle: "verifications", nom: "Vérifications", href: "/equipe/verifications", icone: "verifications", prefixes: ["/equipe/verifications"], liens: [{ href: "/equipe/verifications", libelle: "À vérifier" }] },
    cultisia,
    {
      cle: "supervision",
      nom: "Supervision",
      href: "/equipe/supervision",
      icone: "supervision",
      prefixes: ["/equipe/supervision", "/equipe/releves"],
      liens: [
        { href: "/equipe/supervision", libelle: "Récoltes à venir" },
        { href: "/equipe/releves", libelle: "Relevés de prix" },
      ],
    },
    { cle: "studio", nom: "Studio", href: "/admin", icone: "rapports", prefixes: ["/admin"], liens: [{ href: "/admin", libelle: "Administration du site" }] },
  ],
};

const sous = (chemin: string, prefixe: string) => chemin === prefixe || chemin.startsWith(`${prefixe}/`);

/** Un cadre se reconnaît à ses pages ; les pages communes (Marché, Cultisia, Compte) gardent le cadre d'où l'on vient. */
export function coquilleDe(
  chemin: string,
  compte: { passagesOuverts: boolean; genrePartenaire: "financeur" | "programme" | null; aUneEntreprise: boolean; derniere: NomCoquille | null },
): NomCoquille {
  if (sous(chemin, "/equipe")) return "equipe";
  if (sous(chemin, "/expert")) return "expert";
  if (sous(chemin, "/moi")) return compte.passagesOuverts ? "moi" : "entreprise";
  if (compte.genrePartenaire) return sous(chemin, "/partenaire") || compte.derniere === null || compte.derniere === "entreprise" || ["financeur", "programme"].includes(compte.derniere) || sous(chemin, "/accueil") ? compte.genrePartenaire : compte.derniere;
  if (sous(chemin, "/gestion") || sous(chemin, "/projets")) return "entreprise";
  if (sous(chemin, "/accueil")) return compte.aUneEntreprise || !compte.passagesOuverts ? "entreprise" : "moi";
  const derniere = compte.derniere && !["financeur", "programme"].includes(compte.derniere) ? compte.derniere : null;
  if (derniere && (derniere !== "moi" || compte.passagesOuverts)) return derniere;
  return compte.aUneEntreprise || !compte.passagesOuverts ? "entreprise" : "moi";
}

/** Les onglets ouverts d'un cadre. Une rubrique fermée n'est pas montrée ; un onglet dont la page d'entrée est fermée prend la suivante. */
export function espacesDeCoquille(nom: NomAutreCoquille, ouvert: (adresse: string) => boolean): EspaceCoquille[] {
  return COQUILLES[nom].flatMap((e) => {
    const liens = e.liens.filter((l) => ouvert(l.href));
    return liens.length === 0 ? [] : [{ ...e, liens, href: ouvert(e.href) ? e.href : liens[0].href }];
  });
}

/** L'onglet actif : le préfixe le plus long l'emporte. */
export function espaceDansCoquille(espaces: readonly EspaceCoquille[], chemin: string): EspaceCoquille | undefined {
  let choisi: EspaceCoquille | undefined;
  let longueur = 0;
  for (const e of espaces) for (const p of e.prefixes) if (sous(chemin, p) && p.length > longueur) [choisi, longueur] = [e, p.length];
  return choisi;
}

/** Les noms trop longs pour la barre se coupent à la syllabe, au lieu de finir par des points. */
const CESURES: Record<string, string> = { Vérifications: "Vérifi\u00ADcations", Supervision: "Super\u00ADvision", Bénéficiaires: "Bénéfi\u00ADciaires", Portefeuille: "Porte\u00ADfeuille", Programmes: "Program\u00ADmes" };
export const avecCesure = (nom: string) => CESURES[nom] ?? nom;
