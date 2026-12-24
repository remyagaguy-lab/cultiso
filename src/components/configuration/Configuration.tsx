"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRightIcon, CheckCircleIcon } from "@solar-icons/react/linear";
import Logo from "@/components/ui/Logo";
import { createClient } from "@/lib/supabase/client";
import { lireQuestion } from "@/lib/question-en-attente";
import { configurerActivite, enregistrerIntentions } from "@/domaines/entreprise/configuration-serveur";
import {
  LIBELLE_MODULE, contexteActiviteAConfigurer, erreursConfigurationActivite, modulesPourIntentions, planConfiguration, suiteDesIntentions,
  type ConfigurationActivite, type EtapeConfiguration,
} from "@/domaines/entreprise/intentions";
import { useRubriques } from "@/components/ui/Rubriques";
import { lireProfil } from "@/domaines/entreprise/profil";
import { Apercu } from "./Apercu";
import { EtapeFilieres, EtapeIdentite, EtapeIntentions, EtapeSites, EtapeTailles } from "./Etapes";
import { garderBrouillon, lireBrouillon, noterConfigurationFaite, type Brouillon } from "./brouillon";

const QUESTIONS: Record<Exclude<EtapeConfiguration, "pret">, { titre: string; aide: string }> = {
  intentions: { titre: "Qu'est-ce que tu veux faire sur Cultiso ?", aide: "Choisis tout ce qui te correspond. Tu pourras changer plus tard." },
  entreprise: { titre: "Comment s'appelle ton entreprise ?", aide: "Même petite ou sans papiers : donne-lui le nom que les gens connaissent." },
  boutique: { titre: "Comment s'appelle ta boutique ?", aide: "Tes produits et la livraison se règlent ensuite, dans la boutique." },
  projet: { titre: "Quel nom donnes-tu à ton projet ?", aide: "Le budget et la simulation se font ensuite, dans Projets." },
  filieres: { titre: "Qu'est-ce que tu produis, transformes ou vends ?", aide: "Touche chaque filière. Il en manque une ? Écris-la." },
  details: { titre: "Quelle taille, en ce moment ?", aide: "Une estimation suffit. Laisse vide si tu ne sais pas encore." },
  sites: { titre: "Où est-ce que ça se passe ?", aide: "Un champ, un bâtiment, un atelier, un étang. Un seul lieu suffit pour commencer." },
};
const ACTION = { entreprise: "Créer mon espace", boutique: "Créer ma boutique", projet: "Créer mon projet" } as const;

/** Les étapes à montrer : la taille n'est demandée que s'il y a une filière en cours. */
const etapesDe = (b: Brouillon) => planConfiguration(b.intentions).filter((e) => e !== "details" || b.filieres.some((f) => f.etat === "en_cours"));

function manque(etape: EtapeConfiguration, b: Brouillon): string | null {
  if (etape === "intentions") return b.intentions.length === 0 ? "Choisis au moins une réponse pour continuer." : null;
  if (etape === "entreprise" || etape === "boutique" || etape === "projet") return !b.nom.trim() ? "Écris un nom pour continuer." : !b.region.trim() ? "Choisis ta région pour continuer." : null;
  if (etape === "filieres") return b.filieres.length === 0 ? "Choisis au moins une filière pour continuer." : null;
  if (etape === "sites") return b.filieres.some((f) => f.etat === "en_cours") && !b.sites.some((s) => s.trim()) ? "Donne un nom à ton premier lieu." : null;
  return null;
}

/** La première rencontre avec Cultiso : une question par écran, avant tout accès à l'application. */
export function Configuration() {
  const router = useRouter();
  const [supabase] = useState(createClient);
  const ouvert = useRubriques();
  const [compte, setCompte] = useState<{ id: string; prenom: string } | null>(null);
  const [panne, setPanne] = useState(false);
  const [b, setB] = useState<Brouillon | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);
  const [phase, setPhase] = useState<"questions" | "creation" | "pret">("questions");
  const titre = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let parti = false;
    (async () => {
      const { data } = await supabase.auth.getSession();
      const u = data.session?.user;
      if (!u) return router.replace("/login?suite=%2Fconfiguration");
      try {
        const profil = await lireProfil(supabase, u.id);
        if (parti) return;
        if (profil?.configurationLe) {
          noterConfigurationFaite(u.id);
          return router.replace("/accueil");
        }
      } catch {
        if (!parti) setPanne(true);
        return;
      }
      const meta: unknown = u.user_metadata?.full_name ?? u.user_metadata?.name;
      setCompte({ id: u.id, prenom: typeof meta === "string" ? meta.trim().split(/\s+/)[0] ?? "" : "" });
      setB(lireBrouillon(u.id));
    })();
    return () => { parti = true; };
  }, [supabase, router]);

  const index = b?.index ?? 0;
  const premiere = useRef(true);
  useEffect(() => {
    if (!b) return;
    if (premiere.current) { premiere.current = false; return; }
    titre.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, phase]);

  if (!b || !compte) {
    return (
      <div className="cf cf-attente" role="status">
        <Logo variant="symbol" size="md" priority />
        {panne ? <><p>La connexion est trop faible pour ouvrir ton compte.</p><button type="button" className="cs-btn cs-btn-primary" onClick={() => window.location.reload()}>Réessayer</button></> : <p>On ouvre ton compte.</p>}
      </div>
    );
  }

  const etapes = etapesDe(b);
  const etape = etapes[Math.min(index, etapes.length - 2)] ?? "intentions";
  const contexte = contexteActiviteAConfigurer(b.intentions);
  const suite = suiteDesIntentions(b.intentions, ouvert);
  const derniere = index >= etapes.length - 2;
  const probleme = manque(etape, b);

  const poser = (n: Brouillon) => { setB(n); garderBrouillon(compte.id, n); };
  const changer = (c: Partial<Brouillon>) => { setErreur(null); poser({ ...b, ...c }); };

  async function creer(etat: Brouillon) {
    if (!compte) return;
    setPhase("creation");
    try {
      if (contexte) {
        const c: ConfigurationActivite = {
          intentionPrincipale: contexte === "entreprise" ? "I2" : contexte === "boutique" ? "I3" : "I5",
          nom: etat.nom, region: etat.region, ville: etat.ville, forme: contexte === "entreprise" ? etat.forme : undefined,
          filieres: contexte === "entreprise" ? etat.filieres : [], sites: contexte === "entreprise" ? etat.sites : [],
        };
        const [premier] = erreursConfigurationActivite(c);
        if (premier) throw new Error(premier);
        const { entrepriseId } = await configurerActivite(supabase, compte.id, etat.intentions, c, etat.id);
        if (entrepriseId) localStorage.setItem("cultiso_active_workspace_id", entrepriseId);
      } else {
        await enregistrerIntentions(supabase, compte.id, etat.intentions);
      }
      noterConfigurationFaite(compte.id);
      setPhase("pret");
    } catch (e) {
      console.error("Configuration non enregistrée :", e);
      setErreur("Ça n'a pas marché, sans doute à cause du réseau. Tes réponses sont gardées : réessaie.");
      setPhase("questions");
    }
  }

  function continuer(e: FormEvent) {
    e.preventDefault();
    if (!b) return;
    if (probleme) return setErreur(probleme);
    setErreur(null);
    if (derniere) return void creer(b);
    const suivante = etapes[index + 1];
    // Un premier lieu proposé, à garder ou à changer.
    const sites = suivante === "sites" && !b.sites.some((s) => s.trim()) ? [b.ville.trim() ? `Site de ${b.ville.trim()}` : b.nom.trim()] : b.sites;
    poser({ ...b, sites, index: index + 1 });
  }

  const part = phase === "pret" ? 1 : phase === "creation" ? 0.96 : etape === "intentions" ? 0.1 : (index + 1) / (Math.max(etapes.length - 1, 1) + 0.4);
  const question = etape === "pret" ? QUESTIONS.intentions : QUESTIONS[etape];

  return (
    <div className="cf">
      <header className="cf-haut">
        <span className="cf-logo-clair"><Logo variant="horizontal" size="sm" tone="on-light" priority /></span>
        <span className="cf-logo-nuit"><Logo variant="horizontal" size="sm" tone="on-dark" priority /></span>
        <button type="button" className="cf-lien" onClick={async () => { await supabase.auth.signOut(); router.replace("/login"); }}>Se déconnecter</button>
      </header>
      <div className="cf-barre" role="progressbar" aria-label="Avancement" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(part * 100)}><i style={{ transform: `scaleX(${part})` }} /></div>

      <div className="cf-corps">
        {phase === "questions" ? (
          <form className="cf-question" onSubmit={continuer} noValidate>
            <div className="cf-contenu" key={etape}>
              <h1 ref={titre} tabIndex={-1}>{question.titre}</h1>
              <p className="cf-aide">{question.aide}</p>
              {etape === "intentions" ? <EtapeIntentions b={b} changer={changer} /> : null}
              {etape === "entreprise" || etape === "boutique" || etape === "projet" ? <EtapeIdentite b={b} changer={changer} genre={etape} /> : null}
              {etape === "filieres" ? <EtapeFilieres b={b} changer={changer} /> : null}
              {etape === "details" ? <EtapeTailles b={b} changer={changer} /> : null}
              {etape === "sites" ? <EtapeSites b={b} changer={changer} /> : null}
            </div>
            <div className="cf-pied">
              <p role="alert">{erreur}</p>
              {index > 0 ? <button type="button" className="cs-btn cs-btn-outline" onClick={() => { setErreur(null); poser({ ...b, index: index - 1 }); }}>Retour</button> : null}
              <button type="submit" className={`cs-btn ${probleme ? "cs-btn-outline" : "cs-btn-primary"}`}>{derniere && contexte ? ACTION[contexte] : "Continuer"}<ArrowRightIcon size={18} aria-hidden="true" /></button>
            </div>
          </form>
        ) : (
          <div className="cf-question"><div className="cf-contenu cf-fin" key={phase} role="status">
            {phase === "creation" ? (
              <><h1 ref={titre} tabIndex={-1}>On prépare ton espace.</h1><p className="cf-aide">Garde cette page ouverte. Avec un petit réseau, cela peut prendre une minute.</p><span className="cf-tourne" aria-hidden="true" /></>
            ) : (
              <>
                <CheckCircleIcon className="cf-reussi" aria-hidden="true" />
                <h1 ref={titre} tabIndex={-1}>{compte.prenom ? `${compte.prenom}, ton` : "Ton"} espace est prêt.</h1>
                <ul>
                  {contexte ? <li><b>{b.nom.trim()}</b>{contexte === "projet" ? "ton projet, dans Projets" : contexte === "boutique" ? "ta boutique" : [b.ville.trim(), b.region.trim()].filter(Boolean).join(", ")}</li> : null}
                  {contexte === "entreprise" ? <li><b>{b.filieres.length} filière{b.filieres.length > 1 ? "s" : ""}</b>{b.filieres.map((f) => f.libelle).join(", ")}</li> : null}
                  {contexte === "entreprise" && b.sites.some((s) => s.trim()) ? <li><b>{b.sites.filter((s) => s.trim()).length} lieu{b.sites.filter((s) => s.trim()).length > 1 ? "x" : ""}</b>{b.sites.filter((s) => s.trim()).join(", ")}</li> : null}
                  {modulesPourIntentions(b.intentions).length > 0 ? <li><b>Pour toi</b>{modulesPourIntentions(b.intentions).map((m) => LIBELLE_MODULE[m]).join(", ")}</li> : null}
                </ul>
                <button type="button" className="cs-btn cs-btn-primary" onClick={() => router.push(lireQuestion() ? "/cultisia" : suite ? suite : contexte === "projet" ? "/projets" : contexte ? "/accueil" : "/moi")}>{lireQuestion() ? "Poser ma question à Cultisia" : "Entrer dans mon espace"}<ArrowRightIcon size={18} aria-hidden="true" /></button>
              </>
            )}
          </div></div>
        )}
        <Apercu b={b} prenom={compte.prenom} />
      </div>
    </div>
  );
}
