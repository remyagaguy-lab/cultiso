// Où en est la visite, sur cet appareil. `null` : pas de visite en cours.
import { useMemo, useSyncExternalStore } from "react";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "@/components/app/localStore";
import { etapesDuParcours, PARCOURS, type CleParcours } from "./scenario";

const CLE = "cultiso_visite_guidee";

export type EtatVisite = { ecran: "choix" } | { ecran: "etape"; parcours: CleParcours; rang: number } | { ecran: "fin"; parcours: CleParcours };

export function lireEtat(valeur: string | null): EtatVisite | null {
  if (!valeur) return null;
  if (valeur === "choix") return { ecran: "choix" };
  const [parcours, position] = valeur.split(":");
  if (!(parcours in PARCOURS)) return null;
  const cle = parcours as CleParcours;
  if (position === "fin") return { ecran: "fin", parcours: cle };
  const rang = Number(position);
  return Number.isInteger(rang) && rang >= 0 && rang < etapesDuParcours(cle).length ? { ecran: "etape", parcours: cle, rang } : null;
}

export const lancerVisite = (): void => setLocalItem(CLE, "choix");
export const allerEtape = (parcours: CleParcours, rang: number): void => setLocalItem(CLE, `${parcours}:${rang}`);
export const terminerVisite = (parcours: CleParcours): void => setLocalItem(CLE, `${parcours}:fin`);
export const fermerVisite = (): void => setLocalItem(CLE, "");

export function useEtatVisite(): EtatVisite | null {
  const valeur = useSyncExternalStore(subscribeLocalStore, () => getLocalItem(CLE), () => null);
  return useMemo(() => lireEtat(valeur), [valeur]);
}

/** Vrai quand l'écran courant de la visite se montre rempli avec l'exemple temporaire. */
export function useExempleActif(): boolean {
  const etat = useEtatVisite();
  return etat?.ecran === "etape" && Boolean(etapesDuParcours(etat.parcours)[etat.rang]?.exemple);
}
