import type { ReactNode } from "react";
import Link from "next/link";
import { AddCircleIcon, ArrowRightIcon, CalculatorMinimalisticIcon, CheckIcon, UserCheckIcon } from "@solar-icons/react/linear";
import { IconeCultisia } from "@/components/layout/IconeNav";
import { APPEL, DISCUTER } from "@/components/layout/marketing-nav";
import { fr } from "@/lib/site/typo";

const dire = (x: ReactNode) => (typeof x === "string" ? fr(x) : x);

export function BoutonAppel({ dore, note }: { dore?: boolean; note?: boolean }) {
  return (
    <div className="sp-appel">
      <Link href={APPEL.href} className={`cs-btn sp-btn-grand ${dore ? "cs-btn-cta" : "cs-btn-primary"}`}>{APPEL.label}</Link>
      <Link href={DISCUTER.href} className="cs-btn sp-btn-grand sp-btn-second">{DISCUTER.label}</Link>
      {note ? <p>{APPEL.note}</p> : null}
    </div>
  );
}

export function LienFleche({ href, children }: { href: string; children: ReactNode }) {
  return <Link href={href} className="sp-lien-fleche">{children}<ArrowRightIcon className="sp-ic-s" aria-hidden="true" /></Link>;
}

export function Section({ id, ton = "clair", titre, texte, centre, children }: { id?: string; ton?: "clair" | "creux" | "marque"; titre?: string; texte?: ReactNode; centre?: boolean; children?: ReactNode }) {
  return (
    <section id={id} className={`sp-section sp-ton-${ton}`}>
      <div className="sp-int">
        {titre ? (
          <header className={`sp-chapeau${centre ? " sp-centre" : ""}`}>
            <h2>{fr(titre)}</h2>
            {texte ? <p>{dire(texte)}</p> : null}
          </header>
        ) : null}
        {children}
      </div>
    </section>
  );
}

export interface Question { q: string; r: ReactNode }
export function Questions({ titre = "Questions fréquentes", items }: { titre?: string; items: Question[] }) {
  return (
    <Section>
      <div className="sp-faq">
        <h2>{titre}</h2>
        <div>
          {items.map((i) => (
            <details key={i.q}>
              <summary>{fr(i.q)}<AddCircleIcon className="sp-ic" aria-hidden="true" /></summary>
              <div>{dire(i.r)}</div>
            </details>
          ))}
        </div>
      </div>
    </Section>
  );
}

/** Ouverture d'une page : titre et bouton à gauche, visuel à droite ; sans visuel, le texte seul. */
export function Ouverture({ titre, texte, visuel, photo, centre, large, appel = true, children }: { titre: string; texte: ReactNode; visuel?: ReactNode; photo?: { src: string; alt: string }; centre?: boolean; large?: boolean; appel?: boolean; children?: ReactNode }) {
  const seul = !visuel && !photo;
  return (
    <section className={`sp-ouv${seul ? " sp-ouv-seule" : ""}${centre ? " sp-ouv-centre" : ""}${large ? " sp-ouv-large" : ""}`}>
      <div className={`sp-int${seul ? "" : " sp-ouv-int"}`}>
        <div className="sp-ouv-texte">
          <h1>{fr(titre)}</h1>
          <p className="sp-intro">{dire(texte)}</p>
          {children ?? (appel ? <BoutonAppel note /> : null)}
        </div>
        {photo ? (
          <div className="sp-ouv-photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photo.src} alt={photo.alt} fetchPriority="high" />
          </div>
        ) : null}
        {visuel ? <div>{visuel}</div> : null}
      </div>
    </section>
  );
}

export function Points({ items }: { items: string[] }) {
  return <ul className="sp-points">{items.map((p) => <li key={p}><CheckIcon aria-hidden="true" /><span>{fr(p)}</span></li>)}</ul>;
}

export const NoteExemple = () => <p className="sp-exemple">Écrans d&apos;exemple, avec une ferme et des personnes inventées.</p>;

export interface Rangee { id?: string; titre: string; texte: string; points?: string[]; visuel: ReactNode; lien?: { href: string; label: string } }
export function Rangees({ items, niveau = 2 }: { items: Rangee[]; niveau?: 2 | 3 }) {
  const Titre = niveau === 2 ? "h2" : "h3";
  return (
    <div className="sp-rangees">
      {items.map((r) => (
        <div key={r.titre} id={r.id} className="sp-rangee">
          <div className="sp-rangee-texte">
            <Titre>{fr(r.titre)}</Titre>
            <p>{fr(r.texte)}</p>
            {r.points ? <Points items={r.points} /> : null}
            {r.lien ? <LienFleche href={r.lien.href}>{r.lien.label}</LienFleche> : null}
          </div>
          <div className="sp-scene">{r.visuel}</div>
        </div>
      ))}
      <NoteExemple />
    </div>
  );
}

export function ListeLiens({ items }: { items: { href: string; titre: string; texte: string }[] }) {
  return (
    <ul className="sp-liste-liens">
      {items.map((l) => <li key={l.href}><Link href={l.href}><b>{fr(l.titre)}</b><span>{fr(l.texte)}</span><ArrowRightIcon aria-hidden="true" /></Link></li>)}
    </ul>
  );
}

/** La règle de Cultisia, trois étapes dans l'ordre. */
export function RegleCultisia() {
  return (
    <ol className="sp-regle sp-relais">
      <li><span className="sp-relais-qui sp-relais-ia"><IconeCultisia /></span><div><h3>L&apos;IA propose</h3><p>Cultisia lit ta question, cherche dans ses sources et te fait une proposition claire.</p></div></li>
      <li><span className="sp-relais-qui sp-relais-code"><CalculatorMinimalisticIcon aria-hidden="true" /></span><div><h3>Le logiciel calcule</h3><p>Les quantités, les doses et les montants passent par un vrai calcul. L&apos;IA ne devine jamais un résultat.</p></div></li>
      <li><span className="sp-relais-qui sp-relais-expert"><UserCheckIcon aria-hidden="true" /></span><div><h3>L&apos;expert valide</h3><p>Quand l&apos;enjeu le demande, un agronome ou un vétérinaire relit et donne son avis.</p></div></li>
    </ol>
  );
}
