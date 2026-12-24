"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";
import { getLocalItem, setLocalItem, subscribeLocalStore } from "@/components/app/localStore";
import { clePanier, lirePanier, panierVide, type Panier } from "@/domaines/marche/panier";

const VIDE = "00000000-0000-0000-0000-000000000000";

/** Le panier du compte connecté, gardé sur l'appareil. Chaque changement lui donne un nouvel identifiant. */
export function usePanier(userId: string | null) {
  const cle = clePanier(userId);
  const texte = useSyncExternalStore(subscribeLocalStore, () => getLocalItem(cle), () => null);
  const panier = useMemo(() => lirePanier(texte, VIDE), [texte]);
  const changer = useCallback((f: (p: Panier, id: string) => Panier) => setLocalItem(cle, JSON.stringify(f(lirePanier(getLocalItem(cle), VIDE), crypto.randomUUID()))), [cle]);
  const vider = useCallback(() => changer((_, id) => panierVide(id)), [changer]);
  return { panier, changer, vider };
}
