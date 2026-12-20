import type { ButtonHTMLAttributes, ReactNode, InputHTMLAttributes, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { Icone, type NomIcone } from "./Icone";
import { formatEcart, formatNombre } from "./format";

// Composants statiques (rendus côté serveur, sans JavaScript) du design system Cultiso v1. Styles : src/design-system/composants.css.
const cx = (...c: Array<string | false | null | undefined>) => c.filter(Boolean).join(" ");

/* ---------------- Boutons ---------------- */
export interface BoutonProps extends Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  variant?: "primary" | "cta" | "tonal" | "outline" | "text" | "danger" | "sur-marque";
  size?: "md" | "sm";
  icon?: NomIcone;
  iconEnd?: NomIcone;
  loading?: boolean;
  fullWidth?: boolean;
  children: ReactNode;
}
export function Bouton({ variant = "primary", size = "md", icon, iconEnd, loading, fullWidth, className, children, ...rest }: BoutonProps) {
  return (
    <button type="button" {...rest} className={cx("cs-btn", `cs-btn-${variant}`, `cs-btn-${size}`, fullWidth && "cs-btn-plein", loading && "cs-btn-charge", className)} disabled={rest.disabled || loading} aria-busy={loading || undefined}>
      {loading ? <span className="cs-spinner" aria-hidden="true" /> : icon ? <Icone name={icon} /> : null}
      <span>{children}</span>
      {iconEnd ? <Icone name={iconEnd} /> : null}
    </button>
  );
}

export function BoutonIcone({ label, icon, variant = "standard", className, ...rest }: { label: string; icon: NomIcone; variant?: "standard" | "tonal" | "inverse" } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...rest} className={cx("cs-iconbtn", `cs-iconbtn-${variant}`, className)} aria-label={label} title={label}>
      <Icone name={icon} />
    </button>
  );
}

/* ---------------- Champs ---------------- */
interface ChampProps { id: string; label: string; help?: string; error?: string; required?: boolean; disabled?: boolean; className?: string }
function Champ({ id, label, help, error, required, disabled, className, children }: ChampProps & { children: ReactNode }) {
  return (
    <div className={cx("cs-champ", error && "cs-champ-erreur", disabled && "cs-champ-off", className)}>
      <label htmlFor={id} className="cs-champ-libelle">
        {label}
        {required ? <span className="cs-requis" aria-hidden="true"> *</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-err`} className="cs-champ-erreur-txt">
          <Icone name="erreur" size={16} />
          {error}
        </p>
      ) : null}
      {help ? (
        <p id={`${id}-aide`} className="cs-champ-aide">
          {help}
        </p>
      ) : null}
    </div>
  );
}
const decrit = (id: string, help?: string, error?: string) => [help && `${id}-aide`, error && `${id}-err`].filter(Boolean).join(" ") || undefined;

export function ChampTexte({ id, label, help, error, required, prefix, suffix, numeric, ...rest }: ChampProps & { prefix?: string; suffix?: string; numeric?: boolean } & Omit<InputHTMLAttributes<HTMLInputElement>, "prefix" | "id">) {
  return (
    <Champ id={id} label={label} help={help} error={error} required={required} disabled={rest.disabled}>
      <div className="cs-saisie">
        {prefix ? <span className="cs-affixe">{prefix}</span> : null}
        <input id={id} aria-describedby={decrit(id, help, error)} aria-invalid={error ? true : undefined} inputMode={numeric ? "decimal" : undefined} {...rest} className={cx("cs-input", numeric && "cs-num")} />
        {suffix ? <span className="cs-affixe">{suffix}</span> : null}
      </div>
    </Champ>
  );
}

export function ChampListe({ id, label, help, error, required, options, placeholder, ...rest }: ChampProps & { options: string[]; placeholder?: string } & Omit<SelectHTMLAttributes<HTMLSelectElement>, "id">) {
  return (
    <Champ id={id} label={label} help={help} error={error} required={required} disabled={rest.disabled}>
      <div className="cs-saisie cs-select">
        <select id={id} aria-describedby={decrit(id, help, error)} aria-invalid={error ? true : undefined} {...rest} className="cs-input">
          {placeholder ? <option value="">{placeholder}</option> : null}
          {options.map((o) => (
            <option key={o} value={o}>{o}</option>
          ))}
        </select>
        <Icone name="chevron" className="cs-select-ic" />
      </div>
    </Champ>
  );
}

export function ChampZone({ id, label, help, error, required, ...rest }: ChampProps & Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, "id">) {
  return (
    <Champ id={id} label={label} help={help} error={error} required={required} disabled={rest.disabled}>
      <div className="cs-saisie cs-saisie-zone">
        <textarea id={id} rows={4} aria-describedby={decrit(id, help, error)} aria-invalid={error ? true : undefined} {...rest} className="cs-input cs-zone" />
      </div>
    </Champ>
  );
}

export function CaseACocher({ id, label, help, ...rest }: { id: string; label: string; help?: string } & Omit<InputHTMLAttributes<HTMLInputElement>, "id" | "type">) {
  return (
    <div className="cs-case">
      <input type="checkbox" id={id} aria-describedby={help ? `${id}-aide` : undefined} {...rest} className="cs-case-input" />
      <span className="cs-case-boite" aria-hidden="true"><Icone name="check" size={16} /></span>
      <span>
        <label htmlFor={id} className="cs-case-libelle">{label}</label>
        {help ? <span id={`${id}-aide`} className="cs-champ-aide">{help}</span> : null}
      </span>
    </div>
  );
}

export function Interrupteur({ id, label, help, checked = false, disabled }: { id: string; label: string; help?: string; checked?: boolean; disabled?: boolean }) {
  return (
    <div className="cs-inter">
      <span className="cs-inter-texte">
        <label htmlFor={id} className="cs-case-libelle">{label}</label>
        {help ? <span className="cs-champ-aide" id={`${id}-aide`}>{help}</span> : null}
      </span>
      <button type="button" role="switch" id={id} aria-checked={checked} aria-describedby={help ? `${id}-aide` : undefined} disabled={disabled} className="cs-inter-piste">
        <span className="cs-inter-curseur">{checked ? <Icone name="check" size={14} /> : null}</span>
      </button>
    </div>
  );
}

export function Choix({ nom, label, help, options, valeur, cartes }: { nom: string; label: string; help?: string; options: Array<{ value: string; label: string; help?: string; aside?: string }>; valeur: string; cartes?: boolean }) {
  return (
    <fieldset className={cx("cs-radios", cartes && "cs-radios-cartes")}>
      <legend className="cs-champ-libelle">{label}</legend>
      {help ? <p className="cs-champ-aide">{help}</p> : null}
      <div className="cs-radios-liste">
        {options.map((o) => (
          <label key={o.value} htmlFor={`${nom}-${o.value}`} className={cx("cs-radio", valeur === o.value && "cs-coche")}>
            <input type="radio" id={`${nom}-${o.value}`} name={nom} value={o.value} defaultChecked={valeur === o.value} className="cs-radio-input" />
            <span className="cs-radio-rond" aria-hidden="true" />
            <span className="cs-radio-texte">
              <span className="cs-radio-libelle">{o.label}</span>
              {o.help ? <span className="cs-champ-aide">{o.help}</span> : null}
              {cartes && o.aside ? <span className="cs-radio-aside cs-num">{o.aside}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/* ---------------- Messages ---------------- */
const IC_ETAT = { info: "info", success: "succes", warning: "alerte", error: "erreur" } as const;
export function Alerte({ variant = "info", title, children, action }: { variant?: keyof typeof IC_ETAT; title?: string; children?: ReactNode; action?: ReactNode }) {
  return (
    <div role={variant === "error" ? "alert" : "status"} className={cx("cs-alerte", `cs-alerte-${variant}`)}>
      <Icone name={IC_ETAT[variant]} />
      <div className="cs-alerte-corps">
        {title ? <p className="cs-alerte-titre">{title}</p> : null}
        {children ? <div>{children}</div> : null}
        {action ? <div className="cs-alerte-action">{action}</div> : null}
      </div>
    </div>
  );
}

export function Toast({ variant = "success", title, children }: { variant?: keyof typeof IC_ETAT; title: string; children?: ReactNode }) {
  return (
    <div role="status" className={cx("cs-toast", `cs-toast-${variant}`)}>
      <Icone name={IC_ETAT[variant]} />
      <div className="cs-toast-corps">
        <p className="cs-toast-titre">{title}</p>
        {children ? <p>{children}</p> : null}
      </div>
    </div>
  );
}

export function Dialogue({ title, children, actions }: { title: string; children: ReactNode; actions?: ReactNode }) {
  return (
    <div className="cs-voile cs-voile-inline">
      <div role="dialog" aria-modal="true" aria-label={title} className="cs-dialog">
        <h3 className="cs-dialog-titre">{title}</h3>
        <div className="cs-dialog-corps">{children}</div>
        {actions ? <div className="cs-dialog-actions">{actions}</div> : null}
      </div>
    </div>
  );
}

/* ---------------- Contenus ---------------- */
export function Carte({ variant = "posee", eyebrow, title, description, children, footer, href }: { variant?: "posee" | "remplie" | "contour" | "marque"; eyebrow?: string; title?: string; description?: string; children?: ReactNode; footer?: ReactNode; href?: string }) {
  const Tag = href ? "a" : "div";
  return (
    <Tag href={href} className={cx("cs-carte", `cs-carte-${variant}`, href && "cs-carte-lien")}>
      {eyebrow ? <p className="cs-carte-surtitre">{eyebrow}</p> : null}
      {title ? <h3 className="cs-carte-titre">{title}</h3> : null}
      {description ? <p className="cs-carte-desc">{description}</p> : null}
      {children}
      {footer ? <div className="cs-carte-pied">{footer}</div> : null}
    </Tag>
  );
}

export function Badge({ tone = "neutre", dot, children }: { tone?: "neutre" | "vert" | "marque" | "or" | "erreur" | "alerte" | "info"; dot?: boolean; children: ReactNode }) {
  return (
    <span className={cx("cs-badge", `cs-badge-${tone}`)}>
      {dot ? <span className="cs-badge-point" aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

export function Pastille({ children, label }: { children?: ReactNode; label?: string }) {
  return (
    <span className={cx("cs-pastille", children != null && "cs-pastille-compte")} role={label ? "status" : undefined} aria-label={label}>
      {children}
    </span>
  );
}

const INITIALES = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0].toUpperCase()).join("");
const TONS = ["vert", "foret", "or", "bleu", "lin"] as const;
export function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" | "xl" }) {
  const ton = TONS[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % TONS.length];
  return (
    <span className={cx("cs-avatar", `cs-avatar-${size}`, `cs-avatar-${ton}`)} role="img" aria-label={name}>
      {INITIALES(name)}
    </span>
  );
}

export function Squelette({ width, height = 16, round }: { width?: number | string; height?: number | string; round?: boolean }) {
  return <span className={cx("cs-squelette", round && "cs-squelette-rond")} style={{ width, height }} aria-hidden="true" />;
}

export interface ColonneTableau<T> { key: string; label: string; align?: "end"; numeric?: boolean; render?: (ligne: T) => ReactNode }
export function Tableau<T extends Record<string, ReactNode>>({ caption, columns, rows }: { caption?: string; columns: Array<ColonneTableau<T>>; rows: T[] }) {
  return (
    <div className="cs-tableau-cadre">
      <table className="cs-tableau">
        {caption ? <caption>{caption}</caption> : null}
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={c.align === "end" ? "cs-fin" : undefined}>{c.label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {columns.map((c, j) => {
                const v = c.render ? c.render(r) : r[c.key];
                const props = { "data-label": c.label, className: cx(c.align === "end" && "cs-fin", c.numeric && "cs-num") || undefined };
                return j === 0 ? <th key={c.key} scope="row" {...props}>{v}</th> : <td key={c.key} {...props}>{v}</td>;
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ---------------- Données et provenance ---------------- */
const ORIGINES = { reference: "Référence validée", estimation: "Estimation", ajustee: "Ajustée au terrain", saisie: "Saisie", cultisia: "Proposée par Cultisia" } as const;
export type SorteOrigine = keyof typeof ORIGINES;
export function Origine({ kind = "reference", children }: { kind?: SorteOrigine; children?: ReactNode }) {
  return (
    <span className={cx("cs-origine", `cs-origine-${kind}`)}>
      <span className="cs-origine-marque" aria-hidden="true" />
      {children ?? ORIGINES[kind]}
    </span>
  );
}

export function Chiffre({ label, value, unit, decimals, delta, higherIsBetter = true, origine }: { label: string; value: number; unit?: string; decimals?: number; delta?: number; higherIsBetter?: boolean; origine?: SorteOrigine }) {
  const favorable = delta == null ? null : higherIsBetter ? delta >= 0 : delta <= 0;
  return (
    <div className="cs-chiffre">
      <p className="cs-chiffre-libelle">{label}</p>
      <p className="cs-chiffre-valeur cs-num">
        {formatNombre(value, decimals)}
        {unit ? <span className="cs-chiffre-unite">{`\u00a0${unit}`}</span> : null}
      </p>
      <div className="cs-chiffre-pied">
        {delta != null ? (
          <span className={cx("cs-ecart", favorable ? "cs-ecart-favorable" : "cs-ecart-defavorable")}>
            {formatEcart(delta)}
            <span className="cs-masque">{favorable ? " (favorable)" : " (défavorable)"}</span>
          </span>
        ) : null}
        {origine ? <Origine kind={origine} /> : null}
      </div>
    </div>
  );
}

export function PlanReel({ label, prevu, reel, unit, higherIsBetter = false }: { label: string; prevu: number; reel: number; unit?: string; higherIsBetter?: boolean }) {
  const max = Math.max(prevu, reel) * 1.08 || 1;
  const ecart = reel - prevu;
  const pct = prevu ? (ecart / prevu) * 100 : 0;
  const bon = higherIsBetter ? ecart >= 0 : ecart <= 0;
  const val = (n: number) => `${formatNombre(n)}${unit ? `\u00a0${unit}` : ""}`;
  return (
    <div className="cs-planreel">
      <div className="cs-planreel-tete">
        <p className="cs-planreel-titre">{label}</p>
        <span className={cx("cs-ecart", bon ? "cs-ecart-favorable" : "cs-ecart-defavorable")}>
          {formatEcart(pct)}
          <span className="cs-masque">{bon ? " (favorable)" : " (défavorable)"}</span>
        </span>
      </div>
      <div className="cs-planreel-ligne">
        <span>Prévu</span>
        <span className="cs-planreel-piste"><span className="cs-planreel-barre cs-prevu" style={{ width: `${(prevu / max) * 100}%` }} /></span>
        <span className="cs-planreel-val cs-num">{val(prevu)}</span>
      </div>
      <div className="cs-planreel-ligne">
        <span>Réel</span>
        <span className="cs-planreel-piste"><span className="cs-planreel-barre cs-reel" style={{ width: `${(reel / max) * 100}%` }} /></span>
        <span className="cs-planreel-val cs-num">{val(reel)}</span>
      </div>
    </div>
  );
}

export function Etapes({ steps, current }: { steps: string[]; current: number }) {
  return (
    <div className="cs-etapes">
      <p className="cs-etapes-mobile">Étape {current + 1} sur {steps.length} : <strong>{steps[current]}</strong></p>
      <ol className="cs-etapes-liste">
        {steps.map((s, i) => {
          const etat = i < current ? "faite" : i === current ? "encours" : "avenir";
          return (
            <li key={s} className={`cs-etape cs-etape-${etat}`} aria-current={i === current ? "step" : undefined}>
              <span className="cs-etape-rond">{etat === "faite" ? <Icone name="check" size={16} /> : i + 1}</span>
              <span className="cs-etape-lib">{s}{etat === "faite" ? <span className="cs-masque"> (terminée)</span> : null}</span>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

export function FilAriane({ items }: { items: Array<{ label: string; href?: string }> }) {
  return (
    <nav aria-label="Fil d’Ariane" className="cs-ariane">
      <ol>
        {items.map((x, i) =>
          i === items.length - 1 ? (
            <li key={x.label}><span aria-current="page">{x.label}</span></li>
          ) : (
            <li key={x.label}><a href={x.href ?? "#"}>{x.label}</a></li>
          ),
        )}
      </ol>
    </nav>
  );
}

export function NavMobile({ items, active }: { items: Array<{ id: string; label: string; icon: NomIcone; badge?: number }>; active: string }) {
  return (
    <nav className="cs-navmob" aria-label="Navigation de l'application">
      {items.map((i) => (
        <a key={i.id} href="#navigation" className={cx("cs-navmob-item", i.id === active && "cs-actif")} aria-current={i.id === active ? "page" : undefined}>
          <span className="cs-navmob-ic">
            <Icone name={i.icon} size={22} />
            {i.badge ? <span className="cs-navmob-pastille" aria-label={`${i.badge} nouveau`}>{i.badge}</span> : null}
          </span>
          <span>{i.label}</span>
        </a>
      ))}
    </nav>
  );
}
