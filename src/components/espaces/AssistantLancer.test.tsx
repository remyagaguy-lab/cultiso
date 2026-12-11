import "@/lib/demo/test-support";
import React from "react";
import { render, screen, fireEvent } from "@testing-library/react";
import { CALCULS, DEMO, membre } from "@/lib/demo";
import { PREFIXE } from "@/lib/local/stockage";
import { AssistantLancer } from "./AssistantLancer";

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
  window.matchMedia =
    window.matchMedia ??
    ((query: string) => ({ matches: false, media: query, addEventListener: () => {}, removeEventListener: () => {}, addListener: () => {}, removeListener: () => {}, onchange: null, dispatchEvent: () => false }));
  if (typeof global.ResizeObserver === "undefined") {
    global.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
});

beforeEach(() => window.localStorage.clear());

const akouvi = membre("m-akouvi")!;
const planBloque = DEMO.plans.find((p) => p.id === "pr-tilapia")!;
const planLibre = DEMO.plans.find((p) => p.id === "pl-poulet-800")!;
const calcLibre = { ...CALCULS.plans["pl-poulet-800"], resultats: { ...CALCULS.plans["pl-poulet-800"].resultats, controles: [] } };

describe("assistant Lancer", () => {
  it("un contrôle bloquant empêche de continuer et dit quoi corriger", () => {
    render(<AssistantLancer plan={planBloque} calc={CALCULS.plans["pr-tilapia"]} membre={akouvi} onFermer={() => {}} />);
    expect(screen.getByRole("heading", { name: "Vérifier le projet" })).toBeInTheDocument();
    expect(screen.getAllByText("Bloquant").length).toBeGreaterThan(0);
    expect(screen.getAllByText(/Pour corriger/).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Continuer" })).toBeDisabled();
  });

  it("trois étapes : vérifier, voir ce qui sera créé, confirmer ; le lancement est gardé sur l'appareil", () => {
    render(<AssistantLancer plan={{ ...planLibre, controles_supplementaires: [] }} calc={calcLibre} membre={akouvi} onFermer={() => {}} />);
    fireEvent.click(screen.getByRole("button", { name: "Continuer" }));

    expect(screen.getByRole("heading", { name: "Voir ce qui sera créé" })).toBeInTheDocument();
    expect(screen.getByText(/Calendrier à générer avec Cultisia/)).toBeInTheDocument();
    expect(screen.getByText("Budget de référence du cycle")).toBeInTheDocument();
    expect(screen.getByText(/n'écrit rien en base/)).toBeInTheDocument();
    // Rien n'est créé avant la confirmation.
    expect(window.localStorage.getItem(`${PREFIXE}etat`)).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Confirmer et lancer" }));
    expect(screen.getByRole("heading", { name: "Projet lancé" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Voir le cycle" })).toHaveAttribute("href", "/gestion/cycles/cy-lance-pl-poulet-800");

    const etat = JSON.parse(window.localStorage.getItem(`${PREFIXE}etat`) ?? "{}") as { lancements: { planId: string }[]; file: { type: string }[] };
    expect(etat.lancements.map((l) => l.planId)).toEqual(["pl-poulet-800"]);
    expect(etat.file.map((f) => f.type)).toEqual(["lancement"]);
  });

  it("annuler ferme l'assistant sans rien créer", () => {
    const fermer = jest.fn();
    render(<AssistantLancer plan={{ ...planLibre, controles_supplementaires: [] }} calc={calcLibre} membre={akouvi} onFermer={fermer} />);
    fireEvent.click(screen.getByRole("button", { name: "Annuler" }));
    expect(fermer).toHaveBeenCalled();
    expect(window.localStorage.getItem(`${PREFIXE}etat`)).toBeNull();
  });
});
