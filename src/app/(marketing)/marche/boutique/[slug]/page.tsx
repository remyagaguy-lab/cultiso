import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  MapPointIcon,
  StarIcon,
} from "@solar-icons/react/linear";
import { formatFcfa } from "@/lib/demo";
import {
  DEMANDES_MARCHE_DEMO,
  OFFRES_CATALOGUE_MARCHE,
  ROLES_ACTEURS_MARCHE,
} from "@/lib/demo/marche-catalogue";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const offres = OFFRES_CATALOGUE_MARCHE.filter((o) => o.vendeur.id === slug);
  if (offres.length === 0) return { title: "Boutique introuvable | Cultiso" };
  return {
    title: `${offres[0].vendeur.nom} — Vitrine Double Flux | Cultiso`,
    description: `Catalogue et approvisionnements de ${offres[0].vendeur.nom} (${offres[0].vendeur.ville}).`,
  };
}

export default async function PageBoutiquePublique({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const offresVendeur = OFFRES_CATALOGUE_MARCHE.filter((o) => o.vendeur.id === slug);
  if (offresVendeur.length === 0) notFound();

  const vendeur = offresVendeur[0].vendeur;
  const roleLabel = offresVendeur[0].roleActeur
    ? ROLES_ACTEURS_MARCHE[offresVendeur[0].roleActeur]
    : "Acteur agricole vérifié";

  // Aperçu du second sens du flux (ce que l'acteur achète ou source sur la plateforme)
  const besoinsAssocies = DEMANDES_MARCHE_DEMO.slice(0, 2);

  return (
    <div className="max-w-[1150px] w-full mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-8">
      <Link
        href="/place-du-marche"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-t-brand no-underline hover:underline"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        <span>Retour à la Place du Marché</span>
      </Link>

      {/* En-tête Boutique Double Flux */}
      <div className="rounded-2xl border border-border bg-surface p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand font-semibold">
              {roleLabel}
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-background border border-border text-foreground font-semibold">
              Ouvert · Retrait mardi &amp; vendredi 08h–17h
            </span>
          </div>
          <h1 className="font-title font-bold text-[clamp(24px,3vw,34px)] m-0 flex items-center gap-2">
            <span>{vendeur.nom}</span>
            {vendeur.verifie && <CheckCircleIcon className="w-6 h-6 text-t-brand" />}
          </h1>
          <div className="flex flex-wrap items-center gap-4 text-[13px] text-muted">
            <span className="inline-flex items-center gap-1">
              <MapPointIcon className="w-4 h-4 text-t-brand" />
              {vendeur.ville} · {vendeur.region}
            </span>
            <span className="inline-flex items-center gap-1">
              <StarIcon className="w-4 h-4 text-[var(--cul-amber-fg,#B45309)]" />
              <strong className="text-foreground">{vendeur.note.toFixed(1)}</strong> ({vendeur.nbAvis} avis)
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link href="/marche/demandes" className="cul-focus cul-btn-secondary cul-btn-pill no-underline">
            Demander un devis B2B
          </Link>
          <Link href="/marche/catalogue" className="cul-focus cul-btn-primary cul-btn-pill no-underline">
            <span>Passer commande</span>
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Double flux Achat <-> Vente */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-4">
          <h2 className="font-title font-bold text-[19px] m-0">
            Ce que cette boutique vend ({offresVendeur.length})
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {offresVendeur.map((o) => (
              <Link
                key={o.id}
                href={`/marche/offre/${o.id}`}
                className="rounded-2xl border border-border bg-surface overflow-hidden no-underline hover:shadow-md transition-shadow flex flex-col"
              >
                <div className="relative h-36 w-full bg-sunken">
                  <Image src={o.image} alt={o.titre} fill sizes="320px" className="object-cover" />
                </div>
                <div className="p-4 space-y-1">
                  <div className="font-title font-bold text-[15px] text-foreground">{o.titre}</div>
                  <div className="text-[13px] font-bold text-t-brand tabular-nums">
                    {o.variantes[0] ? formatFcfa(o.variantes[0].prixFcfa) : "Sur devis"}{" "}
                    <span className="font-normal text-muted">· {o.variantes[0]?.libelle}</span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>

        <aside className="lg:col-span-4 rounded-2xl border border-border bg-surface p-5 space-y-3">
          <h2 className="font-title font-bold text-[16px] m-0">
            Approvisionnements &amp; flux entrants recherchés
          </h2>
          <p className="text-[12.5px] text-muted m-0">
            Chaque acteur Cultiso peut vendre ses productions tout en sourçant ses matières premières ou emballages :
          </p>
          <div className="space-y-2.5">
            {besoinsAssocies.map((b) => (
              <div key={b.id} className="rounded-xl bg-background border border-border/70 p-3 space-y-1">
                <div className="text-[13px] font-semibold text-foreground">{b.titre}</div>
                <div className="text-[11.5px] text-muted">
                  Plafond : {b.budgetPlafondFcfaKg ? `${formatFcfa(b.budgetPlafondFcfaKg)}/kg` : "À négocier"} · {b.delaiSouhaite}
                </div>
              </div>
            ))}
          </div>
          <Link href="/marche/demandes" className="text-[12.5px] font-semibold text-t-brand no-underline hover:underline inline-flex items-center gap-1">
            <span>Proposer un lot sur #JeCherche</span>
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </Link>
        </aside>
      </div>
    </div>
  );
}
