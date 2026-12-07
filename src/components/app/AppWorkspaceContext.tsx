"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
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
  cleEtatPourEntreprise,
  lireEntreprisesLocales,
  magasinNavigateurSecurise,
  sauverEntreprisesLocales,
} from "@/lib/entreprise/registre";

export interface CultisoWorkspace {
  id: string;
  name: string;
  domain: string | null;
  status: string | null;
  surface_area: number | null;
  surface_unit: string | null;
  location: string | null;
  isDemo?: boolean;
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
  tokensBalance: number;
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
  cultisiaContext: "cultisia" | "cultiplan" | "cultima" | "cultiseil";
  openCultisia: (context?: "cultisia" | "cultiplan" | "cultima" | "cultiseil") => void;
  closeCultisia: () => void;
  toggleCultisia: (context?: "cultisia" | "cultiplan" | "cultima" | "cultiseil") => void;
}

const DEMO_WORKSPACE: CultisoWorkspace = {
  id: "demo-domaine-kloto",
  name: "Domaine de Kloto",
  domain: "Maraîchage, élevage, transformation et services",
  status: "demo",
  surface_area: 3,
  surface_unit: "ha",
  location: "Kpalimé, Togo",
  isDemo: true,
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
    isDemo: false,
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
  if (!vus.has(DEMO_WORKSPACE.id)) {
    liste.push(DEMO_WORKSPACE);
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
  const [workspaces, setWorkspaces] = useState<CultisoWorkspace[]>([
    DEMO_WORKSPACE,
  ]);
  const [activeWorkspaceId, setActiveWorkspaceIdState] = useState<string>(
    DEMO_WORKSPACE.id
  );
  const [businessPlans, setBusinessPlans] = useState<BusinessPlanSummary[]>([]);
  const [transactions, setTransactions] = useState<TransactionSummary[]>([]);
  const [loadingData, setLoadingData] = useState<boolean>(true);

  const [isCommandOpen, setIsCommandOpen] = useState(false);
  const [isCultisiaOpen, setIsCultisiaOpen] = useState(false);
  const [cultisiaContext, setCultisiaContext] = useState<
    "cultisia" | "cultiplan" | "cultima" | "cultiseil"
  >("cultisia");

  const fetchWorkspaceSnapshot = useCallback(async () => {
    const locales = lireEntreprisesLocales(magasinNavigateurSecurise());
    const savedId =
      typeof window !== "undefined"
        ? localStorage.getItem(ACTIVE_WS_STORAGE_KEY)
        : null;

    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      const fetchedWorkspaces = fusionnerWorkspaces([], locales);
      const validSaved = fetchedWorkspaces.find((w) => w.id === savedId);
      const nextActiveId = validSaved
        ? validSaved.id
        : locales[0]?.id ?? DEMO_WORKSPACE.id;
      return {
        authUser: null,
        locales,
        fetchedWorkspaces,
        nextActiveId,
        plans: [] as BusinessPlanSummary[],
        txs: [] as TransactionSummary[],
      };
    }

    // Requête multi-rôles : charge les entreprises possédées et partagées (RLS + cultiso_members).
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const untypedClient = supabase as any;

    let remoteRows: CultisoWorkspace[] = [];
    let plans: BusinessPlanSummary[] = [];

    try {
      const [cultisosRes, membersRes, plansRes] = await Promise.all([
        untypedClient
          .from("cultisos")
          .select(
            "id, name, domain, status, surface_area, surface_unit, location"
          )
          .order("updated_at", { ascending: false }),
        untypedClient
          .from("cultiso_members")
          .select(
            "cultiso_id, cultisos(id, name, domain, status, surface_area, surface_unit, location)"
          )
          .eq("user_id", authUser.id),
        supabase
          .from("business_plans")
          .select(
            "id, title, cultiso_id, market_data, technical_data, financial_data, created_at, updated_at"
          )
          .eq("user_id", authUser.id)
          .order("updated_at", { ascending: false }),
      ]);

      const viaCultisos = Array.isArray(cultisosRes?.data)
        ? (cultisosRes.data as CultisoWorkspace[])
        : [];
      const viaMembers = Array.isArray(membersRes?.data)
        ? (membersRes.data as { cultisos?: CultisoWorkspace | null }[])
            .map((m) => m.cultisos)
            .filter((c): c is CultisoWorkspace => Boolean(c && c.id))
        : [];
      remoteRows = fusionnerWorkspaces([...viaCultisos, ...viaMembers], []).filter(
        (w) => !w.isDemo
      );
      plans = Array.isArray(plansRes.data)
        ? (plansRes.data as BusinessPlanSummary[])
        : [];
    } catch {
      remoteRows = [];
    }

    const fetchedWorkspaces = fusionnerWorkspaces(remoteRows, locales);
    const validSaved = fetchedWorkspaces.find((w) => w.id === savedId);
    const nextActiveId = validSaved ? validSaved.id : fetchedWorkspaces[0].id;

    let txs: TransactionSummary[] = [];
    if (!nextActiveId.startsWith("demo-") && !nextActiveId.startsWith("ent-")) {
      try {
        const txRes = await untypedClient
          .from("transactions")
          .select("id, cultiso_id, amount, type, category, date, description")
          .eq("cultiso_id", nextActiveId)
          .order("date", { ascending: false })
          .limit(30);
        txs = Array.isArray(txRes.data) ? (txRes.data as TransactionSummary[]) : [];
      } catch {
        txs = [];
      }
    }

    return { authUser, locales, fetchedWorkspaces, nextActiveId, plans, txs };
  }, [supabase]);

  const applySnapshot = useCallback(
    (snapshot: Awaited<ReturnType<typeof fetchWorkspaceSnapshot>>) => {
      setUser(snapshot.authUser);
      setLocalEnterprises(snapshot.locales);
      setWorkspaces(snapshot.fetchedWorkspaces);
      setActiveWorkspaceIdState(snapshot.nextActiveId);
      setBusinessPlans(snapshot.plans);
      setTransactions(snapshot.txs);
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

  const setActiveWorkspaceId = useCallback(
    async (id: string) => {
      setActiveWorkspaceIdState(id);
      if (typeof window !== "undefined") {
        localStorage.setItem(ACTIVE_WS_STORAGE_KEY, id);
      }
      if (!id.startsWith("demo-") && !id.startsWith("ent-") && user) {
        try {
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          const untypedClient = supabase as any;
          const txRes = await untypedClient
            .from("transactions")
            .select("id, cultiso_id, amount, type, category, date, description")
            .eq("cultiso_id", id)
            .order("date", { ascending: false })
            .limit(30);
          setTransactions(
            Array.isArray(txRes.data) ? (txRes.data as TransactionSummary[]) : []
          );
        } catch {
          setTransactions([]);
        }
      } else {
        setTransactions([]);
      }
    },
    [supabase, user]
  );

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
      let idServeur: string | undefined;
      if (user) {
        try {
          const lieu = params.ville
            ? `${params.ville}${params.region ? `, ${params.region}` : ""}`
            : undefined;
          const res = await fetch("/api/cultiplan/exploitations", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ nom: params.nom.trim(), lieu }),
          });
          if (res.ok) {
            const payload = (await res.json()) as { id?: string };
            if (typeof payload.id === "string" && payload.id) {
              idServeur = payload.id;
            }
          }
        } catch {
          // Repli local garanti si hors-ligne ou table non encore migrée.
        }
      }

      const creee = construireEntrepriseDepuisModele(
        {
          ...params,
          dirigeantNom: params.dirigeantNom ?? (user ? userDisplayName : "Akouvi Mensah"),
        },
        idServeur
      );

      const magasin = magasinNavigateurSecurise();
      const nouvellesLocales = ajouterEntrepriseLocale(magasin, creee);
      const magasinEtat = creerMagasinEtat(magasin, cleEtatPourEntreprise(creee.id));
      magasinEtat.modifier((e) =>
        definirOptionsEntreprise({ ...ETAT_VIDE, ...e }, creee.optionsInitiales, creee.creeLe)
      );

      setLocalEnterprises(nouvellesLocales);
      const fusion = fusionnerWorkspaces(
        workspaces.filter((w) => !w.isDemo && !nouvellesLocales.some((l) => l.id === w.id)),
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
    [user, userDisplayName, workspaces]
  );

  const deleteLocalWorkspace = useCallback(
    (id: string) => {
      if (id === DEMO_WORKSPACE.id) return;
      const magasin = magasinNavigateurSecurise();
      const restantes = lireEntreprisesLocales(magasin).filter((e) => e.id !== id);
      sauverEntreprisesLocales(magasin, restantes);
      setLocalEnterprises(restantes);
      const fusion = fusionnerWorkspaces(
        workspaces.filter((w) => !w.isDemo && w.id !== id && !restantes.some((l) => l.id === w.id)),
        restantes
      );
      setWorkspaces(fusion);
      if (activeWorkspaceId === id) {
        const suivantId = fusion[0]?.id ?? DEMO_WORKSPACE.id;
        setActiveWorkspaceIdState(suivantId);
        if (typeof window !== "undefined") {
          localStorage.setItem(ACTIVE_WS_STORAGE_KEY, suivantId);
        }
      }
      if (typeof window !== "undefined") {
        window.dispatchEvent(new CustomEvent("cultiso-local-storage"));
      }
    },
    [activeWorkspaceId, workspaces]
  );

  const activeWorkspace = useMemo(
    () =>
      workspaces.find((w) => w.id === activeWorkspaceId) ?? workspaces[0] ?? DEMO_WORKSPACE,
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

  const tokensBalance = useMemo(() => {
    const raw = user?.app_metadata?.tokens_balance;
    return typeof raw === "number" ? raw : 20000;
  }, [user]);

  const openCommand = useCallback(() => setIsCommandOpen(true), []);
  const closeCommand = useCallback(() => setIsCommandOpen(false), []);

  const openCultisia = useCallback(
    (context: "cultisia" | "cultiplan" | "cultima" | "cultiseil" = "cultisia") => {
      setCultisiaContext(context);
      setIsCultisiaOpen(true);
    },
    []
  );
  const closeCultisia = useCallback(() => setIsCultisiaOpen(false), []);
  const toggleCultisia = useCallback(
    (context: "cultisia" | "cultiplan" | "cultima" | "cultiseil" = "cultisia") => {
      setCultisiaContext(context);
      setIsCultisiaOpen((prev) => !prev);
    },
    []
  );

  const value: AppWorkspaceContextValue = {
    user,
    userDisplayName,
    userInitials,
    userRole,
    tokensBalance,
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
