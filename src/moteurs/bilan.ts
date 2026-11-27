// Bilan prévisionnel au format SYSCOHADA révisé (M9, canevas ANPGF §10.9) : moteur pur, tiré des grilles mensuelles de M1 et de M6.
//
// Un bilan à la fin de chaque année de l'horizon :
// - ACTIF : immobilisations nettes (actifs biologiques, corporelles, incorporelles, apports en nature), actif circulant (ici la seule trésorerie positive),
//   trésorerie-actif ;
// - PASSIF : capitaux propres (capital = apports en espèces et en nature avec pièce, résultat cumulé, prélèvements du ménage au compte de l'exploitant,
//   subventions d'investissement non encore reprises), dettes financières (encours de M6), trésorerie-passif (découvert quand la caisse est négative) ;
// - contrôle actif = passif : un écart au-delà de l'arrondi est un contrôle bloquant (jamais masqué par un poste d'ajustement).
//
// Hors activités ordinaires (HAO) : la reprise des subventions d'investissement est un produit HAO (compte 865) ; la reprise des subventions d'exploitation est
// un produit d'exploitation. Le moteur donne les deux séparément.
//
// Ce que ce moteur ne modélise pas, et le dit : stocks, créances clients et dettes fournisseurs (les flux sont encaissés et décaissés le mois même : le besoin en fonds
// de roulement est porté par la trésorerie), impôt sur le résultat (M8), valeur résiduelle, cessions. Les apports en nature ne sont pas amortis (terrain ou bien
// durable supposé conservé). Aucune valeur de référence : la durée de vie vient des lignes d'investissement.
import { z } from "zod";
import { fcfa, somme, valider, VERSION_MOTEURS } from "./commun";

export const CATEGORIES_IMMOBILISATION = ["biologique", "corporelle", "incorporelle"] as const;
export type CategorieImmobilisation = (typeof CATEGORIES_IMMOBILISATION)[number];

const tableau = z.array(z.number());

export const schemaBilan = z.object({
  horizonMois: z.number().int().min(1).max(120),
  /** Investissements : achats et renouvellements mois par mois (index 0 = démarrage), tels que la grille de M1 les porte. */
  immobilisations: z
    .array(
      z.object({
        id: z.string().min(1),
        libelle: z.string().min(1),
        categorie: z.enum(CATEGORIES_IMMOBILISATION).default("corporelle"),
        dureeVieAns: z.number().positive(),
        mensuel: tableau,
      }),
    )
    .default([]),
  /** Apport en espèces (au capital) et apports en nature retenus (avec pièce) : valeur d'entrée au capital et à l'actif. */
  apportEspeces: z.number().min(0).default(0),
  apportsNature: z.array(z.object({ libelle: z.string().min(1), valeur: z.number().min(0), categorie: z.enum(CATEGORIES_IMMOBILISATION).default("corporelle") })).default([]),
  /** Flux de financement mois par mois (`calculerFinancement().mois`) : encours de dette, subventions encaissées et reprises. */
  financement: z
    .array(
      z.object({
        mois: z.number().int().min(0),
        encours: z.number(),
        subventionsEncaissees: z.number().min(0),
        subventionsInvestissementEncaissees: z.number().min(0),
        repriseSubventions: z.number().min(0),
        repriseSubventionsInvestissement: z.number().min(0),
      }),
    )
    .default([]),
  /** Trésorerie cumulée en fin de mois (index 0 à N), financement et prélèvements du ménage compris (`tresorerieMensuelle[].cumul`). */
  tresorerieCumul: tableau,
  /** Par année : résultat de l'exercice et prélèvements nets du ménage (années 1 à A). */
  exercices: z.array(z.object({ an: z.number().int().min(1), resultat: z.number(), prelevementsNets: z.number() })),
});
export type EntreeBilan = z.input<typeof schemaBilan>;

export interface LigneBilan {
  libelle: string;
  montant: number;
}

export interface ExerciceBilan {
  an: number;
  /** Mois de la grille où se clôt l'exercice (12 × an, ou la fin de l'horizon). */
  moisCloture: number;
  actif: {
    immobilise: { biologiques: number; corporelles: number; incorporelles: number; apportsEnNature: number; total: number };
    circulant: { stocks: number; creances: number; total: number };
    tresorerieActif: number;
    total: number;
  };
  passif: {
    capitauxPropres: { capital: number; resultatCumule: number; prelevementsExploitant: number; subventionsInvestissement: number; total: number };
    dettesFinancieres: number;
    dettesCirculantes: number;
    tresoreriePassif: number;
    total: number;
  };
  /** Actif − passif, à l'arrondi près : doit rester nul. */
  ecart: number;
  equilibre: boolean;
  /** Compte de résultat de l'exercice, partie hors activités ordinaires. */
  hao: { produitsReprisesSubventionsInvestissement: number; produitsSubventionsExploitation: number };
}

export interface ControleBilan {
  code: "BILAN_DESEQUILIBRE" | "TRESORERIE_PASSIVE" | "STOCKS_CREANCES_NON_MODELISES" | "APPORT_NATURE_NON_AMORTI" | "ACTIFS_BIOLOGIQUES_NON_DECLARES";
  niveau: "info" | "alerte" | "bloquant";
  valeurs: Record<string, number | number[] | string>;
  message: string;
}

export interface ResultatBilan {
  versionMoteur: string;
  exercices: ExerciceBilan[];
  controles: ControleBilan[];
  lecture: string[];
}

const mt = (x: number): string => String(fcfa(x)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

/** Valeur nette comptable en fin de mois `m` d'un investissement : achats moins amortissements linéaires mensuels (même formule que la grille de M1). */
function valeurNette(mensuel: readonly number[], dureeMois: number, m: number): number {
  let net = 0;
  for (let k = 0; k <= m && k < mensuel.length; k++) {
    const achat = mensuel[k];
    if (!achat) continue;
    // Amortissement des mois k + 1 à m, un douzième de durée par mois (le dernier mois peut être partiel).
    let amorti = 0;
    for (let j = k + 1; j <= m; j++) {
      const reste = dureeMois - (j - k - 1);
      if (reste <= 0) break;
      amorti += (achat / dureeMois) * Math.min(1, reste);
    }
    net += achat - amorti;
  }
  return net;
}

export function calculerBilan(entree: EntreeBilan): ResultatBilan {
  const e = valider(schemaBilan, entree, "bilan");
  const N = e.horizonMois;
  const controles: ControleBilan[] = [];
  const lecture: string[] = [];
  const fin = (m: number) => e.financement.find((x) => x.mois === m);
  const exercices: ExerciceBilan[] = [];
  let resultatCumule = 0;
  let prelevementsCumules = 0;
  const natureParCategorie = (c: CategorieImmobilisation) => somme(e.apportsNature.filter((a) => a.categorie === c).map((a) => a.valeur));
  const capitalNature = somme(e.apportsNature.map((a) => a.valeur));

  for (const ex of [...e.exercices].sort((a, b) => a.an - b.an)) {
    const cloture = Math.min(ex.an * 12, N);
    if (ex.an * 12 - 11 > N) break;
    resultatCumule += ex.resultat;
    prelevementsCumules += ex.prelevementsNets;
    const net = (c: CategorieImmobilisation) => somme(e.immobilisations.filter((i) => i.categorie === c).map((i) => valeurNette(i.mensuel, i.dureeVieAns * 12, cloture)));
    const biologiques = net("biologique");
    const corporelles = net("corporelle");
    const incorporelles = net("incorporelle");
    const apportsEnNature = capitalNature;
    const totalImmobilise = biologiques + corporelles + incorporelles + apportsEnNature;
    const caisse = e.tresorerieCumul[cloture] ?? 0;
    const tresorerieActif = Math.max(caisse, 0);
    const tresoreriePassif = Math.max(-caisse, 0);

    // Subventions d'investissement au bilan : encaissées (totalité) moins reprises au résultat depuis le début.
    const jusque = e.financement.filter((x) => x.mois <= cloture);
    const subvInvestissement = somme(jusque.map((x) => x.subventionsInvestissementEncaissees)) - somme(jusque.map((x) => x.repriseSubventionsInvestissement));
    // Une subvention d'exploitation encaissée mais pas encore rattachée au résultat est un produit constaté d'avance (dette circulante).
    const subvExploitationDiffere = somme(jusque.map((x) => x.subventionsEncaissees - x.subventionsInvestissementEncaissees)) - somme(jusque.map((x) => x.repriseSubventions - x.repriseSubventionsInvestissement));
    const dette = fin(cloture)?.encours ?? 0;
    const capital = e.apportEspeces + capitalNature;
    const capitauxPropres = capital + resultatCumule - prelevementsCumules + subvInvestissement;

    const totalActif = totalImmobilise + tresorerieActif;
    const totalPassif = capitauxPropres + dette + subvExploitationDiffere + tresoreriePassif;
    const ecart = totalActif - totalPassif;
    const tolerance = 0.5 * cloture + 1;
    const anneeMois = (an: number) => e.financement.filter((x) => x.mois > (an - 1) * 12 && x.mois <= Math.min(an * 12, N));
    exercices.push({
      an: ex.an,
      moisCloture: cloture,
      actif: {
        immobilise: { biologiques: fcfa(biologiques), corporelles: fcfa(corporelles), incorporelles: fcfa(incorporelles), apportsEnNature: fcfa(apportsEnNature), total: fcfa(totalImmobilise) },
        circulant: { stocks: 0, creances: 0, total: 0 },
        tresorerieActif: fcfa(tresorerieActif),
        total: fcfa(totalActif),
      },
      passif: {
        capitauxPropres: { capital: fcfa(capital), resultatCumule: fcfa(resultatCumule), prelevementsExploitant: fcfa(-prelevementsCumules), subventionsInvestissement: fcfa(subvInvestissement), total: fcfa(capitauxPropres) },
        dettesFinancieres: fcfa(dette),
        dettesCirculantes: fcfa(subvExploitationDiffere),
        tresoreriePassif: fcfa(tresoreriePassif),
        total: fcfa(totalPassif),
      },
      ecart: fcfa(ecart),
      equilibre: Math.abs(ecart) <= tolerance,
      hao: {
        produitsReprisesSubventionsInvestissement: fcfa(somme(anneeMois(ex.an).map((x) => x.repriseSubventionsInvestissement))),
        produitsSubventionsExploitation: fcfa(somme(anneeMois(ex.an).map((x) => x.repriseSubventions - x.repriseSubventionsInvestissement))),
      },
    });
  }

  const desequilibres = exercices.filter((x) => !x.equilibre);
  if (desequilibres.length > 0) {
    controles.push({
      code: "BILAN_DESEQUILIBRE",
      niveau: "bloquant",
      valeurs: { annees: desequilibres.map((x) => x.an), ecarts: desequilibres.map((x) => x.ecart) },
      message: `Le bilan ne s'équilibre pas aux années ${desequilibres.map((x) => x.an).join(", ")} (écart de ${desequilibres.map((x) => mt(x.ecart)).join(", ")} FCFA) : ne le joins pas au dossier avant d'avoir trouvé la cause.`,
    });
  }
  const decouverts = exercices.filter((x) => x.passif.tresoreriePassif > 0);
  if (decouverts.length > 0) {
    controles.push({
      code: "TRESORERIE_PASSIVE",
      niveau: "alerte",
      valeurs: { annees: decouverts.map((x) => x.an), montants: decouverts.map((x) => x.passif.tresoreriePassif) },
      message: `À la clôture des années ${decouverts.map((x) => x.an).join(", ")}, la caisse est négative (${decouverts.map((x) => mt(x.passif.tresoreriePassif)).join(", ")} FCFA) : elle apparaît au passif comme un découvert que personne n'a prévu. Il faut le financer.`,
    });
  }
  controles.push({
    code: "STOCKS_CREANCES_NON_MODELISES",
    niveau: "info",
    valeurs: {},
    message: "Le bilan ne contient ni stocks, ni créances clients, ni dettes fournisseurs : les ventes sont encaissées et les achats payés le mois même, et le besoin en fonds de roulement est porté par la trésorerie. À préciser avec l'expert-comptable.",
  });
  if (capitalNature > 0) {
    controles.push({
      code: "APPORT_NATURE_NON_AMORTI",
      niveau: "info",
      valeurs: { valeur: capitalNature },
      message: `L'apport en nature (${mt(capitalNature)} FCFA) est inscrit à l'actif sans amortissement, comme un bien qui ne s'use pas (un terrain par exemple). S'il s'use, dis-le pour qu'il soit amorti.`,
    });
  }
  if (e.immobilisations.length > 0 && !e.immobilisations.some((i) => i.categorie === "biologique") && natureParCategorie("biologique") === 0) {
    controles.push({
      code: "ACTIFS_BIOLOGIQUES_NON_DECLARES",
      niveau: "info",
      valeurs: {},
      message: "Aucun investissement n'est classé en actif biologique (plantations, cheptel reproducteur). S'il y en a, indique-le : ils se présentent à part au bilan SYSCOHADA.",
    });
  }
  if (exercices.length > 0) {
    const a = exercices[exercices.length - 1];
    lecture.push(`Au bout de l'année ${a.an}, ton entreprise possède ${mt(a.actif.total)} FCFA (matériel, installations et caisse) et ses capitaux propres sont de ${mt(a.passif.capitauxPropres.total)} FCFA ; elle doit encore ${mt(a.passif.dettesFinancieres)} FCFA.`);
  }
  return { versionMoteur: VERSION_MOTEURS, exercices, controles, lecture };
}
