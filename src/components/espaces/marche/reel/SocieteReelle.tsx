"use client";

import React, { useCallback, useState } from "react";
import { Button, Checkbox, Input, InputNumber, Modal, Radio, Select } from "antd";
import { useDemo } from "@/components/app/DemoContext";
import { Bandeau, Carte, EnTeteEcran, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { formatFcfa } from "@/lib/demo";
import {
  LIBELLE_STATUT_COURSE,
  LIBELLE_VEHICULE,
  ajouterVehicule,
  ajouterZone,
  attribuer,
  enregistrerSociete,
  inscrireLivreur,
  lireSociete,
  retirerZone,
  suspendreLivreur,
  type Livreur,
  type SocieteAEcrire,
  type TableauSociete,
  type TypeVehicule,
} from "@/domaines/livraison";
import { OngletsEcran } from "./OngletsEcran";
import { Chargement, dateCourte, nombre, positionAppareil, useCompteMarche, useLecture } from "./outils";

const ETAT_SOCIETE = {
  candidature: "Demande envoyée. Cultiso vérifie ta société avant la première course.",
  en_verification: "Vérification en cours.",
  active: "Société active.",
  suspendue: "Société suspendue. Contacte Cultiso.",
  fermee: "Société fermée.",
} as const;
const SERVICE = { en_service: "En service", pause: "En pause", hors_service: "Hors service" } as const;
const etiquette = "block text-[14px] font-semibold text-foreground";

interface Props {
  client: object;
  entrepriseId: string;
  t: TableauSociete;
  agir: (geste: () => Promise<unknown>) => Promise<boolean>;
  enCours: boolean;
}

/** La société de livraison : ses courses, ses livreurs, ses véhicules, ses zones et ses tarifs. */
export function SocieteReelle() {
  const { client, entrepriseId, pret } = useCompteMarche();
  const { donnees, erreur, enCours, agir } = useLecture(
    useCallback(() => (entrepriseId ? lireSociete(client, entrepriseId) : Promise.resolve(null)), [client, entrepriseId]),
    20000,
  );
  if (pret && !entrepriseId)
    return (
      <PageEspace>
        <EtatVide pourquoi="Crée d'abord ton entreprise : elle deviendra ta société de livraison." action={{ libelle: "Créer mon entreprise", href: "/accueil/creation" }} />
      </PageEspace>
    );
  const props = donnees && entrepriseId ? { client, entrepriseId, t: donnees, agir, enCours } : null;
  const aAttribuer = donnees?.courses.filter((c) => c.statut === "a_attribuer").length ?? 0;
  return (
    <PageEspace large>
      <EnTeteEcran titre="Société de livraison" etat={donnees ? (donnees.societe ? ETAT_SOCIETE[donnees.societe.statut] : "Fixe tes tarifs pour t'inscrire.") : undefined} />
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!props && !erreur && <Chargement />}
      {props &&
        (props.t.societe ? (
          <OngletsEcran
            label="Société de livraison"
            items={[
              { id: "courses", label: "Courses", count: aAttribuer || undefined, content: <Courses {...props} /> },
              { id: "livreurs", label: "Livreurs", content: <Livreurs {...props} /> },
              { id: "vehicules", label: "Véhicules", content: <Vehicules {...props} /> },
              { id: "zones", label: "Zones", content: <Zones {...props} /> },
              { id: "tarifs", label: "Tarifs", content: <Tarifs {...props} /> },
            ]}
          />
        ) : (
          <Tarifs {...props} />
        ))}
    </PageEspace>
  );
}

const verifie = (l: Livreur) => l.verifie_societe_le !== null && l.verifie_cultiso_le !== null && l.suspendu_le === null;

function Courses({ client, t, agir, enCours }: Props) {
  if (t.courses.length === 0) return <p className="m-0 py-4 text-[15px] text-muted">Aucune course pour le moment.</p>;
  // Le prix de la course reste à la société ; le reste appartient aux vendeurs, jusqu'à ce qu'ils notent l'avoir reçu.
  const aReverser = t.courses.filter((c) => c.encaisse > 0 && !c.reverse_le).reduce((s, c) => s + Math.max(0, c.encaisse - c.prix), 0);
  return (
    <div className="grid gap-3">
      {aReverser > 0 && <Bandeau>Argent des produits encaissé, à remettre aux vendeurs : {formatFcfa(aReverser)}.</Bandeau>}
      <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3">
        {t.courses.map((c) => (
          <Carte as="li" key={c.id} className="grid gap-2">
            <div className="flex items-start justify-between gap-2">
              <h2 className="m-0 text-[15px] leading-6 font-bold text-foreground">
                {nombre(c.distance_km)} km · {formatFcfa(c.prix)}
              </h2>
              <span className="cul-pastille shrink-0">{LIBELLE_STATUT_COURSE[c.statut]}</span>
            </div>
            <p className="m-0 text-[14px] leading-5 text-muted">
              {dateCourte(c.cree_le)}
              {c.poids_kg ? ` · ${nombre(c.poids_kg)} kg` : ""}
              {c.livreur_id ? ` · ${t.livreurs.find((l) => l.id === c.livreur_id)?.nom ?? ""}` : ""}
            </p>
            {["a_attribuer", "proposee", "acceptee"].includes(c.statut) && (
              <Select
                className="w-full"
                value={null}
                disabled={enCours}
                placeholder={c.livreur_id ? "Changer de livreur" : "Attribuer à"}
                aria-label="Attribuer la course"
                onChange={(id: string | null) => id && void agir(() => attribuer(client, c.id, id))}
                options={t.livreurs.filter(verifie).map((l) => ({ value: l.id, label: `${l.nom} (${SERVICE[l.service].toLowerCase()})` }))}
              />
            )}
          </Carte>
        ))}
      </ul>
    </div>
  );
}

function Livreurs({ client, entrepriseId, t, agir, enCours }: Props) {
  const { entrepriseCourante } = useDemo();
  const [ouvert, setOuvert] = useState(false);
  const [userId, setUserId] = useState<string>();
  const [nom, setNom] = useState("");
  const [vehicule, setVehicule] = useState<string | null>(null);
  const [encaisse, setEncaisse] = useState(false);
  const inscrits = new Set(t.livreurs.map((l) => l.user_id));
  const equipe = [...new Map((entrepriseCourante.equipe?.attributions ?? []).filter((a) => a.membreId).map((a) => [a.membreId as string, a.nom])).entries()].filter(([id]) => !inscrits.has(id));
  return (
    <div className="grid gap-3">
      <Button type="primary" className="justify-self-start" onClick={() => setOuvert(true)}>
        Ajouter un livreur
      </Button>
      <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3">
        {t.livreurs.map((l) => (
          <Carte as="li" key={l.id} className="grid gap-1.5">
            <h2 className="m-0 text-[15px] leading-6 font-bold text-foreground">{l.nom}</h2>
            <p className="m-0 text-[14px] leading-5 text-muted">
              {l.suspendu_le ? "Suspendu" : !l.verifie_cultiso_le ? "Vérification par Cultiso en attente" : SERVICE[l.service]}
              {l.peut_encaisser ? " · peut encaisser" : ""}
            </p>
            <Button className="justify-self-start" disabled={enCours} danger={!l.suspendu_le} onClick={() => void agir(() => suspendreLivreur(client, l.id, !l.suspendu_le))}>
              {l.suspendu_le ? "Réactiver" : "Suspendre"}
            </Button>
          </Carte>
        ))}
      </ul>
      <Modal
        open={ouvert}
        title="Ajouter un livreur"
        okText="Ajouter"
        cancelText="Fermer"
        okButtonProps={{ disabled: !userId || !nom.trim() }}
        confirmLoading={enCours}
        onCancel={() => setOuvert(false)}
        onOk={async () => {
          if (userId && (await agir(() => inscrireLivreur(client, { entrepriseId, userId, nom: nom.trim(), vehiculeId: vehicule, encaisse })))) setOuvert(false);
        }}
      >
        <div className="grid gap-4">
          {equipe.length === 0 && <Bandeau>Invite d&apos;abord la personne dans Gestion, Équipe.</Bandeau>}
          <label className={etiquette}>
            Personne de l&apos;équipe
            <Select
              className="mt-1 w-full"
              value={userId}
              onChange={(id) => {
                setUserId(id);
                setNom(equipe.find(([x]) => x === id)?.[1] ?? "");
              }}
              options={equipe.map(([value, label]) => ({ value, label }))}
            />
          </label>
          <label className={etiquette}>
            Nom montré au client
            <Input className="mt-1" value={nom} onChange={(e) => setNom(e.target.value)} maxLength={120} />
          </label>
          <label className={etiquette}>
            Véhicule
            <Select className="mt-1 w-full" allowClear value={vehicule} onChange={(v) => setVehicule(v ?? null)} options={t.vehicules.map((v) => ({ value: v.id, label: [LIBELLE_VEHICULE[v.type], v.immatriculation].filter(Boolean).join(" ") }))} />
          </label>
          <Checkbox checked={encaisse} onChange={(e) => setEncaisse(e.target.checked)}>
            Peut encaisser l&apos;argent des clients
          </Checkbox>
        </div>
      </Modal>
    </div>
  );
}

function Vehicules({ client, entrepriseId, t, agir, enCours }: Props) {
  const [type, setType] = useState<TypeVehicule>("moto");
  const [plaque, setPlaque] = useState("");
  const [charge, setCharge] = useState<number | null>(null);
  const [soin, setSoin] = useState<("froid" | "vivant")[]>([]);
  return (
    <div className="grid gap-3">
      <ul className="m-0 p-0 list-none divide-y divide-border">
        {t.vehicules.map((v) => (
          <li key={v.id} className="py-2 text-[14px] text-foreground">
            {LIBELLE_VEHICULE[v.type]} {v.immatriculation} · {nombre(v.charge_max_kg)} kg
            {v.froid ? " · froid" : ""}
            {v.vivant ? " · animaux" : ""}
          </li>
        ))}
      </ul>
      <Carte className="max-w-[640px] grid gap-3">
        <h2 className="m-0 text-[15px] font-bold text-foreground">Ajouter un véhicule</h2>
        <div className="grid grid-cols-1 @xl:grid-cols-3 gap-3">
          <Select value={type} onChange={setType} aria-label="Type" options={Object.entries(LIBELLE_VEHICULE).map(([value, label]) => ({ value: value as TypeVehicule, label }))} />
          <Input value={plaque} onChange={(e) => setPlaque(e.target.value)} placeholder="Immatriculation" aria-label="Immatriculation" maxLength={30} />
          <InputNumber<number> className="!w-full" min={1} value={charge} onChange={setCharge} placeholder="Charge en kg" aria-label="Charge maximale en kg" inputMode="numeric" />
        </div>
        <Checkbox.Group value={soin} onChange={(v) => setSoin(v as ("froid" | "vivant")[])} options={[{ value: "froid", label: "Garde le froid" }, { value: "vivant", label: "Transporte des animaux" }]} />
        <div>
          <Button
            type="primary"
            disabled={!charge}
            loading={enCours}
            onClick={async () => {
              if (charge && (await agir(() => ajouterVehicule(client, entrepriseId, { type, immatriculation: plaque.trim() || null, charge_max_kg: charge, froid: soin.includes("froid"), vivant: soin.includes("vivant") })))) {
                setPlaque("");
                setCharge(null);
              }
            }}
          >
            Ajouter
          </Button>
        </div>
      </Carte>
    </div>
  );
}

function Zones({ client, entrepriseId, t, agir, enCours }: Props) {
  const [nom, setNom] = useState("");
  const [rayon, setRayon] = useState<number | null>(null);
  const [refus, setRefus] = useState(false);
  return (
    <div className="grid gap-3">
      <ul className="m-0 p-0 list-none divide-y divide-border">
        {t.zones.map((z) => (
          <li key={z.id} className="py-2 flex items-center justify-between gap-3 text-[14px] text-foreground">
            {z.nom} · {nombre(z.rayon_km)} km autour
            <Button type="text" danger disabled={enCours} onClick={() => void agir(() => retirerZone(client, z.id))}>
              Retirer
            </Button>
          </li>
        ))}
      </ul>
      <Carte className="max-w-[640px] grid gap-3">
        <h2 className="m-0 text-[15px] font-bold text-foreground">Ajouter une zone autour de l&apos;endroit où tu es</h2>
        <div className="grid grid-cols-1 @xl:grid-cols-2 gap-3">
          <Input value={nom} onChange={(e) => setNom(e.target.value)} placeholder="Nom de la zone" aria-label="Nom de la zone" maxLength={120} />
          <InputNumber<number> className="!w-full" min={1} max={600} value={rayon} onChange={setRayon} placeholder="Rayon en km" aria-label="Rayon en km" inputMode="numeric" />
        </div>
        {refus && <Bandeau ton="orange">Ta position n&apos;est pas disponible. Active-la puis réessaie.</Bandeau>}
        <div>
          <Button
            type="primary"
            disabled={!nom.trim() || !rayon}
            loading={enCours}
            onClick={async () => {
              const p = await positionAppareil();
              setRefus(!p);
              if (p && rayon && (await agir(() => ajouterZone(client, entrepriseId, { nom: nom.trim(), lat: p.lat, lng: p.lng, rayonKm: rayon })))) {
                setNom("");
                setRayon(null);
              }
            }}
          >
            Ajouter
          </Button>
        </div>
      </Carte>
    </div>
  );
}

function Tarifs({ client, entrepriseId, t, agir, enCours }: Props) {
  const s = t.societe;
  const [f, setF] = useState<{ [K in "tarif_base" | "tarif_km" | "supplement_froid" | "supplement_vivant"]: number | null } & Pick<SocieteAEcrire, "attribution" | "froid" | "vivant" | "horaires">>({
    // Aucun tarif proposé : c'est la société qui fixe les siens.
    tarif_base: s?.tarif_base ?? null,
    tarif_km: s?.tarif_km ?? null,
    supplement_froid: s?.supplement_froid ?? null,
    supplement_vivant: s?.supplement_vivant ?? null,
    attribution: s?.attribution ?? "automatique",
    froid: s?.froid ?? false,
    vivant: s?.vivant ?? false,
    horaires: s?.horaires ?? null,
  });
  const champ = (cle: "tarif_base" | "tarif_km" | "supplement_froid" | "supplement_vivant", libelle: string) => (
    <label className={etiquette}>
      {libelle}
      <InputNumber<number> className="mt-1 !w-full" min={0} value={f[cle]} onChange={(v) => setF((x) => ({ ...x, [cle]: v }))} inputMode="numeric" />
    </label>
  );
  return (
    <Carte className="max-w-[640px] grid gap-4">
      <div className="grid grid-cols-1 @xl:grid-cols-2 gap-3">
        {champ("tarif_base", "Prix de départ (FCFA)")}
        {champ("tarif_km", "Prix par km (FCFA)")}
      </div>
      <p className="m-0 text-[13px] leading-5 text-muted">La distance est comptée en ligne droite entre les deux points. Le client voit le prix avant de commander.</p>
      <Checkbox checked={f.froid} onChange={(e) => setF((x) => ({ ...x, froid: e.target.checked }))}>
        Nous livrons les produits à garder au froid
      </Checkbox>
      {f.froid && champ("supplement_froid", "Supplément froid (FCFA)")}
      <Checkbox checked={f.vivant} onChange={(e) => setF((x) => ({ ...x, vivant: e.target.checked }))}>
        Nous transportons des animaux vivants
      </Checkbox>
      {f.vivant && champ("supplement_vivant", "Supplément animaux (FCFA)")}
      <label className={etiquette}>
        Horaires
        <Input className="mt-1" value={f.horaires ?? ""} onChange={(e) => setF((x) => ({ ...x, horaires: e.target.value || null }))} maxLength={240} />
      </label>
      <Radio.Group value={f.attribution} onChange={(e) => setF((x) => ({ ...x, attribution: e.target.value }))} className="flex flex-col gap-1">
        <Radio value="automatique">Proposer chaque course au livreur le plus proche</Radio>
        <Radio value="manuelle">J&apos;attribue moi-même</Radio>
      </Radio.Group>
      <Button
        type="primary"
        className="justify-self-start"
        loading={enCours}
        disabled={f.tarif_base === null || f.tarif_km === null}
        onClick={() =>
          void agir(() =>
            enregistrerSociete(client, entrepriseId, { ...f, tarif_base: f.tarif_base ?? 0, tarif_km: f.tarif_km ?? 0, supplement_froid: f.supplement_froid ?? 0, supplement_vivant: f.supplement_vivant ?? 0 }, s !== null),
          )
        }
      >
        {s ? "Enregistrer" : "Inscrire ma société"}
      </Button>
    </Carte>
  );
}
