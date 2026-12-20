import { Logo } from "@/components/ui/Logo";
import { CadreEncoche, CadreFente, CadreHorizon, PortraitVerifie } from "@/components/ds/Cadres";
import { Icone } from "@/components/ds/Icone";
import { EtatVide } from "@/components/ds/Identite";
import { Motif } from "@/components/ds/Motif";
import { Badge, Pastille, Origine, Bouton } from "@/components/ds/Composants";
import { logoJetons } from "@/design-system/jetons";

export function SectionLogo() {
  return (
    <section id="logo" className="ds-section" aria-labelledby="t-logo">
      <header>
        <p className="ds-surtitre">1 · Logo</p>
        <h2 id="t-logo" className="t-headline-md">Deux sillons, deux feuilles, un soleil</h2>
        <p className="ds-lead">Le projet cultivé (les feuilles) sur un terrain préparé (les sillons), éclairé par une décision juste (le soleil). Construit au compas : chaque forme est un arc de cercle.</p>
      </header>

      <div className="ds-grille ds-grille-2">
        <div className="ds-banc">
          <h3>Composition</h3>
          <table className="ds-tab">
            <tbody>
              <tr><th scope="row">Deux sillons</th><td>Encre #173F31 : le terrain préparé, la méthode</td></tr>
              <tr><th scope="row">Feuille arrondie</th><td>Vert feuille #3E9B4F : le projet qui pousse</td></tr>
              <tr><th scope="row">Grande feuille pointue</th><td>Vert feuille : la croissance, l’ambition</td></tr>
              <tr><th scope="row">Soleil dans le creux</th><td>Or #E0A43A : la décision éclairée, et le point du i</td></tr>
              <tr><th scope="row">Mot « cultiso »</th><td>Encre, toujours en minuscules</td></tr>
            </tbody>
          </table>
          <p className="ds-legende">Les deux feuilles sont séparées par une fente fine et ne se joignent qu’en un point, sans tige. Épaisseur des sillons {logoJetons["logo-epaisseur"]}, jour {logoJetons["logo-jour"]}, rayon du soleil {logoJetons["logo-point"]}, sur une grille de 200.</p>
        </div>
        <div className="ds-banc">
          <h3>Symbole</h3>
          <div className="ds-pose ds-pose-surface" data-theme="light"><Logo variant="symbol" size="xl" decorative /></div>
          <p className="ds-legende">Favicon, avatar, filigrane. Seul, il se pose à 16 px au minimum.</p>
        </div>
      </div>

      <h3>Variantes et fonds permis</h3>
      <div className="ds-grille ds-grille-3">
        <div className="ds-banc"><div className="ds-pose ds-pose-surface" data-theme="light"><Logo size="lg" /></div><p className="ds-legende"><b>logo-clair</b> : par défaut, sur <code className="ds-code">surface</code> ou tout fond clair.</p></div>
        <div className="ds-banc"><div className="ds-pose ds-pose-brand"><Logo size="lg" tone="on-dark" /></div><p className="ds-legende"><b>inverse</b> : sillons et mot en coton, sur <code className="ds-code">brand</code> et en thème Nuit.</p></div>
        <div className="ds-banc"><div className="ds-pose ds-pose-photo"><Logo size="lg" tone="on-color" /></div><p className="ds-legende"><b>logo-blanc</b> : une couleur, coton, sur photo foncée.</p></div>
        <div className="ds-banc"><div className="ds-pose ds-pose-surface" data-theme="light"><img src="/marque/logo-noir.svg" alt="Cultiso, version noire" width={228} height={60} /></div><p className="ds-legende"><b>logo-noir</b> : tampon, fax, gravure, presse.</p></div>
        <div className="ds-banc"><div className="ds-pose ds-pose-surface" data-theme="light" style={{ gap: 16, gridAutoFlow: "column" }}><Logo variant="symbol" size="lg" decorative /><div className="ds-pose-brand" style={{ padding: 12, borderRadius: 8 }}><Logo variant="symbol" size="lg" tone="on-dark" decorative /></div></div><p className="ds-legende"><b>symbole</b> et <b>symbole-inverse</b> (sur brand ou en thème Nuit).</p></div>
        <div className="ds-banc"><div className="ds-pose ds-pose-surface" data-theme="light" style={{ gap: 12, gridAutoFlow: "column" }}><img src="/marque/icone-claire.svg" alt="Icône d'application, claire" width={88} height={88} /><img src="/marque/icone-sombre.svg" alt="Icône d'application, sombre" width={88} height={88} /></div><p className="ds-legende"><b>icone-claire</b> et <b>icone-sombre</b> : icône d’application 1024 px, coins 22 %.</p></div>
      </div>
      <p className="ds-texte">Interdit sur l’or, le vert feuille et le rouge : passer par un bloc coton ou encre. Sur photo claire et calme, la version couleur dans sa zone libre ; sur photo chargée, la version blanche ou un bloc <strong>brand</strong>.</p>

      <div className="ds-grille ds-grille-2">
        <div className="ds-banc">
          <h3>Zone de protection</h3>
          <div className="ds-rang">
            <div className="ds-zone" data-theme="light"><div><Logo size="lg" /></div></div>
          </div>
          <p className="ds-legende">Zone libre autour du logo : la moitié de la hauteur du symbole. Rien n’y entre, pas même un filet.</p>
        </div>
        <div className="ds-banc">
          <h3>Tailles minimales</h3>
          <div className="ds-rang" style={{ alignItems: "end" }}>
            <div data-theme="light" style={{ padding: 8, background: "var(--surface)", borderRadius: 8 }}><Logo size="xs" /><p className="ds-legende">Logo complet : 24 px de haut</p></div>
            <div data-theme="light" style={{ padding: 8, background: "var(--surface)", borderRadius: 8 }}><Logo variant="symbol" size="xs" decorative /><p className="ds-legende">Symbole : 16 px</p></div>
          </div>
          <p className="ds-legende">Échelle d’usage du symbole : 16 (favicon), 24 (onglet), 32 (barre d’application), 48 (en-tête), 64 et 96 (accueil, documents).</p>
        </div>
      </div>

      <h3>À ne jamais faire</h3>
      <ul className="ds-liste ds-eviter">
        {["Recolorer les feuilles ou le soleil, ajouter un dégradé, une ombre, un contour.", "Coller les deux feuilles, remplir la fente, ajouter une tige.", "Déplacer le soleil hors du creux, ou le remplacer par une icône.", "Écrire « Cultiso » avec une capitale dans le logo, changer la police du mot, l’espacer.", "Étirer, pivoter, recadrer le symbole ; poser le logo complet sous 24 px."].map((t) => (
          <li key={t}><Icone name="x" size={16} />{t}</li>
        ))}
      </ul>
    </section>
  );
}

export function SectionFormes() {
  return (
    <section id="formes" className="ds-section" aria-labelledby="t-formes">
      <header>
        <p className="ds-surtitre">2 · Grammaire des formes</p>
        <h2 id="t-formes" className="t-headline-md">Six éléments tirés du logo, pas un de plus</h2>
        <p className="ds-lead">Les sillons restent dans le logo : ni cadre, ni séparateur, ni motif. Les autres formes passent dans l’interface sous six éléments, calculées à la taille réelle de l’élément, jamais étirées.</p>
      </header>

      <div className="ds-grille ds-grille-3">
        <div className="ds-banc"><h3>Horizon</h3><CadreHorizon ratio="16 / 9">Photo de la filière</CadreHorizon><p className="ds-legende">L’arc des sillons, en bord de photo seulement : la terre qui porte le projet. Listes d’activités, en-têtes de fiche.</p></div>
        <div className="ds-banc"><h3>Encoche soleil</h3><CadreEncoche ratio="4 / 3" soleil="3" soleilLabel="3 offres">Tomate</CadreEncoche><p className="ds-legende">Le creux qui tient le soleil : une information qui éclaire. Le soleil porte un nombre ou un statut.</p></div>
        <div className="ds-banc"><h3>Fente</h3><CadreFente gauche={{ label: "Avant" }} droite={{ label: "Après" }} /><p className="ds-legende">La fente de 4° entre les feuilles : deux choses jointes, distinctes. Comparaisons, avant et après.</p></div>
        <div className="ds-banc"><h3>Portrait vérifié</h3><div className="ds-rang"><PortraitVerifie name="Kodjo Amegah" size="sm" /><PortraitVerifie name="Kodjo Amegah" size="md" /><PortraitVerifie name="Kodjo Amegah" size="lg" /></div><p className="ds-legende">Le soleil logé dans une encoche : vérifié par Cultiso (52, 72 et 96 px). Réservé aux experts et partenaires vérifiés.</p></div>
        <div className="ds-banc"><h3>Point soleil</h3><div className="ds-rang"><Pastille label="À examiner" /><Pastille label="3 nouveautés">3</Pastille><Origine kind="cultisia" /></div><p className="ds-legende">Le disque or : à examiner, la décision éclairée. Un par carte au plus.</p></div>
        <div className="ds-banc"><h3>État vide</h3><EtatVide title="Aucune dépense">Rien n’a encore poussé pour cette campagne.</EtatVide><p className="ds-legende">Les sillons et le soleil, sans les feuilles : seule exception où les sillons sortent du logo.</p></div>
      </div>

      <h3>Où va chaque cadre</h3>
      <div className="ds-tab-cadre">
        <table className="ds-tab">
          <thead><tr><th scope="col">Support</th><th scope="col">Cadre</th><th scope="col">Exemple</th></tr></thead>
          <tbody>
            <tr><th scope="row">Liste d’activités (application)</th><td>Horizon 16/9</td><td>Tomate de saison sèche, 1,5 ha</td></tr>
            <tr><th scope="row">En-tête de fiche filière, d’article (Web)</th><td>Horizon 21/9</td><td>Photo de la filière</td></tr>
            <tr><th scope="row">Carte produit du Marché</th><td>Encoche 4/3, soleil = nombre d’offres ou tendance</td><td>Tomate, 450 FCFA / kg, « 3 »</td></tr>
            <tr><th scope="row">Comparaison de deux filières (espace Projets)</th><td>Fente, tableau dessous</td><td>Tomate contre piment</td></tr>
            <tr><th scope="row">Suivi d’une parcelle (espace Gestion)</th><td>Fente, l’avant à gauche</td><td>Repiquage, aujourd’hui</td></tr>
            <tr><th scope="row">Expert, coopérative contrôlée</th><td>Portrait vérifié 52 / 72 / 96</td><td>Kodjo Amegah, agronome</td></tr>
            <tr><th scope="row">Liste ou campagne vide</th><td>État vide</td><td>Aucune dépense pour cette campagne</td></tr>
            <tr><th scope="row">Photo dans un paragraphe, capture, graphique</th><td>Aucun cadre : rayon de carte</td><td />
            </tr>
          </tbody>
        </table>
      </div>

      <h3>Le motif au trait</h3>
      <p className="ds-texte">Le seul motif de Cultiso : des pictogrammes serrés, tournés librement, ton sur ton. <strong>La plantule du logo domine</strong> (un élément sur trois), parmi 45 pictogrammes de toute la chaîne de l’agrobusiness. Quatre variantes ; il vit en couche, jamais à pleine force sous du texte, et s’efface là où le texte se pose.</p>
      <div className="ds-grille ds-grille-2">
        <div className="ds-banc"><h3>Filière · discret · sur coton</h3><Motif variante="filiere" niveau="discret" style={{ minHeight: 160, borderRadius: 12 }} /><p className="ds-legende">Bandeaux de titre de page, bloc d’inscription.</p></div>
        <div className="ds-banc"><h3>Exploitation · sur encre · fondu</h3><Motif variante="exploitation" niveau="discret" fondu="vers-bas" densite="aere" style={{ minHeight: 160, borderRadius: 12 }} /><p className="ds-legende">Premier lancement, pied de page, espace Gestion.</p></div>
        <div className="ds-banc"><h3>Signature · présent</h3><Motif variante="signature" niveau="present" fondu="centre" densite="aere" style={{ minHeight: 160, borderRadius: 12 }} /><p className="ds-legende">Couverture, écran d’accueil : seule la plantule prend le vert et l’or.</p></div>
        <div className="ds-banc"><h3>Vif · communication</h3><Motif variante="vif" niveau="present" fondu="vers-bas" style={{ minHeight: 160, borderRadius: 12 }} /><p className="ds-legende">Affiche, publication : texte sur un panneau coton.</p></div>
      </div>
      <div className="ds-tab-cadre">
        <table className="ds-tab">
          <thead><tr><th scope="col">Niveau</th><th scope="col">Jeton</th><th scope="col">Opacité</th><th scope="col">Texte permis dessus</th></tr></thead>
          <tbody>
            <tr><th scope="row">Filigrane</th><td className="ds-code">motif-filigrane</td><td>8 %</td><td>Oui, texte courant</td></tr>
            <tr><th scope="row">Discret</th><td className="ds-code">motif-discret</td><td>16 %</td><td>Titres ; le texte courant va sur une carte</td></tr>
            <tr><th scope="row">Présent</th><td className="ds-code">motif-present</td><td>32 %</td><td>Non : carte pleine ou zone de fondu</td></tr>
            <tr><th scope="row">Plein</th><td className="ds-code">motif-plein</td><td>100 %</td><td>Jamais</td></tr>
          </tbody>
        </table>
      </div>

      <h3>Six règles de composition</h3>
      <ol className="ds-liste">
        {["Un seul geste de marque par vue : un cadre de forme, ou le motif, ou un bandeau brand.", "La forme sert une information : le soleil porte un chiffre ou un statut, la fente sépare deux choses comparées.", "Le jour avant le trait : on sépare par un espace ou un niveau de surface, puis par un filet. Jamais de bordure colorée latérale ou supérieure.", "Les arcs viennent du compas : arc de cercle raccordé par un congé tangent, jamais une courbe libre.", "L’or est rare : un appel cta, et un soleil ou une pastille par carte au plus.", "Pas de nouveau symbole : ni feuille, ni soleil, ni sillon de plus ; les sillons ne sortent pas du logo."].map((t, i) => (
          <li key={t}><b style={{ minWidth: 20 }}>{i + 1}.</b>{t}</li>
        ))}
      </ol>
      <div className="ds-rang"><Badge tone="marque">Vérifié</Badge><Bouton variant="cta" size="sm">Un seul appel doré</Bouton></div>
    </section>
  );
}
