"use client";

import { useCallback, useEffect, useState } from "react";
import { Alerte, Bouton } from "@/components/ds/Composants";
import { createClient } from "@/lib/supabase/client";
import { Attente, TetePage, useAdmin } from "./CadreAdmin";
import { base, direErreur } from "./donnees";
import { Reserve } from "./Reserve";

interface Drapeau { cle: string; actif: boolean; note: string | null }
interface Parametre { cle: string; valeur: unknown; note: string | null }
const FONCTIONS: Record<string, { nom: string; aide: string }> = {
  "marche.prix": { nom: "Cours des prix", aide: "Les prix relevés dans les villes." },
  "marche.vendre": { nom: "Vendre", aide: "La vitrine qui montre le stock d'une exploitation." },
  "marche.acheter": { nom: "Acheter", aide: "Les offres de semences, d'engrais et d'aliment, et les devis." },
  "marche.annuaire": { nom: "Annuaire", aide: "Les professionnels à contacter." },
  "commerce.transactionnel": { nom: "Paiement et livraison", aide: "Gelé depuis le 7 décembre 2026. Ne l'ouvre pas sans nouvelle décision." },
};
const NOMBRES: Record<string, { nom: string; aide: string }> = {
  quota_projets_gratuits: { nom: "Simulations gratuites par compte", aide: "Au-delà, la base refuse d'en créer une autre." },
  alertes_max_par_jour: { nom: "Alertes par jour, au plus", aide: "Pour ne pas fatiguer les gens." },
  credit_question: { nom: "Crédits pour une question à Cultisia", aide: "Valeur de travail, pas encore définitive." },
  credit_analyse: { nom: "Crédits pour une analyse", aide: "Valeur de travail, pas encore définitive." },
  credit_photo: { nom: "Crédits pour lire une photo", aide: "Valeur de travail, pas encore définitive." },
};

export function Reglages() { return <Reserve><Fiche /></Reserve>; }
function Fiche() {
  const { annoncer, confirmer } = useAdmin();
  const [d, setD] = useState<Drapeau[] | null>(null);
  const [p, setP] = useState<Parametre[]>([]);
  const [erreur, setErreur] = useState("");
  const charger = useCallback(async () => {
    const socle = createClient().schema("socle");
    const [a, b] = await Promise.all([socle.from("drapeaux").select("cle,actif,note").order("cle"), socle.from("parametres").select("cle,valeur,note").order("cle")]);
    const e = a.error ?? b.error;
    if (e) return setErreur(direErreur(e));
    setErreur(""); setD(a.data); setP((b.data ?? []).filter((x) => typeof x.valeur === "number"));
  }, []);
  useEffect(() => { void Promise.resolve().then(charger); }, [charger]);

  async function basculer(x: Drapeau) {
    const nom = FONCTIONS[x.cle]?.nom ?? x.cle;
    if (!(await confirmer({ titre: `${x.actif ? "Fermer" : "Ouvrir"} « ${nom} » pour tout le monde ?`, texte: x.actif ? "La rubrique disparaît de l'application. Aucune donnée n'est effacée." : x.cle === "commerce.transactionnel" ? "Cette fonction est gelée par décision du 7 décembre 2026. L'ouvrir montre des écrans de paiement et de livraison qui ne sont pas prêts." : "Tous les utilisateurs verront cette rubrique. Vérifie qu'elle est prête.", bouton: x.actif ? "Fermer" : "Ouvrir", danger: x.actif || x.cle === "commerce.transactionnel" }))) return;
    const { error } = await base().rpc("admin_regler_drapeau", { p_cle: x.cle, p_actif: !x.actif });
    if (error) return annoncer(direErreur(error), "error");
    annoncer(`« ${nom} » est maintenant ${x.actif ? "fermé" : "ouvert"}.`); void charger();
  }
  async function regler(x: Parametre, valeur: number) {
    if (!Number.isInteger(valeur) || valeur < 0) return annoncer("Écris un nombre entier.", "error");
    const nom = NOMBRES[x.cle]?.nom ?? x.cle;
    if (valeur === x.valeur || !(await confirmer({ titre: `${nom} : passer de ${String(x.valeur)} à ${valeur} ?`, texte: "Le changement vaut tout de suite pour tous les comptes.", bouton: "Changer" }))) return;
    const { error } = await base().rpc("admin_regler_parametre", { p_cle: x.cle, p_valeur: valeur });
    if (error) return annoncer(direErreur(error), "error");
    annoncer("Réglage changé."); void charger();
  }
  if (erreur) return <Alerte variant="error" title="Les réglages ne s'affichent pas" action={<Bouton size="sm" variant="outline" onClick={charger}>Réessayer</Bouton>}>{erreur}</Alerte>;
  if (!d) return <Attente />;
  return (
    <>
      <TetePage titre="Fonctions et réglages" texte="Ce qui est ouvert au public et les limites de l'application. Chaque changement est inscrit au journal." />
      <section className="ad-bloc"><h2>Fonctions ouvertes</h2>
        <ul className="ad-lignes">{d.map((x) => { const f = FONCTIONS[x.cle]; return <li key={x.cle}><span id={`f-${x.cle}`}><b>{f?.nom ?? x.cle}</b><small>{f?.aide ?? x.note}</small></span><button type="button" role="switch" className="ad-inter" aria-checked={x.actif} aria-labelledby={`f-${x.cle}`} onClick={() => basculer(x)} /></li>; })}</ul>
      </section>
      <section className="ad-bloc"><h2>Limites</h2>
        <ul className="ad-lignes">{p.map((x) => { const n = NOMBRES[x.cle]; return (
          <li key={`${x.cle}-${String(x.valeur)}`}><span><b>{n?.nom ?? x.cle}</b><small>{n?.aide ?? x.note}</small></span>
            <form className="ad-rang ad-liste" onSubmit={(e) => { e.preventDefault(); void regler(x, Number(new FormData(e.currentTarget).get("n"))); }}><input name="n" type="number" min={0} max={100000} defaultValue={Number(x.valeur)} aria-label={n?.nom ?? x.cle} style={{ width: 110 }} /><Bouton size="sm" variant="outline" type="submit">Changer</Bouton></form></li>
        ); })}</ul>
      </section>
    </>
  );
}
