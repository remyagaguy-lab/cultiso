import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import { membre } from "@/lib/demo";
import { AccueilDashboard } from "../AccueilDashboard";

jest.mock("next/link", () => {
  return function MockLink({ children, href, ...rest }: { children: React.ReactNode; href: string; [key: string]: unknown }) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  };
});

// Recharts a besoin d'une taille réelle : on lui en donne une fixe.
jest.mock("recharts", () => {
  const Reel = jest.requireActual("recharts");
  return {
    ...Reel,
    ResponsiveContainer: ({ children }: { children: React.ReactElement<{ width?: number; height?: number }> }) => (
      <div style={{ width: 600, height: 240 }}>{React.cloneElement(children, { width: 600, height: 240 })}</div>
    ),
  };
});

beforeAll(() => {
  if (typeof global.ResizeObserver === "undefined") {
    global.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  if (!window.matchMedia) {
    window.matchMedia = ((query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }
});

async function afficher(id: string) {
  const m = membre(id)!;
  const rendu = render(<AccueilDashboard membre={m} />);
  await waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toBeInTheDocument());
  return rendu;
}

function tuiles(): HTMLElement[] {
  return screen.queryAllByRole("article");
}

describe("Accueil : tableau de bord par rôle", () => {
  it("propriétaire : cinq tuiles, un graphique de trésorerie et la frise des cycles", async () => {
    await afficher("m-akouvi");
    expect(screen.getByRole("heading", { level: 1, name: "Bonjour Akouvi" })).toBeInTheDocument();
    expect(tuiles()).toHaveLength(5);
    const noms = tuiles().map((t) => within(t).getByRole("heading", { level: 2 }).textContent);
    expect(noms).toEqual(["Trésorerie", "Marges prévues", "Budget consommé", "Alertes", "Tâches du jour"]);
    expect(screen.getByRole("img", { name: /Trésorerie sur 40 jours/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Calendrier des cycles" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Charges prévues" })).toBeInTheDocument();
  });

  it("aucun chiffre sans origine : chaque tuile porte une origine", async () => {
    await afficher("m-akouvi");
    for (const t of tuiles()) {
      expect(within(t).getByRole("note", { name: /Origine/ })).toBeInTheDocument();
    }
  });

  it("gérant : quatre tuiles, sans la trésorerie", async () => {
    await afficher("m-koffi");
    expect(tuiles()).toHaveLength(4);
    expect(screen.queryByRole("heading", { level: 2, name: "Trésorerie" })).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { level: 2, name: "Budget : prévu contre réel" })).toBeInTheDocument();
  });

  it("chef d'équipe : trois tuiles et les indicateurs de son activité seulement", async () => {
    await afficher("m-yao");
    expect(tuiles()).toHaveLength(3);
    expect(screen.getByRole("heading", { level: 2, name: "Poulet de chair : indicateurs" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 2, name: /Tomate/ })).not.toBeInTheDocument();
  });

  it("ouvrier : « Aujourd'hui » seulement, aucune tuile, aucune donnée d'argent", async () => {
    await afficher("m-mawuli");
    expect(tuiles()).toHaveLength(0);
    expect(screen.getByRole("heading", { level: 2, name: "Aujourd'hui" })).toBeInTheDocument();
    expect(screen.getByText("Désherber entre les lignes")).toBeInTheDocument();
    expect(screen.queryByText(/FCFA/)).not.toBeInTheDocument();
  });

  it("comptable : opérations à rapprocher et budget, sans bouton Aujourd'hui", async () => {
    await afficher("m-edem");
    expect(tuiles()).toHaveLength(3);
    expect(screen.getByRole("table", { name: "Dernières opérations saisies" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Aujourd'hui/ })).not.toBeInTheDocument();
  });

  it("une jauge en retard porte un mot en plus de la couleur", async () => {
    await afficher("m-akouvi");
    expect(screen.getAllByText("À surveiller").length).toBeGreaterThan(0);
  });
});
