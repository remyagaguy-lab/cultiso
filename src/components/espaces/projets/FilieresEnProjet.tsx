"use client";

/**
 * Les filières « en projet » de l'entreprise active (Phase 2, socle commun).
 * Elles vivent dans Projets jusqu'au lancement : « Lancer » les fait passer en cours
 * dans Gestion (fonction base `exploitation.lancer_filiere`), sans ressaisie.
 * Composant silencieux quand il n'y a ni compte réel ni filière en projet.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Alert, Button } from "antd";
import { useAppWorkspace } from "@/components/app/AppWorkspaceContext";
import { useDemo } from "@/components/app/DemoContext";
import { Carte } from "@/components/espaces/Structure";
import { schema } from "@/core/schema-core";
import { lancerFiliere } from "@/domaines/entreprise/configuration-serveur";
import { LIBELLE_TYPE_ACTIVITE, type TypeActivite } from "@/domaines/entreprise/intentions";
import { createClient } from "@/lib/supabase/client";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

interface FiliereEnProjet {
  id: string;
  libelle: string;
  type_activite: TypeActivite;
}

interface LigneFiliere {
  id: string;
  libelle: string;
  type_activite: string;
}

export function FilieresEnProjet() {
  const { user, activeWorkspace } = useAppWorkspace();
  const { rafraichirEntreprise } = useDemo();
  const supabase = useMemo(() => createClient(), []);
  const [filieres, setFilieres] = useState<FiliereEnProjet[]>([]);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, setEnCours] = useState<string | null>(null);

  const actif = Boolean(user) && UUID.test(activeWorkspace.id);
  const peutLancer = activeWorkspace.role === "proprietaire" || activeWorkspace.role === "gerant";

  useEffect(() => {
    if (!actif) return;
    let annule = false;
    schema(supabase, "exploitation")
      .from("activites")
      .select("id, libelle, type_activite")
      .eq("entreprise_id", activeWorkspace.id)
      .eq("etat", "en_projet")
      .order("cree_le")
      .then(({ data, error }: { data: LigneFiliere[] | null; error: { message: string } | null }) => {
        if (annule) return;
        if (error) {
          setErreur(error.message);
          return;
        }
        setErreur(null);
        setFilieres(
          (data ?? []).map((f) => ({ id: f.id, libelle: f.libelle, type_activite: f.type_activite as TypeActivite })),
        );
      });
    return () => {
      annule = true;
    };
  }, [actif, supabase, activeWorkspace.id]);

  if (!actif || (filieres.length === 0 && !erreur)) return null;

  const lancer = async (id: string) => {
    setErreur(null);
    setEnCours(id);
    try {
      await lancerFiliere(supabase, id);
      setFilieres((precedent) => precedent.filter((f) => f.id !== id));
      await rafraichirEntreprise();
    } catch (e) {
      setErreur(e instanceof Error ? e.message : "La filière n'a pas pu être lancée.");
    } finally {
      setEnCours(null);
    }
  };

  return (
    <section aria-labelledby="titre-filieres-projet" className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="titre-filieres-projet" className="m-0 text-[15px] font-bold text-foreground">
          Filières en projet
        </h2>
        <span className="text-[12px] text-muted">
          {filieres.length} filière{filieres.length > 1 ? "s" : ""} à lancer
        </span>
      </div>
      {erreur && <Alert type="error" showIcon title={erreur} />}
      <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2">
        {filieres.map((f) => (
          <Carte as="li" key={f.id} className="flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <h3 className="m-0 text-[15px] font-bold text-foreground break-words">{f.libelle}</h3>
              <p className="m-0 text-[13px] text-muted">
                {LIBELLE_TYPE_ACTIVITE[f.type_activite] ?? f.type_activite} · en projet
              </p>
            </div>
            {peutLancer ? (
              <Button type="primary" className="!rounded-full" loading={enCours === f.id} onClick={() => lancer(f.id)}>
                Lancer dans Gestion
              </Button>
            ) : (
              <span className="text-[12px] text-muted">Lecture seule</span>
            )}
          </Carte>
        ))}
      </ul>
      <p className="m-0 text-[12px] text-muted">
        Lancer une filière la fait passer « en cours » dans Gestion. Tu y complètes ensuite sa taille et son cycle.
      </p>
    </section>
  );
}
