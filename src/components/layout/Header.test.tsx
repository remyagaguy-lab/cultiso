import { fireEvent, render, screen, within } from "@testing-library/react";
import { Header } from "./Header";

jest.mock("next/link", () => {
  return function MockLink({
    children,
    href,
    ...rest
  }: {
    children: React.ReactNode;
    href: string;
    [key: string]: unknown;
  }) {
    return (
      <a href={href} {...rest}>
        {children}
      </a>
    );
  };
});

jest.mock("next/navigation", () => ({
  usePathname: () => "/",
}));

describe("Composant Header", () => {
  it("affiche le logo, les quatre menus et les liens directs", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: /cultiso, accueil/i })).toHaveAttribute("href", "/");
    for (const nom of ["Cultisia IA", "Produit", "Solutions", "Apprendre"]) {
      expect(screen.getByRole("button", { name: nom })).toHaveAttribute("aria-expanded", "false");
    }
    expect(screen.getByRole("link", { name: "Tarifs" })).toHaveAttribute("href", "/tarifs");
    expect(screen.getByRole("link", { name: "Marché" })).toHaveAttribute("href", "/catalogue");
    expect(screen.getByRole("link", { name: "Discuter avec Cultisia" })).toHaveAttribute("href", "/discuter");
    // La Place du Marché reste cachée tant que son drapeau est fermé.
    expect(screen.queryByRole("link", { name: /place du marché/i })).not.toBeInTheDocument();
  });

  it("n'a qu'un seul bouton d'appel, à côté de la connexion", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: "Se connecter" })).toHaveAttribute("href", "/login");
    expect(screen.getAllByRole("link", { name: /commencer/i })).toHaveLength(1);
    expect(screen.getByRole("link", { name: /commencer/i })).toHaveAttribute("href", "/register");
  });

  it("épingle le menu Produit au clic, le referme au second clic et avec Échap", () => {
    render(<Header />);
    const bouton = screen.getByRole("button", { name: "Produit" });
    fireEvent.click(bouton);
    expect(bouton).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: /menu produit/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /^Projets/ })).toHaveAttribute("href", "/produits/projets");
    fireEvent.click(bouton);
    expect(screen.queryByRole("region", { name: /menu produit/i })).not.toBeInTheDocument();
    fireEvent.click(bouton);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(bouton).toHaveAttribute("aria-expanded", "false");
    expect(bouton).toHaveFocus();
  });

  it("ouvre le menu du téléphone, entre dans une rubrique et revient", () => {
    render(<Header />);
    fireEvent.click(screen.getByRole("button", { name: "Ouvrir le menu" }));
    const menu = screen.getByRole("dialog", { name: "Menu" });
    fireEvent.click(within(menu).getByRole("button", { name: "Solutions" }));
    expect(within(menu).getByRole("link", { name: /^Élevage/ })).toHaveAttribute("href", "/solutions/elevage");
    fireEvent.click(within(menu).getByRole("button", { name: "Menu" }));
    expect(within(menu).getByRole("button", { name: "Apprendre" })).toBeInTheDocument();
  });
});
