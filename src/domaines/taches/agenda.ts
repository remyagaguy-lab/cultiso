// Fichier d'agenda (.ics, RFC 5545) : le format que lisent Google Agenda, Apple Calendrier et Outlook.
// Fabriqué sur l'appareil : aucun compte à connecter, rien n'est envoyé.
import { isoDuJour, type LigneTache } from "./organiser";

const echapper = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n/g, "\\n").replace(/([,;])/g, "\\$1");

/** Une ligne ne dépasse pas 75 octets ; la suite commence par une espace. */
function plier(ligne: string): string {
  const enc = new TextEncoder();
  const morceaux: string[] = [];
  let courant = "";
  let taille = 0;
  for (const c of ligne) {
    const n = enc.encode(c).length;
    if (taille + n > (morceaux.length === 0 ? 75 : 74)) {
      morceaux.push(courant);
      courant = "";
      taille = 0;
    }
    courant += c;
    taille += n;
  }
  morceaux.push(courant);
  return morceaux.join("\r\n ");
}

/** Ce qui part dans l'agenda : ce qui reste à faire, à partir d'aujourd'hui (une tâche en retard se place aujourd'hui). */
export function tachesPourAgenda(lignes: LigneTache[]): LigneTache[] {
  return lignes.filter(({ tache }) => tache.etat !== "terminee");
}

export function fichierAgenda(lignes: LigneTache[], entreprise: string, maintenant: Date = new Date()): string {
  const horodatage = maintenant.toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
  const jour = (n: number) => isoDuJour(n, maintenant).replace(/-/g, "");
  const evenements = tachesPourAgenda(lignes).flatMap(({ tache, activite }) => {
    const debut = Math.max(0, tache.debut_jour);
    const fin = Math.max(debut + 1, tache.debut_jour + Math.max(1, tache.duree_jours));
    return [
      "BEGIN:VEVENT",
      // Identifiant stable : reprendre le fichier met à jour l'agenda au lieu de doubler les tâches.
      `UID:tache-${tache.id}@cultiso.com`,
      `DTSTAMP:${horodatage}`,
      `SEQUENCE:${Math.floor(maintenant.getTime() / 60_000) % 2_000_000_000}`,
      `DTSTART;VALUE=DATE:${jour(debut)}`,
      `DTEND;VALUE=DATE:${jour(tache.recurrence === "quotidienne" ? debut + 1 : fin)}`,
      ...(tache.recurrence === "quotidienne" ? [`RRULE:FREQ=DAILY;COUNT=${Math.max(1, tache.duree_jours)}`] : []),
      `SUMMARY:${echapper(tache.titre)}`,
      `DESCRIPTION:${echapper(`${activite.nom}, ${entreprise}`)}`,
      "TRANSP:TRANSPARENT",
      "BEGIN:VALARM",
      "ACTION:DISPLAY",
      `DESCRIPTION:${echapper(tache.titre)}`,
      "TRIGGER:PT6H",
      "END:VALARM",
      "END:VEVENT",
    ];
  });
  return (
    ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Cultiso//Taches//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", `X-WR-CALNAME:${echapper(`Cultiso, ${entreprise}`)}`, ...evenements, "END:VCALENDAR"]
      .map(plier)
      .join("\r\n") + "\r\n"
  );
}
