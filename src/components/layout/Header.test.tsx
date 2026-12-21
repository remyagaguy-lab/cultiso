import { fireEvent, render, screen } from "@testing-library/react";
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
  it("affiche le logo Cultiso et les liens principaux", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: /cultiso, accueil/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Produits$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Solutions$/i })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /^Ressources$/i })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /cours des prix/i })).toHaveAttribute("href", "/cours-des-prix");
    // La Place du Marché reste cachée tant que son drapeau est fermé.
    expect(screen.queryByRole("link", { name: /place du marché/i })).not.toBeInTheDocument();
  });

  it("affiche les CTA Se connecter et Créer un compte", () => {
    render(<Header />);
    expect(screen.getByRole("link", { name: /se connecter/i })).toHaveAttribute("href", "/login");
    expect(screen.getByRole("link", { name: /créer un compte/i })).toHaveAttribute("href", "/register");
  });

  it("épingle et referme le méga-menu Produits au clic", () => {
    render(<Header />);
    const btnProduits = screen.getByRole("button", { name: /^Produits$/i });
    expect(btnProduits).toHaveAttribute("aria-expanded", "false");

    fireEvent.click(btnProduits);
    expect(btnProduits).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("region", { name: /menu produits/i })).toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /projets/i })[0]).toHaveAttribute("href", "/projets/nouveau");

    fireEvent.click(btnProduits);
    expect(btnProduits).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("region", { name: /menu produits/i })).not.toBeInTheDocument();
  });
});
