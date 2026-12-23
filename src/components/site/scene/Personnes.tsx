import { IconeCultisia } from "@/components/layout/IconeNav";

/** L'équipe de la ferme d'exemple. Personnages inventés : les portraits viennent des photos sous licence du site. */
export const PERSONNES = {
  afi: { nom: "Afi", poste: "Propriétaire", visage: true },
  koffi: { nom: "Koffi", poste: "Responsable", visage: true },
  yao: { nom: "Yao", poste: "Terrain", visage: true },
  kodjo: { nom: "Kodjo", poste: "Achats", visage: true },
  edem: { nom: "Edem", poste: "Comptable", visage: true },
  akossiwa: { nom: "Akossiwa", poste: "Présidente", visage: false },
  komi: { nom: "Komi", poste: "Magasinier", visage: false },
  essi: { nom: "Essi", poste: "Trésorière", visage: false },
} as const;
export type Personne = keyof typeof PERSONNES;

export function Visage({ qui, taille = 24, avecNom }: { qui: Personne | "cultisia"; taille?: number; avecNom?: boolean }) {
  if (qui === "cultisia") return <span className="sc-visage sc-visage-ia" style={{ width: taille, height: taille }}><IconeCultisia className="sc-ia" /></span>;
  const p = PERSONNES[qui];
  const rond = p.visage
    // eslint-disable-next-line @next/next/no-img-element
    ? <img className="sc-visage" src={`/images/site/visages/${qui}.webp`} alt="" width={taille} height={taille} style={{ width: taille, height: taille }} decoding="async" />
    : <span className="sc-visage sc-visage-lettre" style={{ width: taille, height: taille }}>{p.nom[0]}</span>;
  return avecNom ? <span className="sc-qui">{rond}{p.nom}</span> : rond;
}
