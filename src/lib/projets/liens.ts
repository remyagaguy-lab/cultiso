// Liens d'un projet réel vers les pages Cultiplan existantes. Ces pages ne sont pas modifiées : on ne fait que les relier.
// Le test vérifie que chaque lien correspond à une page qui existe, pour qu'un renommage ne casse pas le lien en silence.

export interface LienProjet {
  libelle: string;
  /** Une phrase : ce qu'on y fait. */
  aide: string;
  href: string;
}

export interface GroupeLiens {
  titre: string;
  liens: LienProjet[];
}

/** `planId` : le plan chiffré. `exploitationId` : le dossier du porteur (consultation, faisabilité, débouchés...). */
export function liensProjetReel(planId: string, exploitationId: string): GroupeLiens[] {
  const plan = `/cultiplan/plans/${planId}`;
  const porteur = `/cultiplan/projets/${exploitationId}`;
  return [
    {
      titre: "Le plan chiffré",
      liens: [
        { libelle: "Accueil du plan", aide: "Les chiffres du plan et leur origine.", href: plan },
        { libelle: "Et si ça tourne mal ?", aide: "Les trois scénarios : prudent, réaliste, optimiste.", href: `${plan}/scenarios` },
        { libelle: "Financement", aide: "Apport, crédit, subvention et ce qu'ils couvrent.", href: `${plan}/financement` },
        { libelle: "Ta famille", aide: "Le coût de vie du ménage, pour savoir si le projet la fait vivre.", href: `${plan}/menage` },
        { libelle: "Bilan de santé", aide: "Le bilan et les contrôles du moteur.", href: `${plan}/bilan` },
      ],
    },
    {
      titre: "Le dossier du porteur",
      liens: [
        { libelle: "Consultation", aide: "Les questions de cadrage du projet.", href: `${porteur}/consultation` },
        { libelle: "Faisabilité", aide: "Ce qui est possible chez toi, et ce qui manque.", href: `${porteur}/faisabilite` },
        { libelle: "Débouchés", aide: "À qui tu vends, et à quel prix.", href: `${porteur}/debouches` },
        { libelle: "Proposition", aide: "La proposition de projet à partir de tes réponses.", href: `${porteur}/proposition` },
        { libelle: "Main d'oeuvre", aide: "Qui travaille, combien d'heures.", href: `${porteur}/main-oeuvre` },
        { libelle: "Atelier animal", aide: "Bandes et troupeau, pour un élevage.", href: `${porteur}/elevage` },
      ],
    },
  ];
}
