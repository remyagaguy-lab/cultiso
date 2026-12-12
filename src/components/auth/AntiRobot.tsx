"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Widget Cloudflare Turnstile. Le jeton est vérifié par Supabase Auth (réglage « CAPTCHA protection »), jamais ici.
 * Sans clé de site (développement), rien ne s'affiche et aucun jeton n'est demandé.
 * Un jeton ne sert qu'une fois : après chaque envoi, changer la `key` du composant pour en obtenir un nouveau.
 */
const CLE = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
export const antiRobotActif = Boolean(CLE);

interface Turnstile {
  render: (element: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
}

declare global {
  interface Window {
    turnstile?: Turnstile;
  }
}

let chargement: Promise<Turnstile> | null = null;

function charger(): Promise<Turnstile> {
  return (chargement ??= new Promise((ok, echec) => {
    if (window.turnstile) return ok(window.turnstile);
    const script = document.createElement("script");
    script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
    script.async = true;
    const abandon = () => {
      chargement = null;
      script.remove();
      echec(new Error("Turnstile indisponible"));
    };
    script.onload = () => (window.turnstile ? ok(window.turnstile) : abandon());
    script.onerror = abandon;
    document.head.appendChild(script);
  }));
}

export function AntiRobot({ action, onJeton }: { action: "signup" | "login"; onJeton: (jeton: string | null) => void }) {
  const boite = useRef<HTMLDivElement>(null);
  const [panne, setPanne] = useState(false);

  useEffect(() => {
    if (!CLE) return;
    let id: string | null = null;
    let demonte = false;
    charger()
      .then((turnstile) => {
        if (demonte || !boite.current) return;
        id = turnstile.render(boite.current, {
          sitekey: CLE,
          action,
          language: "fr",
          callback: (jeton: string) => onJeton(jeton),
          "expired-callback": () => onJeton(null),
          "error-callback": () => onJeton(null),
        });
      })
      .catch(() => !demonte && setPanne(true));
    return () => {
      demonte = true;
      if (id) window.turnstile?.remove(id);
    };
  }, [action, onJeton]);

  if (!CLE) return null;
  return (
    <div className="mb-4">
      <div ref={boite} />
      {panne && (
        <p role="alert" className="m-0 text-[13px] text-muted">
          La vérification anti-robot ne se charge pas. Vérifiez la connexion puis rechargez la page.
        </p>
      )}
    </div>
  );
}
