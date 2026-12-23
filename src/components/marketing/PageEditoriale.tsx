import type { ReactNode } from "react";
import Link from "next/link";

interface ActionPage { label: string; href: string; variante?: "primary" | "secondary"; externe?: boolean }

/** Pages de lecture (aide, guides, légal) : un titre, une phrase, puis le contenu. */
export function PageEditoriale({ titre, sousTitre, actions, children }: { titre: string; sousTitre: string; actions?: ActionPage[]; children: ReactNode }) {
  return (
    <>
      <section className="sp-ouv sp-ouv-seule">
        <div className="sp-int">
          <div className="sp-ouv-texte">
            <h1>{titre}</h1>
            <p className="sp-intro">{sousTitre}</p>
            {actions?.length ? (
              <div className="sp-appel">
                {actions.map((a) => {
                  const classe = `cs-btn ${a.variante === "secondary" ? "cs-btn-outline" : "cs-btn-primary"}`;
                  return a.externe
                    ? <a key={a.href} href={a.href} target="_blank" rel="noopener noreferrer" className={classe}>{a.label}</a>
                    : <Link key={a.href} href={a.href} className={classe}>{a.label}</Link>;
                })}
              </div>
            ) : null}
          </div>
        </div>
      </section>
      <div className="sp-int sp-lecture">{children}</div>
    </>
  );
}
