"use client";

import React, { useState } from "react";
import { messageAuth } from "@/lib/auth/messages";
import { createClient } from "@/lib/supabase/client";

export function urlRetourGoogle(origin: string, suite: string): string {
  const retour = suite && suite !== "/accueil" ? `&suite=${encodeURIComponent(suite)}` : "";
  return `${origin}/login?oauth=1${retour}`;
}

export function BoutonGoogle({
  suite,
  disabled,
  onErreur,
}: {
  suite: string;
  disabled?: boolean;
  onErreur: (message: string) => void;
}) {
  const [enCours, setEnCours] = useState(false);

  const lancer = async () => {
    onErreur("");
    setEnCours(true);
    try {
      const { error } = await createClient().auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: urlRetourGoogle(window.location.origin, suite),
        },
      });
      if (error) {
        onErreur(messageAuth(error));
        setEnCours(false);
      }
    } catch {
      onErreur("La connexion Google est momentanément indisponible.");
      setEnCours(false);
    }
  };

  return (
    <div className="mb-5">
      <button
        type="button"
        disabled={disabled || enCours}
        onClick={lancer}
        className="cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill w-full gap-2.5 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer"
      >
        <svg aria-hidden="true" className="w-[18px] h-[18px] shrink-0" viewBox="0 0 24 24">
          <path
            fill="#4285F4"
            d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.3 0 6.08-1.09 8.105-2.96l-3.88-3.05c-1.09.74-2.49 1.18-4.225 1.18-3.24 0-5.98-2.19-6.96-5.13H1.03v3.14C3.04 21.18 7.21 24 12 24Z"
          />
          <path
            fill="#FBBC05"
            d="M5.04 14.04A7.18 7.18 0 0 1 4.66 12c0-.71.13-1.4.38-2.04V6.82H1.03A11.98 11.98 0 0 0 0 12c0 1.94.46 3.77 1.03 5.18l4.01-3.14Z"
          />
          <path
            fill="#EA4335"
            d="M12 4.83c1.8 0 3.41.62 4.68 1.83l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.82 1.03 6.82l4.01 3.14c.98-2.94 3.72-5.13 6.96-5.13Z"
          />
        </svg>
        <span>{enCours ? "Redirection vers Google..." : "Continuer avec Google"}</span>
      </button>

      <div className="mt-5 flex items-center gap-3 text-xs text-muted">
        <span className="h-px flex-1 bg-border" />
        <span>ou avec votre adresse e-mail</span>
        <span className="h-px flex-1 bg-border" />
      </div>
    </div>
  );
}
