"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { usePathname } from "next/navigation";
import { useRubriques } from "@/components/ui/Rubriques";
import { schema } from "@/core/schema-core";
import { createClient } from "@/lib/supabase/client";
import { useAppWorkspace } from "./AppWorkspaceContext";
import { coquilleDe, espacesDeCoquille, type EspaceCoquille, type NomCoquille } from "./coquilles";

type GenrePartenaire = "financeur" | "programme" | null;

const CLE = "cultiso_cadre";
const abonnerRien = () => () => {};

/** Le dernier cadre ouvert dans cet onglet du navigateur. */
export function dernierCadre(): NomCoquille | null {
  try {
    return sessionStorage.getItem(CLE) as NomCoquille | null;
  } catch {
    return null;
  }
}

const genres = new Map<string, GenrePartenaire>();
const aucunRole = { expert: false, equipe: false };
const roles = new Map<string, Promise<typeof aucunRole>>();

/** Les rôles que Cultiso donne à la personne : expert vérifié, membre de l'équipe. */
function lireRoles(userId: string): Promise<typeof aucunRole> {
  const deja = roles.get(userId);
  if (deja) return deja;
  const client = createClient();
  const lecture = Promise.all([
    schema(client, "conseil").from("experts").select("user_id").eq("user_id", userId).maybeSingle(),
    schema(client, "site").rpc("est_admin"),
  ]).then(([e, a]) => ({ expert: Boolean(e.data), equipe: a.data === true }));
  roles.set(userId, lecture);
  return lecture;
}

/** Le cadre de la page : « Moi », « Entreprise », « Partenaire » ou « Cultiso ». Une page commune garde le cadre d'où l'on vient. */
export function useCoquille() {
  const chemin = usePathname() ?? "/accueil";
  const { user, workspaces, activeWorkspace } = useAppWorkspace();
  const ouvert = useRubriques();
  const [passagesOuverts, expertsOuverts, equipeOuverte] = [ouvert("/moi/evoluer"), ouvert("/expert"), ouvert("/equipe")];
  const partenaire = activeWorkspace.famille === "partenaire";
  const id = activeWorkspace.id;
  const [, relire] = useState(0);
  const genre = partenaire ? genres.get(id) : null;
  const pret = genre !== undefined;

  // Lu à part : la colonne n'existe qu'une fois les partenaires ouverts en base.
  useEffect(() => {
    if (!partenaire || genres.has(id)) return;
    let monte = true;
    void schema(createClient(), "org")
      .from("entreprises")
      .select("genre_partenaire")
      .eq("id", id)
      .maybeSingle()
      .then(({ data }) => {
        genres.set(id, (data as { genre_partenaire: GenrePartenaire } | null)?.genre_partenaire ?? null);
        if (monte) relire((n) => n + 1);
      });
    return () => {
      monte = false;
    };
  }, [partenaire, id]);

  const userId = user?.id;
  const [role, setRole] = useState(aucunRole);
  useEffect(() => {
    if (!userId || (!expertsOuverts && !equipeOuverte)) return;
    let monte = true;
    void lireRoles(userId).then((r) => monte && setRole(r));
    return () => {
      monte = false;
    };
  }, [userId, expertsOuverts, equipeOuverte]);

  const derniere = useSyncExternalStore(abonnerRien, dernierCadre, () => null);
  const nom = coquilleDe(chemin, { passagesOuverts, genrePartenaire: genre ?? null, aUneEntreprise: workspaces.some((w) => w.role), derniere });
  useEffect(() => {
    // Rien n'est retenu tant que les rubriques et le genre ne sont pas lus : on effacerait le vrai cadre.
    if (!passagesOuverts || !pret) return;
    try {
      sessionStorage.setItem(CLE, nom);
    } catch {
      // Stockage refusé : le cadre se déduit de la page.
    }
  }, [nom, passagesOuverts, pret]);
  const espaces: EspaceCoquille[] | null = useMemo(() => (nom === "entreprise" ? null : espacesDeCoquille(nom, ouvert)), [nom, ouvert]);
  return { nom, espaces, genrePartenaire: genre ?? null, pret, passagesOuverts, estExpert: role.expert && expertsOuverts, estEquipe: role.equipe && equipeOuverte };
}
