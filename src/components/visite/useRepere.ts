// Suit à l'écran l'élément portant un repère `data-visite` : il peut arriver après la page, bouger ou défiler.
import { useEffect, useState } from "react";

export const COQUE = "coque-application";

export interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

function visible(nom: string): HTMLElement | null {
  for (const el of document.querySelectorAll<HTMLElement>(`[data-visite="${nom}"]`)) {
    const r = el.getBoundingClientRect();
    if (r.width > 0 && r.height > 0) return el;
  }
  return null;
}

/** La partie de l'élément qui tient dans l'écran. */
function cadrer(r: DOMRect): Rect {
  const top = Math.max(r.top, 8);
  const left = Math.max(r.left, 8);
  return { top, left, width: Math.min(r.right, window.innerWidth - 8) - left, height: Math.min(r.bottom, window.innerHeight - 8) - top };
}

export function useRepere(cible: string | undefined, cibleMobile: string | undefined, cle: string, telephone: boolean): Rect | null {
  const [trouve, setTrouve] = useState<{ cle: string; rect: Rect } | null>(null);
  useEffect(() => {
    if (!cible) return;
    let defile = false;
    const mesurer = () => {
      const el = visible(cible) ?? (cibleMobile ? visible(cibleMobile) : null);
      if (!el) return;
      if (!defile) {
        defile = true;
        // Sur téléphone la zone monte en haut pour laisser la place à la carte.
        el.scrollIntoView({ block: telephone || el.offsetHeight > window.innerHeight * 0.6 ? "start" : "center", inline: "nearest" });
      }
      const rect = cadrer(el.getBoundingClientRect());
      setTrouve((a) => (a && a.cle === cle && a.rect.top === rect.top && a.rect.left === rect.left && a.rect.width === rect.width && a.rect.height === rect.height ? a : { cle, rect }));
    };
    const horloge = window.setInterval(mesurer, 200);
    window.addEventListener("resize", mesurer);
    return () => {
      window.clearInterval(horloge);
      window.removeEventListener("resize", mesurer);
    };
  }, [cible, cibleMobile, cle, telephone]);
  return trouve && trouve.cle === cle ? trouve.rect : null;
}
