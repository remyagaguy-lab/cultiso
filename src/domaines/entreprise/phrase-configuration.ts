/**
 * La configuration « racontée » (Phase 2) : une phrase simple, comprise par mots-clés,
 * pré-remplit les intentions, les filières, la région et la ville. Rien n'est enregistré
 * tant que la personne n'a pas vérifié les écrans. Lecture volontairement déterministe :
 * elle reconnaît ce qu'elle connaît, ne devine rien, et laisse tout corriger.
 */
import type { CodeIntention, EtatFiliere, FiliereSaisie, TypeActivite } from "./intentions";

export interface LecturePhrase {
  intentions: CodeIntention[];
  filieres: FiliereSaisie[];
  region?: string;
  ville?: string;
  /** Ce qui a été reconnu dans la phrase, pour que l'écran le dise sans le masquer. */
  echos: string[];
}

function normaliser(texte: string): string {
  return texte
    .replace(/œ/g, "oe")
    .replace(/æ/g, "ae")
    .replace(/['’]/g, " ")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
}

function motPresent(texte: string, mot: string): boolean {
  const m = normaliser(mot).replace(/[.*+?^${}()|[\]\\]/g, "\\$&").replace(/ /g, "\\s+");
  return new RegExp(`(?:^|[^a-z0-9])${m}(?:[^a-z0-9]|$)`).test(texte);
}

function unDesMots(texte: string, mots: readonly string[]): string | null {
  return mots.find((m) => motPresent(texte, m)) ?? null;
}

export const REGIONS: ReadonlyArray<{ mot: string; libelle: string }> = [
  { mot: "maritime", libelle: "Maritime" },
  { mot: "plateaux", libelle: "Plateaux" },
  { mot: "centrale", libelle: "Centrale" },
  { mot: "kara", libelle: "Kara" },
  { mot: "savanes", libelle: "Savanes" },
];

export const VILLES: ReadonlyArray<{ mot: string; libelle: string }> = [
  { mot: "lome", libelle: "Lomé" },
  { mot: "tsevie", libelle: "Tsévié" },
  { mot: "kpalime", libelle: "Kpalimé" },
  { mot: "atakpame", libelle: "Atakpamé" },
  { mot: "notse", libelle: "Notsé" },
  { mot: "aneho", libelle: "Aného" },
  { mot: "keve", libelle: "Kévé" },
  { mot: "sokode", libelle: "Sokodé" },
  { mot: "dapaong", libelle: "Dapaong" },
];

/** Cultures reconnues → libellé de filière. Le premier mot trouvé dans chaque ligne suffit. */
export const CULTURES: ReadonlyArray<{ mots: readonly string[]; libelle: string }> = [
  { mots: ["tomate"], libelle: "Tomate" },
  { mots: ["mais"], libelle: "Maïs" },
  { mots: ["manioc"], libelle: "Manioc" },
  { mots: ["riz"], libelle: "Riz" },
  { mots: ["oignon"], libelle: "Oignon" },
  { mots: ["piment"], libelle: "Piment" },
  { mots: ["arachide"], libelle: "Arachide" },
  { mots: ["gombo"], libelle: "Gombo" },
  { mots: ["igname"], libelle: "Igname" },
  { mots: ["banane"], libelle: "Banane" },
  { mots: ["ananas"], libelle: "Ananas" },
  { mots: ["cacao"], libelle: "Cacao" },
  { mots: ["cafe"], libelle: "Café" },
  { mots: ["soja"], libelle: "Soja" },
  { mots: ["niebe"], libelle: "Niébé" },
  { mots: ["sesame"], libelle: "Sésame" },
  { mots: ["coton"], libelle: "Coton" },
  { mots: ["maraichage", "legume", "legumes"], libelle: "Légumes" },
  { mots: ["cereale", "cereales"], libelle: "Céréales" },
];

export const ELEVAGES: ReadonlyArray<{ mots: readonly string[]; libelle: string }> = [
  { mots: ["poule", "poules", "pondeuse", "pondeuses", "oeufs", "oeuf"], libelle: "Poules pondeuses" },
  { mots: ["poulet", "poulets", "volaille", "volailles"], libelle: "Poulet de chair" },
  { mots: ["porc", "porcs", "cochon", "cochons"], libelle: "Porc" },
  { mots: ["boeuf", "boeufs", "bovin", "bovins", "vache", "vaches"], libelle: "Bovins" },
  { mots: ["mouton", "moutons", "brebis"], libelle: "Moutons" },
  { mots: ["chevre", "chevres"], libelle: "Chèvres" },
  { mots: ["lapin", "lapins"], libelle: "Lapins" },
  { mots: ["dinde", "dindes"], libelle: "Dindes" },
];

export const PISCICULTURE: ReadonlyArray<{ mots: readonly string[]; libelle: string }> = [
  { mots: ["tilapia", "tilapias"], libelle: "Tilapia" },
  { mots: ["poisson", "poissons"], libelle: "Poissons" },
  { mots: ["pisciculture", "etang", "etangs", "bassin", "bassins"], libelle: "Pisciculture" },
];

export const TRANSFORMATION: ReadonlyArray<{ mots: readonly string[]; libelle: string }> = [
  { mots: ["gari"], libelle: "Gari" },
  { mots: ["attieke"], libelle: "Attiéké" },
  { mots: ["huile"], libelle: "Huile" },
  { mots: ["jus"], libelle: "Jus" },
  { mots: ["savon"], libelle: "Savon" },
  { mots: ["fumage", "fume"], libelle: "Produits fumés" },
  { mots: ["transformation", "transformer"], libelle: "Transformation" },
];

export function lirePhraseConfiguration(phrase: string): LecturePhrase {
  const t = normaliser(phrase);
  const intentions = new Set<CodeIntention>();
  const filieres: FiliereSaisie[] = [];
  const echos: string[] = [];
  const ajouter = (type: TypeActivite, libelle: string) => {
    if (filieres.some((f) => f.type_activite === type && f.libelle === libelle)) return;
    filieres.push({ type_activite: type, libelle, etat: "en_cours" });
  };

  for (const c of CULTURES) if (unDesMots(t, c.mots)) ajouter("vegetal", c.libelle);
  for (const e of ELEVAGES) if (unDesMots(t, e.mots)) ajouter("animal", e.libelle);
  for (const p of PISCICULTURE) if (unDesMots(t, p.mots)) ajouter("halieutique", p.libelle);
  for (const tr of TRANSFORMATION) if (unDesMots(t, tr.mots)) ajouter("transformation", tr.libelle);

  if (filieres.length > 0 || unDesMots(t, ["cultiver", "cultive", "culture", "elever", "eleve", "elevage", "produire", "produis", "exploitation", "ferme", "gerer mon activite", "mon activite"])) {
    intentions.add("I2");
  }
  if (unDesMots(t, ["restaurant", "hotel", "cantine", "supermarche", "grossiste", "commerce"])) intentions.add("I4");
  if (unDesMots(t, ["vendre", "vends", "vente"])) intentions.add("I3");
  if (unDesMots(t, ["livrer", "livraison", "livreur"])) intentions.add("I8");
  if (unDesMots(t, ["me lancer", "mon projet", "un projet", "projet de", "trouver une idee", "cherche une idee"])) intentions.add("I5");
  if (unDesMots(t, ["acheter pour moi", "ma famille", "pour la maison", "consommer", "manger"])) intentions.add("I1");
  if (unDesMots(t, ["me former", "formation", "formations", "apprendre"])) intentions.add("I6");
  if (unDesMots(t, ["travail saisonnier", "travaux saisonniers", "mission saisonniere", "saisonnier", "saisonniers"])) intentions.add("I7");
  if (unDesMots(t, ["invitation", "invite par", "invitee par", "on m a invite"])) intentions.add("I9");
  if (unDesMots(t, ["banque", "bailleur", "bailleurs", "je represente", "expert"])) intentions.add("I10");

  const enProjet = Boolean(unDesMots(t, ["en projet", "projet", "bientot", "plus tard", "j aimerais", "jaimerais", "je voudrais", "je compte"]));
  for (const f of filieres) f.etat = (enProjet ? "en_projet" : "en_cours") as EtatFiliere;

  const region = REGIONS.find((r) => motPresent(t, r.mot));
  const ville = VILLES.find((v) => motPresent(t, v.mot));
  if (region) echos.push(`région ${region.libelle}`);
  if (ville) echos.push(`ville ${ville.libelle}`);
  if (intentions.size > 0) echos.push(`${intentions.size} intention${intentions.size > 1 ? "s" : ""}`);
  if (filieres.length > 0) echos.push(`${filieres.length} filière${filieres.length > 1 ? "s" : ""}`);

  return {
    intentions: [...intentions],
    filieres,
    ...(region ? { region: region.libelle } : {}),
    ...(ville ? { ville: ville.libelle } : {}),
    echos,
  };
}
