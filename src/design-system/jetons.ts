// GÉNÉRÉ par scripts/ds/generer-jetons.mjs depuis src/design-system/tokens.json. Ne pas modifier à la main.
// Source unique des valeurs du design system Cultiso v1 pour le code TypeScript (thème Ant Design, page /design-system, tests).

export type ThemeId = "light" | "dark";

export const roles = {
  "light": {
    "primary": "#006e28",
    "on-primary": "#ffffff",
    "primary-hover": "#016022",
    "primary-container": "#e1f3e1",
    "on-primary-container": "#002d0a",
    "brand": "#173F31",
    "on-brand": "#F5F2EA",
    "brand-container": "#d5e6df",
    "on-brand-container": "#002c1f",
    "tertiary": "#E0A43A",
    "on-tertiary": "#1A1A1A",
    "tertiary-hover": "#edbf7b",
    "tertiary-container": "#fdefdd",
    "on-tertiary-container": "#513600",
    "accent-leaf": "#3E9B4F",
    "accent-sun": "#E0A43A",
    "on-accent": "#1A1A1A",
    "error": "#ba1a1a",
    "on-error": "#ffffff",
    "error-container": "#ffe9e5",
    "on-error-container": "#510800",
    "success": "#016022",
    "on-success": "#ffffff",
    "success-container": "#e1f3e1",
    "on-success-container": "#002d0a",
    "warning": "#7f5700",
    "on-warning": "#ffffff",
    "warning-container": "#fdebd7",
    "on-warning-container": "#422c00",
    "info": "#31628d",
    "on-info": "#ffffff",
    "info-container": "#e7eef9",
    "on-info-container": "#002842",
    "surface": "#F5F2EA",
    "surface-container-lowest": "#fffcf4",
    "surface-container-low": "#f1eee4",
    "surface-container": "#e6e2d9",
    "on-surface": "#002c1f",
    "on-surface-variant": "#3c4a44",
    "on-surface-muted": "#53615b",
    "outline": "#5f6e68",
    "outline-variant": "#cac6bd",
    "inverse-surface": "#023828",
    "inverse-on-surface": "#f4f0e7",
    "focus-ring": "#006e28",
    "bloc-marque": "#173F31",
    "data-prevu": "#376755",
    "data-reel": "#28883e",
    "data-favorable": "#006e28",
    "data-defavorable": "#ba1a1a",
    "data-serie-1": "#173F31",
    "data-serie-2": "#3E9B4F",
    "data-serie-3": "#E0A43A",
    "data-serie-4": "#4d7ba7",
    "data-serie-5": "#7a776f",
    "origine-reference": "#173F31",
    "origine-estimation": "#5f6e68",
    "origine-ajustee": "#006e28",
    "origine-saisie": "#31628d",
    "origine-cultisia": "#8e6200"
  },
  "dark": {
    "primary": "#9ad59e",
    "on-primary": "#002d0a",
    "primary-hover": "#cdeace",
    "primary-container": "#00531c",
    "on-primary-container": "#e1f3e1",
    "brand": "#173F31",
    "on-brand": "#F5F2EA",
    "brand-container": "#1e4f3e",
    "on-brand-container": "#d5e6df",
    "tertiary": "#E0A43A",
    "on-tertiary": "#1A1A1A",
    "tertiary-hover": "#edbf7b",
    "tertiary-container": "#604100",
    "on-tertiary-container": "#f9debc",
    "accent-leaf": "#3E9B4F",
    "accent-sun": "#E0A43A",
    "on-accent": "#1A1A1A",
    "error": "#ffb4a6",
    "on-error": "#690001",
    "error-container": "#93000c",
    "on-error-container": "#ffdad3",
    "success": "#9ad59e",
    "on-success": "#002d0a",
    "success-container": "#004616",
    "on-success-container": "#cdeace",
    "warning": "#edbf7b",
    "on-warning": "#422c00",
    "warning-container": "#604100",
    "on-warning-container": "#f9debc",
    "info": "#afc9ea",
    "on-info": "#003353",
    "info-container": "#0d4a73",
    "on-info-container": "#d7e4f4",
    "surface": "#0b1f18",
    "surface-container-lowest": "#0b1f18",
    "surface-container-low": "#152a22",
    "surface-container": "#20352c",
    "on-surface": "#f1eee4",
    "on-surface-variant": "#bec9c4",
    "on-surface-muted": "#9fafa8",
    "outline": "#85948d",
    "outline-variant": "#354b42",
    "inverse-surface": "#e6e2d9",
    "inverse-on-surface": "#20352c",
    "focus-ring": "#9ad59e",
    "bloc-marque": "#1e4f3e",
    "data-prevu": "#accebf",
    "data-reel": "#63be6f",
    "data-favorable": "#9ad59e",
    "data-defavorable": "#ffb4a6",
    "data-serie-1": "#accebf",
    "data-serie-2": "#63be6f",
    "data-serie-3": "#E0A43A",
    "data-serie-4": "#84afdf",
    "data-serie-5": "#aeaba2",
    "origine-reference": "#accebf",
    "origine-estimation": "#9fafa8",
    "origine-ajustee": "#9ad59e",
    "origine-saisie": "#afc9ea",
    "origine-cultisia": "#E0A43A"
  }
} as const;

export type RoleCouleur = keyof typeof roles.light;

export const marque = {
  "encre": "#173F31",
  "vif": "#3E9B4F",
  "or": "#E0A43A",
  "coton": "#F5F2EA",
  "noir": "#1A1A1A"
} as const;

export const gammes = {
  "vert": {
    "10": "#002201",
    "15": "#002d0a",
    "20": "#003911",
    "25": "#004616",
    "30": "#00531c",
    "35": "#016022",
    "40": "#006e28",
    "45": "#157b32",
    "50": "#28883e",
    "60": "#46a356",
    "70": "#63be6f",
    "80": "#9ad59e",
    "90": "#cdeace",
    "94": "#e1f3e1",
    "95": "#e6f5e6",
    "96": "#ebf7eb",
    "98": "#f2fcf2",
    "99": "#f5fff5"
  },
  "foret": {
    "10": "#002116",
    "15": "#002c1f",
    "20": "#023828",
    "25": "#114333",
    "30": "#1e4f3e",
    "35": "#2a5b49",
    "40": "#376755",
    "45": "#437461",
    "50": "#4f816e",
    "60": "#699b87",
    "70": "#82b6a1",
    "80": "#accebf",
    "90": "#d5e6df",
    "94": "#e6f0ec",
    "95": "#eaf3ef",
    "96": "#eef5f2",
    "98": "#f4fbf8",
    "99": "#f7fefb"
  },
  "nuit": {
    "10": "#0b1f18",
    "15": "#152a22",
    "20": "#20352c",
    "25": "#2a4037",
    "30": "#354b42",
    "35": "#41574e",
    "40": "#4d635a",
    "45": "#587066",
    "50": "#657c72",
    "60": "#7e968c",
    "70": "#98b1a6",
    "80": "#b9cac3",
    "90": "#dce4e1",
    "94": "#eaefed",
    "95": "#edf2f0",
    "96": "#f1f4f3",
    "98": "#f7faf9",
    "99": "#fafdfb"
  },
  "or": {
    "10": "#261900",
    "15": "#342300",
    "20": "#422c00",
    "25": "#513600",
    "30": "#604100",
    "35": "#6f4c00",
    "40": "#7f5700",
    "45": "#8e6200",
    "50": "#9f6e00",
    "60": "#be8618",
    "70": "#dca036",
    "80": "#edbf7b",
    "90": "#f9debc",
    "94": "#fdebd7",
    "95": "#fdefdd",
    "96": "#fef2e4",
    "98": "#fff8f1",
    "99": "#fffcf8"
  },
  "lin": {
    "10": "#1e1b15",
    "15": "#28261f",
    "20": "#333029",
    "25": "#3e3b34",
    "30": "#49473f",
    "35": "#55524a",
    "40": "#615e56",
    "45": "#6d6a62",
    "50": "#7a776f",
    "60": "#949088",
    "70": "#aeaba2",
    "80": "#cac6bd",
    "90": "#e6e2d9",
    "94": "#f1eee4",
    "95": "#f4f0e7",
    "96": "#f7f3ea",
    "98": "#fdf9f0",
    "99": "#fffcf4"
  },
  "mousse": {
    "10": "#121e19",
    "15": "#1c2823",
    "20": "#26332e",
    "25": "#313e39",
    "30": "#3c4a44",
    "35": "#48554f",
    "40": "#53615b",
    "45": "#5f6e68",
    "50": "#6c7a74",
    "60": "#85948d",
    "70": "#9fafa8",
    "80": "#bec9c4",
    "90": "#dee4e1",
    "94": "#ebefed",
    "95": "#eff1f0",
    "96": "#f2f4f3",
    "98": "#f8faf9",
    "99": "#fbfdfc"
  },
  "rouge": {
    "10": "#390c00",
    "15": "#510800",
    "20": "#690001",
    "25": "#7d0108",
    "30": "#93000c",
    "35": "#a90010",
    "40": "#ba1a1a",
    "45": "#ca2d25",
    "50": "#da3d30",
    "60": "#fa5a48",
    "70": "#ff8a76",
    "80": "#ffb4a6",
    "90": "#ffdad3",
    "94": "#ffe9e5",
    "95": "#ffede9",
    "96": "#fff0ee",
    "98": "#fff8f6",
    "99": "#fffbfb"
  },
  "bleu": {
    "10": "#001d32",
    "15": "#002842",
    "20": "#003353",
    "25": "#003e64",
    "30": "#0d4a73",
    "35": "#215680",
    "40": "#31628d",
    "45": "#3f6e9a",
    "50": "#4d7ba7",
    "60": "#6894c3",
    "70": "#84afdf",
    "80": "#afc9ea",
    "90": "#d7e4f4",
    "94": "#e7eef9",
    "95": "#ebf1fa",
    "96": "#eff4fb",
    "98": "#f6faff",
    "99": "#fafcff"
  }
} as const;

export const usages: Readonly<Record<string, string>> = {
  "primary": "Action principale : boutons pleins, liens actifs, état sélectionné. Texte dessus : on-primary.",
  "on-primary": "Texte et icônes sur primary.",
  "primary-hover": "Survol et appui de primary.",
  "primary-container": "Fond vert léger : bouton tonal, sélection douce, puce active.",
  "on-primary-container": "Texte sur primary-container.",
  "brand": "Vert encre du logo (#173F31) : bandeaux de marque, en-têtes, pied de page. Texte dessus : on-brand.",
  "on-brand": "Coton sur brand : texte et logo en version inversée.",
  "brand-container": "Teinte claire de l'encre : encarts de marque, citations, en-têtes de tableau.",
  "on-brand-container": "Texte sur brand-container.",
  "tertiary": "Or du soleil (#E0A43A) : l'appel à l'action unique de la vue. Texte toujours foncé (on-tertiary), jamais blanc (2,2:1).",
  "on-tertiary": "Texte sur tertiary : noir #1A1A1A.",
  "tertiary-hover": "Survol de tertiary.",
  "tertiary-container": "Fond or léger : mise en avant d'un résultat, d'une récolte, d'une suggestion de Cultisia.",
  "on-tertiary-container": "Texte sur tertiary-container.",
  "accent-leaf": "Vert feuille du logo (#3E9B4F) : graphisme, pictogrammes, séries de graphiques. Jamais du texte sur fond clair (3,1:1).",
  "accent-sun": "Or du logo : point soleil, pastilles, repères. Jamais du texte sur fond clair (2,0:1).",
  "on-accent": "Texte posé sur un accent (rare : pastille chiffrée).",
  "error": "Erreur bloquante, valeur invalide, dépassement de budget. Toujours avec une icône ou un texte.",
  "on-error": "Texte sur error.",
  "error-container": "Fond d'alerte d'erreur.",
  "on-error-container": "Texte sur error-container.",
  "success": "Opération réussie, écart favorable.",
  "on-success": "Texte sur success.",
  "success-container": "Fond d'alerte de succès.",
  "on-success-container": "Texte sur success-container.",
  "warning": "Attention : échéance proche, écart à surveiller. Ocre foncé, distinct de l'or de marque.",
  "on-warning": "Texte sur warning.",
  "warning-container": "Fond d'alerte d'attention.",
  "on-warning-container": "Texte sur warning-container.",
  "info": "Information neutre, aide, donnée saisie par l'utilisateur.",
  "on-info": "Texte sur info.",
  "info-container": "Fond d'alerte d'information.",
  "on-info-container": "Texte sur info-container.",
  "surface": "Fond de page : le coton du logo (#F5F2EA) en clair, la nuit verte en sombre.",
  "surface-container-lowest": "Cartes et champs posés sur surface (niveau 0).",
  "surface-container-low": "Niveau 1 : zones groupées, barres latérales.",
  "surface-container": "Niveau 2 : en-têtes de tableau, puces, squelettes.",
  "on-surface": "Texte principal sur toutes les surfaces.",
  "on-surface-variant": "Texte secondaire : descriptions, valeurs de tableau.",
  "on-surface-muted": "Métadonnées, aides, mentions (14 px minimum).",
  "outline": "Contour des champs et des contrôles (3:1 minimum sur surface).",
  "outline-variant": "Séparateurs et bordures de carte : décoratifs, jamais seuls porteurs d'un sens.",
  "inverse-surface": "Toasts et infobulles.",
  "inverse-on-surface": "Texte sur inverse-surface.",
  "focus-ring": "Anneau de focus clavier : 2 px, décalé de 2 px.",
  "bloc-marque": "Grands aplats de marque dans les illustrations et la couverture : encre en clair, forêt 30 en nuit (l'encre s'y confondrait avec le fond).",
  "data-prevu": "Graphiques : le prévu (Projets), en trait ou en aplat clair.",
  "data-reel": "Graphiques : le réel (Gestion).",
  "data-favorable": "Écart favorable (dépense sous le budget, rendement au-dessus).",
  "data-defavorable": "Écart défavorable (dépassement, retard).",
  "data-serie-1": "Série 1 des graphiques à catégories.",
  "data-serie-2": "Série 2.",
  "data-serie-3": "Série 3.",
  "data-serie-4": "Série 4.",
  "data-serie-5": "Série 5.",
  "origine-reference": "Provenance d'un chiffre : référence validée par un expert.",
  "origine-estimation": "Provenance : estimation (moyenne de référence non ajustée).",
  "origine-ajustee": "Provenance : ajustée au terrain.",
  "origine-saisie": "Provenance : saisie par l'utilisateur.",
  "origine-cultisia": "Provenance : proposée par Cultisia (à confirmer)."
};

export const espacement = {
  "space-0": "0px",
  "space-1": "4px",
  "space-2": "8px",
  "space-3": "12px",
  "space-4": "16px",
  "space-5": "20px",
  "space-6": "24px",
  "space-8": "32px",
  "space-10": "40px",
  "space-12": "48px",
  "space-16": "64px"
} as const;
export const rayons = {
  "radius-tag": "4px",
  "radius-control": "8px",
  "radius-card": "12px",
  "radius-panel": "16px",
  "radius-sheet": "28px",
  "radius-full": "9999px"
} as const;
export const ombres = {
  "elev-1": {
    "light": "0 1px 2px rgba(23,63,49,0.10), 0 1px 3px 1px rgba(23,63,49,0.06)",
    "dark": "0 1px 2px rgba(0,0,0,0.40), 0 1px 3px 1px rgba(0,0,0,0.20)"
  },
  "elev-2": {
    "light": "0 1px 2px rgba(23,63,49,0.10), 0 2px 6px 2px rgba(23,63,49,0.08)",
    "dark": "0 1px 2px rgba(0,0,0,0.40), 0 2px 6px 2px rgba(0,0,0,0.25)"
  },
  "elev-3": {
    "light": "0 4px 8px 3px rgba(23,63,49,0.10), 0 1px 3px rgba(23,63,49,0.10)",
    "dark": "0 4px 8px 3px rgba(0,0,0,0.30), 0 1px 3px rgba(0,0,0,0.40)"
  },
  "elev-4": {
    "light": "0 8px 12px 6px rgba(23,63,49,0.10), 0 4px 4px rgba(23,63,49,0.10)",
    "dark": "0 8px 12px 6px rgba(0,0,0,0.30), 0 4px 4px rgba(0,0,0,0.40)"
  }
} as const;
export const durees = {
  "duree-etat": "150ms",
  "duree-apparition": "250ms",
  "duree-transition": "400ms"
} as const;
export const courbes = {
  "courbe-standard": "cubic-bezier(0.2, 0, 0, 1)",
  "courbe-entree": "cubic-bezier(0.05, 0.7, 0.1, 1)",
  "courbe-sortie": "cubic-bezier(0.3, 0, 0.8, 0.15)"
} as const;
export const tailles = {
  "cible-tactile": "44px",
  "cible-min": "36px",
  "cible-grande": "48px",
  "texte-controle": "16px",
  "texte-petit": "14px",
  "icone-controle": "20px",
  "icone-nav": "22px",
  "case-icone": "36px",
  "coche": "22px",
  "barre-espaces": "56px",
  "barre-haute": "52px",
  "contenu-max": "1152px",
  "lecture-max": "70ch",
  "focus-largeur": "2px"
} as const;
/** Mêmes tailles à la souris (écran d'au moins 768 px) : seules celles qui changent. */
export const taillesSouris = {
  "cible-tactile": "32px",
  "cible-min": "28px",
  "cible-grande": "40px",
  "texte-controle": "14px",
  "texte-petit": "13px",
  "icone-controle": "16px",
  "icone-nav": "20px",
  "case-icone": "32px",
  "coche": "18px",
  "barre-haute": "48px"
} as const;
export const logoJetons = {
  "logo-epaisseur": "22",
  "logo-jour": "14",
  "logo-point": "14",
  "logo-zone": "0.5",
  "logo-min-symbole": "16px",
  "logo-min-complet": "24px"
} as const;
export const motifJetons = {
  "motif-filigrane": "0.08",
  "motif-discret": "0.16",
  "motif-present": "0.32",
  "motif-plein": "1",
  "motif-taille-carte": "40px",
  "motif-taille-ecran": "64px",
  "motif-taille-affiche": "110px",
  "motif-trait": "1.6px"
} as const;

export const familles = {
  "display": "\"Plus Jakarta Sans\", \"Inter\", system-ui, sans-serif",
  "sans": "\"Inter\", system-ui, -apple-system, \"Segoe UI\", sans-serif"
} as const;

export interface StyleTypo {
  name: string;
  family: "display" | "sans";
  fontSize: string;
  lineHeight: string;
  fontWeight: number;
  letterSpacing?: string;
  sample: string;
  usage: string;
}

export const styles: readonly StyleTypo[] = [
  {
    "name": "display-lg",
    "family": "display",
    "fontSize": "56px",
    "lineHeight": "60px",
    "fontWeight": 700,
    "letterSpacing": "-0.02em",
    "sample": "L'agrobusiness sans improvisation",
    "usage": "Accroche de page d'accueil, une fois par page."
  },
  {
    "name": "display-md",
    "family": "display",
    "fontSize": "44px",
    "lineHeight": "48px",
    "fontWeight": 700,
    "letterSpacing": "-0.015em",
    "sample": "Décider, financer, conduire",
    "usage": "Accroche de section marketing."
  },
  {
    "name": "headline-lg",
    "family": "display",
    "fontSize": "32px",
    "lineHeight": "40px",
    "fontWeight": 700,
    "letterSpacing": "-0.01em",
    "sample": "Mon projet de tomate",
    "usage": "Titre de page (h1)."
  },
  {
    "name": "headline-md",
    "family": "display",
    "fontSize": "28px",
    "lineHeight": "36px",
    "fontWeight": 700,
    "sample": "Budget de la campagne",
    "usage": "Titre de section (h2)."
  },
  {
    "name": "headline-sm",
    "family": "display",
    "fontSize": "24px",
    "lineHeight": "32px",
    "fontWeight": 600,
    "sample": "Itinéraire technique",
    "usage": "Sous-section (h3)."
  },
  {
    "name": "title-lg",
    "family": "display",
    "fontSize": "22px",
    "lineHeight": "28px",
    "fontWeight": 600,
    "sample": "Plan vérifié par un expert",
    "usage": "Titre de carte, de modale."
  },
  {
    "name": "title-md",
    "family": "display",
    "fontSize": "18px",
    "lineHeight": "26px",
    "fontWeight": 600,
    "sample": "Dépenses du mois",
    "usage": "Titre de liste, de bloc."
  },
  {
    "name": "title-sm",
    "family": "display",
    "fontSize": "16px",
    "lineHeight": "24px",
    "fontWeight": 600,
    "sample": "Semis en pépinière",
    "usage": "Petit titre, intitulé de ligne forte."
  },
  {
    "name": "body-lg",
    "family": "sans",
    "fontSize": "18px",
    "lineHeight": "28px",
    "fontWeight": 400,
    "sample": "Cultiso calcule ce que coûte, rapporte et risque votre projet avant le premier semis.",
    "usage": "Paragraphe d'introduction."
  },
  {
    "name": "body-md",
    "family": "sans",
    "fontSize": "16px",
    "lineHeight": "24px",
    "fontWeight": 400,
    "sample": "Texte courant : 16 px minimum sur téléphone, 70 caractères par ligne au plus.",
    "usage": "Texte courant."
  },
  {
    "name": "body-sm",
    "family": "sans",
    "fontSize": "14px",
    "lineHeight": "20px",
    "fontWeight": 400,
    "sample": "Référence validée par un expert Cultiso, mise à jour en mars 2027.",
    "usage": "Aides, métadonnées, mentions : 14 px, jamais en dessous."
  },
  {
    "name": "label-lg",
    "family": "sans",
    "fontSize": "16px",
    "lineHeight": "24px",
    "fontWeight": 600,
    "sample": "Enregistrer le budget",
    "usage": "Bouton, onglet."
  },
  {
    "name": "label-md",
    "family": "sans",
    "fontSize": "14px",
    "lineHeight": "20px",
    "fontWeight": 600,
    "sample": "Surface cultivée",
    "usage": "Libellé de champ, puce."
  },
  {
    "name": "label-sm",
    "family": "sans",
    "fontSize": "12px",
    "lineHeight": "16px",
    "fontWeight": 600,
    "letterSpacing": "0.04em",
    "sample": "RÉFÉRENCE VALIDÉE",
    "usage": "Badge, surtitre en capitales (12 px, le plus petit texte permis)."
  },
  {
    "name": "data-xl",
    "family": "sans",
    "fontSize": "40px",
    "lineHeight": "44px",
    "fontWeight": 650,
    "letterSpacing": "-0.01em",
    "sample": "2 450 000 FCFA",
    "usage": "Chiffre clé d'un tableau de bord. Chiffres tabulaires (cs-num)."
  },
  {
    "name": "data-lg",
    "family": "sans",
    "fontSize": "28px",
    "lineHeight": "32px",
    "fontWeight": 600,
    "sample": "+ 12,4 %",
    "usage": "Chiffre de carte, écart."
  },
  {
    "name": "data-md",
    "family": "sans",
    "fontSize": "16px",
    "lineHeight": "24px",
    "fontWeight": 500,
    "sample": "185 000 FCFA",
    "usage": "Montant dans un tableau, aligné à droite."
  }
];

function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}

/** Rapport de contraste WCAG entre deux couleurs « #rrggbb ». */
export function contraste(a: string, b: string): number {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}
