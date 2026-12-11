// Pour les tests de la logique d'Accueil et de Gestion : charge « Domaine de Kloto » comme entreprise active.
// L'application, elle, ne lit jamais ce jeu : elle lit la base (voir DemoContext).
import { DEMO, definirDonneesEffectives, definirEntrepriseActive } from "./index";
import { definirEquipe } from "./equipe";

function chargerKloto(): void {
  definirEntrepriseActive(DEMO);
  definirDonneesEffectives(null);
  definirEquipe(null);
}

// Tout de suite (des tests lisent la démo à l'import) puis avant chaque test (d'autres modifient l'état commun).
chargerKloto();
beforeEach(chargerKloto);
