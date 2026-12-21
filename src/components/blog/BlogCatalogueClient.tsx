"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRightIcon, MagnifierIcon } from "@solar-icons/react/linear";
import {
  ARTICLES_BLOG,
  CATEGORIES_BLOG,
  type CategorieBlog,
} from "@/lib/blog/articles";

const TAILLE_LOT = 3;

export function BlogCatalogueClient() {
  const [categorieActive, setCategorieActive] = useState<"TOUT" | CategorieBlog>("TOUT");
  const [recherche, setRecherche] = useState("");
  const [nombreAffiche, setNombreAffiche] = useState(TAILLE_LOT);

  const articleVedette = useMemo(
    () => ARTICLES_BLOG.find((a) => a.vedette) ?? ARTICLES_BLOG[0],
    [],
  );

  const articlesFiltres = useMemo(() => {
    const q = recherche.trim().toLowerCase();
    const afficherVedetteEnTete = categorieActive === "TOUT" && q.length === 0;

    return ARTICLES_BLOG.filter((a) => {
      if (afficherVedetteEnTete && a.slug === articleVedette.slug) return false;
      if (categorieActive !== "TOUT" && a.categorie !== categorieActive) return false;
      if (q) {
        const cible = `${a.titre} ${a.resume} ${a.categorie} ${a.auteur}`.toLowerCase();
        if (!cible.includes(q)) return false;
      }
      return true;
    });
  }, [categorieActive, recherche, articleVedette.slug]);

  const articlesVisibles = articlesFiltres.slice(0, nombreAffiche);
  const restants = Math.max(0, articlesFiltres.length - articlesVisibles.length);
  const afficherVedette = categorieActive === "TOUT" && recherche.trim().length === 0;

  const changerCategorie = (cat: "TOUT" | CategorieBlog) => {
    setCategorieActive(cat);
    setNombreAffiche(TAILLE_LOT);
  };

  return (
    <div className="min-h-screen bg-background py-10 lg:py-14 font-sans">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        {/* En-tête de la page */}
        <div className="mb-10 lg:mb-12 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl">
            <span className="inline-flex items-center px-3 py-1 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[12px] font-semibold mb-3">
              Ressources &amp; Terrain Cultiso
            </span>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold text-foreground font-title mb-3 tracking-tight">
              Insights pour l&apos;agrobusiness
            </h1>
            <p className="text-[16px] sm:text-lg text-muted leading-relaxed m-0">
              Guides pratiques, analyses de marché et retours terrain pour structurer, financer et piloter vos projets agricoles en Afrique de l&apos;Ouest.
            </p>
          </div>

          <label className="flex items-center gap-2 bg-surface border border-border rounded-full px-4 min-h-11 w-full lg:w-[320px] shrink-0">
            <MagnifierIcon className="w-4 h-4 text-muted shrink-0" />
            <input
              type="search"
              value={recherche}
              onChange={(e) => {
                setRecherche(e.target.value);
                setNombreAffiche(TAILLE_LOT);
              }}
              placeholder="Rechercher un article, culture..."
              className="w-full bg-transparent text-[13.5px] text-foreground outline-none placeholder:text-muted"
            />
          </label>
        </div>

        {/* Article à la une */}
        {afficherVedette && (
          <Link
            href={`/blog/${articleVedette.slug}`}
            className="group flex flex-col md:flex-row gap-8 lg:gap-12 items-center mb-14 bg-surface p-6 sm:p-8 lg:p-10 rounded-[var(--ork-use-radius-card)] border border-border hover:border-[var(--ork-use-border-input)] transition-colors no-underline"
          >
            <div className="w-full md:w-5/12 flex flex-col items-start order-2 md:order-1">
              <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-t-brand mb-4 uppercase">
                <span>{articleVedette.categorie}</span>
                <span className="text-muted opacity-50">•</span>
                <span className="text-muted">{articleVedette.date}</span>
                <span className="text-muted opacity-50">•</span>
                <span className="text-muted">{articleVedette.tempsLecture}</span>
              </div>
              <h2 className="text-2xl sm:text-3xl font-extrabold text-foreground font-title mb-3 leading-tight group-hover:text-t-brand transition-colors">
                {articleVedette.titre}
              </h2>
              <p className="text-[15.5px] text-muted mb-6 leading-relaxed">
                {articleVedette.resume}
              </p>
              <span className="inline-flex items-center gap-2 text-t-brand font-bold text-sm tracking-wider uppercase">
                <span>Lire l&apos;article</span>
                <ArrowRightIcon className="w-4 h-4 group-hover:translate-x-1.5 transition-transform duration-200" />
              </span>
            </div>
            <div className="w-full md:w-7/12 order-1 md:order-2">
              <div className="relative aspect-[16/10] w-full rounded-2xl overflow-hidden bg-sunken border border-border">
                <Image
                  src={articleVedette.imageUrl}
                  alt={articleVedette.titre}
                  fill
                  sizes="(max-width: 768px) 100vw, 58vw"
                  className="object-cover group-hover:scale-105 transition-transform duration-500"
                  priority
                />
              </div>
            </div>
          </Link>
        )}

        {/* Barre de filtres */}
        <div
          role="group"
          aria-label="Filtrer les articles par catégorie"
          className="flex flex-wrap gap-2 mb-10"
        >
          {CATEGORIES_BLOG.map((category) => {
            const actif = categorieActive === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => changerCategorie(category)}
                aria-pressed={actif}
                className={`cul-focus cul-pill-tab !px-4 !min-h-[40px] !text-[12px] tracking-wide cursor-pointer ${
                  actif
                    ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-t-brand font-bold"
                    : ""
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        {/* Grille d'articles */}
        {articlesVisibles.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-10 text-center space-y-3 mb-16">
            <p className="text-[16px] font-semibold text-foreground m-0">
              Aucun article ne correspond à cette recherche.
            </p>
            <button
              type="button"
              onClick={() => {
                setCategorieActive("TOUT");
                setRecherche("");
                setNombreAffiche(TAILLE_LOT);
              }}
              className="cul-focus cul-btn-secondary cul-btn-pill cursor-pointer"
            >
              Réinitialiser les filtres
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-7 gap-y-12 mb-14">
            {articlesVisibles.map((post) => (
              <Link
                href={`/blog/${post.slug}`}
                key={post.slug}
                className="group flex flex-col h-full cursor-pointer no-underline"
              >
                <div className="relative aspect-[16/10] w-full rounded-[var(--ork-use-radius-card)] overflow-hidden bg-sunken mb-4 border border-border">
                  <Image
                    src={post.imageUrl}
                    alt={post.titre}
                    fill
                    sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
                    className="object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                </div>

                <div className="flex flex-col flex-grow">
                  <div className="flex items-center gap-2 text-[11px] font-bold tracking-widest text-t-brand mb-2.5 uppercase">
                    <span>{post.categorie}</span>
                    <span className="text-muted opacity-50">•</span>
                    <span className="text-muted">{post.date}</span>
                    <span className="text-muted opacity-50">•</span>
                    <span className="text-muted">{post.tempsLecture}</span>
                  </div>
                  <h3 className="text-[19px] font-bold font-title text-foreground mb-2 leading-snug group-hover:text-t-brand transition-colors line-clamp-2">
                    {post.titre}
                  </h3>
                  <p className="text-[14.5px] text-muted leading-relaxed line-clamp-3 m-0">
                    {post.resume}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Chargement progressif */}
        {restants > 0 && (
          <div className="flex justify-center mb-16">
            <button
              type="button"
              onClick={() => setNombreAffiche((n) => n + TAILLE_LOT)}
              className="cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill cursor-pointer"
            >
              Voir plus d&apos;articles ({restants} restant{restants > 1 ? "s" : ""})
            </button>
          </div>
        )}
      </div>

      {/* Section CTA */}
      <div className="border-t border-border bg-surface py-16 sm:py-20 mt-8">
        <div className="max-w-[820px] mx-auto px-6 text-center">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-extrabold text-foreground font-title mb-4 leading-tight">
            Passez de la lecture à la simulation de votre projet agricole.
          </h2>
          <p className="text-[15.5px] text-muted mb-8 max-w-xl mx-auto">
            Testez gratuitement le simulateur Projets, consultez les cours des prix réels ou explorez la Place du Marché.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Link
              href="/projets/nouveau"
              className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill w-full sm:w-auto no-underline"
            >
              Simuler mon business plan
            </Link>
            <Link
              href="/cours-des-prix"
              className="cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill w-full sm:w-auto no-underline"
            >
              Consulter les cours des prix
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
