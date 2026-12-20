import { Logo, type LogoTone } from "@/components/ui/Logo";

/** L'état vide : les sillons et le soleil, sans les feuilles (seul emploi des sillons hors du logo, dit par le design system). Tracé repris du fichier du logo final. */
const SILLONS = "M183.62 133.01A214 214 0 0 0 16.38 133.01L24.98 153.26A192 192 0 0 1 175.02 153.26Z";
const SILLON_2 = "M162.34 163.27A178 178 0 0 0 37.66 163.27L45.37 183.88A156 156 0 0 1 154.63 183.88Z";

export function EtatVide({ title, children, action }: { title: string; children?: React.ReactNode; action?: React.ReactNode }) {
  return (
    <div className="cs-vide">
      <svg viewBox="0 0 200 120" className="cs-vide-motif" aria-hidden="true">
        <path className="s" d={SILLONS} transform="translate(0,-60)" />
        <path className="s" d={SILLON_2} transform="translate(0,-60)" />
        <circle className="p" cx="100" cy="30" r="14" />
      </svg>
      <h3 className="cs-vide-titre">{title}</h3>
      {children ? <p className="cs-vide-texte">{children}</p> : null}
      {action ? <div className="cs-vide-action">{action}</div> : null}
    </div>
  );
}

/** Logo posé sur un fond de la bonne famille : le choix du fichier suit le fond, jamais l'inverse. */
export function LogoSurFond({ fond, hauteur = 56 }: { fond: "surface" | "brand" | "photo"; hauteur?: number }) {
  const tone: LogoTone = fond === "surface" ? "on-light" : fond === "brand" ? "on-dark" : "on-color";
  const taille = hauteur >= 80 ? "xl" : hauteur >= 56 ? "lg" : hauteur >= 40 ? "md" : "sm";
  return <Logo variant="horizontal" size={taille} tone={tone} />;
}
