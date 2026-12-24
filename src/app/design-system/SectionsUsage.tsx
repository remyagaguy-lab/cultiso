import { Logo } from "@/components/ui/Logo";
import { Icone, type NomIcone } from "@/components/ds/Icone";
import { CadreEncoche, PrixProduit } from "@/components/ds/Cadres";
import { EtatVide } from "@/components/ds/Identite";
import { GraphiqueBarres, GraphiqueCourbe } from "@/components/ds/Graphiques";
import { Onglets } from "@/components/ds/Onglets";
import { Motif } from "@/components/ds/Motif";
import {
  Alerte, Avatar, Badge, Bouton, BoutonIcone, Carte, CaseACocher, ChampListe, ChampTexte, ChampZone, Chiffre, Choix, Dialogue, Etapes, FilAriane,
  Interrupteur, NavMobile, Origine, Pastille, PlanReel, Squelette, Tableau, Toast, type SorteOrigine,
} from "@/components/ds/Composants";
import { formatEcart, formatMontant, formatNombre } from "@/components/ds/format";
import { ChargerAuDefilement } from "./ChargerAuDefilement";

const ORIGINES: SorteOrigine[] = ["reference", "estimation", "ajustee", "saisie", "cultisia"];

export function SectionDonnees() {
  return (
    <section id="donnees" className="ds-section" aria-labelledby="t-donnees">
      <header>
        <p className="ds-surtitre">7 · Données et provenance</p>
        <h2 id="t-donnees" className="t-headline-md">Cultiso vend des chiffres fiables</h2>
        <p className="ds-lead">Le prévu contre le réel est la figure centrale : l’espace Projets prévoit, l’espace Gestion constate, l’écart est signé et qualifié, jamais seulement coloré. Les exemples viennent de l’entreprise de démonstration <em>Domaine de Kloto</em> (données fictives).</p>
      </header>

      <div className="ds-grille ds-grille-2">
        <PlanReel label="Engrais, campagne 2027" prevu={640000} reel={692000} unit="FCFA" />
        <PlanReel label="Rendement de la tomate" prevu={18} reel={20.2} unit="t / ha" higherIsBetter />
      </div>
      <div className="ds-tab-cadre">
        <table className="ds-tab">
          <thead><tr><th scope="col">Jeton</th><th scope="col">Emploi</th><th scope="col">Forme</th></tr></thead>
          <tbody>
            <tr><th scope="row" className="ds-code">data-prevu</th><td>Ce que l’espace Projets a prévu</td><td>Barre hachurée ou trait pointillé</td></tr>
            <tr><th scope="row" className="ds-code">data-reel</th><td>Ce que l’espace Gestion constate</td><td>Barre pleine ou trait continu</td></tr>
            <tr><th scope="row" className="ds-code">data-favorable</th><td>Écart dans le bon sens : « + 12,4 % » et le mot « favorable » pour les lecteurs d’écran</td><td>Signe + texte</td></tr>
            <tr><th scope="row" className="ds-code">data-defavorable</th><td>Dépassement, retard : « − 8,1 % » et « défavorable »</td><td>Signe + texte</td></tr>
          </tbody>
        </table>
      </div>

      <div className="ds-grille ds-grille-3">
        <Chiffre label="Marge nette prévisionnelle" value={865000} unit="FCFA" delta={12.4} origine="estimation" />
        <Chiffre label="Dépenses du mois" value={241000} unit="FCFA" delta={8.1} higherIsBetter={false} origine="saisie" />
        <Chiffre label="Rendement attendu" value={18.5} decimals={1} unit="t / ha" origine="reference" />
      </div>

      <div className="ds-banc">
        <h3>Provenance d’un chiffre : une forme en plus de la couleur, lisible en noir et blanc</h3>
        <div className="ds-rang" style={{ gap: 24 }}>{ORIGINES.map((o) => <Origine key={o} kind={o} />)}</div>
        <p className="ds-legende">Disque plein : référence validée · cercle vide : estimation · feuille : ajustée au terrain · carré : saisie · point soleil auréolé : proposée par Cultisia, marquée tant que l’utilisateur ne l’a pas confirmée.</p>
      </div>

      <div className="ds-grille ds-grille-2">
        <GraphiqueBarres title="Dépenses par poste" unit="FCFA" data={[{ label: "Semences", prevu: 120000, value: 131000 }, { label: "Engrais", prevu: 640000, value: 692000 }, { label: "Main-d’œuvre", prevu: 410000, value: 388000 }, { label: "Transport", prevu: 95000, value: 99000 }]} />
        <GraphiqueCourbe title="Prix de la tomate au marché de Kpalimé" unit="FCFA / kg" data={[{ label: "Janv.", value: 380 }, { label: "Févr.", value: 410 }, { label: "Mars", value: 465 }, { label: "Avr.", value: 520 }, { label: "Mai", value: 490 }, { label: "Juin", value: 450 }]} />
      </div>
      <p className="ds-texte">Séries de graphiques, dans cet ordre : encre, vert feuille, or, bleu, lin. Au-delà de cinq, regrouper en « Autres ». Nombres : espace fine insécable pour les milliers, virgule décimale, vrai signe moins, unité après une espace insécable. Exemples : <span className="cs-num">{formatMontant(2450000)}</span> · <span className="cs-num">{formatNombre(18.5, 1)}{"\u00a0"}t / ha</span> · <span className="cs-num">{formatEcart(12.4)}</span> · <span className="cs-num">{formatEcart(-8.1)}</span>.</p>
    </section>
  );
}

export function SectionVoix() {
  return (
    <section id="voix" className="ds-section" aria-labelledby="t-voix">
      <header>
        <p className="ds-surtitre">8 · Voix</p>
        <h2 id="t-voix" className="t-headline-md">Rigoureux, chiffré, sobre</h2>
      </header>
      <div className="ds-tab-cadre">
        <table className="ds-tab">
          <thead><tr><th scope="col">Cultiso est</th><th scope="col">Cultiso n’est pas</th></tr></thead>
          <tbody>
            <tr><td>rigoureux, chiffré</td><td>froid, bancaire</td></tr>
            <tr><td>pédagogue (« former avant d’outiller »)</td><td>professoral</td></tr>
            <tr><td>fiable : on ne montre que ce qui fonctionne</td><td>prometteur, spectaculaire</td></tr>
            <tr><td>ancré dans la terre ouest-africaine</td><td>folklorique</td></tr>
            <tr><td>sobre, professionnel</td><td>un réseau social, un jeu</td></tr>
          </tbody>
        </table>
      </div>
      <ul className="ds-liste">
        <li>Phrases courtes, verbe d’action. Un bouton est un verbe à l’infinitif : « Enregistrer le budget », pas « Valider » ni « OK ».</li>
        <li>Le chiffre d’abord, l’explication ensuite : « 865 000 FCFA dépensés, 8 % au-dessus du prévu. »</li>
        <li>Le mot juste du métier (itinéraire technique, campagne, bande), expliqué la première fois en mode Guidé.</li>
        <li>Une erreur dit quoi faire : « Indiquez une surface supérieure à 0 ha. »</li>
        <li>Vouvoiement dans le produit et les documents. Signature en minuscules et en italique : <em>l’agrobusiness sans improvisation</em>.</li>
      </ul>
      <div className="ds-grille ds-grille-3">
        {["L’IA propose, le logiciel calcule, l’expert valide.", "Plan vérifié par un expert Cultiso.", "Qu’aucun projet agricole ne se décide plus à l’aveugle."].map((t) => (
          <Carte key={t} variant="remplie" title={t} />
        ))}
      </div>
    </section>
  );
}

export function SectionEspaces() {
  return (
    <section id="marques-filles" className="ds-section" aria-labelledby="t-marques">
      <header>
        <p className="ds-surtitre">9 · Marques filles</p>
        <h2 id="t-marques" className="t-headline-md">Les espaces gardent le symbole et la palette de la marque mère</h2>
        <p className="ds-lead">Ils ne reçoivent ni logo ni couleur propre. Ils se distinguent par leur nom, posé en <span className="ds-code">title-md</span> après le symbole, et par un repère discret. Cultisia est le seul à garder son nom.</p>
      </header>
      <div className="ds-note">Proposition à valider du design system. Le produit parle d’espaces (Accueil, Gestion, Cultisia, Projets, Marché) : les anciens noms de modules ne sont plus employés dans les textes visibles.</div>
      <div className="ds-grille ds-grille-3">
        {[
          { nom: "Cultisia", dit: "L’assistant : propose, explique, ne décide jamais seul.", repere: <Origine kind="cultisia" /> },
          { nom: "Projets", dit: "Le prévu : budget, itinéraire, calendrier.", repere: <span className="cs-origine"><span className="cs-planreel-piste" style={{ width: 56 }}><span className="cs-planreel-barre cs-prevu" style={{ width: "100%" }} /></span>barre hachurée</span> },
          { nom: "Gestion", dit: "Le réel : dépenses, tâches, récoltes.", repere: <span className="cs-origine"><span className="cs-planreel-piste" style={{ width: 56 }}><span className="cs-planreel-barre cs-reel" style={{ width: "100%" }} /></span>barre pleine</span> },
          { nom: "Marché", dit: "Les prix, les offres, les stocks et les ventes.", repere: <Pastille label="3 offres">3</Pastille> },
          { nom: "Experts Cultiso", dit: "La vérification humaine des plans.", repere: <Badge tone="marque">Vérifié</Badge> },
        ].map((e) => (
          <div key={e.nom} className="ds-banc">
            <div className="ds-rang"><Logo variant="symbol" size="sm" decorative /><span className="t-title-md">{e.nom}</span></div>
            <p className="ds-legende">{e.dit}</p>
            <div>{e.repere}</div>
          </div>
        ))}
      </div>
      <ul className="ds-liste">
        <li>Les noms s’écrivent avec une capitale ; le logo reste en minuscules.</li>
        <li>Jamais de logo dérivé (« cultisia » dessiné dans la police du logo, feuille recolorée par espace).</li>
        <li>Un écran ne mentionne que l’espace qui l’occupe ; la navigation dit le reste.</li>
      </ul>
    </section>
  );
}

export function SectionRegles() {
  const faire = ["Employer les rôles (primary, surface, on-surface…) et les composants ; jamais une valeur en dur.", "Garder le texte à 4,5:1 au moins, 16 px pour le texte courant, 12 px pour le plus petit libellé.", "Dire chaque état par un mot ou une icône en plus de la couleur.", "Marquer la provenance de chaque chiffre budgétaire ou tarifaire.", "Écrire les nombres à la française et en FCFA.", "Tester chaque écran au téléphone, en plein soleil (Clair) et le soir (Nuit).", "Respecter la réduction des animations."];
  const eviter = ["Mettre du texte blanc sur l’or, du texte vert feuille ou or sur fond clair.", "Utiliser l’or comme fond de section ou pour plus d’un appel par écran.", "Ajouter une bordure colorée sur le côté ou le haut d’une carte.", "Employer un dégradé, une ombre colorée, un effet de verre, un emoji.", "Dessiner une nouvelle feuille, un nouveau soleil ou de nouveaux sillons ; sortir les sillons du logo.", "Poser le motif à plus de 8 % sous du texte courant, sur une photo, derrière un formulaire ou une carte produit.", "Retirer la plantule du motif, la recolorer hors du vert et de l’or du logo.", "Inventer un témoignage, un client, un chiffre de résultat.", "Mélanger cette palette avec l’ancienne (sarcelle et orange) sur un même écran."];
  return (
    <section id="regles" className="ds-section" aria-labelledby="t-regles">
      <header>
        <p className="ds-surtitre">10 · Règles</p>
        <h2 id="t-regles" className="t-headline-md">À faire, à ne pas faire</h2>
      </header>
      <div className="ds-grille ds-grille-2">
        <div className="ds-banc"><h3>À faire</h3><ul className="ds-liste ds-faire">{faire.map((t) => <li key={t}><Icone name="check" size={16} />{t}</li>)}</ul></div>
        <div className="ds-banc"><h3>À ne pas faire</h3><ul className="ds-liste ds-eviter">{eviter.map((t) => <li key={t}><Icone name="x" size={16} />{t}</li>)}</ul></div>
      </div>
    </section>
  );
}

const ICONES: NomIcone[] = ["plus", "x", "check", "chevron", "info", "alerte", "erreur", "succes", "recherche", "fleche", "crayon", "menu", "maison", "plan", "suivi", "marche", "compte", "hausse", "baisse", "lieu"];

export function SectionIcones() {
  return (
    <section id="iconographie" className="ds-section" aria-labelledby="t-icones">
      <header>
        <p className="ds-surtitre">11 · Iconographie</p>
        <h2 id="t-icones" className="t-headline-md">Lucide, trait 1,75</h2>
        <p className="ds-lead">La bibliothèque du site est Lucide (<span className="ds-code">lucide-react</span>), trait de 1,75 sur une grille de 24, bouts et angles ronds : le même trait que les arcs du logo.</p>
      </header>
      <div className="ds-banc">
        <div className="ds-rang" style={{ gap: 20 }}>
          {ICONES.map((n) => (
            <div key={n} style={{ display: "grid", gap: 4, justifyItems: "center", width: 72 }}>
              <Icone name={n} size={24} />
              <span className="ds-code" style={{ fontSize: 12 }}>{n}</span>
            </div>
          ))}
        </div>
      </div>
      <div className="ds-grille ds-grille-3">
        <div className="ds-banc"><h3>Tailles</h3><div className="ds-rang" style={{ alignItems: "end" }}><Icone name="lieu" size={16} /><Icone name="lieu" size={20} /><Icone name="lieu" size={24} /></div><p className="ds-legende">16 px dans le texte, 20 px dans les boutons et les champs, 24 px seules.</p></div>
        <div className="ds-banc"><h3>Couleur</h3><div className="ds-rang"><span style={{ color: "var(--on-surface-variant)" }}><Icone name="plan" size={24} /></span><span style={{ color: "var(--primary)" }}><Icone name="plan" size={24} /></span></div><p className="ds-legende">Celle du texte voisin (currentColor) ; on-surface-variant au repos.</p></div>
        <div className="ds-banc"><h3>Nom accessible</h3><div className="ds-rang"><BoutonIcone label="Modifier le budget" icon="crayon" /><BoutonIcone label="Rechercher une filière" icon="recherche" variant="tonal" /></div><p className="ds-legende">Une icône seule a toujours un nom accessible.</p></div>
      </div>
      <ul className="ds-liste ds-eviter">
        <li><Icone name="x" size={16} />Pas d’emoji dans l’interface ni dans les documents.</li>
        <li><Icone name="x" size={16} />Pas d’icône de feuille, de soleil ou de sillon tirée d’une bibliothèque : ces trois formes appartiennent au logo et ne se déclinent que par les composants d’identité.</li>
        <li><Icone name="x" size={16} />Les pictogrammes du motif restent dans le motif : pas d’icône de bouton ou de menu.</li>
      </ul>
    </section>
  );
}

export function SectionComposants() {
  return (
    <section id="composants" className="ds-section" aria-labelledby="t-comp">
      <header>
        <p className="ds-surtitre">12 · Composants</p>
        <h2 id="t-comp" className="t-headline-md">Les composants du site, en direct</h2>
        <p className="ds-lead">Ils lisent les jetons : basculez en Nuit avec le bouton en haut de page, tout suit. Les composants d’identité sont rendus côté serveur ; les composants Ant Design du site se chargent à la fin de la page.</p>
      </header>

      <div className="ds-grille ds-grille-2">
        <div className="ds-banc">
          <h3>Boutons</h3>
          <div className="ds-rang">
            <Bouton>Enregistrer le budget</Bouton>
            <Bouton variant="tonal">Voir le plan</Bouton>
            <Bouton variant="outline">Annuler</Bouton>
            <Bouton variant="text">Détail</Bouton>
            <Bouton variant="danger">Supprimer</Bouton>
            <Bouton loading>Calcul</Bouton>
            <Bouton disabled>Indisponible</Bouton>
            <Bouton icon="plus" size="sm">Ajouter une dépense</Bouton>
            <Bouton iconEnd="fleche" variant="cta">Créer mon compte</Bouton>
          </div>
          <p className="ds-legende">Un seul bouton or (cta) par écran, texte noir.</p>
        </div>
        <div className="ds-banc">
          <h3>Champs</h3>
          <div className="ds-pile" style={{ gap: 16 }}>
            <ChampTexte id="c-nom" label="Nom de l’exploitation" placeholder="Domaine de Kloto" required help="Il figurera sur le dossier de banque." />
            <ChampTexte id="c-surface" label="Surface" numeric suffix="ha" defaultValue="0" error="Indiquez une surface supérieure à 0 ha." />
            <ChampListe id="c-filiere" label="Filière" options={["Tomate", "Piment", "Maïs", "Manioc"]} placeholder="Choisir une filière" />
            <ChampTexte id="c-off" label="Zone" disabled defaultValue="Plateaux" />
          </div>
        </div>
        <div className="ds-banc">
          <h3>Choix</h3>
          <div className="ds-pile" style={{ gap: 12 }}>
            <CaseACocher id="k-1" label="Recevoir les alertes de prix" help="Un message par semaine au plus." defaultChecked />
            <CaseACocher id="k-2" label="Partager mon plan avec un expert" />
            <Interrupteur id="i-1" label="Mode hors ligne" help="Les saisies restent sur le téléphone." checked />
            <Choix nom="niveau" label="Niveau d’accompagnement" valeur="assiste" options={[{ value: "guide", label: "Guidé" }, { value: "assiste", label: "Assisté" }, { value: "autonome", label: "Autonome" }]} />
          </div>
        </div>
        <div className="ds-banc">
          <h3>Zone de texte et étapes</h3>
          <ChampZone id="z-1" label="Question à Cultisia" placeholder="Quelle variété de tomate pour la saison sèche ?" help="L’IA propose, le logiciel calcule, l’expert valide." />
          <Etapes steps={["Filière", "Surface", "Budget", "Dossier"]} current={2} />
        </div>
      </div>

      <div className="ds-grille ds-grille-3">
        <Carte variant="posee" eyebrow="Projet" title="Tomate de saison sèche" description="1,5 ha, démarrage en novembre." footer={<><Badge tone="vert" dot>Rentable</Badge><Origine kind="estimation" /></>} />
        <Carte variant="remplie" eyebrow="Atelier" title="Calendrier cultural" description="Semis, repiquage, récolte." />
        <Carte variant="contour" eyebrow="Marché" title="Prix du jour" description="Relevé au marché de Kpalimé." href="#composants" />
        <Carte variant="marque" eyebrow="Plan vérifié" title="Contrôlé par un expert Cultiso" description="Dossier prêt pour la banque." />
      </div>

      <div className="ds-grille ds-grille-2">
        <div className="ds-banc">
          <h3>Badges et pastilles</h3>
          <div className="ds-rang">
            <Badge>Brouillon</Badge><Badge tone="vert" dot>Rentable</Badge><Badge tone="marque">Vérifié</Badge><Badge tone="or">Suggestion</Badge>
            <Badge tone="alerte" dot>À surveiller</Badge><Badge tone="erreur" dot>Dépassement</Badge><Badge tone="info">Saisie</Badge>
            <Pastille label="À examiner" /><Pastille label="4 nouveautés">4</Pastille>
          </div>
          <div className="ds-rang"><Avatar name="Kodjo Amegah" size="md" /><Avatar name="Ama Dossou" size="md" /><Avatar name="Yao Mensah" size="md" /><Squelette width={160} height={16} /><Squelette width={40} height={40} round /></div>
        </div>
        <div className="ds-banc">
          <h3>Messages</h3>
          <div className="ds-pile" style={{ gap: 12 }}>
            <Alerte variant="info" title="Prix de référence">Mis à jour en mars 2027 par un expert Cultiso.</Alerte>
            <Alerte variant="success" title="Budget enregistré" />
            <Alerte variant="warning" title="L’échéance approche">La récolte est prévue dans 8 jours.</Alerte>
            <Alerte variant="error" title="Surface invalide" action={<Bouton variant="outline" size="sm">Corriger</Bouton>}>Indiquez une surface supérieure à 0 ha.</Alerte>
            <Toast title="Dépense ajoutée">865 000 FCFA, engrais.</Toast>
          </div>
        </div>
      </div>

      <div className="ds-banc">
        <h3>Tableau</h3>
        <Tableau
          caption="Dépenses de la campagne 2027, Domaine de Kloto (données fictives)"
          columns={[{ key: "poste", label: "Poste" }, { key: "prevu", label: "Prévu", align: "end", numeric: true }, { key: "reel", label: "Réel", align: "end", numeric: true }, { key: "ecart", label: "Écart", align: "end", numeric: true }]}
          rows={[
            { poste: "Semences", prevu: formatMontant(120000), reel: formatMontant(131000), ecart: <span className="cs-ecart cs-ecart-defavorable">{formatEcart(9.2)}</span> },
            { poste: "Engrais", prevu: formatMontant(640000), reel: formatMontant(692000), ecart: <span className="cs-ecart cs-ecart-defavorable">{formatEcart(8.1)}</span> },
            { poste: "Main-d’œuvre", prevu: formatMontant(410000), reel: formatMontant(388000), ecart: <span className="cs-ecart cs-ecart-favorable">{formatEcart(-5.4)}</span> },
          ]}
        />
      </div>

      <div className="ds-grille ds-grille-2">
        <div className="ds-banc">
          <h3>Onglets</h3>
          <Onglets label="Sections du plan" items={[{ id: "a", label: "Budget", content: "Le budget de la campagne, poste par poste." }, { id: "b", label: "Calendrier", count: 4, content: "Quatre tâches cette semaine." }, { id: "c", label: "Dossier", content: "Le dossier de banque en PDF." }]} />
        </div>
        <div className="ds-banc">
          <h3>Fil d’Ariane et dialogue</h3>
          <FilAriane items={[{ label: "Accueil", href: "#composants" }, { label: "Projets", href: "#composants" }, { label: "Tomate de saison sèche" }]} />
          <Dialogue title="Supprimer ce budget ?" actions={<><Bouton variant="outline">Annuler</Bouton><Bouton variant="danger">Supprimer</Bouton></>}>Cette action est définitive : les dépenses saisies seront perdues.</Dialogue>
        </div>
      </div>

      <div className="ds-grille ds-grille-2">
        <div className="ds-banc">
          <h3>Carte produit du Marché</h3>
          <div className="cs-produit">
            <CadreEncoche ratio="4 / 3" soleil="3" soleilLabel="3 offres">Tomate</CadreEncoche>
            <div className="cs-produit-corps">
              <h4 className="cs-produit-nom" style={{ margin: 0 }}>Tomate</h4>
              <PrixProduit prix={450} />
              <div className="cs-produit-pied"><span className="cs-produit-lieu"><Icone name="lieu" size={16} />Kpalimé</span><span className="cs-produit-tendance"><Icone name="hausse" size={16} />+{"\u202f"}6{"\u202f"}%<span className="cs-masque"> de hausse sur la semaine</span></span></div>
            </div>
          </div>
        </div>
        <div className="ds-banc">
          <h3>Navigation de l’application (téléphone)</h3>
          <NavMobile active="gestion" items={[{ id: "accueil", label: "Accueil", icon: "maison" }, { id: "gestion", label: "Gestion", icon: "suivi", badge: 2 }, { id: "projets", label: "Projets", icon: "plan" }, { id: "marche", label: "Marché", icon: "marche" }, { id: "compte", label: "Compte", icon: "compte" }]} />
          <h3>État vide</h3>
          <EtatVide title="Aucune dépense pour cette campagne" action={<Bouton size="sm" icon="plus">Ajouter une dépense</Bouton>}>Ajoutez la première pour suivre l’écart avec le prévu.</EtatVide>
        </div>
      </div>

      <div className="ds-banc">
        <h3>Bandeau de titre, avec le motif au trait</h3>
        <Motif variante="filiere" niveau="discret" style={{ borderRadius: 12, padding: "48px 20px" }}>
          <div className="cs-bandeau-int">
            <p className="cs-bandeau-surtitre">Marché</p>
            <h4 className="cs-bandeau-titre" style={{ margin: 0 }}>Marché de Kpalimé</h4>
            <p className="cs-bandeau-texte">Les prix relevés cette semaine, par filière.</p>
          </div>
        </Motif>
      </div>

      <h3>Composants Ant Design du site</h3>
      <ChargerAuDefilement attente="Chargement des composants Ant Design…" />
    </section>
  );
}
