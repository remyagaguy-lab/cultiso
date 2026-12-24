"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Checkbox, Select } from "antd";
import { Bandeau, Carte, EnTeteEcran, PageEspace, TitreSection } from "@/components/espaces/Structure";
import { OngletsEcran } from "@/components/espaces/marche/reel/OngletsEcran";
import { Chargement, SansCompte, useCompteMarche, useLecture } from "@/components/espaces/marche/reel/outils";
import { formatFcfa } from "@/lib/demo";
import { enregistrerFoyer, enregistrerRecette, lireCuisine, poserMenu, poserReserve, supprimerRecette, suivreProducteur, type Cuisine as Donnees } from "@/domaines/personne";
import { coursesPour, INTERDITS, platsPour, semaine } from "@/domaines/personne/regles";
import { Formulaire, Geste, Liste, listeDe, nombreDe, Rangee, texte } from "./briques";

interface Props {
  d: Donnees;
  client: object;
  agir: (g: () => Promise<unknown>) => Promise<boolean>;
  enCours: boolean;
  erreur: string | null;
  jours: string[];
}
const MOMENTS = [
  { cle: "matin", nom: "Matin" },
  { cle: "midi", nom: "Midi" },
  { cle: "soir", nom: "Soir" },
] as const;
const nomJour = (d: string) => new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric" }).format(new Date(`${d}T12:00:00`));
const lienMarche = (mot: string) => `/marche/catalogue?mot=${encodeURIComponent(mot)}`;

/** La cuisine : partir de ce qu'on a pour trouver un plat, ou partir du plat pour faire les courses. */
export function Cuisine() {
  const compte = useCompteMarche();
  const { client, userId } = compte;
  const [jours] = useState(() => semaine(new Date()));
  const { donnees, erreur, enCours, agir } = useLecture(useCallback(() => (userId ? lireCuisine(client, jours) : Promise.resolve(null)), [client, userId, jours]));
  if (compte.pret && !userId) return <SansCompte />;
  const props = donnees ? { d: donnees, client, agir, enCours, erreur, jours } : null;
  return (
    <PageEspace large>
      <EnTeteEcran titre="Cuisine" etat="Coche ce que tu as à la maison, on te dit quoi cuisiner et quoi acheter." />
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!props ? (
        !erreur && <Chargement />
      ) : (
        <OngletsEcran
          label="Cuisine"
          items={[
            { id: "plats", label: "Que cuisiner", content: <Plats {...props} /> },
            { id: "semaine", label: "Ma semaine", content: <Semaine {...props} /> },
            { id: "recettes", label: "Mes recettes", count: props.d.recettes.length || undefined, content: <Recettes {...props} /> },
            { id: "foyer", label: "Mon foyer", content: <FoyerEcran {...props} /> },
            { id: "producteurs", label: "Mes producteurs", count: props.d.producteurs.length || undefined, content: <Producteurs {...props} /> },
          ]}
        />
      )}
    </PageEspace>
  );
}

function Plats({ d, client, agir, enCours, jours }: Props) {
  const reserves = useMemo(() => new Set(d.reserves), [d.reserves]);
  const noms = useMemo(() => new Map(d.ingredients.map((i) => [i.code, i])), [d.ingredients]);
  const plats = useMemo(() => platsPour(d.plats, d.ingredients, reserves, d.foyer), [d, reserves]);
  return (
    <div className="grid gap-5 @4xl:grid-cols-[260px_minmax(0,1fr)] items-start">
      <section>
        <TitreSection titre="J'ai à la maison" />
        <div className="grid grid-cols-2 @4xl:grid-cols-1 gap-x-3 gap-y-1">
          {d.ingredients.map((i) => (
            <Checkbox key={i.code} checked={reserves.has(i.code)} disabled={enCours} onChange={(e) => void agir(() => poserReserve(client, i.code, e.target.checked))}>
              {i.nom}
            </Checkbox>
          ))}
        </div>
      </section>
      <section>
        <TitreSection titre={`${plats.length} plats possibles`} />
        <ul className="m-0 p-0 list-none grid gap-3 @2xl:grid-cols-2">
          {plats.map(({ plat, manque, sansCeux }) => (
            <Carte as="li" key={plat.code} className="grid gap-1.5 content-start">
              <h3 className="m-0 text-[15px] leading-6 font-bold text-foreground">{plat.nom}</h3>
              <p className="m-0 text-[13.5px] leading-5 text-muted">{plat.description}</p>
              <p className="m-0 text-[13.5px] leading-5 text-foreground">
                {manque.length === 0
                  ? "Tu as l'essentiel."
                  : manque.map((c, i) => {
                      const ing = noms.get(c);
                      return (
                        <React.Fragment key={c}>
                          {i === 0 ? "Il manque : " : ", "}
                          {ing?.recherche ? <Link href={lienMarche(ing.recherche)} className="font-semibold text-t-brand">{ing.nom}</Link> : (ing?.nom ?? c)}
                        </React.Fragment>
                      );
                    })}
              </p>
              {sansCeux.length > 0 && <p className="m-0 text-[13px] leading-[18px] text-muted">Pour ton foyer, prépare-le sans {sansCeux.map((c) => noms.get(c)?.nom.toLowerCase()).join(", ")}.</p>}
              <div className="pt-1">
                <Select
                  size="middle"
                  className="w-[190px]"
                  aria-label={`Mettre ${plat.nom} au menu`}
                  placeholder="Mettre au menu"
                  value={null}
                  options={jours.flatMap((j) => MOMENTS.map((m) => ({ value: `${j}|${m.cle}`, label: `${nomJour(j)}, ${m.nom.toLowerCase()}` })))}
                  onChange={(x: string | null) => {
                    if (!x) return;
                    const [j, m] = x.split("|");
                    void agir(() => poserMenu(client, j, m, plat.code));
                  }}
                />
              </div>
            </Carte>
          ))}
        </ul>
        <p className="m-0 mt-3 text-[13px] leading-[18px] text-muted">Plats et ingrédients en cours de validation. Les quantités viendront avec les recettes vérifiées.</p>
      </section>
    </div>
  );
}

function Semaine({ d, client, agir, jours }: Props) {
  const reserves = new Set(d.reserves);
  const courses = coursesPour(d.menus.map((m) => m.plat), d.plats, reserves);
  const options = [{ value: "", label: "Rien de prévu" }, ...platsPour(d.plats, d.ingredients, reserves, d.foyer).map((p) => ({ value: p.plat.code, label: p.plat.nom }))];
  return (
    <div className="grid gap-5 @4xl:grid-cols-[minmax(0,1fr)_300px] items-start">
      <ul className="m-0 p-0 list-none dash-carte divide-y divide-border">
        {jours.map((j) => (
          <li key={j} className="grid gap-2 @2xl:grid-cols-[120px_repeat(3,minmax(0,1fr))] items-center px-4 py-3">
            <span className="text-[14px] font-semibold text-foreground capitalize">{nomJour(j)}</span>
            {MOMENTS.map((m) => (
              <Select key={m.cle} aria-label={`${nomJour(j)}, ${m.nom}`} className="w-full" value={d.menus.find((x) => x.jour === j && x.moment === m.cle)?.plat ?? ""} options={options.map((o) => (o.value === "" ? { ...o, label: m.nom } : o))} onChange={(x) => void agir(() => poserMenu(client, j, m.cle, x || null))} />
            ))}
          </li>
        ))}
      </ul>
      <section>
        <TitreSection titre="Mes courses" />
        <Liste vide={d.menus.length === 0 ? "Choisis tes plats : la liste se fait toute seule." : "Tu as déjà tout."}>
          {courses.map((c) => {
            const ing = d.ingredients.find((i) => i.code === c);
            return <Rangee key={c} titre={ing?.nom ?? c} gestes={<>{ing?.recherche && <Link href={lienMarche(ing.recherche)} className="cul-focus text-[13.5px] font-semibold text-t-brand no-underline min-h-(--cible-min) inline-flex items-center">Chercher au Marché</Link>}<Geste onClick={() => void agir(() => poserReserve(client, c, true))}>Je l&apos;ai</Geste></>} />;
          })}
        </Liste>
        {d.foyer.budget_semaine !== null && <p className="m-0 mt-2 text-[13.5px] text-muted">Ton budget de la semaine : {formatFcfa(d.foyer.budget_semaine)}</p>}
      </section>
    </div>
  );
}

function Recettes({ d, client, agir, enCours, erreur }: Props) {
  const [ouverte, setOuverte] = useState<{ id?: string; nom?: string; texte?: string } | null>(null);
  return (
    <div className="grid gap-3 justify-items-start">
      <Geste fort onClick={() => setOuverte({})}>Noter une recette</Geste>
      <div className="w-full">
        <Liste vide="Garde ici tes recettes de famille. Toi seul les lis.">
          {d.recettes.map((r) => (
            <Rangee key={r.id} titre={r.nom} detail={<span className="whitespace-pre-line">{r.texte}</span>} gestes={<><Geste onClick={() => setOuverte(r)}>Modifier</Geste><Geste onClick={() => window.confirm(`Supprimer « ${r.nom} » ?`) && void agir(() => supprimerRecette(client, r.id))}>Supprimer</Geste></>} />
          ))}
        </Liste>
      </div>
      {ouverte && (
        <Formulaire titre={ouverte.id ? "Modifier la recette" : "Ma recette"} bouton="Garder" depart={{ nom: ouverte.nom ?? "", texte: ouverte.texte ?? "" }} champs={[{ nom: "nom", libelle: "Nom du plat", requis: true, longueur: 120 }, { nom: "texte", libelle: "Comment tu la fais", genre: "long", requis: true, longueur: 5000 }]} fermer={() => setOuverte(null)} erreur={erreur} enCours={enCours} envoyer={(v, id) => agir(() => enregistrerRecette(client, { id: ouverte.id ?? id, nom: texte(v, "nom"), texte: texte(v, "texte") }))} />
      )}
    </div>
  );
}

function FoyerEcran({ d, client, agir, enCours, erreur }: Props) {
  const [ouvert, setOuvert] = useState(false);
  const f = d.foyer;
  const sans = [...INTERDITS.filter((i) => f.sans.includes(i.value)).map((i) => i.label.toLowerCase()), ...(f.sans_piment ? ["piment"] : [])];
  return (
    <div className="grid gap-3 justify-items-start max-w-[640px]">
      <div className="w-full">
        <Liste vide="">
          {[
            <Rangee key="qui" titre="Qui mange à la maison" detail={d.foyerRempli ? `${f.adultes} adulte${f.adultes > 1 ? "s" : ""}, ${f.enfants} enfant${f.enfants > 1 ? "s" : ""}` : "Pas encore rempli"} />,
            <Rangee key="sans" titre="On ne mange pas" detail={sans.length ? sans.join(", ") : "Aucune limite"} />,
            <Rangee key="budget" titre="Budget de la semaine" detail={f.budget_semaine ? formatFcfa(f.budget_semaine) : "Non précisé"} />,
          ]}
        </Liste>
      </div>
      <Geste fort onClick={() => setOuvert(true)}>Modifier</Geste>
      <p className="m-0 text-[13px] leading-[18px] text-muted">Personne d&apos;autre que toi ne lit ces informations.</p>
      {ouvert && (
        <Formulaire
          titre="Mon foyer"
          bouton="Enregistrer"
          depart={{ ...f }}
          champs={[
            { nom: "adultes", libelle: "Adultes", genre: "nombre", requis: true, min: 1, max: 40 },
            { nom: "enfants", libelle: "Enfants", genre: "nombre", requis: true, max: 40 },
            { nom: "sans", libelle: "On ne mange pas", genre: "plusieurs", options: INTERDITS },
            { nom: "sans_piment", libelle: "Sans piment", genre: "oui" },
            { nom: "budget_semaine", libelle: "Budget de la semaine", genre: "nombre", unite: "FCFA", min: 1 },
          ]}
          fermer={() => setOuvert(false)}
          erreur={erreur}
          enCours={enCours}
          envoyer={(v) => agir(() => enregistrerFoyer(client, { adultes: nombreDe(v, "adultes") ?? 1, enfants: nombreDe(v, "enfants") ?? 0, sans: listeDe(v, "sans"), sans_piment: v.sans_piment === true, budget_semaine: nombreDe(v, "budget_semaine") }))}
        />
      )}
    </div>
  );
}

function Producteurs({ d, client, agir }: Props) {
  return (
    <Liste vide="Ouvre une offre au Marché et choisis « Suivre ce vendeur ». Tu seras prévenu de ses nouvelles offres.">
      {d.producteurs.map((p) => (
        <Rangee key={p.entreprise_id} titre={p.nom} detail={p.ville} gestes={<><Link href={lienMarche(p.nom)} className="cul-focus text-[13.5px] font-semibold text-t-brand no-underline min-h-(--cible-min) inline-flex items-center">Ses offres</Link><Geste onClick={() => void agir(() => suivreProducteur(client, p.entreprise_id, false))}>Ne plus suivre</Geste></>} />
      ))}
    </Liste>
  );
}
