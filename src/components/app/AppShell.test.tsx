import React from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { AppWorkspaceProvider } from "./AppWorkspaceContext";
import { DemoProvider } from "./DemoContext";
import { AppShell } from "./AppShell";

let mockPathname = "/accueil";
const mockPush = jest.fn();
jest.mock("next/navigation", () => ({
  usePathname: () => mockPathname,
  useRouter: () => ({ push: mockPush, refresh: jest.fn(), replace: jest.fn() }),
}));

jest.mock("next/link", () => {
  return function MockLink({ children, href, ...rest }: { children: React.ReactNode; href: string; [key: string]: unknown }) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  };
});

jest.mock("@/lib/supabase/client", () => ({
  createClient: () => ({
    auth: { getUser: async () => ({ data: { user: null } }), signOut: async () => ({ error: null }) },
    from: () => ({ select: () => ({ eq: () => ({ order: () => ({ limit: async () => ({ data: [], error: null }) }) }) }) }),
  }),
}));

jest.mock("@/components/cultisia/SharedChat", () => ({
  SharedChat: ({ toolContext }: { toolContext: string }) => <div data-testid="mock-shared-chat">Chat {toolContext}</div>,
}));

beforeAll(() => {
  if (typeof global.ResizeObserver === "undefined") {
    global.ResizeObserver = class ResizeObserver {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  {
    // Écran d'ordinateur : la barre latérale est étendue.
    window.matchMedia = ((query: string) => ({
      matches: true,
      media: query,
      addEventListener: () => {},
      removeEventListener: () => {},
      addListener: () => {},
      removeListener: () => {},
      onchange: null,
      dispatchEvent: () => false,
    })) as unknown as typeof window.matchMedia;
  }
  if (typeof HTMLDialogElement !== "undefined") {
    HTMLDialogElement.prototype.showModal = function () {
      this.setAttribute("open", "true");
    };
    HTMLDialogElement.prototype.close = function () {
      this.removeAttribute("open");
    };
  }
});

function monter() {
  return render(
    <AppWorkspaceProvider>
      <DemoProvider>
        <AppShell>
          <p>Contenu de la page</p>
        </AppShell>
      </DemoProvider>
    </AppWorkspaceProvider>,
  );
}

describe("AppShell : cinq espaces fixes", () => {
  beforeEach(() => {
    localStorage.clear();
    // Visite guidée déjà vue : elle ne doit pas gêner les vérifications.
    localStorage.setItem("cultiso_visite_guidee", "fermee");
    mockPathname = "/accueil";
  });

  it("montre les cinq espaces dans l'ordre, sans ancien nom de module", async () => {
    monter();
    const nav = await screen.findByRole("navigation", { name: "Les espaces de Cultiso" });
    const noms = within(nav).getAllByRole("link").map((a) => a.textContent);
    expect(noms).toEqual(["Accueil", "Projets", "Gestion", "Marché", "Experts"]);
    expect(screen.queryByText("Cultima ERP")).not.toBeInTheDocument();
    expect(screen.queryByText("Prochainement")).not.toBeInTheDocument();
  });

  it("marque l'espace actif avec aria-current, même sur une ancienne route", async () => {
    mockPathname = "/gestion/cycles/cy-tomate-1";
    monter();
    const nav = await screen.findByRole("navigation", { name: "Les espaces de Cultiso" });
    expect(within(nav).getByRole("link", { name: "Gestion" })).toHaveAttribute("aria-current", "page");
    expect(within(nav).getByRole("link", { name: "Accueil" })).not.toHaveAttribute("aria-current");
  });

  it("n'affiche à l'ouvrier que l'accueil et la gestion (Projets, Marché et Experts n'existent pas)", async () => {
    localStorage.setItem("cultiso_demo_membre", "m-mawuli");
    monter();
    const nav = await screen.findByRole("navigation", { name: "Les espaces de Cultiso" });
    await waitFor(() => expect(within(nav).getAllByRole("link").map((a) => a.textContent)).toEqual(["Accueil", "Gestion"]));
  });

  it("montre l'arbre Site > Activité > Cycle dans Gestion pour la démo", async () => {
    mockPathname = "/gestion";
    monter();
    const arbre = await screen.findByRole("navigation", { name: "Sites, activités et cycles" });
    expect(within(arbre).getByText("Campagne de contre-saison")).toBeInTheDocument();
    expect(within(arbre).getByText("Bande 2")).toBeInTheDocument();
  });

  it("ouvre le panneau Cultisia depuis la barre haute", async () => {
    monter();
    const boutons = await screen.findAllByRole("button", { name: /Ouvrir Cultisia/i });
    fireEvent.click(boutons[0]);
    expect(screen.getByTestId("mock-shared-chat")).toBeInTheDocument();
  });

  it("ouvre la palette de commandes et trouve une tâche de la démo", async () => {
    monter();
    fireEvent.click(await screen.findByRole("button", { name: /Rechercher ou exécuter une commande/i }));
    const champ = screen.getByLabelText("Rechercher dans Cultiso");
    fireEvent.change(champ, { target: { value: "désherber" } });
    expect(screen.getByText("Désherber entre les lignes")).toBeInTheDocument();
  });
});
