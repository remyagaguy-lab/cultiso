"use client";

import { useEffect, useState } from "react";

/** Bascule Clair / Nuit de toute la page (même mécanisme que le reste du site : attribut data-theme de <html> et mémoire locale). */
export function BasculeTheme() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  useEffect(() => {
    const lire = () => setTheme(document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light");
    lire();
    const obs = new MutationObserver(lire);
    obs.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => obs.disconnect();
  }, []);
  const choisir = (t: "light" | "dark") => {
    document.documentElement.setAttribute("data-theme", t);
    try {
      localStorage.setItem("cultiso-theme", t);
    } catch {
      // stockage indisponible : le choix vaut pour cette visite
    }
  };
  return (
    <div role="group" aria-label="Thème de la page" className="ds-bascule">
      {(["light", "dark"] as const).map((t) => (
        <button key={t} type="button" aria-pressed={theme === t} onClick={() => choisir(t)}>
          {t === "light" ? "Clair" : "Nuit"}
        </button>
      ))}
    </div>
  );
}
