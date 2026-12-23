import { contraste, durees, courbes, espacement, gammes, marque, ombres, rayons, roles, styles, tailles, taillesSouris, usages, type RoleCouleur } from "@/design-system/jetons";
import { formatNombre } from "@/components/ds/format";

const f1 = (n: number) => formatNombre(n, 1);

const GROUPES: Array<{ titre: string; roles: RoleCouleur[] }> = [
  { titre: "Action", roles: ["primary", "on-primary", "primary-hover", "primary-container", "on-primary-container"] },
  { titre: "Marque", roles: ["brand", "on-brand", "brand-container", "on-brand-container"] },
  { titre: "Appel (l’or, une fois par écran)", roles: ["tertiary", "on-tertiary", "tertiary-hover", "tertiary-container", "on-tertiary-container"] },
  { titre: "Accents graphiques", roles: ["accent-leaf", "accent-sun", "on-accent"] },
  { titre: "Surfaces", roles: ["surface", "surface-container-lowest", "surface-container-low", "surface-container", "inverse-surface", "inverse-on-surface"] },
  { titre: "Texte et contours", roles: ["on-surface", "on-surface-variant", "on-surface-muted", "outline", "outline-variant", "focus-ring"] },
  { titre: "États", roles: ["error", "on-error", "error-container", "success", "success-container", "warning", "warning-container", "info", "info-container"] },
  { titre: "Données", roles: ["data-prevu", "data-reel", "data-favorable", "data-defavorable", "data-serie-1", "data-serie-2", "data-serie-3", "data-serie-4", "data-serie-5"] },
];

const PAIRES: Array<[RoleCouleur, RoleCouleur]> = [
  ["on-surface", "surface"], ["on-surface-variant", "surface"], ["on-surface-muted", "surface"], ["on-primary", "primary"],
  ["on-brand", "brand"], ["on-tertiary", "tertiary"], ["on-error", "error"], ["outline", "surface"],
  ["on-primary-container", "primary-container"], ["on-error-container", "error-container"], ["on-warning-container", "warning-container"], ["on-info-container", "info-container"],
];

function Pastilles({ theme }: { theme: "light" | "dark" }) {
  return (
    <div className="ds-theme" data-theme={theme}>
      <h3>{theme === "light" ? "Thème Clair" : "Thème Nuit"}</h3>
      {GROUPES.map((g) => (
        <div key={g.titre} className="ds-pile" style={{ gap: 8 }}>
          <p className="ds-surtitre">{g.titre}</p>
          <div className="ds-grille ds-grille-2" style={{ gap: 8 }}>
            {g.roles.map((r) => (
              <div key={r} className="ds-role">
                <span className="ds-role-pastille" style={{ background: `var(--${r})` }} />
                <span><b>{r}</b><small className="cs-num">{roles[theme][r]}</small></span>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function SectionCouleur() {
  return (
    <section id="couleur" className="ds-section" aria-labelledby="t-couleur">
      <header>
        <p className="ds-surtitre">3 · Couleur</p>
        <h2 id="t-couleur" className="t-headline-md">Cinq couleurs de marque, trois niveaux</h2>
        <p className="ds-lead">Marque, gammes de référence, rôles. Une interface n’emploie que les rôles : ils changent avec le thème, les gammes non.</p>
      </header>

      <div className="ds-banc">
        <h3>1 · Marque : les cinq valeurs exactes du logo</h3>
        <div className="ds-grille ds-grille-4">
          {Object.entries(marque).map(([nom, hex]) => (
            <div key={nom} className="ds-role">
              <span className="ds-role-pastille" style={{ background: `var(--marque-${nom})` }} />
              <span><b>{nom}</b><small className="cs-num">{hex}</small></span>
            </div>
          ))}
        </div>
      </div>

      <div className="ds-banc">
        <h3>2 · Gammes de référence : huit gammes calculées en LCH, de 10 à 99</h3>
        <p className="ds-legende">vert (action), foret (marque), nuit (surfaces sombres), or, lin (neutre chaud né du coton), mousse (neutre vert des textes secondaires), rouge (erreur), bleu (information).</p>
        {Object.entries(gammes).map(([nom, tons]) => (
          <div key={nom} className="ds-pile" style={{ gap: 4 }}>
            <b className="ds-code">{nom}</b>
            <div className="ds-gamme">
              {Object.keys(tons).map((t) => (
                <span key={t} style={{ background: `var(--ref-${nom}-${t})`, color: Number(t) < 55 ? "var(--on-brand)" : "var(--on-surface)" }}>{t}</span>
              ))}
            </div>
          </div>
        ))}
      </div>

      <h3>3 · Rôles : ce que les interfaces emploient</h3>
      <div className="ds-grille ds-grille-2">
        <Pastilles theme="light" />
        <Pastilles theme="dark" />
      </div>

      <h3>Contrastes vérifiés (WCAG)</h3>
      <div className="ds-tab-cadre">
        <table className="ds-tab">
          <thead><tr><th scope="col">Texte</th><th scope="col">Sur</th><th scope="col">Clair</th><th scope="col">Nuit</th></tr></thead>
          <tbody>
            {PAIRES.map(([t, f]) => {
              const cl = contraste(roles.light[t], roles.light[f]);
              const nu = contraste(roles.dark[t], roles.dark[f]);
              return (
                <tr key={`${t}-${f}`}>
                  <th scope="row" className="ds-code">{t}</th>
                  <td className="ds-code">{f}</td>
                  <td className={`cs-num ${cl >= 4.5 ? "ds-oui" : "ds-non"}`}>{f1(cl)} : 1</td>
                  <td className={`cs-num ${nu >= 4.5 ? "ds-oui" : "ds-non"}`}>{f1(nu)} : 1</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="ds-texte">Le contour de champ (<code className="ds-code">outline</code>) vise 3:1 au moins (composant graphique), le texte 4,5:1. Calcul refait à partir des jetons, à chaque affichage de cette page.</p>

      <div className="ds-grille ds-grille-3">
        <div className="ds-banc"><h3>Vert feuille</h3><div className="ds-pose ds-pose-surface" data-theme="light" style={{ gap: 8 }}><span className="ds-role-pastille" style={{ background: "var(--accent-leaf)", width: 80 }} /><span className="ds-code">{f1(contraste(marque.vif, marque.coton))} : 1 sur coton</span></div><p className="ds-legende">Graphisme, pictogrammes, séries, barres. Jamais du texte sur fond clair.</p></div>
        <div className="ds-banc"><h3>Or</h3><div className="ds-pose ds-pose-surface" data-theme="light" style={{ gap: 8 }}><span className="ds-role-pastille" style={{ background: "var(--tertiary)", width: 80 }} /><span className="ds-code">{f1(contraste(marque.or, marque.coton))} : 1 sur coton</span></div><p className="ds-legende">Point soleil, pastilles, fond d’un bouton cta avec texte noir ({f1(contraste(marque.or, marque.noir))} : 1).</p></div>
        <div className="ds-banc"><h3>Blanc sur or</h3><div className="ds-pose ds-pose-surface" data-theme="light" style={{ gap: 8 }}><span className="ds-role-pastille" style={{ background: "var(--surface-container-lowest)", width: 80 }} /><span className="ds-code">{f1(contraste("#ffffff", marque.or))} : 1, interdit</span></div><p className="ds-legende">Le texte sur l’or est toujours foncé (on-tertiary).</p></div>
      </div>
      <p className="ds-texte">Le thème Nuit n’emploie pas l’encre comme fond mais une nuit plus profonde, pour que les bandeaux <strong>brand</strong> restent des blocs visibles. Le vert d’action passe en clair avec un texte foncé ; l’or reste l’or. Un état n’est jamais dit par la couleur seule : une icône et un texte l’accompagnent.</p>
    </section>
  );
}

export function SectionTypographie() {
  return (
    <section id="typographie" className="ds-section" aria-labelledby="t-typo">
      <header>
        <p className="ds-surtitre">4 · Typographie</p>
        <h2 id="t-typo" className="t-headline-md">Deux familles, servies par le projet</h2>
        <p className="ds-lead"><strong>Plus Jakarta Sans</strong> pour les titres (graisses 600 et 700), <strong>Inter</strong> pour le texte, les libellés et les chiffres. Le mot « cultiso » du logo est un dessin, jamais du texte.</p>
      </header>
      <div className="ds-banc">
        {styles.map((s) => (
          <div key={s.name} style={{ display: "grid", gap: 4, paddingBottom: 12, borderBottom: "1px solid var(--outline-variant)" }}>
            <div className="ds-rang" style={{ justifyContent: "space-between" }}>
              <span className="ds-code">{s.name} · {s.fontSize.replace("px", "")} / {s.lineHeight.replace("px", "")} · {s.fontWeight}</span>
              <span className="ds-legende">{s.usage}</span>
            </div>
            <div className={`t-${s.name}`} style={s.name === "display-lg" ? { wordBreak: "break-word" } : undefined}>{s.name === "label-sm" ? "Statut du plan" : s.sample}</div>
          </div>
        ))}
      </div>
      <ul className="ds-liste">
        <li>Rien sous 12 px, et 12 px seulement en capitales (label-sm). Le texte courant fait 16 px.</li>
        <li>Chiffres tabulaires partout où des nombres se comparent (classe <span className="ds-code">cs-num</span>) ; unités en plus petit après une espace insécable.</li>
        <li>Paragraphes de 70 caractères au plus, alignés à gauche, jamais justifiés. Pas d’italique en interface.</li>
        <li>Sur téléphone, display-lg descend à 40 / 44 et display-md à 32 / 40 ; le reste ne bouge pas.</li>
      </ul>
    </section>
  );
}

export function SectionMiseEnPage() {
  const rows = Object.entries(espacement).filter(([k]) => k !== "space-0");
  return (
    <section id="mise-en-page" className="ds-section" aria-labelledby="t-mep">
      <header>
        <p className="ds-surtitre">5 · Mise en page</p>
        <h2 id="t-mep" className="t-headline-md">Base 4 px, mobile d’abord</h2>
        <p className="ds-lead">L’usage terrain se fait au téléphone, d’une main, au soleil : une colonne, des marges de 16, des cibles tactiles de 48.</p>
      </header>

      <div className="ds-grille ds-grille-2">
        <div className="ds-banc">
          <h3>Espacement</h3>
          {rows.map(([nom, val]) => (
            <div key={nom} className="ds-espace"><span className="ds-code" style={{ minWidth: 72 }}>{nom}</span><i style={{ width: val as string }} /><span className="cs-num">{String(val).replace("px", " px")}</span></div>
          ))}
          <p className="ds-legende">Marge interne d’une carte : 16. Entre blocs : 24. Entre sections : 40 puis 48. Gouttière : 16.</p>
        </div>
        <div className="ds-banc">
          <h3>Grille</h3>
          <p className="ds-legende">Téléphone : 4 colonnes. Tablette (≥ 768) : 8. Ordinateur (≥ 1024) : 12, contenu centré, {tailles["contenu-max"]} au plus.</p>
          <div className="ds-colonnes" aria-hidden="true">{Array.from({ length: 12 }, (_, i) => <span key={i} />)}</div>
          <p className="ds-legende">Hauteur d’une commande : {taillesSouris["cible-tactile"]} à la souris, {tailles["cible-tactile"]} au doigt. Petite : {taillesSouris["cible-min"]} et {tailles["cible-min"]}. Action principale : {taillesSouris["cible-grande"]} et {tailles["cible-grande"]}. L’espace gagné aère, il n’agrandit pas. Texte : {tailles["lecture-max"]} de large au plus.</p>
        </div>
      </div>

      <div className="ds-banc">
        <h3>Rayons</h3>
        <div className="ds-rang">
          {Object.entries(rayons).map(([nom, val]) => (
            <div key={nom} style={{ display: "grid", gap: 6, justifyItems: "center" }}>
              <div className="ds-rayon" style={{ borderRadius: val as string }}>{String(val).replace("9999px", "∞").replace("px", "")}</div>
              <span className="ds-code">{nom}</span>
            </div>
          ))}
        </div>
        <p className="ds-legende">tag : badges, cases · control : boutons, champs, onglets · card : cartes, alertes, tableaux · panel : panneaux, modales · sheet : feuilles du bas, icône d’application · full : avatars, pastilles.</p>
      </div>

      <div className="ds-banc">
        <h3>Profondeur : les niveaux de surface d’abord, l’ombre ensuite</h3>
        <div className="ds-grille ds-grille-4">
          {Object.keys(ombres).map((nom, i) => (
            <div key={nom} className="ds-elev" style={{ boxShadow: `var(--${nom})` }}>{nom} · {["carte au repos", "carte survolée, menu", "toast, feuille du bas", "modale"][i]}</div>
          ))}
        </div>
        <p className="ds-legende">Ombres teintées d’encre en Clair, neutres en Nuit. Jamais d’ombre colorée.</p>
      </div>
    </section>
  );
}

export function SectionMouvement() {
  return (
    <section id="mouvement" className="ds-section" aria-labelledby="t-mvt">
      <header>
        <p className="ds-surtitre">6 · Mouvement</p>
        <h2 id="t-mvt" className="t-headline-md">Il explique un changement, il ne décore pas</h2>
        <p className="ds-lead">Rien ne rebondit, rien ne tourne pour le plaisir. Sous « réduire les animations », tout se place directement à son état final.</p>
      </header>
      <div className="ds-grille ds-grille-2">
        <div className="ds-banc">
          <h3>Durées</h3>
          {Object.entries(durees).map(([nom, v]) => (
            <div key={nom} className="ds-duree"><span className="ds-code">{nom}</span><span className="piste" style={{ ["--d" as string]: v as string }}><i style={{ animationDuration: `calc(${v} * 6)` }} /></span></div>
          ))}
          <p className="ds-legende">150 ms : survol, appui, focus · 250 ms : menu, toast, infobulle · 400 ms : feuille du bas, changement de page.</p>
        </div>
        <div className="ds-banc">
          <h3>Courbes</h3>
          <table className="ds-tab"><tbody>{Object.entries(courbes).map(([nom, v]) => (<tr key={nom}><th scope="row" className="ds-code">{nom}</th><td className="ds-code">{String(v)}</td></tr>))}</tbody></table>
          <p className="ds-legende">standard : ce qui se déplace · entrée : ce qui entre, décélère · sortie : ce qui sort, accélère.</p>
        </div>
      </div>
      <ul className="ds-liste">
        <li>Une barre prévu / réel ou un graphique se dessine une fois, à l’arrivée, en 400 ms ; jamais en boucle.</li>
        <li>Le chargement montre la forme du contenu (squelette), pas une animation de marque.</li>
        <li>Le logo ne s’anime pas dans l’interface. Seule animation de marque : à l’ouverture de l’application Android, les feuilles montent depuis le point de jonction, puis le soleil apparaît (600 ms).</li>
      </ul>
    </section>
  );
}
