"use client";

import React, { useCallback } from "react";
import { Bandeau } from "@/components/espaces/Structure";
import { LIBELLE_STATUT_COURSE, LIBELLE_VEHICULE, lienItineraire, monCode, suivre } from "@/domaines/livraison";
import { lireAdresseRetrait, type Commande } from "@/domaines/marche/commerce";
import { useLecture, type CompteMarche } from "./outils";

/** La course d'une commande, et le code que l'on donne au livreur. Relu toutes les 20 secondes pendant la livraison. */
export function SuiviCourse({ compte, commande, role }: { compte: CompteMarche; commande: Commande; role: "acheteur" | "vendeur" }) {
  const { client } = compte;
  const { donnees } = useLecture(
    useCallback(async () => {
      const suivi = await suivre(client, commande.id);
      return suivi ? { suivi, code: await monCode(client, suivi.course) } : null;
    }, [client, commande.id]),
    20000,
  );
  if (!donnees) return <p className="m-0 text-[14px] leading-5 text-muted">On cherche un livreur.</p>;
  const { suivi, code } = donnees;
  const position = suivi.position;
  return (
    <div className="grid gap-2">
      <p className="m-0 text-[14px] leading-5 text-foreground">
        {LIBELLE_STATUT_COURSE[suivi.statut]}
        {suivi.livreur ? ` · ${suivi.livreur}` : ""}
        {suivi.vehicule ? ` (${LIBELLE_VEHICULE[suivi.vehicule].toLowerCase()})` : ""}
      </p>
      {position && (
        <a href={`https://www.google.com/maps/search/?api=1&query=${position.lat},${position.lng}`} target="_blank" rel="noopener noreferrer" className="text-[14px] font-semibold text-t-brand">
          Voir où est le livreur
        </a>
      )}
      {code && (
        <p className="m-0 text-[14px] leading-5 text-foreground">
          {role === "vendeur" ? "Code à donner au livreur quand il prend le produit : " : "Code à donner au livreur quand tu as tout reçu : "}
          <strong className="font-mono-numbers text-[18px] tracking-[0.2em]">{code}</strong>
        </p>
      )}
    </div>
  );
}

export function AdresseRetrait({ compte, commandeId }: { compte: CompteMarche; commandeId: string }) {
  const { client } = compte;
  const { donnees: a, erreur } = useLecture(useCallback(() => lireAdresseRetrait(client, commandeId), [client, commandeId]));
  if (erreur) return <Bandeau ton="orange">{erreur}</Bandeau>;
  if (!a) return <p className="m-0 text-[14px] leading-5 text-muted">Le vendeur n&apos;a pas encore indiqué où retirer.</p>;
  const lien = lienItineraire(a);
  return (
    <p className="m-0 text-[14px] leading-5 text-foreground">
      À retirer : {[a.nom, a.repere, a.quartier, a.ville, a.horaires].filter(Boolean).join(", ")}
      {a.code_court ? ` · ${a.code_court}` : ""}
      {lien && (
        <>
          {" "}
          <a href={lien} target="_blank" rel="noopener noreferrer" className="font-semibold text-t-brand">
            Itinéraire
          </a>
        </>
      )}
    </p>
  );
}
