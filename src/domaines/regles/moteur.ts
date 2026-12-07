/**
 * Moteur unique des règles « Quand -> Alors » de Cultiso.
 * Pur : il reçoit des règles et des mesures, il rend des alertes à ouvrir avec une clé de dédoublonnage.
 * L'écriture des alertes, l'envoi des messages et la planification restent au service (src/domaines/terrain/service.ts).
 */

export type Operateur = "<" | "<=" | ">" | ">=";
export type Agregat = "derniere" | "moyenne" | "somme" | "min" | "max";
export type Gravite = "info" | "attention" | "urgent";

export interface Regle {
  id: string;
  site_id: string | null;
  nom: string;
  grandeur: string;
  agregat: Agregat;
  fenetre_heures: number;
  operateur: Operateur;
  seuil: number;
  gravite: Gravite;
  message: string;
  conseil: string | null;
  active: boolean;
}

export interface Mesure {
  site_id: string;
  grandeur: string;
  valeur: number;
  observe_le: string;
  statut?: "brut" | "valide" | "rejete";
}

export interface AlerteAOuvrir {
  origine: "regle" | "meteo" | "satellite" | "appareil" | "modele";
  regle_id: string | null;
  site_id: string | null;
  gravite: Gravite;
  titre: string;
  message: string;
  conseil: string | null;
  grandeur: string | null;
  valeur: number | null;
  /** Même clé = même alerte : une seule reste ouverte tant qu'elle n'est pas traitée. */
  cle: string;
  donnees: Record<string, unknown>;
}

export function comparer(valeur: number, operateur: Operateur, seuil: number): boolean {
  switch (operateur) {
    case "<":
      return valeur < seuil;
    case "<=":
      return valeur <= seuil;
    case ">":
      return valeur > seuil;
    case ">=":
      return valeur >= seuil;
  }
}

export function agreger(mesures: Mesure[], agregat: Agregat): number | null {
  if (mesures.length === 0) return null;
  const valeurs = mesures.map((m) => m.valeur);
  switch (agregat) {
    case "derniere":
      return mesures.reduce((a, b) => (b.observe_le > a.observe_le ? b : a)).valeur;
    case "moyenne":
      return valeurs.reduce((a, b) => a + b, 0) / valeurs.length;
    case "somme":
      return valeurs.reduce((a, b) => a + b, 0);
    case "min":
      return Math.min(...valeurs);
    case "max":
      return Math.max(...valeurs);
  }
}

const arrondi = (v: number) => Math.round(v * 100) / 100;

/** Remplace {valeur} et {seuil} dans le message d'une règle. */
export function remplir(gabarit: string, valeur: number, seuil: number): string {
  return gabarit.replaceAll("{valeur}", arrondi(valeur).toLocaleString("fr-FR")).replaceAll("{seuil}", seuil.toLocaleString("fr-FR"));
}

/**
 * Évalue les règles actives sur les mesures (valeurs rejetées ignorées), site par site.
 * Une règle sans site s'applique à chaque site qui a des mesures de sa grandeur.
 */
export function evaluer(regles: Regle[], mesures: Mesure[], maintenant: Date): AlerteAOuvrir[] {
  const alertes: AlerteAOuvrir[] = [];
  const valides = mesures.filter((m) => m.statut !== "rejete" && Number.isFinite(m.valeur));
  for (const r of regles) {
    if (!r.active) continue;
    const debut = new Date(maintenant.getTime() - r.fenetre_heures * 3_600_000).toISOString();
    const fin = maintenant.toISOString();
    const candidates = valides.filter(
      (m) => m.grandeur === r.grandeur && m.observe_le > debut && m.observe_le <= fin && (r.site_id === null || m.site_id === r.site_id),
    );
    const parSite = new Map<string, Mesure[]>();
    for (const m of candidates) parSite.set(m.site_id, [...(parSite.get(m.site_id) ?? []), m]);
    for (const [site, liste] of parSite) {
      const valeur = agreger(liste, r.agregat);
      if (valeur === null || !comparer(valeur, r.operateur, r.seuil)) continue;
      alertes.push({
        origine: "regle",
        regle_id: r.id,
        site_id: site,
        gravite: r.gravite,
        titre: r.nom,
        message: remplir(r.message, valeur, r.seuil),
        conseil: r.conseil,
        grandeur: r.grandeur,
        valeur: arrondi(valeur),
        cle: `regle:${r.id}:${site}`,
        donnees: { agregat: r.agregat, fenetre_heures: r.fenetre_heures, mesures: liste.length },
      });
    }
  }
  return alertes;
}

/** Règles prêtes à poser, rédigées simplement ; le gérant ajuste le seuil. */
export interface ModeleRegle extends Omit<Regle, "id" | "site_id" | "active"> {
  code: string;
  pour: string;
}

export const MODELES_REGLES: ModeleRegle[] = [
  {
    code: "sol_sec", pour: "Maraîchage et cultures irriguées", nom: "Sol trop sec", grandeur: "humidite_sol_pct", agregat: "derniere", fenetre_heures: 24,
    operateur: "<", seuil: 25, gravite: "urgent", message: "Le sol est sec : humidité {valeur} % (seuil {seuil} %).",
    conseil: "Arrose ce soir ou demain tôt, puis vérifie que les goutteurs ne sont pas bouchés.",
  },
  {
    code: "sol_engorge", pour: "Cultures sensibles à l'excès d'eau", nom: "Sol gorgé d'eau", grandeur: "humidite_sol_pct", agregat: "moyenne", fenetre_heures: 48,
    operateur: ">", seuil: 45, gravite: "attention", message: "Le sol reste gorgé d'eau depuis deux jours ({valeur} %).",
    conseil: "Coupe l'arrosage et ouvre les rigoles : les racines étouffent dans un sol saturé.",
  },
  {
    code: "chaleur_poulailler", pour: "Volailles", nom: "Chaleur dans le bâtiment", grandeur: "temperature_c", agregat: "max", fenetre_heures: 3,
    operateur: ">=", seuil: 32, gravite: "urgent", message: "Il fait {valeur} °C dans le bâtiment (seuil {seuil} °C).",
    conseil: "Ouvre les côtés, ajoute des abreuvoirs d'eau fraîche, ne nourris pas aux heures chaudes.",
  },
  {
    code: "ammoniac", pour: "Volailles et porcs", nom: "Air chargé en ammoniac", grandeur: "ammoniac_air_ppm", agregat: "moyenne", fenetre_heures: 6,
    operateur: ">", seuil: 25, gravite: "attention", message: "Ammoniac à {valeur} ppm dans le bâtiment.",
    conseil: "Change ou sèche la litière et améliore l'aération.",
  },
  {
    code: "oxygene_bas", pour: "Pisciculture", nom: "Oxygène trop bas dans l'eau", grandeur: "oxygene_dissous_mgl", agregat: "min", fenetre_heures: 6,
    operateur: "<", seuil: 3, gravite: "urgent", message: "L'oxygène de l'eau est tombé à {valeur} mg/L.",
    conseil: "Arrête de nourrir, lance l'aérateur ou renouvelle l'eau tout de suite.",
  },
  {
    code: "eau_chaude", pour: "Pisciculture", nom: "Eau trop chaude", grandeur: "temperature_eau_c", agregat: "max", fenetre_heures: 6,
    operateur: ">", seuil: 32, gravite: "attention", message: "L'eau atteint {valeur} °C.",
    conseil: "Réduis la ration et apporte de l'eau fraîche si possible.",
  },
  {
    code: "pluie_forte", pour: "Toutes les parcelles", nom: "Forte pluie relevée", grandeur: "pluie_mm", agregat: "somme", fenetre_heures: 24,
    operateur: ">=", seuil: 40, gravite: "attention", message: "{valeur} mm tombés en 24 heures.",
    conseil: "Vérifie l'écoulement de l'eau et les bas-fonds ; reporte les traitements.",
  },
  {
    code: "vigueur_faible", pour: "Cultures en place", nom: "Vigueur faible vue du ciel", grandeur: "ndvi", agregat: "derniere", fenetre_heures: 720,
    operateur: "<", seuil: 0.3, gravite: "info", message: "La vigueur de la parcelle est faible (indice {valeur}).",
    conseil: "Va voir la parcelle : levée ratée, manque d'eau ou d'engrais, ou récolte faite ?",
  },
];

/** Alertes de la météo prévue (sans règle posée par l'utilisateur). */
export function alertesMeteo(
  siteId: string,
  jours: Array<{ date: string; pluie_mm: number | null; temperature_max_c: number | null; vent_max_ms: number | null }>,
): AlerteAOuvrir[] {
  const alertes: AlerteAOuvrir[] = [];
  for (const j of jours.slice(0, 3)) {
    if ((j.pluie_mm ?? 0) >= 30) {
      alertes.push({
        origine: "meteo", regle_id: null, site_id: siteId, gravite: "attention", titre: "Forte pluie annoncée",
        message: `Environ ${Math.round(j.pluie_mm ?? 0)} mm prévus le ${new Date(`${j.date}T12:00:00`).toLocaleDateString("fr-FR")}.`,
        conseil: "Ne traite pas et n'épands pas d'engrais la veille ; dégage les rigoles.",
        grandeur: "pluie_prevue_mm", valeur: j.pluie_mm, cle: `meteo:pluie:${siteId}:${j.date}`, donnees: { date: j.date },
      });
    }
    if ((j.vent_max_ms ?? 0) >= 12) {
      alertes.push({
        origine: "meteo", regle_id: null, site_id: siteId, gravite: "info", titre: "Vent fort annoncé",
        message: `Rafales jusqu'à ${Math.round((j.vent_max_ms ?? 0) * 3.6)} km/h le ${new Date(`${j.date}T12:00:00`).toLocaleDateString("fr-FR")}.`,
        conseil: "Pas de pulvérisation ce jour-là ; vérifie bâches et tuteurs.",
        grandeur: "vent_ms", valeur: j.vent_max_ms, cle: `meteo:vent:${siteId}:${j.date}`, donnees: { date: j.date },
      });
    }
  }
  return alertes;
}

/** Chute nette de vigueur entre deux images claires rapprochées (moins de 20 jours). */
export function alertesVegetation(siteId: string, points: Array<{ date: string; ndvi: number }>): AlerteAOuvrir[] {
  const tries = points.slice().sort((a, b) => a.date.localeCompare(b.date));
  if (tries.length < 2) return [];
  const [avant, apres] = tries.slice(-2);
  const jours = (new Date(apres.date).getTime() - new Date(avant.date).getTime()) / 86_400_000;
  const chute = avant.ndvi - apres.ndvi;
  if (jours > 20 || chute < 0.15 || avant.ndvi < 0.4) return [];
  return [{
    origine: "satellite", regle_id: null, site_id: siteId, gravite: "attention", titre: "Baisse de vigueur",
    message: `La vigueur est passée de ${avant.ndvi.toFixed(2)} à ${apres.ndvi.toFixed(2)} en ${Math.round(jours)} jours.`,
    conseil: "Va voir la parcelle : si ce n'est pas une récolte, cherche un manque d'eau, une attaque ou une maladie.",
    grandeur: "ndvi", valeur: apres.ndvi, cle: `satellite:baisse:${siteId}:${apres.date}`, donnees: { avant, apres },
  }];
}

/** Appareils qui ne donnent plus de nouvelles. */
export function alertesAppareilsMuets(
  appareils: Array<{ appareil_id: string; site_id: string; nom: string; derniere_mesure_le: string | null }>,
): AlerteAOuvrir[] {
  return appareils.map((a) => ({
    origine: "appareil" as const, regle_id: null, site_id: a.site_id, gravite: "attention" as const, titre: "Capteur silencieux",
    message: a.derniere_mesure_le
      ? `${a.nom} n'envoie plus de mesures depuis le ${new Date(a.derniere_mesure_le).toLocaleString("fr-FR")}.`
      : `${a.nom} n'a encore envoyé aucune mesure.`,
    conseil: "Vérifie la batterie, la couverture réseau et que l'appareil n'a pas été déplacé.",
    grandeur: null, valeur: null, cle: `appareil:muet:${a.appareil_id}`, donnees: { appareil_id: a.appareil_id },
  }));
}
