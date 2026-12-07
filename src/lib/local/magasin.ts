// Magasin de l'état local : snapshot stable (même objet tant que le contenu stocké n'a pas changé), pour useSyncExternalStore.
// Le stockage est injecté : testable sans navigateur.
import { CLE_ETAT, ETAT_VIDE, estEtatLocal, type EtatLocal } from "./etat";
import { PREFIXE, ecrireValeur, type MagasinCles } from "./stockage";

export interface MagasinEtat {
  /** Snapshot courant : le même objet tant que rien n'a changé. */
  lire(): EtatLocal;
  /** Applique une modification ; retourne faux si le stockage est plein ou absent (la valeur reste alors en mémoire pour la session). */
  modifier(f: (e: EtatLocal) => EtatLocal): boolean;
  abonner(ecouteur: () => void): () => void;
  /** À appeler quand le stockage a changé hors de ce magasin (autre onglet). */
  rafraichir(): void;
}

export function creerMagasinEtat(magasin: MagasinCles | null, cleEtat: string = CLE_ETAT): MagasinEtat {
  const ecouteurs = new Set<() => void>();
  let brut: string | null | undefined; // undefined : jamais lu
  let valeur: EtatLocal = ETAT_VIDE;

  const synchroniser = () => {
    let courant: string | null = null;
    try {
      courant = magasin ? magasin.getItem(PREFIXE + cleEtat) : null;
    } catch {
      courant = null;
    }
    if (courant === brut) return;
    brut = courant;
    valeur = ETAT_VIDE;
    if (courant !== null) {
      try {
        const analyse: unknown = JSON.parse(courant);
        if (estEtatLocal(analyse)) valeur = { ...analyse, equipe: analyse.equipe ?? null, mesures: analyse.mesures ?? [] };
      } catch {
        // contenu illisible : on repart de l'état vide, sans exception
      }
    }
  };

  const prevenir = () => ecouteurs.forEach((e) => e());

  return {
    lire() {
      synchroniser();
      return valeur;
    },
    modifier(f) {
      synchroniser();
      const suivant = f(valeur);
      const ok = ecrireValeur(magasin, cleEtat, suivant);
      if (ok) {
        // Relit ce qui vient d'être écrit : le snapshot reflète toujours le stockage.
        synchroniser();
      } else {
        // Pas de stockage : l'état reste valable pour la session en cours.
        valeur = suivant;
      }
      prevenir();
      return ok;
    },
    abonner(ecouteur) {
      ecouteurs.add(ecouteur);
      return () => void ecouteurs.delete(ecouteur);
    },
    rafraichir() {
      const avant = valeur;
      synchroniser();
      if (valeur !== avant) prevenir();
    },
  };
}
