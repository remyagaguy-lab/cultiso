"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { Button, Drawer, Input } from "antd";
import {
  ArrowRightIcon,
  CopyIcon,
  DangerTriangleIcon,
  MapPointIcon,
  ShieldWarningIcon,
} from "@solar-icons/react/linear";
import { activitesActuelles, formatNombre, type Stock } from "@/lib/demo";
import type { ContactAnnuaireEnrichi } from "@/lib/demo/marche";

interface PartenaireDrawerProps {
  partenaire: ContactAnnuaireEnrichi | null;
  stocksBas: readonly Stock[];
  onFermer: () => void;
}

function PartenaireDrawerContenu({
  partenaire,
  stocksBas,
}: {
  partenaire: ContactAnnuaireEnrichi;
  stocksBas: readonly Stock[];
}) {
  const activites = activitesActuelles();
  const texteParDefaut = useMemo(() => {
    if (partenaire.pertinenceStockBas && stocksBas.length > 0) {
      const lignesStocks = stocksBas
        .map(
          (s) =>
            `- ${s.libelle} (stock actuel : ${formatNombre(s.quantite)} ${s.unite}${s.a_commander ? `, à commander : ${formatNombre(s.a_commander)} ${s.unite}` : ""})`,
        )
        .join("\n");
      return `Bonjour ${partenaire.nomAffiche},\nNous souhaitons un devis pour le réapprovisionnement suivant :\n${lignesStocks}\nMerci de nous indiquer vos disponibilités et tarifs pour livraison vers notre site.`;
    }
    return `Bonjour ${partenaire.nomAffiche},\nNous souhaitons échanger au sujet de nos activités (${activites.map((a) => a.nom).join(", ")}) dans la zone de ${partenaire.contact.ville}.`;
  }, [partenaire, stocksBas, activites]);

  const [besoin, setBesoin] = useState(texteParDefaut);
  const [copie, setCopie] = useState<string | null>(null);

  const copierMessage = async () => {
    try {
      await navigator.clipboard.writeText(besoin);
      setCopie("Message de demande copié dans le presse-papiers.");
    } catch {
      setCopie("Copie impossible sur ce navigateur ; sélectionne le texte manuellement.");
    }
  };

  return (
    <div className="flex flex-col gap-5 pb-4">
      {/* En-tête partenaire */}
      <div className="rounded-[var(--ork-use-radius-card)] border border-border bg-sunken/50 p-4 flex flex-col gap-3">
        <div className="flex items-start gap-3">
          <span className="dash-avatar dash-av-1 w-11 h-11 text-[14px]" aria-hidden="true">
            {partenaire.initiales}
          </span>
          <div className="min-w-0 flex-1">
            <span className="cul-pastille cul-teinte-reference">{partenaire.libelleType}</span>
            <h3 className="m-0 mt-1.5 font-title text-[18px] leading-6 font-bold text-foreground">
              {partenaire.nomAffiche}
            </h3>
            <p className="m-0 mt-0.5 text-[13px] text-muted inline-flex items-center gap-1">
              <MapPointIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{partenaire.contact.ville}</span>
            </p>
          </div>
        </div>

        {partenaire.pertinenceStockBas && partenaire.motifPertinence && (
          <div className="rounded-[var(--ork-use-radius-control)] border border-border bg-surface px-3 py-2 flex items-center gap-2 text-[12.5px] text-[var(--cul-feu-orange-fg)] font-medium">
            <DangerTriangleIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{partenaire.motifPertinence}</span>
          </div>
        )}

        <div className="flex flex-wrap gap-1.5">
          {partenaire.specialites.map((sp) => (
            <span
              key={sp}
              className="text-[12px] font-medium px-2.5 py-1 rounded-full bg-surface border border-border text-foreground"
            >
              {sp}
            </span>
          ))}
        </div>
      </div>

      {/* Note de confidentialité et démo */}
      <div className="rounded-[var(--ork-use-radius-control)] border border-border bg-surface p-3.5 flex items-start gap-2.5 text-[13px] text-muted">
        <ShieldWarningIcon className="w-4 h-4 text-t-brand shrink-0 mt-0.5" aria-hidden="true" />
        <p className="m-0 leading-5">
          Fiche exemple de la démonstration. Conformément aux règles de Cultiso, aucun numéro de téléphone personnel n&apos;est affiché et l&apos;annuaire ne propose ni forum ni messagerie publique.
        </p>
      </div>

      {/* Activités compatibles */}
      <section aria-labelledby="titre-act-partenaire" className="flex flex-col gap-2">
        <h4 id="titre-act-partenaire" className="m-0 font-title text-[14px] font-bold text-foreground">
          Liens avec ton exploitation
        </h4>
        <div className="flex flex-wrap gap-2">
          {partenaire.contact.type === "veterinaire" && (
            <Link href="/cultisia/experts/nouvelle" className="no-underline">
              <Button type="primary" size="large">
                Ouvrir une demande d&apos;expert
              </Button>
            </Link>
          )}
          {partenaire.pertinenceStockBas && (
            <Link href="/gestion/ressources" className="no-underline">
              <Button size="large">
                Voir les stocks sous seuil <ArrowRightIcon className="w-3.5 h-3.5 ml-1 inline" aria-hidden="true" />
              </Button>
            </Link>
          )}
          {partenaire.contact.type === "operateur_drone" && (
            <Link href="/gestion/terrain" className="no-underline">
              <Button size="large">
                Voir l&apos;onglet Terrain <ArrowRightIcon className="w-3.5 h-3.5 ml-1 inline" aria-hidden="true" />
              </Button>
            </Link>
          )}
        </div>
      </section>

      {/* Préparateur de demande de devis / contact structuré */}
      <section aria-labelledby="titre-prep-devis" className="rounded-[var(--ork-use-radius-card)] border border-border bg-surface p-4 flex flex-col gap-3">
        <h4 id="titre-prep-devis" className="m-0 font-title text-[15px] font-bold text-foreground">
          Préparer une demande structurée
        </h4>
        <p className="m-0 text-[12.5px] text-muted">
          Texte pré-rempli avec les données réelles de ton entreprise, prêt à copier pour ton appel ou message professionnel.
        </p>
        <Input.TextArea
          rows={5}
          value={besoin}
          onChange={(e) => setBesoin(e.target.value)}
          aria-label="Message de demande de devis ou de contact"
        />
        <Button size="large" icon={<CopyIcon className="w-4 h-4" />} onClick={copierMessage}>
          Copier la demande
        </Button>
        {copie && (
          <p className="m-0 text-[13px] font-medium text-t-brand" role="status">
            {copie}
          </p>
        )}
      </section>
    </div>
  );
}

export function PartenaireDrawer({ partenaire, stocksBas, onFermer }: PartenaireDrawerProps) {
  return (
    <Drawer
      open={Boolean(partenaire)}
      onClose={onFermer}
      title={partenaire ? partenaire.nomAffiche : "Fiche partenaire"}
      size="default"
      styles={{ wrapper: { maxWidth: "100vw", width: 460 } }}
    >
      {partenaire && (
        <PartenaireDrawerContenu
          key={partenaire.contact.id}
          partenaire={partenaire}
          stocksBas={stocksBas}
        />
      )}
    </Drawer>
  );
}
