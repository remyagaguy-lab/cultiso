/**
 * Les seuls montants en FCFA qu'un guide ou une fiche peut écrire. Un chiffre absent d'ici fait échouer `montants.test.ts`.
 * On n'ajoute une valeur que si elle vient d'un relevé publié et daté, ou d'un calcul fait à partir de ces relevés.
 * Coûts sans relevé fiable au Togo (terrain, journées, semences, aliment, poussins...) : aucun montant, le lecteur met le sien.
 */
export const RELEVES: Record<string, number[]> = {
  "PAM, prix de détail d'octobre 2026, médiane par région : maïs blanc": [181, 147, 146, 160, 142],
  "PAM, prix de détail d'octobre 2026, médiane par région : soja": [369, 299, 362, 296, 346],
  "PAM, prix de détail d'octobre 2026, médiane par région : gari": [396, 315, 298, 370, 435],
  "PAM, maïs, Maritime, octobre 2025 et juin 2026": [272, 192],
  "PAM, moyennes de janvier à octobre, 2025 et 2026 : soja et maïs": [477, 314, 312, 160],
  "IFDC, 2026 : sac de 50 kg de NPK 15-15-15 ou d'urée, prix fixe national": [18_000],
};

/** Obtenus en multipliant ou en soustrayant les relevés ci-dessus. L'arrondi est annoncé dans le texte (« environ »). */
export const CALCULES: Record<string, number> = {
  "deux sacs d'engrais": 2 * 18_000,
  "engrais au kilo": 18_000 / 50,
  "37,5 kg d'engrais": 37.5 * 360,
  "kilo utile, NPK": 18_000 / 22.5,
  "kilo utile, urée (arrondi)": Math.round(18_000 / 23),
  "maïs, Centrale, champ courant": 840 * 146,
  "maïs, Centrale, bon champ": 2_400 * 146,
  "soja, Centrale, champ courant": 600 * 362,
  "soja, Centrale, bon champ": 1_480 * 362,
  "maïs, Kara, champ courant": 840 * 160,
  "maïs, Maritime, 1 000 kg": 1_000 * 181,
  "maïs, Maritime, hausse de 22 % (arrondi)": Math.round(181 * 1.22),
  "l'écart de cette hausse sur 1 000 kg (arrondi au millier)": Math.round((181 * 0.22 * 1_000) / 1_000) * 1_000,
  "50 kg abîmés (arrondi au millier)": Math.round((50 * 181 * 1.22) / 1_000) * 1_000,
  "maïs, Maritime, 840 kg": 840 * 181,
  "maïs, Maritime, 1 440 kg": 1_440 * 181,
  "maïs, Maritime, 2 400 kg": 2_400 * 181,
  "maïs, bol de 2,5 kg (arrondi)": Math.floor((2.5 * 181) / 10) * 10,
  "maïs, sac de 100 kg": 100 * 181,
  "gari, écart Savanes et Centrale": 435 - 298,
  "gari, écart sur 400 kg": 400 * 137,
  "gari, écart sur 1 500 kg": 1_500 * 137,
  "gari, Maritime, 100 kg": 100 * 396,
  "gari, Maritime, 125 kg": 125 * 396,
  "soja, Kara, sac de 104 kg": 104 * 296,
  "soja, Kara, bol de 2,4 kg (arrondi)": Math.round(2.4 * 296),
  "soja, Kara, 4 kg": 4 * 296,
  "maïs, Plateaux, 840 kg": 840 * 147,
  "maïs, Plateaux, moins un cinquième": 117.6,
  "maïs, Plateaux, mauvaise année (arrondi)": Math.round((560 * 117.6) / 100) * 100,
  "maïs, Plateaux, 1 000 kg": 1_000 * 147,
  "maïs, Plateaux, hausse de 29 % (arrondi)": Math.round(147 * 1.29),
  "950 kg après cette hausse (arrondi au millier)": Math.round((950 * 147 * 1.29) / 1_000) * 1_000,
  "l'écart avec une vente en octobre": 180_000 - 147_000,
  "maïs, Maritime, octobre 2025, 1 000 kg": 1_000 * 272,
  "maïs, Maritime, juin 2026, 1 000 kg": 1_000 * 192,
  "maïs, Maritime, juin 2026, 900 kg": 900 * 192,
  "perte au kilo, puis sur 1 000 kg": 272 - 192,
  "perte sur 1 000 kg": 80 * 1_000,
  "perte avec 100 kg gâtés": 272_000 - 172_800,
};
