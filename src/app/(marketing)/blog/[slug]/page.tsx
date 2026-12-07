import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckCircleIcon,
  ClockCircleIcon,
} from "@solar-icons/react/linear";
import { ARTICLES_BLOG, trouverArticleBlog } from "@/lib/blog/articles";

export function generateStaticParams() {
  const params: { slug: string }[] = [];
  for (const article of ARTICLES_BLOG) {
    params.push({ slug: article.slug });
    if (article.legacyId) {
      params.push({ slug: article.legacyId });
    }
  }
  return params;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = trouverArticleBlog(slug);
  if (!article) return { title: "Article introuvable | Cultiso" };
  return {
    title: `${article.titre} | Blog Cultiso`,
    description: article.resume,
  };
}

export default async function ArticleBlogPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const article = trouverArticleBlog(slug);
  if (!article) notFound();

  const lies = ARTICLES_BLOG.filter((a) => a.slug !== article.slug).slice(0, 3);

  return (
    <article className="bg-background text-foreground py-10 lg:py-14">
      <div className="max-w-[900px] mx-auto px-4 sm:px-6 space-y-8">
        {/* Fil d'Ariane */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/blog"
            className="inline-flex items-center gap-1.5 text-[13.5px] font-semibold text-t-brand no-underline hover:underline"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            <span>Retour au blog</span>
          </Link>

          <div className="flex items-center gap-2 text-[12px] text-muted">
            <span className="px-2.5 py-0.5 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand font-bold uppercase tracking-wider">
              {article.categorie}
            </span>
            <span>{article.date}</span>
          </div>
        </div>

        {/* En-tête éditorial */}
        <header className="space-y-4">
          <h1 className="font-title font-extrabold text-[clamp(28px,4vw,44px)] leading-[1.12] tracking-tight text-foreground m-0">
            {article.titre}
          </h1>
          <p className="text-[17px] sm:text-[18.5px] text-muted leading-relaxed m-0">
            {article.resume}
          </p>
          <div className="flex flex-wrap items-center gap-4 pt-2 text-[13px] text-muted">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand font-bold text-[12px] flex items-center justify-center">
                {article.auteur.slice(0, 2).toUpperCase()}
              </div>
              <div>
                <span className="font-semibold text-foreground block leading-tight">
                  {article.auteur}
                </span>
                <span className="text-[12px] text-muted">{article.roleAuteur}</span>
              </div>
            </div>
            <span className="inline-flex items-center gap-1 text-muted">
              <ClockCircleIcon className="w-4 h-4" />
              Lecture : {article.tempsLecture}
            </span>
          </div>
        </header>

        {/* Image de couverture */}
        <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden border border-border bg-sunken">
          <Image
            src={article.imageUrl}
            alt={article.titre}
            fill
            sizes="(max-width: 900px) 100vw, 900px"
            className="object-cover"
            priority
          />
        </div>

        {/* Corps de l'article */}
        <div className="space-y-8 pt-2">
          {article.sections.map((section) => (
            <section key={section.titre} className="space-y-3">
              <h2 className="font-title font-bold text-[22px] sm:text-[24px] text-foreground m-0">
                {section.titre}
              </h2>
              {section.paragraphes.map((p, idx) => (
                <p
                  key={idx}
                  className="text-[16px] leading-[1.75] text-foreground/90 m-0"
                >
                  {p}
                </p>
              ))}
              {section.points && section.points.length > 0 && (
                <ul className="space-y-2.5 pt-1 pl-0 list-none m-0">
                  {section.points.map((point, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-[15.5px] leading-relaxed text-foreground/90 bg-surface border border-border rounded-xl p-3.5"
                    >
                      <CheckCircleIcon className="w-5 h-5 text-t-brand shrink-0 mt-0.5" />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>

        {/* Encadré À retenir */}
        <aside className="rounded-2xl border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)] p-6 space-y-3">
          <h3 className="font-title font-bold text-[17px] text-t-brand m-0">
            À retenir pour votre exploitation
          </h3>
          <ul className="space-y-2 m-0 pl-5 text-[14.5px] text-foreground">
            {article.aRetenir.map((item, idx) => (
              <li key={idx}>{item}</li>
            ))}
          </ul>
        </aside>

        {/* CTA contextuel */}
        <div className="rounded-2xl border border-border bg-surface p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1 max-w-xl">
            <h3 className="font-title font-bold text-[19px] text-foreground m-0">
              {article.cta.titre}
            </h3>
            <p className="text-[14px] text-muted m-0">{article.cta.description}</p>
          </div>
          <Link
            href={article.cta.href}
            className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill no-underline shrink-0"
          >
            <span>{article.cta.label}</span>
            <ArrowRightIcon className="w-4 h-4" />
          </Link>
        </div>
      </div>

      {/* Articles liés */}
      <section className="max-w-[1100px] mx-auto px-4 sm:px-6 mt-16 pt-12 border-t border-border">
        <div className="flex items-center justify-between mb-6">
          <h2 className="font-title font-bold text-[22px] text-foreground m-0">
            Continuer la lecture
          </h2>
          <Link
            href="/blog"
            className="text-[13.5px] font-semibold text-t-brand no-underline hover:underline"
          >
            Tous les articles →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {lies.map((post) => (
            <Link
              key={post.slug}
              href={`/blog/${post.slug}`}
              className="group rounded-2xl border border-border bg-surface overflow-hidden no-underline flex flex-col"
            >
              <div className="relative h-40 w-full bg-sunken">
                <Image
                  src={post.imageUrl}
                  alt={post.titre}
                  fill
                  sizes="(max-width: 768px) 100vw, 33vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-4 space-y-1.5">
                <div className="text-[10.5px] font-bold uppercase tracking-wider text-t-brand">
                  {post.categorie} · {post.tempsLecture}
                </div>
                <h3 className="font-title font-bold text-[15.5px] text-foreground m-0 group-hover:text-t-brand transition-colors line-clamp-2">
                  {post.titre}
                </h3>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </article>
  );
}
