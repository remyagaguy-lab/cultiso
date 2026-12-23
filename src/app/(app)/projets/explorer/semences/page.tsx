"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Select, Skeleton } from "antd";
import { Bandeau, EnTeteEcran, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { CarteVariete } from "@/components/semences/CarteVariete";
import { FicheCanton } from "@/components/semences/FicheCanton";
import { schema } from "@/core/schema-core";
import { createClient } from "@/lib/supabase/client";
import {
  COLONNES_CANTON,
  COLONNES_VARIETE,
  ZONES_CLIMAT,
  culturesPresentes,
  filtrerVarietes,
  type Canton,
  type Variete,
} from "@/referentiel/semences";

type Etat = { statut: "chargement" } | { statut: "erreur" } | { statut: "visiteur" } | { statut: "pret"; varietes: Variete[]; cantons: Canton[] };

async function charger(): Promise<Etat> {
  const client = createClient();
  // Les deux tables ne se lisent qu'avec un compte (phase de test).
  if (!(await client.auth.getSession()).data.session) return { statut: "visiteur" };
  const ref = schema(client, "ref");
  const [varietes, cantons] = await Promise.all([
    ref.from("varietes").select(COLONNES_VARIETE).order("id"),
    ref.from("cantons").select(COLONNES_CANTON).order("nom"),
  ]);
  // Une liste vide veut dire « session finie » ou « base pas à jour » : les deux tables sont toujours remplies.
  if (varietes.error || cantons.error || !varietes.data?.length || !cantons.data?.length) return { statut: "erreur" };
  return { statut: "pret", varietes: varietes.data as unknown as Variete[], cantons: cantons.data as unknown as Canton[] };
}

const sansAccent = (t: string) => t.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

export default function PageSemences() {
  const [etat, setEtat] = useState<Etat>({ statut: "chargement" });
  const [culture, setCulture] = useState<string | null>(null);
  const [zone, setZone] = useState<string | null>(null);
  const [codeCanton, setCodeCanton] = useState<string | null>(null);

  useEffect(() => {
    let actif = true;
    charger()
      .catch((): Etat => ({ statut: "erreur" }))
      .then((e) => actif && setEtat(e));
    return () => {
      actif = false;
    };
  }, []);

  const reessayer = useCallback(() => {
    setEtat({ statut: "chargement" });
    charger()
      .catch((): Etat => ({ statut: "erreur" }))
      .then(setEtat);
  }, []);

  const cultures = useMemo(() => (etat.statut === "pret" ? culturesPresentes(etat.varietes) : []), [etat]);
  const options = useMemo(
    () => (etat.statut === "pret" ? etat.cantons.map((c) => ({ value: c.code, label: `${c.nom} (${c.prefecture}, ${c.region})` })) : []),
    [etat],
  );
  const choisie = culture ?? cultures[0] ?? null;
  const visibles = etat.statut === "pret" ? filtrerVarietes(etat.varietes, choisie, zone) : [];
  const canton = etat.statut === "pret" ? etat.cantons.find((c) => c.code === codeCanton) : undefined;

  return (
    <PageEspace large>
      <EnTeteEcran signature="Projets" titre="Semences et engrais" etat="Le sol de ton canton, puis les variétés conseillées au Togo avec leur engrais" />
      <Bandeau ton="orange">
        <span>Phase de test : les doses d&apos;engrais sont en cours de validation. Demande l&apos;avis d&apos;un technicien avant de les appliquer.</span>
      </Bandeau>

      {etat.statut === "chargement" && <Skeleton active paragraph={{ rows: 8 }} />}
      {etat.statut === "visiteur" && (
        <EtatVide pourquoi="Connecte-toi pour voir le sol de ton canton, les variétés et leur engrais." action={{ libelle: "Se connecter", href: "/login" }} />
      )}
      {etat.statut === "erreur" && (
        <EtatVide pourquoi="Les fiches ne se sont pas chargées. Vérifie ta connexion internet, puis réessaie." action={{ libelle: "Réessayer", onClick: reessayer }} />
      )}

      {etat.statut === "pret" && (
        <>
          <div className="max-w-[460px] space-y-1.5">
            <label htmlFor="choix-canton" className="block text-[14px] leading-5 font-semibold text-foreground">Ton canton</label>
            <Select
              id="choix-canton"
              className="w-full"
              size="large"
              allowClear
              showSearch={{ filterOption: (saisie, option) => sansAccent(String(option?.label ?? "")).includes(sansAccent(saisie)) }}
              placeholder="Écris le nom de ton canton"
              options={options}
              value={codeCanton}
              onChange={(v?: string) => setCodeCanton(v ?? null)}
            />
          </div>
          {canton && <FicheCanton canton={canton} />}

          <section aria-labelledby="titre-varietes" className="flex flex-col gap-3">
            <h2 id="titre-varietes" className="m-0 font-title font-semibold text-foreground text-[16px] leading-6">Variétés conseillées</h2>
            <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Choisir une culture">
              {cultures.map((c) => (
                <button key={c} type="button" aria-pressed={choisie === c} onClick={() => setCulture(c)} className="cul-focus cul-pill-tab">
                  {c}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <p className="m-0 text-[13px] leading-5 text-muted" role="status">
                {visibles.length} variété{visibles.length > 1 ? "s" : ""} de {choisie?.toLowerCase()}
              </p>
              <Select
                aria-label="Filtrer par zone"
                className="w-full sm:w-[220px]"
                allowClear
                placeholder="Toutes les zones"
                options={ZONES_CLIMAT.map((z) => ({ value: z, label: z }))}
                value={zone}
                onChange={(v?: string) => setZone(v ?? null)}
              />
            </div>
            {visibles.length > 0 ? (
              <ul className="m-0 p-0 list-none grid gap-4 grid-cols-1 md:grid-cols-2 xl:grid-cols-3">
                {visibles.map((v) => (
                  <CarteVariete key={v.id} v={v} />
                ))}
              </ul>
            ) : (
              <EtatVide pourquoi="Aucune variété de cette culture n'est conseillée pour cette zone." action={{ libelle: "Voir toutes les zones", onClick: () => setZone(null) }} />
            )}
            <p className="m-0 text-[12px] leading-5 text-muted">
              Source : IFDC et CORAF, semences et engrais par culture au Togo. Le rendement maximum est obtenu en essai : au champ, la moitié des parcelles de maïs mesurées au Togo font moins de 0,9 t/ha.
            </p>
          </section>
        </>
      )}
    </PageEspace>
  );
}
