import React from "react";
import { render, screen, fireEvent, waitFor, within } from "@testing-library/react";
import { AppWorkspaceProvider, useAppWorkspace } from "./AppWorkspaceContext";
import { DemoProvider } from "./DemoContext";
import { AppShell } from "./AppShell";
import { SiDemo } from "@/components/espaces/SiDemo";
import { ETAT_VIDE } from "@/lib/local/etat";
import { etatKloto } from "@/lib/demo/equipe";
import { DEMO } from "@/lib/demo";

/** Une entreprise remplie, comme celle d'un compte qui a tout saisi ; `membre` est la personne connectée. */
function chargerEntreprise(membre = "m-akouvi") {
  const membres = [...DEMO.membres].sort((a, b) => Number(b.id === membre) - Number(a.id === membre));
  localStorage.setItem(
    "cultiso:v1:entreprises",
    JSON.stringify([{ id: "demo-domaine-kloto", nom: "Ferme remplie", ville: "Kpalimé", region: "Plateaux", modeleId: "mod-vierge", source: "vierge", creeLe: "2026-11-01", snapshot: { ...DEMO, membres }, optionsInitiales: {} }]),
  );
}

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
    auth: { getUser: async () => ({ data: { user: null } }), getSession: async () => ({ data: { session: null } }), signOut: async () => ({ error: null }) },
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
  jest.setTimeout(15000);

  beforeEach(() => {
    localStorage.clear();
    // Visite guidée déjà vue : elle ne doit pas gêner les vérifications.
    localStorage.setItem("cultiso_visite_espace", "fermee");
    chargerEntreprise();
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

  it("un compte sans poste actif n'a que l'accueil (accès coupé)", async () => {
    chargerEntreprise("m-mawuli");
    monter();
    const nav = await screen.findByRole("navigation", { name: "Les espaces de Cultiso" });
    await waitFor(() => expect(within(nav).getAllByRole("link").map((a) => a.textContent)).toEqual(["Accueil"]));
  });

  it("n'affiche à l'ouvrier que l'accueil et la gestion (Projets, Marché et Experts n'existent pas)", async () => {
    localStorage.setItem("cultiso:v1:etat", JSON.stringify({ ...ETAT_VIDE, equipe: etatKloto("complet") }));
    chargerEntreprise("m-mawuli");
    monter();
    const nav = await screen.findByRole("navigation", { name: "Les espaces de Cultiso" });
    await waitFor(() => expect(within(nav).getAllByRole("link").map((a) => a.textContent)).toEqual(["Accueil", "Gestion"]));
  });

  it("montre l'arbre Site > Activité > Cycle dans Gestion", async () => {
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

  it("ouvre la palette de commandes et trouve une tâche de l'entreprise", async () => {
    monter();
    fireEvent.click(await screen.findByRole("button", { name: /Rechercher ou exécuter une commande/i }));
    const champ = screen.getByLabelText("Rechercher dans Cultiso");
    fireEvent.change(champ, { target: { value: "désherber" } });
    expect(screen.getByText("Désherber entre les lignes")).toBeInTheDocument();
  });

  it("affiche À faire, Paramètres puis Plus en dernier dans le rail principal ainsi que les initiales AM", async () => {
    monter();
    const rail = await screen.findByRole("complementary", { name: "Navigation principale" });
    const liste = within(rail).getByRole("list");
    const items = within(liste).getAllByRole("listitem").map((li) => li.textContent);
    expect(items).toEqual([
      "Accueil",
      "À faire",
      "Projets",
      "Gestion",
      "Marché",
      "Experts",
      "Cultisia",
      "Compte",
      "Paramètres",
      "Plus",
    ]);
    expect(screen.getByText("AM")).toBeInTheDocument();
  });

  it("affiche le panneau Mon compte sur /compte et n'active que Paramètres sur /gestion/parametres", async () => {
    mockPathname = "/compte";
    const { rerender } = monter();
    const barre2 = await screen.findByRole("complementary", { name: "Navigation de l'espace actif" });
    expect(within(barre2).getByText("Mon compte")).toBeInTheDocument();
    expect(within(barre2).getByRole("link", { name: "Abonnement & crédits" })).toBeInTheDocument();

    mockPathname = "/gestion/parametres";
    rerender(
      <AppWorkspaceProvider>
        <DemoProvider>
          <AppShell>
            <p>Contenu de la page</p>
          </AppShell>
        </DemoProvider>
      </AppWorkspaceProvider>,
    );
    const rail = screen.getByRole("complementary", { name: "Navigation principale" });
    expect(within(rail).getByRole("link", { name: "Paramètres" })).toHaveAttribute("aria-current", "page");
    expect(within(rail).getByRole("link", { name: "Gestion" })).not.toHaveAttribute("aria-current");
  });

  it("un compte neuf n'a aucune démonstration : l'espace est vide et dit quoi faire", async () => {
    localStorage.removeItem("cultiso:v1:entreprises");
    render(
      <AppWorkspaceProvider>
        <DemoProvider>
          <AppShell>
            <SiDemo>{() => <p>Données de l&apos;entreprise</p>}</SiDemo>
          </AppShell>
        </DemoProvider>
      </AppWorkspaceProvider>,
    );
    expect(await screen.findByText(/Ton espace est vide/)).toBeInTheDocument();
    for (const lien of screen.getAllByRole("link", { name: /Créer mon entreprise/ })) expect(lien).toHaveAttribute("href", "/accueil/creation");
    expect(screen.queryByText("Données de l'entreprise")).not.toBeInTheDocument();
    expect(screen.queryByText(/Kloto|démo/i)).not.toBeInTheDocument();
  });

  it("crée une entreprise et bascule dessus sans Poste non activé ni erreur BandeauHorsLigne", async () => {
    localStorage.removeItem("cultiso:v1:entreprises");
    const spyErr = jest.spyOn(console, "error").mockImplementation(() => {});
    function BoutonCreerTest() {
      const { createWorkspace, activeWorkspace } = useAppWorkspace();
      return (
        <div>
          <span data-testid="ws-actif">{activeWorkspace.name}</span>
          <button
            type="button"
            onClick={() =>
              void createWorkspace({
                modeleId: "mod-aviculture",
                nom: "Ferme Agbélouvé",
                ville: "Tsévié",
              })
            }
          >
            Créer Ferme Test
          </button>
        </div>
      );
    }
    try {
      render(
        <AppWorkspaceProvider>
          <DemoProvider>
            <AppShell>
              <SiDemo>
                {(membre) => (
                  <span data-testid="membre-ok">{membre.nom}</span>
                )}
              </SiDemo>
              <BoutonCreerTest />
            </AppShell>
          </DemoProvider>
        </AppWorkspaceProvider>,
      );

      fireEvent.click(await screen.findByRole("button", { name: "Créer Ferme Test" }));
      await waitFor(() => expect(screen.getByTestId("ws-actif")).toHaveTextContent("Ferme Agbélouvé"));
      expect(screen.getByTestId("membre-ok")).toBeInTheDocument();
      expect(screen.queryByText(/Poste non activé/i)).not.toBeInTheDocument();

      const nav = screen.getByRole("navigation", { name: "Les espaces de Cultiso" });
      expect(within(nav).getAllByRole("link").map((a) => a.textContent)).toEqual([
        "Accueil",
        "Projets",
        "Gestion",
        "Marché",
        "Experts",
      ]);

      const erreursRender = spyErr.mock.calls.filter((c) =>
        String(c[0] ?? "").includes("Cannot update a component"),
      );
      expect(erreursRender).toHaveLength(0);
    } finally {
      spyErr.mockRestore();
    }
  });
});
