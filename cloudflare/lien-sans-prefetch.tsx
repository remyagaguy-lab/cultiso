// Remplace next/link dans le build Cloudflare (voir vite.config.ts).
// Par défaut, chaque lien visible préchargeait la page cible ET tous ses scripts (graphiques, carte, tableaux) :
// plus de 170 scripts, 2,7 Mo décodés, dès la page de connexion. Ici le préchargement automatique est coupé ;
// la navigation au clic reste identique. `prefetch` explicite sur un lien reprend la main.
import type { ComponentProps } from "react";
import Link from "vinext/shims/link";

export { useLinkStatus } from "vinext/shims/link";

export default function LienSansPrefetch(props: ComponentProps<typeof Link>) {
  return <Link prefetch={false} {...props} />;
}
