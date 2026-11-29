"use client";

import Link from "next/link";
import { Button } from "antd";
import { Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { DEMO } from "@/lib/demo";

const TITRE_TEMPS: Record<string, { titre: string; question: string }> = {
  idee: { titre: "Ton idée", question: "Qu'est-ce que tu veux faire, ou développer ?" },
  existant: { titre: "Ce que tu as déjà", question: "Terre, eau, bâtiments, matériel : de quoi disposes-tu ?" },
  menage: { titre: "Ta famille", question: "Combien de personnes vivent de cette activité ?" },
  marche: { titre: "Tes clients", question: "À qui vends-tu, ou à qui veux-tu vendre ?" },
  contraintes: { titre: "Tes contraintes", question: "Qu'est-ce qui pourrait te bloquer : argent, temps, papiers ?" },
  retour: { titre: "Le point avec toi", question: "Cultisia te redit ce qui est solide et ce qui inquiète." },
};

const LIBELLE_OBJET: Record<string, string> = {
  entreprise: "ton entreprise",
  "profil.avancement": "où tu en es",
  "profil.finalites": "ce que tu cherches",
};

export default function PageCreation() {
  const etapes = DEMO.onboarding.etapes;
  return (
    <PageEspace>
      <EnTeteEcran
        titre="Créer mon entreprise"
        etat="Cultisia te pose six séries de questions, une à la fois. Tu peux t'arrêter et reprendre quand tu veux."
        action={{ libelle: "Commencer avec Cultisia", href: "/cultiplan" }}
      />
      <ol className="m-0 p-0 list-none space-y-3">
        {etapes.map((e, i) => {
          const t = TITRE_TEMPS[e.temps] ?? { titre: e.temps, question: "" };
          return (
            <Carte as="li" key={e.temps} className="flex gap-4">
              <span className="w-8 h-8 rounded-full bg-selected text-t-brand font-bold flex items-center justify-center shrink-0" aria-hidden="true">
                {i + 1}
              </span>
              <div className="min-w-0 space-y-1">
                <h2 className="m-0 text-[16px] leading-6 font-bold text-foreground">
                  <span className="sr-only">Étape {i + 1} : </span>
                  {t.titre}
                </h2>
                <p className="m-0 text-[16px] leading-6 text-foreground">{t.question}</p>
                <p className="m-0 text-[14px] leading-5 text-muted">
                  Ce qui se crée : {e.cree.map((c) => LIBELLE_OBJET[c] ?? c.replace(/[._]/g, " ")).join(", ")}.
                </p>
                <p className="m-0 text-[14px] leading-5 text-muted">Exemple dans la démo : {e.exemple_demo}</p>
              </div>
            </Carte>
          );
        })}
      </ol>
      <Carte className="space-y-3">
        <h2 className="m-0 text-[16px] leading-6 font-bold text-foreground">Ensuite</h2>
        <p className="m-0 text-[16px] leading-6 text-foreground">
          Cultisia te propose les activités à mettre en place. Chacune devient un projet chiffré. Quand tu le lances, Cultiso crée le calendrier, le budget de référence et ton tableau de bord.
        </p>
        <div className="flex flex-wrap gap-2">
          <Link href="/cultiplan" className="no-underline"><Button type="primary" size="large">Commencer avec Cultisia</Button></Link>
          <Link href="/accueil" className="no-underline"><Button size="large">Revoir la démo</Button></Link>
        </div>
      </Carte>
    </PageEspace>
  );
}
