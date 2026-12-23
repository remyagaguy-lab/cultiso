import {
  Book2Icon, FactoryIcon, FishIcon, PawIcon, Chart2Icon, ChecklistMinimalisticIcon, GraphNewUpIcon, Home2Icon, LeafIcon,
  NotebookIcon, QuestionCircleIcon, UserCheckIcon, UsersGroupRoundedIcon,
} from "@solar-icons/react/linear";
import type { IconeNav as Nom } from "./marketing-nav";

/** Les mêmes icônes que dans l'application, pour qu'on retrouve chaque espace après l'inscription. */
const ICONES = {
  accueil: Home2Icon,
  gestion: ChecklistMinimalisticIcon,
  projets: Chart2Icon,
  marche: GraphNewUpIcon,
  experts: UserCheckIcon,
  culture: LeafIcon,
  elevage: PawIcon,
  poisson: FishIcon,
  transformation: FactoryIcon,
  prix: GraphNewUpIcon,
  guides: Book2Icon,
  blog: NotebookIcon,
  aide: QuestionCircleIcon,
  demo: UsersGroupRoundedIcon,
} as const;

export function IconeNav({ nom, className }: { nom: Nom; className?: string }) {
  if (nom === "cultisia") return <IconeCultisia className={className} />;
  const Icone = ICONES[nom];
  return <Icone className={className} aria-hidden="true" />;
}

/** « La pousse étincelle », l'icône officielle de Cultisia. `surMarque` : version coton, pour un fond encre. */
export function IconeCultisia({ surMarque, className }: { surMarque?: boolean; className?: string }) {
  if (surMarque) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src="/marque/cultisia-inverse.svg" alt="" width={24} height={24} className={className} />;
  }
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marque/cultisia.svg" alt="" width={24} height={24} className={`${className ?? ""} [[data-theme=dark]_&]:hidden`} />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/marque/cultisia-inverse.svg" alt="" width={24} height={24} className={`${className ?? ""} hidden [[data-theme=dark]_&]:block`} />
    </>
  );
}
