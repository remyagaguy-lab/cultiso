"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { lireAccesIA, lireCompte, type AccesIA } from "@/modules/compte/lecture";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import { ETAT_VIDE, definirOptionsEntreprise } from "@/lib/local/etat";
import { creerMagasinEtat } from "@/lib/local/magasin";
import {
  construireEntrepriseDepuisModele,
  type EntrepriseEnregistree,
  type ParametresCreationEntreprise,
} from "@/lib/entreprise/modeles";
import {
  ajouterEntrepriseLocale,
  entreprisesDuCompte,
  cleEtatPourEntreprise,
  lireEntreprisesLocales,
  magasinNavigateurSecurise,
  sauverEntreprisesLocales,
} from "@/lib/entreprise/registre";
import { creerEntrepriseEnBase } from "@/modules/exploitation/creation-entreprise";
import { versModule, type Module } from "@/cultisia/modules";
import { lireProfil, type ProfilPersonnel } from "@/domaines/entreprise/profil";
import {
  construireContextes,
  selecteurVisible,
  type Contexte,
  type FamilleOrganisation,
  type RoleOrganisation,
} from "@/domaines/entreprise/contextes";

export interface CultisoWorkspace {
  id: string;
  name: string;
  domain: string | null;
  status: string | null;
  surface_area: number | null;
  surface_unit: string | null;
  location: string | null;
  /** Toujours absent : la démonstration vit dans le compte qui lui est réservé, comme toute entreprise. */
  isDemo?: boolean;
  /** Phase 2 : famille d'organisation et rôle de la personne dans cette organisation. */
  famille?: FamilleOrganisation | null;
  role?: RoleOrganisation | null;
}

export interface BusinessPlanSummary {
  id: string;
  title: string;
  cultiso_id: string | null;
  market_data: Record<string, unknown> | null;
  technical_data: Record<string, unknown> | null;
  financial_data: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface TransactionSummary {
  id: string;
  cultiso_id: string;
  amount: number;
  type: "income" | "expense";
  category: string;
  date: string;
  description: string | null;
}

interface AppWorkspaceContextValue {
  user: User | null;
  userDisplayName: string;
  userInitials: string;
  userRole: string;
  /** Crédits Cultisia de l'entreprise active ; null tant qu'ils sont inconnus ou réservés aux gérants. */
  tokensBalance: number | null;
  /** Accès à Cultisia de la personne connectée : le super admin n'a pas de limite. */
  accesIA: AccesIA | null;
  workspaces: CultisoWorkspace[];
  localEnterprises: EntrepriseEnregistree[];
  activeWorkspace: CultisoWorkspace;
  setActiveWorkspaceId: (id: string) => void;
  createWorkspace: (params: ParametresCreationEntreprise) => Promise<CultisoWorkspace>;
  deleteLocalWorkspace: (id: string) => void;
  businessPlans: BusinessPlanSummary[];
  transactions: TransactionSummary[];
  loadingData: boolean;
  refreshWorkspaceData: () => Promise<void>;
  isCommandOpen: boolean;
  openCommand: () => void;
  closeCommand: () => void;
  isCultisiaOpen: boolean;
  cultisiaContext: Module;
  openCultisia: (context?: Module | string) => void;
  closeCultisia: () => void;
  toggleCultisia: (context?: Module | string) => void;
  /** Profil personnel (Phase 2) : intentions, modules de la casquette « Moi », configuration. */
  profilPersonnel: ProfilPersonnel | null;
  /** Vrai lorsque le profil personnel a pu être lu (sinon : table absente ou erreur). */
  profilCharge: boolean;
  /** Les contextes d'une personne : Moi (s'il est allumé), entreprises, postes, partenaires, Cultiso. */
  contextes: Contexte[];
  /** Le sélecteur de contexte n'apparaît qu'à partir de deux contextes. */
  selecteurContextesVisible: boolean;
}

/** Espace d'un compte sans entreprise : rien n'est inventé, les écrans disent quoi faire. */
export const ESPACE_VIDE: CultisoWorkspace = {
  id: "aucune",
  name: "Mon espace",
  domain: null,
  status: null,
  surface_area: null,
  surface_unit: null,
  location: null,
};

function mapEntrepriseLocaleVersWorkspace(e: EntrepriseEnregistree): CultisoWorkspace {
  return {
    id: e.id,
    name: e.nom,
    domain: e.snapshot.entreprise.profil,
    status: "active",
    surface_area: e.snapshot.sites[0]?.surface_ha ?? 1,
    surface_unit: "ha",
    location: `${e.ville}${e.region ? `, ${e.region}` : ""}`,
    famille: "entreprise",
    role: "proprietaire",
  };
}

function fusionnerWorkspaces(
  distants: CultisoWorkspace[],
  locales: EntrepriseEnregistree[],
): CultisoWorkspace[] {
  const vus = new Set<string>();
  const liste: CultisoWorkspace[] = [];
  for (const w of distants) {
    if (vus.has(w.id)) continue;
    vus.add(w.id);
    liste.push(w);
  }
  for (const e of locales) {
    if (vus.has(e.id)) continue;
    vus.add(e.id);
    liste.push(mapEntrepriseLocaleVersWorkspace(e));
  }
  return liste;
}

const ACTIVE_WS_STORAGE_KEY = "cultiso_active_workspace_id";

const AppWorkspaceContext = createContext<AppWorkspaceContextValue | null>(null);

export function AppWorkspaceProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [user, setUser] = useState<User | null>(null);
  const [localEnterprises, setLocalEnterprises] = useState<EntrepriseEnregistree[]>([]);
  const [workspaces, setWorkspaces] = useState<CultisoWorkspace[]>([]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string>(ESPACE_VIDE.id);
  const [businessPlans, setBusinessPlans] = useState<BusinessPlanSummary[]>([]);
  const [transactions, setTransactions] = useState<TransactionSummary[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(true);
  const [profilPersonnel, setProfilPersonnel] = useState<ProfilPersonnel | null>(null);
  const [profilCharge, setProfilCharge] = useState(false);

  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isCultisiaOpen, setIsCultisiaOpen] = useState(false);
  const [cultisiaContext, setCultisiaContext] = useState<Module>("cultisia");

  const fetchWorkspaceSnapshot = useCallback(async () => {
    const savedId =
      typeof window !== "undefined"
        ? localStorage.getItem(ACTIVE_WS_STORAGE_KEY)
        : null;

    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();
    // Hors ligne, `getUser` échoue : la session gardée dit quand même à qui sont les copies de l'appareil.
    const compteId = authUser?.id ?? (await supabase.auth.getSession()).data.session?.user.id ?? null;
    const locales = entreprisesDuCompte(magasinNavigateurSecurise(), compteId);

    if (!authUser) {
      const fetchedWorkspaces = fusionnerWorkspaces([], locales);
      const validSaved = fetchedWorkspaces.find((w) => w.id === savedId);
      const nextActiveId = validSaved ? validSaved.id : fetchedWorkspaces[0]?.id ?? ESPACE_VIDE.id;
      return {
        authUser: null,
        locales,
        fetchedWorkspaces,
        nextActiveId,
        plans: [] as BusinessPlanSummary[],
        txs: [] as TransactionSummary[],
        profil: null as ProfilPersonnel | null,
        profilLu: false,
      };
    }

    // La sécurité par ligne ne rend que les entreprises du compte (et celles qui lui sont ouvertes).
    let remoteRows: CultisoWorkspace[] = [];
    let plans: BusinessPlanSummary[] = [];
    const [entreprises, versions, profilResultat, membres] = await Promise.all([
      supabase.schema("org").from("entreprises").select("id, nom, statut, ville, famille").neq("statut", "archivee").order("maj_le", { ascending: false }),
      supabase
        .schema("plan")
        .from("versions")
        .select("id, entreprise_id, libelle, cree_le, maj_le")
        .not("generation", "is", null)
        .order("maj_le", { ascending: false }),
      lireProfil(supabase, authUser.id)
        .then((p) => ({ ok: true as const, p }))
        .catch((e: unknown) => {
          console.error("Profil personnel illisible :", e);
          return { ok: false as const, p: null as ProfilPersonnel | null };
        }),
      supabase.schema("org").from("membres").select("entreprise_id, role").eq("user_id", authUser.id),
    ]);
    if (entreprises.error) console.error("Entreprises illisibles :", entreprises.error.message);
    if (membres.error) console.error("Appartenances illisibles :", membres.error.message);
    const rolesParEntreprise = new Map<string, RoleOrganisation>(
      (membres.data ?? []).map((m) => [m.entreprise_id as string, m.role as RoleOrganisation]),
    );
    // `famille` vient de la migration socle_commun : les types générés ne la connaissent pas encore.
    const lignesEntreprises = (entreprises.data ?? []) as unknown as {
      id: string;
      nom: string;
      statut: string;
      ville: string | null;
      famille?: string | null;
    }[];
    remoteRows = lignesEntreprises.map((e) => ({
      id: e.id,
      name: e.nom,
      domain: null,
      status: e.statut,
      surface_area: null,
      surface_unit: null,
      location: e.ville,
      famille: (e.famille as FamilleOrganisation | undefined) ?? "entreprise",
      role: rolesParEntreprise.get(e.id) ?? null,
    }));
    plans = (versions.data ?? []).map((v) => ({
      id: v.id,
      title: v.libelle ?? "Plan sans titre",
      cultiso_id: v.entreprise_id,
      market_data: null,
      technical_data: null,
      financial_data: null,
      created_at: v.cree_le,
      updated_at: v.maj_le,
    }));

    const fetchedWorkspaces = fusionnerWorkspaces(remoteRows, locales);
    const validSaved = fetchedWorkspaces.find((w) => w.id === savedId);
    const nextActiveId = validSaved ? validSaved.id : fetchedWorkspaces[0]?.id ?? ESPACE_VIDE.id;
    // La trésorerie réelle (ops.operations) n'est pas encore raccordée à cet écran.
    const txs: TransactionSummary[] = [];

    return { authUser, locales, fetchedWorkspaces, nextActiveId, plans, txs, profil: profilResultat.ok ? profilResultat.p : null, profilLu: profilResultat.ok };
  }, [supabase]);

  const applySnapshot = useCallback(
    (snapshot: Awaited<ReturnType<typeof fetchWorkspaceSnapshot>>) => {
      setUser(snapshot.authUser);
      setLocalEnterprises(snapshot.locales);
      setWorkspaces(snapshot.fetchedWorkspaces);
      setActiveWorkspaceIdState(snapshot.nextActiveId);
      setBusinessPlans(snapshot.plans);
      setTransactions(snapshot.txs);
      setProfilPersonnel(snapshot.profil);
      setProfilCharge(snapshot.profilLu);
    },
    []
  );

  const loadWorkspaceData = useCallback(async () => {
    setLoadingData(true);
    try {
      const snapshot = await fetchWorkspaceSnapshot();
      applySnapshot(snapshot);
    } catch (error) {
      console.error("Erreur lors du chargement de l'espace Cultiso:", error);
    } finally {
      setLoadingData(false);
    }
  }, [fetchWorkspaceSnapshot, applySnapshot]);

  useEffect(() => {
    let cancelled = false;
    fetchWorkspaceSnapshot()
      .then((snapshot) => {
        if (!cancelled) {
          applySnapshot(snapshot);
        }
      })
      .catch((error) => {
        console.error("Erreur lors du chargement de l'espace Cultiso:", error);
      })
      .finally(() => {
        if (!cancelled) {
          setLoadingData(false);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [fetchWorkspaceSnapshot, applySnapshot]);

  // Global keyboard shortcut Cmd+K / Ctrl+K for Command Palette
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const setActiveWorkspaceId = useCallback((id: string) => {
    setActiveWorkspaceIdState(id);
    if (typeof window !== "undefined") {
      localStorage.setItem(ACTIVE_WS_STORAGE_KEY, id);
    }
    setTransactions([]);
  }, []);

  const userDisplayName = useMemo(() => {
    const meta = user?.user_metadata;
    if (meta?.full_name && typeof meta.full_name === "string") {
      return meta.full_name;
    }
    if (meta?.name && typeof meta.name === "string") {
      return meta.name;
    }
    if (user?.email) {
      const prefix = user.email.split("@")[0] ?? "Agripreneur";
      return prefix.charAt(0).toUpperCase() + prefix.slice(1);
    }
    return "Agripreneur";
  }, [user]);

  const createWorkspace = useCallback(
    async (params: ParametresCreationEntreprise): Promise<CultisoWorkspace> => {
      // Connecté : l'entreprise est écrite en base, sans copie sur l'appareil. Un échec remonte à l'écran.
      if (user) {
        const cree = await creerEntrepriseEnBase(supabase, params, user.id);
        creerMagasinEtat(magasinNavigateurSecurise(), cleEtatPourEntreprise(cree.id)).modifier((e) =>
          definirOptionsEntreprise({ ...ETAT_VIDE, ...e }, cree.options, cree.creeLe)
        );
        localStorage.setItem(ACTIVE_WS_STORAGE_KEY, cree.id);
        const snapshot = await fetchWorkspaceSnapshot();
        applySnapshot({ ...snapshot, nextActiveId: cree.id });
        window.dispatchEvent(new CustomEvent("cultiso-local-storage"));
        return snapshot.fetchedWorkspaces.find((w) => w.id === cree.id) ?? ESPACE_VIDE;
      }

      const creee = construireEntrepriseDepuisModele({
        ...params,
        dirigeantNom: params.dirigeantNom ?? userDisplayName,
      });

      const magasin = magasinNavigateurSecurise();
      const nouvellesLocales = ajouterEntrepriseLocale(magasin, creee).filter((e) => !e.compteId);
      const magasinEtat = creerMagasinEtat(magasin, cleEtatPourEntreprise(creee.id));
      magasinEtat.modifier((e) =>
        definirOptionsEntreprise({ ...ETAT_VIDE, ...e }, creee.optionsInitiales, creee.creeLe)
      );

      setLocalEnterprises(nouvellesLocales);
      const fusion = fusionnerWorkspaces(
        workspaces.filter((w) => !nouvellesLocales.some((l) => l.id === w.id)),
        nouvellesLocales
      );
      setWorkspaces(fusion);
      setActiveWorkspaceIdState(creee.id);
      if (typeof window !== "undefined") {
        localStorage.setItem(ACTIVE_WS_STORAGE_KEY, creee.id);
        window.dispatchEvent(new CustomEvent("cultiso-local-storage"));
      }

      return mapEntrepriseLocaleVersWorkspace(creee);
    },
    [supabase, user, userDisplayName, workspaces, fetchWorkspaceSnapshot, applySnapshot]
  );

  const deleteLocalWorkspace = useCallback(
    (id: string) => {
      const magasin = magasinNavigateurSecurise();
      sauverEntreprisesLocales(magasin, lireEntreprisesLocales(magasin).filter((e) => e.id !== id));
      const restantes = localEnterprises.filter((e) => e.id !== id);
      setLocalEnterprises(restantes);
      const fusion = fusionnerWorkspaces(
        workspaces.filter((w) => w.id !== id && !restantes.some((l) => l.id === w.id)),
        restantes
      );
      setWorkspaces(fusion);
      if (activeWorkspaceId === id) {
        const suivantId = fusion[0]?.id ?? ESPACE_VIDE.id;
        setActiveWorkspaceIdState(suivantId);
        if (typeof window !== "undefined") {
          localStorage.setItem(ACTIVE_WS_STORAGE_KEY, suivantId);
        }
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("cultiso-local-storage"));
      }
    },
    [activeWorkspaceId, workspaces, localEnterprises]
  );

  const activeWorkspace = useMemo(
    () =>
      workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? ESPACE_VIDE,
    [workspaces, activeWorkspaceId]
  );

  const userInitials = useMemo(() => {
    const parts = userDisplayName.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return userDisplayName.slice(0, 2).toUpperCase() || "CU";
  }, [userDisplayName]);

  const userRole = useMemo(() => {
    const role = user?.user_metadata?.role;
    if (typeof role === "string" && role.trim()) {
      return role.replace(/_/g, " ");
    }
    return "Agripreneur";
  }, [user]);

  // Le solde vit dans le portefeuille de l'entreprise ; on le relit quand Cultisia s'ouvre ou se ferme.
  const idEntrepriseBase =
    user && activeWorkspaceId !== ESPACE_VIDE.id && !localEnterprises.some((e) => e.id === activeWorkspaceId) ? activeWorkspaceId : null;
  const [soldeLu, setSoldeLu] = useState<{ id: string; solde: number | null } | null>(null);
  useEffect(() => {
    if (!idEntrepriseBase) return undefined;
    let annule = false;
    lireCompte(supabase, idEntrepriseBase)
      .then((c) => !annule && setSoldeLu({ id: idEntrepriseBase, solde: c.solde }))
      .catch((e: unknown) => console.error("Solde illisible :", e));
    return () => {
      annule = true;
    };
  }, [supabase, idEntrepriseBase, isCultisiaOpen]);

  const [accesLu, setAccesLu] = useState<{ id: string; acces: AccesIA } | null>(null);
  const idUtilisateur = user?.id ?? null;
  useEffect(() => {
    if (!idUtilisateur) return undefined;
    let annule = false;
    lireAccesIA(supabase)
      .then((acces) => !annule && setAccesLu({ id: idUtilisateur, acces }))
      .catch((e: unknown) => console.error("Accès à Cultisia illisible :", e));
    return () => {
      annule = true;
    };
  }, [supabase, idUtilisateur, isCultisiaOpen]);
  const accesIA = accesLu && accesLu.id === idUtilisateur ? accesLu.acces : null;

  // Sans entreprise, la base retombe sur le solde du compte (20 000 jetons offerts s'il n'a jamais servi).
  const soldePersonnel: unknown = user?.app_metadata?.tokens_balance;
  const tokensBalance = idEntrepriseBase
    ? soldeLu?.id === idEntrepriseBase
      ? soldeLu.solde
      : null
    : user
      ? typeof soldePersonnel === "number"
        ? soldePersonnel
        : 20000
      : null;

  const openCommand = useCallback(() => setIsCommandOpen(true), []);
  const closeCommand = useCallback(() => setIsCommandOpen(false), []);

  const openCultisia = useCallback(
    (context: Module | string = "cultisia") => {
      setCultisiaContext(versModule(context));
      setIsCultisiaOpen(true);
    },
    []
  );
  const closeCultisia = useCallback(() => setIsCultisiaOpen(false), []);
  const toggleCultisia = useCallback(
    (context: Module | string = "cultisia") => {
      setCultisiaContext(versModule(context));
      setIsCultisiaOpen((prev) => !prev);
    },
    []
  );

  // Les contextes d'une personne (Phase 2) : Moi n'apparaît qu'à partir de son premier module allumé.
  const contextes = useMemo(
    () =>
      construireContextes(
        profilPersonnel?.modules ?? [],
        workspaces
          .filter((w) => w.id !== ESPACE_VIDE.id)
          .map((w) => ({
            entrepriseId: w.id,
            nom: w.name,
            famille: w.famille ?? "entreprise",
            role: w.role ?? "proprietaire",
            ville: w.location,
          })),
      ),
    [profilPersonnel, workspaces],
  );
  const selecteurContextesVisible = selecteurVisible(contextes);

  const value: AppWorkspaceContextValue = {
    user,
    userDisplayName,
    userInitials,
    userRole,
    tokensBalance,
    accesIA,
    workspaces,
    localEnterprises,
    activeWorkspace,
    setActiveWorkspaceId,
    createWorkspace,
    deleteLocalWorkspace,
    businessPlans,
    transactions,
    loadingData,
    refreshWorkspaceData: loadWorkspaceData,
    isCommandOpen,
    openCommand,
    closeCommand,
    isCultisiaOpen,
    cultisiaContext,
    openCultisia,
    closeCultisia,
    toggleCultisia,
    profilPersonnel,
    profilCharge,
    contextes,
    selecteurContextesVisible,
  };

  return (
    <AppWorkspaceContext.Provider value={value}>
      {children}
    </AppWorkspaceContext.Provider>
  );
}

export function useAppWorkspace() {
  const ctx = useContext(AppWorkspaceContext);
  if (!ctx) {
    throw new Error(
      "useAppWorkspace doit être utilisé à l'intérieur de AppWorkspaceProvider."
    );
  }
  return ctx;
}

/** Comme `useAppWorkspace`, mais sans erreur hors du fournisseur (écrans rendus seuls, tests) : renvoie null. */
export function useAppWorkspaceOptionnel() {
  return useContext(AppWorkspaceContext);
}
