import { Home2Icon, ChecklistMinimalisticIcon, Chart2Icon, GraphNewUpIcon, MapPointIcon } from "@solar-icons/react/linear";
import { IconeCultisia } from "@/components/layout/IconeNav";
import { LIBELLE_ETAT_FILIERE, LIBELLE_MODULE, UNITES_TAILLE, contexteActiviteAConfigurer, modulesPourIntentions } from "@/domaines/entreprise/intentions";
import type { Brouillon } from "./brouillon";

const ESPACES = [["Accueil", Home2Icon], ["Gestion", ChecklistMinimalisticIcon], ["Cultisia", IconeCultisia], ["Projets", Chart2Icon], ["Marché", GraphNewUpIcon]] as const;

/** L'espace qui se construit à côté des questions : il ne montre que ce que la personne vient de répondre. */
export function Apercu({ b, prenom }: { b: Brouillon; prenom: string }) {
  const contexte = contexteActiviteAConfigurer(b.intentions);
  const nom = contexte ? b.nom.trim() || (contexte === "projet" ? "Ton projet" : contexte === "boutique" ? "Ta boutique" : "Ton entreprise") : "Ton espace";
  const filieres = contexte === "entreprise" ? b.filieres.filter((f) => f.libelle.trim()) : [];
  const sites = contexte === "entreprise" ? b.sites.filter((s) => s.trim()) : [];
  const modules = modulesPourIntentions(b.intentions);
  const lieu = [b.ville.trim(), b.region.trim()].filter(Boolean).join(", ");
  return (
    <aside className="cf-apercu" aria-hidden="true">
      <div className="cf-cadre">
        <div className="cf-cadre-haut"><i>{(nom.match(/\p{L}/u)?.[0] ?? "C").toUpperCase()}</i><b>{nom}</b></div>
        <ul className="cf-rail">{ESPACES.map(([n, Icone], i) => <li key={n} data-actif={i === 0 || undefined}><Icone className="cf-ic" />{n}</li>)}</ul>
        <div className="cf-vue">
          <p className="cf-bonjour">Bonjour{prenom ? ` ${prenom}` : ""}</p>
          <p className="cf-lieu" data-vide={!lieu || undefined}><MapPointIcon className="cf-ic" />{lieu || "Ta région"}</p>
          {filieres.length > 0 ? (
            <ul className="cf-filieres">{filieres.slice(0, 5).map((f) => (
              <li key={f.type_activite + f.libelle}><b>{f.libelle}</b>
                <span>{f.taille && f.taille.valeur > 0 ? `${f.taille.valeur.toLocaleString("fr-FR")} ${UNITES_TAILLE.find((u) => u.valeur === f.taille?.unite)?.libelle ?? ""}` : LIBELLE_ETAT_FILIERE[f.etat]}</span></li>
            ))}{filieres.length > 5 ? <li className="cf-plus">et {filieres.length - 5} de plus</li> : null}</ul>
          ) : <ul className="cf-filieres cf-fantomes"><li /><li /><li /></ul>}
          {sites.length > 0 ? <ul className="cf-puces">{sites.slice(0, 3).map((s, i) => <li key={i}>{s}</li>)}</ul> : null}
          {modules.length > 0 ? <ul className="cf-puces">{modules.map((m) => <li key={m}>{LIBELLE_MODULE[m]}</li>)}</ul> : null}
        </div>
      </div>
    </aside>
  );
}
