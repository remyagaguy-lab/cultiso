"use client";

import { useEffect } from "react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--ork-use-background-danger-subtle)] p-4 text-center">
      <h2 className="text-2xl font-title font-bold text-t-danger mb-4">Erreur dans Projets !</h2>
      <pre className="text-left bg-surface border border-border p-4 rounded-[var(--ork-use-radius-card)] shadow-raised overflow-auto max-w-full text-foreground text-sm mb-4">
        {error.message}
      </pre>
      <button
        onClick={() => reset()}
        className="px-4 py-2 bg-danger text-on-danger rounded-[var(--ork-use-radius-button)] font-semibold hover:opacity-90 transition"
      >
        Réessayer
      </button>
    </div>
  );
}
