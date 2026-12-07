import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  DangerTriangleIcon,
  ShieldCheckIcon,
  StarIcon,
} from "@solar-icons/react/linear";
import { formatFcfa } from "@/lib/demo";
import { OFFRES_CATALOGUE_MARCHE, ROLES_ACTEURS_MARCHE } from "@/lib/demo/marche-catalogue";
import { construireLienWaMe, PAYS_UEMOA_CONFIG } from "@/lib/marche/whatsapp-kit";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const offre = OFFRES_CATALOGUE_MARCHE.find((o) => o.id === id);
  if (!offre) return { title: "Offre introuvable | Cultiso" };
  return {
    title: `${offre.titre} — ${offre.vendeur.nom} | Marché Cultiso`,
    description: offre.description,
  };
}

export default async function PageOffrePublique({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const offre = OFFRES_CATALOGUE_MARCHE.find((o) => o.id === id);
  if (!offre) notFound();

  const paysCode = offre.pays ?? "TG";
  const paysNom = PAYS_UEMOA_CONFIG[paysCode].nom;
  const estIntrantSensible =
    offre.categorie === "intrants" ||
    offre.specs.some((s) => /dar|vaccin|phyto|froid|homolog/i.test(`${s.label} ${s.valeur}`));

  const lienWa = construireLienWaMe({
    message: `Bonjour ${offre.vendeur.nom}, je souhaite commander ou demander un devis pour « ${offre.titre} » vu sur Cultiso (${paysNom}).`,
  });

  return (
    <div className="max-w-[1100px] w-full mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-8">
      <Link
        href="/place-du-marche"
        className="inline-flex items-center gap-1.5 text-[13px] font-semibold text-t-brand no-underline hover:underline"
      >
        <ArrowLeftIcon className="w-4 h-4" />
        <span>Retour à la Place du Marché</span>
      </Link>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Visuel principal */}
        <div className="lg:col-span-6 space-y-3">
          <div className="relative aspect-[4/3] rounded-2xl overflow-hidden border border-border bg-sunken">
            <Image
              src={offre.image}
              alt={offre.titre}
              fill
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
              priority
            />
          </div>
          {offre.galerie.length > 1 && (
            <div className="grid grid-cols-3 gap-2.5">
              {offre.galerie.slice(0, 3).map((src, i) => (
                <div key={`${src}-${i}`} className="relative aspect-[4/3] rounded-xl overflow-hidden border border-border bg-sunken">
                  <Image src={src} alt="" fill sizes="180px" className="object-cover" />
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Détails commerciaux, paliers & garde-fous */}
        <div className="lg:col-span-6 space-y-5">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-[12px]">
              <span className="px-2.5 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand font-semibold">
                {offre.roleActeur ? ROLES_ACTEURS_MARCHE[offre.roleActeur] : offre.categorie}
              </span>
              <span className="text-muted">
                {offre.vendeur.ville}, {paysNom}
              </span>
              {offre.preventeJours ? (
                <span className="px-2.5 py-0.5 rounded-full bg-sunken border border-border font-semibold text-foreground">
                  Pré-vente J-{offre.preventeJours}
                </span>
              ) : null}
            </div>
            <h1 className="font-title font-bold text-[clamp(24px,3vw,34px)] leading-tight m-0">
              {offre.titre}
            </h1>
            <p className="text-[14.5px] text-muted leading-relaxed m-0">{offre.description}</p>
          </div>

          {/* Vendeur */}
          <div className="rounded-xl border border-border bg-surface p-3.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <Link
                href={`/marche/boutique/${offre.vendeur.id}`}
                className="font-title font-bold text-[15px] text-foreground no-underline hover:text-t-brand inline-flex items-center gap-1.5"
              >
                <span>{offre.vendeur.nom}</span>
                {offre.vendeur.verifie && <CheckCircleIcon className="w-4 h-4 text-t-brand" />}
              </Link>
              <div className="text-[12px] text-muted">
                {offre.vendeur.region} · Délai : {offre.delaiLivraison}
              </div>
            </div>
            <div className="inline-flex items-center gap-1 text-[13px] font-semibold">
              <StarIcon className="w-4 h-4 text-[var(--cul-amber-fg,#B45309)]" />
              <span>{offre.vendeur.note.toFixed(1)}</span>
              <span className="text-muted font-normal">({offre.vendeur.nbAvis} avis)</span>
            </div>
          </div>

          {/* Multi-tarifs Détail / HORECA / Gros */}
          <div className="space-y-2">
            <div className="text-[12px] font-bold uppercase tracking-wider text-muted">
              Paliers tarifaires &amp; conditionnements
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(offre.paliersPrix && offre.paliersPrix.length > 0
                ? offre.paliersPrix
                : offre.variantes.map((v) => ({
                    segment: "detail" as const,
                    libelle: v.libelle,
                    prixFcfa: v.prixFcfa,
                    minQuantiteLabel: `${v.poidsKg} kg`,
                  }))
              ).map((p, i) => (
                <div key={`${p.libelle}-${i}`} className="rounded-xl border border-border bg-surface p-3">
                  <div className="text-[11.5px] text-muted">{p.libelle}</div>
                  <div className="font-title font-bold text-[16px] text-foreground tabular-nums">
                    {formatFcfa(p.prixFcfa)}
                  </div>
                  <div className="text-[11px] text-t-brand font-medium">{p.minQuantiteLabel}</div>
                </div>
              ))}
            </div>
          </div>

          {offre.poidsVariable && (
            <div className="rounded-xl border border-border bg-background px-3.5 py-2.5 text-[12.5px] text-muted flex items-center gap-2">
              <ShieldCheckIcon className="w-4 h-4 text-t-brand shrink-0" />
              <span>
                <strong className="text-foreground">Lot à poids variable :</strong> la pesée exacte
                est confirmée avant validation du lien de paiement Mobile Money séquestré.
              </span>
            </div>
          )}

          {estIntrantSensible && (
            <div className="rounded-xl border border-[var(--cul-amber-border,#F59E0B)] bg-[var(--cul-amber-bg,#FEF3C7)]/40 p-3.5 space-y-2">
              <div className="flex items-center gap-2 text-[13px] font-bold text-foreground">
                <DangerTriangleIcon className="w-4 h-4 text-[var(--cul-amber-fg,#B45309)]" />
                <span>Garde-fou intrant réglementé (DAR / Chaîne du froid / Posologie)</span>
              </div>
              <p className="text-[12.5px] text-muted m-0">
                Vérifiez les doses recommandées, le Délai Avant Récolte (DAR) ou la conservation avant application.
              </p>
              <Link href="/experts" className="text-[12.5px] font-semibold text-t-brand no-underline hover:underline inline-flex items-center gap-1">
                <span>Vérifier avec un Expert / Vétérinaire Cultiso</span>
                <ArrowRightIcon className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          <div className="flex flex-wrap gap-3 pt-1">
            <Link
              href={`/marche/catalogue?offre=${encodeURIComponent(offre.id)}`}
              className="cul-focus cul-btn-primary cul-btn-pill no-underline"
            >
              <span>Commander avec séquestre</span>
              <ArrowRightIcon className="w-4 h-4" />
            </Link>
            <Link
              href="/marche/demandes-b2b"
              className="cul-focus cul-btn-secondary cul-btn-pill no-underline"
            >
              Demander un devis B2B
            </Link>
            <a
              href={lienWa}
              target="_blank"
              rel="noopener noreferrer"
              className="cul-focus cul-btn-secondary cul-btn-pill no-underline"
            >
              Contacter sur WhatsApp
            </a>
          </div>
        </div>
      </div>

      {/* Spécifications techniques & Avis */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4 border-t border-border">
        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <h2 className="font-title font-bold text-[17px] m-0">Spécifications techniques</h2>
          <dl className="divide-y divide-border/70 m-0">
            {offre.specs.map((s) => (
              <div key={s.label} className="py-2 flex justify-between gap-4 text-[13px]">
                <dt className="text-muted">{s.label}</dt>
                <dd className="font-semibold text-foreground m-0 text-right">{s.valeur}</dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="rounded-2xl border border-border bg-surface p-5 space-y-3">
          <h2 className="font-title font-bold text-[17px] m-0">
            Avis acheteurs vérifiés ({offre.avis.length})
          </h2>
          {offre.avis.length === 0 ? (
            <p className="text-[13px] text-muted m-0">Aucun avis publié pour ce lot pour le moment.</p>
          ) : (
            <div className="space-y-3">
              {offre.avis.map((a) => (
                <div key={a.id} className="rounded-xl bg-background border border-border/70 p-3 space-y-1">
                  <div className="flex items-center justify-between text-[12px]">
                    <span className="font-semibold text-foreground">
                      {a.auteur} · {a.ville}
                    </span>
                    <span className="text-muted">{a.date}</span>
                  </div>
                  <p className="text-[12.5px] text-muted m-0">{a.commentaire}</p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
