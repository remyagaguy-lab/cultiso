"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ArrowRightUpIcon, BellIcon, ChatRoundLineIcon, ClipboardTextIcon, DocumentTextIcon, FolderIcon, GalleryIcon, HistoryIcon, HomeIcon, LogoutIcon, PlayIcon, QuestionCircleIcon, SettingsIcon, UserIcon, UsersGroupRoundedIcon, WidgetIcon, WindowFrameIcon } from "@solar-icons/react/linear";
import Logo from "@/components/ui/Logo";
import { Bouton, Squelette, Toast } from "@/components/ds/Composants";
import { createClient } from "@/lib/supabase/client";
import { base, direErreur, pasInstallee } from "./donnees";

interface Annonce { sorte: "success" | "error"; texte: string }
interface Demande { titre: string; texte: string; bouton: string; danger?: boolean }
interface Admin {
  userId: string;
  nom: string;
  estAdmin: boolean;
  /** Seul à nommer ou retirer un admin. */
  estSuperAdmin: boolean;
  annoncer: (texte: string, sorte?: Annonce["sorte"]) => void;
  confirmer: (d: Demande) => Promise<boolean>;
}
const Contexte = createContext<Admin | null>(null);
export function useAdmin(): Admin {
  const a = useContext(Contexte);
  if (!a) throw new Error("useAdmin hors du cadre d'administration");
  return a;
}

const RUBRIQUES = [
  { groupe: "Pilotage", items: [{ href: "/admin", label: "Tableau de bord", Icone: WidgetIcon }, { href: "/admin/journal", label: "Journal", Icone: HistoryIcon, admin: true }] },
  { groupe: "Contenu", items: [
    { href: "/admin/articles", label: "Articles et guides", Icone: DocumentTextIcon }, { href: "/admin/pages", label: "Pages du site", Icone: WindowFrameIcon }, { href: "/admin/aide", label: "Centre d'aide", Icone: QuestionCircleIcon },
    { href: "/admin/mediatheque", label: "Médiathèque", Icone: GalleryIcon }, { href: "/admin/categories", label: "Catégories", Icone: FolderIcon }, { href: "/admin/annonce", label: "Annonce", Icone: BellIcon },
  ] },
  { groupe: "Demandes", items: [{ href: "/admin/demandes", label: "Démos", Icone: PlayIcon }, { href: "/admin/messages", label: "Messages", Icone: ChatRoundLineIcon }, { href: "/admin/experts", label: "Avis d'experts", Icone: ClipboardTextIcon, admin: true }] },
  { groupe: "Utilisateurs", items: [{ href: "/admin/comptes", label: "Comptes", Icone: UserIcon, admin: true }, { href: "/admin/entreprises", label: "Entreprises", Icone: HomeIcon, admin: true }] },
  { groupe: "Réglages", items: [{ href: "/admin/reglages", label: "Fonctions et limites", Icone: SettingsIcon, admin: true }, { href: "/admin/equipe", label: "Équipe du site", Icone: UsersGroupRoundedIcon }] },
];

type Acces = { etat: "attente" } | { etat: "refus"; titre: string; texte: string } | { etat: "ok"; userId: string; nom: string; estAdmin: boolean; estSuperAdmin: boolean };

export function CadreAdmin({ children }: { children: ReactNode }) {
  const chemin = usePathname();
  const router = useRouter();
  const [acces, setAcces] = useState<Acces>({ etat: "attente" });
  const [annonce, setAnnonce] = useState<Annonce | null>(null);
  const [demande, setDemande] = useState<(Demande & { ok: (oui: boolean) => void }) | null>(null);
  const boite = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    let actif = true;
    (async () => {
      const { data } = await createClient().auth.getSession();
      if (!actif) return;
      const user = data.session?.user;
      if (!user) return router.replace(`/login?suite=${encodeURIComponent(window.location.pathname)}`);
      const { data: membre, error } = await base().from("equipe").select("nom,role").eq("user_id", user.id).maybeSingle();
      if (!actif) return;
      if (error) setAcces({ etat: "refus", titre: pasInstallee(error) ? "L'administration n'est pas encore branchée" : "L'administration ne répond pas", texte: direErreur(error) });
      else if (!membre) setAcces({ etat: "refus", titre: "Cet espace est réservé à l'équipe du site", texte: "Ton compte fonctionne, mais il n'a pas accès à l'administration. Un admin peut t'ajouter depuis « Équipe du site »." });
      else setAcces({ etat: "ok", userId: user.id, nom: membre.nom, estAdmin: membre.role === "admin" || membre.role === "super_admin", estSuperAdmin: membre.role === "super_admin" });
    })();
    return () => { actif = false; };
  }, [router]);

  const annoncer = useCallback((texte: string, sorte: Annonce["sorte"] = "success") => setAnnonce({ texte, sorte }), []);
  useEffect(() => {
    if (!annonce) return;
    const t = setTimeout(() => setAnnonce(null), annonce.sorte === "error" ? 9000 : 4500);
    return () => clearTimeout(t);
  }, [annonce]);

  const confirmer = useCallback((d: Demande) => new Promise<boolean>((ok) => setDemande({ ...d, ok })), []);
  const repondre = (ok: boolean) => { demande?.ok(ok); setDemande(null); };
  useEffect(() => { if (demande) boite.current?.showModal(); else boite.current?.close(); }, [demande]);

  const valeur = useMemo(() => (acces.etat === "ok" ? { userId: acces.userId, nom: acces.nom, estAdmin: acces.estAdmin, estSuperAdmin: acces.estSuperAdmin, annoncer, confirmer } : null), [acces, annoncer, confirmer]);

  async function sortir() {
    await createClient().auth.signOut();
    router.replace("/login");
  }

  if (acces.etat === "refus") {
    return (
      <main className="ad-refus">
        <Logo size="md" />
        <h1>{acces.titre}</h1>
        <p>{acces.texte}</p>
        <div className="ad-rang"><Link href="/accueil" className="cs-btn cs-btn-primary">Ouvrir mon espace</Link><Link href="/" className="cs-btn cs-btn-outline">Retour au site</Link></div>
      </main>
    );
  }

  return (
    <div className="ad-cadre">
      <a href="#ad-contenu" className="ad-saut">Aller au contenu</a>
      <aside className="ad-nav">
        <Link href="/admin" className="ad-logo" aria-label="Administration de Cultiso"><Logo size="sm" /><span>Administration</span></Link>
        <nav aria-label="Administration">
          {RUBRIQUES.map(({ groupe, items }) => {
            const vus = items.filter((x) => !("admin" in x && x.admin) || valeur?.estAdmin);
            return vus.length ? (
              <div key={groupe}><h2>{groupe}</h2>{vus.map(({ href, label, Icone }) => {
                const actif = href === "/admin" ? chemin === href : chemin === href || chemin.startsWith(`${href}/`);
                return <Link key={href} href={href} aria-current={actif ? "page" : undefined}><Icone aria-hidden="true" />{label}</Link>;
              })}</div>
            ) : null;
          })}
        </nav>
        <div className="ad-nav-pied">
          <Link href="/" target="_blank">Voir le site<ArrowRightUpIcon aria-hidden="true" /></Link>
          <button type="button" onClick={sortir}><LogoutIcon aria-hidden="true" />Me déconnecter</button>
        </div>
      </aside>
      <main id="ad-contenu" className="ad-contenu" tabIndex={-1}>
        {valeur ? <Contexte.Provider value={valeur}>{children}</Contexte.Provider> : <Attente />}
      </main>
      <div className="ad-annonce" aria-live="polite">{annonce ? <Toast variant={annonce.sorte} title={annonce.texte} /> : null}</div>
      <dialog ref={boite} className="ad-boite" aria-labelledby="ad-boite-titre" onCancel={(e) => { e.preventDefault(); repondre(false); }}>
        {demande ? (
          <>
            <h2 id="ad-boite-titre">{demande.titre}</h2>
            <p>{demande.texte}</p>
            <div className="ad-rang ad-fin"><Bouton variant="outline" onClick={() => repondre(false)}>Annuler</Bouton><Bouton variant={demande.danger ? "danger" : "primary"} onClick={() => repondre(true)}>{demande.bouton}</Bouton></div>
          </>
        ) : null}
      </dialog>
    </div>
  );
}

export function Attente({ lignes = 5 }: { lignes?: number }) {
  return <div className="ad-attente" role="status" aria-label="Chargement"><Squelette width="40%" height={36} />{Array.from({ length: lignes }, (_, i) => <Squelette key={i} width="100%" height={56} />)}</div>;
}

export function TetePage({ titre, texte, children }: { titre: string; texte?: string; children?: ReactNode }) {
  return <header className="ad-tete"><div><h1>{titre}</h1>{texte ? <p>{texte}</p> : null}</div>{children ? <div className="ad-rang">{children}</div> : null}</header>;
}
export function Vide({ titre, texte, children }: { titre: string; texte: string; children?: ReactNode }) {
  return <div className="ad-vide"><h2>{titre}</h2><p>{texte}</p>{children}</div>;
}
