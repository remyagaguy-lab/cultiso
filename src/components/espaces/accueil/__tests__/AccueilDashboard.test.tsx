import "@/lib/demo/test-support";
import React from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import { membre } from "@/lib/demo";
import { definirEquipe, etatKloto } from "@/lib/demo/equipe";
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

const titres = (): string[] => screen.getAllByRole("heading", { level: 2 }).map((h) => h.textContent ?? "");

jest.setTimeout(30000);
afterEach(() => definirEquipe(null));

describe("Accueil : exploitant seul (état de départ de la démo)", () => {
  it("Akouvi seule : Aujourd'hui, À décider, santé, prochaine vente, argent ; rien sur l'équipe", async () => {
    definirEquipe(null);
    await afficher("m-akouvi");
    const t = titres();
    expect(screen.getByText(/^Exploitant/)).toBeInTheDocument();
    // La carte héros « Santé » ouvre la page ; « À décider » vient juste après, puis le reste.
    expect(t[0]).toBe("Santé de tes activités");
    expect(t.some((x) => /^À faire aujourd'hui/.test(x))).toBe(true);
    expect(t).toEqual(expect.arrayContaining(["À décider maintenant", "Santé de tes activités", "Prochaine vente ou récolte", "Argent"]));
    expect(t.indexOf("À décider maintenant")).toBeLessThan(t.indexOf("Argent"));
    expect(t).not.toContain("Ton équipe");
    expect(t).not.toContain("Saisie de l'équipe");
  });

  it("un compte sans poste actif voit l'accès coupé, pas un Accueil", async () => {
    definirEquipe(null);
    await afficher("m-koffi");
    expect(screen.getByText("Accès coupé")).toBeInTheDocument();
    expect(screen.queryByText(/FCFA/)).not.toBeInTheDocument();
  });
});

describe("Accueil : composé selon les postes (équipe complète de la démo)", () => {
  beforeEach(() => definirEquipe(etatKloto("complet")));

  it("propriétaire avec équipe : la santé des activités d'abord, l'argent en soutien, plus de tuiles d'argent en tête", async () => {
    await afficher("m-akouvi");
    expect(screen.getByRole("heading", { level: 1, name: /^Bon(jour|soir) Akouvi$/ })).toBeInTheDocument();
    expect(screen.getByText("4 de tes 4 activités demandent ton attention.")).toBeInTheDocument();
    const t = titres();
    expect(t[0]).toBe("Santé de tes activités");
    expect(t.indexOf("À décider maintenant")).toBeLessThan(t.indexOf("Argent"));
    expect(t.indexOf("Santé de tes activités")).toBeLessThan(t.indexOf("Argent"));
    for (const retire of ["Trésorerie", "Marges prévues", "Budget consommé", "Charges prévues", "Tâches du jour", "Budget : prévu contre réel"]) {
      expect(t).not.toContain(retire);
    }
  });

  it("À décider : trois lignes au plus, chacune avec son action", async () => {
    await afficher("m-akouvi");
    const bloc = screen.getByRole("heading", { level: 2, name: "À décider maintenant" }).closest("section")!;
    const lignes = within(bloc).getAllByRole("listitem");
    expect(lignes.length).toBeLessThanOrEqual(3);
    expect(within(bloc).getAllByRole("link").length).toBe(lignes.length);
  });

  it("une carte de santé porte un feu avec un mot, et ses chiffres un « ? » à quatre réponses", async () => {
    await afficher("m-akouvi");
    expect(screen.getAllByText("À surveiller").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Urgent").length).toBeGreaterThan(0);
    expect(screen.getAllByRole("button", { name: /Comprendre ce chiffre/ }).length).toBeGreaterThan(3);
  });

  it("aucun montant compact : « 1 850 000 FCFA » en toutes lettres", async () => {
    await afficher("m-akouvi");
    expect(document.body.textContent).toMatch(/1.850.000.FCFA/);
    expect(document.body.textContent).not.toMatch(/1,85 M/);
    expect(document.body.textContent).not.toMatch(/Calculé/);
  });

  it("aucune mini-courbe sans repère", async () => {
    await afficher("m-akouvi");
    expect(screen.queryByRole("img", { name: /Trésorerie sur 40 jours/ })).not.toBeInTheDocument();
  });

  it("gérant : l'exécution (retards, avancement, stocks, saisie de l'équipe, à encaisser)", async () => {
    await afficher("m-koffi");
    expect(titres()).toEqual(
      expect.arrayContaining(["À faire et en retard", "Avancement de chaque cycle", "Stocks et achats à prévoir", "Saisie de l'équipe", "À encaisser et à livrer"]),
    );
    expect(screen.queryByRole("heading", { level: 2, name: "Argent" })).not.toBeInTheDocument();
  });

  it("responsable d'activité : la carte technique de son activité seulement", async () => {
    await afficher("m-yao");
    expect(screen.getByRole("heading", { level: 3, name: "Poulet de chair" })).toBeInTheDocument();
    expect(screen.queryByRole("heading", { level: 3, name: /Tomate/ })).not.toBeInTheDocument();
    expect(screen.getByText(/12 sur 500/)).toBeInTheDocument();
  });

  it("ouvrier : « Aujourd'hui » seulement, aucune donnée d'argent", async () => {
    await afficher("m-mawuli");
    expect(titres()).toEqual([expect.stringMatching(/^À faire aujourd'hui/)]);
    expect(screen.getByText("Désherber entre les lignes")).toBeInTheDocument();
    expect(screen.queryByText(/FCFA/)).not.toBeInTheDocument();
  });

  it("comptable : dépenses sans justificatif, argent par compte, à encaisser, crédit, dépense contre calendrier", async () => {
    await afficher("m-edem");
    expect(titres()).toEqual(
      expect.arrayContaining(["Dépenses sans justificatif", "Argent par compte", "À encaisser et à livrer", "Échéance de crédit", "Argent dépensé et temps passé"]),
    );
    expect(screen.queryByText("Opérations à rapprocher")).not.toBeInTheDocument();
  });
});
