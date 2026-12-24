"use client";

import React, { useState } from "react";
import { Button, Checkbox, Input, InputNumber, Modal, Radio, Select } from "antd";
import { Bandeau } from "@/components/espaces/Structure";

/* Les briques communes aux écrans par type d'utilisateur : une rangée, un formulaire court, une étiquette d'état. */

type Option = { value: string; label: string };
export interface Champ {
  nom: string;
  libelle: string;
  genre?: "texte" | "long" | "nombre" | "date" | "choix" | "plusieurs" | "oui" | "un";
  options?: Option[];
  requis?: boolean;
  aide?: string;
  min?: number;
  max?: number;
  longueur?: number;
  unite?: string;
  /** Le champ n'apparaît que si la réponse précédente le demande. */
  si?: (v: Valeurs) => boolean;
}
export type Valeurs = Record<string, string | number | boolean | string[] | null | undefined>;

export const texte = (v: Valeurs, nom: string) => String(v[nom] ?? "").trim();
export const texteOuNul = (v: Valeurs, nom: string) => texte(v, nom) || null;
export const nombreDe = (v: Valeurs, nom: string) => (typeof v[nom] === "number" ? (v[nom] as number) : null);
export const listeDe = (v: Valeurs, nom: string) => (Array.isArray(v[nom]) ? (v[nom] as string[]) : []);

const rempli = (c: Champ, v: Valeurs) => {
  const x = v[c.nom];
  if (c.genre === "nombre") return typeof x === "number";
  if (c.genre === "oui") return x === true;
  if (c.genre === "plusieurs") return Array.isArray(x) && x.length > 0;
  return typeof x === "string" && x.trim().length > 0;
};

/** Un formulaire court dans une fenêtre. `id` est tiré à l'ouverture : renvoyer après une coupure n'enregistre pas deux fois. */
export function Formulaire({
  titre,
  bouton,
  champs,
  depart = {},
  intro,
  envoyer,
  fermer,
  erreur,
  enCours,
}: {
  titre: string;
  bouton: string;
  champs: Champ[];
  depart?: Valeurs;
  intro?: React.ReactNode;
  envoyer: (v: Valeurs, id: string) => Promise<boolean>;
  fermer: () => void;
  erreur?: string | null;
  enCours?: boolean;
}) {
  const [v, setV] = useState<Valeurs>(depart);
  const [id] = useState(() => crypto.randomUUID());
  const [essaye, setEssaye] = useState(false);
  const base = React.useId();
  const visibles = champs.filter((c) => !c.si || c.si(v));
  const poser = (nom: string, x: Valeurs[string]) => setV((a) => ({ ...a, [nom]: x }));
  const complet = visibles.every((c) => !c.requis || rempli(c, v));

  return (
    <Modal
      open
      title={titre}
      onCancel={fermer}
      okText={bouton}
      cancelText="Fermer"
      confirmLoading={enCours}
      okButtonProps={{ disabled: !complet }}
      onOk={async () => {
        setEssaye(true);
        if (await envoyer(v, id)) fermer();
      }}
      width={520}
    >
      <div className="grid gap-3.5">
        {intro && <div className="text-[14px] leading-5 text-muted">{intro}</div>}
        {visibles.map((c) => {
          const cle = `${base}-${c.nom}`;
          const x = v[c.nom];
          if (c.genre === "oui")
            return (
              <Checkbox key={c.nom} checked={x === true} onChange={(e) => poser(c.nom, e.target.checked)}>
                {c.libelle}
              </Checkbox>
            );
          return (
            <div key={c.nom} className="grid gap-1">
              <label htmlFor={cle} id={`${cle}-l`} className="text-[14px] leading-5 font-semibold text-foreground">
                {c.libelle}
                {!c.requis && <span className="font-normal text-muted"> (facultatif)</span>}
              </label>
              {c.genre === "nombre" ? (
                <InputNumber<number> id={cle} className="!w-full" min={c.min ?? 0} max={c.max} value={typeof x === "number" ? x : null} onChange={(n) => poser(c.nom, n)} suffix={c.unite} inputMode="decimal" decimalSeparator="," />
              ) : c.genre === "long" ? (
                <Input.TextArea id={cle} value={String(x ?? "")} onChange={(e) => poser(c.nom, e.target.value)} maxLength={c.longueur ?? 2000} autoSize={{ minRows: 3, maxRows: 10 }} />
              ) : c.genre === "date" ? (
                <Input id={cle} type="date" value={String(x ?? "")} onChange={(e) => poser(c.nom, e.target.value)} />
              ) : c.genre === "choix" ? (
                <Select id={cle} className="w-full" showSearch={{ optionFilterProp: "label" }} value={(x as string) || undefined} onChange={(n) => poser(c.nom, n)} options={c.options} placeholder="Choisis" />
              ) : c.genre === "un" ? (
                <Radio.Group aria-labelledby={`${cle}-l`} value={x} onChange={(e) => poser(c.nom, e.target.value)} options={c.options} />
              ) : c.genre === "plusieurs" ? (
                <Checkbox.Group aria-labelledby={`${cle}-l`} className="!grid gap-1.5" value={listeDe(v, c.nom)} onChange={(n) => poser(c.nom, n as string[])} options={c.options} />
              ) : (
                <Input id={cle} value={String(x ?? "")} onChange={(e) => poser(c.nom, e.target.value)} maxLength={c.longueur ?? 160} />
              )}
              {c.aide && <span className="text-[13px] leading-[18px] text-muted">{c.aide}</span>}
            </div>
          );
        })}
        {essaye && erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      </div>
    </Modal>
  );
}

/** Une liste : un seul cadre pour l'ensemble, un trait fin entre les lignes. */
export function Liste({ children, vide }: { children: React.ReactNode[]; vide: string }) {
  if (children.length === 0) return <p className="m-0 py-3 text-[14px] leading-5 text-muted">{vide}</p>;
  return <div><ul className="m-0 p-0 list-none dash-carte divide-y divide-border">{children}</ul></div>;
}

export function Rangee({ titre, detail, etat, droite, gestes, children }: { titre: React.ReactNode; detail?: React.ReactNode; etat?: string; droite?: React.ReactNode; gestes?: React.ReactNode; children?: React.ReactNode }) {
  return (
    <li className="grid gap-2 px-4 py-3">
      <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-1.5">
        <div className="min-w-0 flex-1 basis-[220px]">
          <p className="m-0 text-[14.5px] leading-5 font-semibold text-foreground break-words">{titre}</p>
          {detail && <div className="mt-0.5 text-[13px] leading-[18px] text-muted break-words">{detail}</div>}
        </div>
        {(droite || etat) && (
          <div className="flex items-center gap-2.5 shrink-0">
            {droite && <span className="font-mono-numbers text-[14px] font-semibold text-foreground">{droite}</span>}
            {etat && <span className="cul-pastille">{etat}</span>}
          </div>
        )}
      </div>
      {children}
      {gestes && <div className="flex flex-wrap gap-2">{gestes}</div>}
    </li>
  );
}

export function Geste({ children, onClick, fort, attente, disabled }: { children: React.ReactNode; onClick: () => void; fort?: boolean; attente?: boolean; disabled?: boolean }) {
  return (
    <Button type={fort ? "primary" : "default"} onClick={onClick} loading={attente} disabled={disabled}>
      {children}
    </Button>
  );
}

/** Quelques chiffres côte à côte, chacun avec d'où il vient. */
export function Chiffres({ items }: { items: { valeur: string; quoi: string; detail?: string }[] }) {
  return (
    <div><dl className="m-0 grid grid-cols-2 @3xl:grid-cols-4 gap-x-6 gap-y-3 dash-carte p-4">
      {items.map((i) => (
        <div key={i.quoi} className="min-w-0 flex flex-col-reverse justify-end">
          <dt className="text-[13px] leading-[18px] text-muted">
            {i.quoi}
            {i.detail && <span className="block">{i.detail}</span>}
          </dt>
          <dd className="m-0 font-mono-numbers text-[20px] leading-7 font-bold text-foreground break-words">{i.valeur}</dd>
        </div>
      ))}
    </dl></div>
  );
}

export const jour = (d: string | null) => (d ? new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short", year: "numeric" }).format(new Date(d.length === 10 ? `${d}T12:00:00` : d)) : "date à fixer");
export const aujourdhui = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function telecharger(nom: string, contenu: string, type: string) {
  const url = URL.createObjectURL(new Blob([contenu], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nom;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
