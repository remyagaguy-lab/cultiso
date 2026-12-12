"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Alert, Button, Card, Skeleton } from "antd";
import { LIBELLE_POSTE } from "@/lib/demo/equipe";
import { avecSuite } from "@/lib/auth/suite";
import { createClient } from "@/lib/supabase/client";
import { POSTE_ECRAN, accepterInvitation, refuserInvitation, voirInvitation, type InvitationVue } from "@/modules/org/equipe";

type Etat = { etape: "lecture" } | { etape: "connexion" } | { etape: "vue"; vue: InvitationVue } | { etape: "refusee" } | { etape: "erreur"; message: string };

/** Ce que voit la personne invitée : l'entreprise, le poste, les activités. Elle accepte ou refuse, connectée à son compte. */
export default function PageInvitation() {
  const { jeton } = useParams<{ jeton: string }>();
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);
  const [etat, setEtat] = useState<Etat>({ etape: "lecture" });
  const [enCours, setEnCours] = useState(false);

  useEffect(() => {
    let annule = false;
    supabase.auth
      .getUser()
      .then(async ({ data }): Promise<Etat> => (data.user ? { etape: "vue", vue: await voirInvitation(supabase, jeton) } : { etape: "connexion" }))
      .catch((e: unknown): Etat => ({ etape: "erreur", message: e instanceof Error ? e.message : "Invitation illisible." }))
      .then((suivant) => !annule && setEtat(suivant));
    return () => {
      annule = true;
    };
  }, [supabase, jeton]);

  const repondre = async (accepte: boolean) => {
    setEnCours(true);
    try {
      if (accepte) {
        await accepterInvitation(supabase, jeton);
        router.push("/accueil");
        router.refresh();
      } else {
        await refuserInvitation(supabase, jeton);
        setEtat({ etape: "refusee" });
      }
    } catch (e) {
      setEtat({ etape: "erreur", message: e instanceof Error ? e.message : "La réponse n'a pas pu être enregistrée." });
    } finally {
      setEnCours(false);
    }
  };

  return (
    <div className="flex-grow flex items-center justify-center bg-background py-12 px-4">
      <Card className="max-w-md w-full rounded-2xl border border-border !shadow-none" styles={{ body: { padding: "32px 24px" } }}>
        <h1 className="m-0 mb-4 text-[24px] font-bold font-title text-foreground">Invitation</h1>
        {etat.etape === "lecture" && <Skeleton active paragraph={{ rows: 3 }} aria-label="Lecture de l'invitation" />}
        {etat.etape === "connexion" && (
          <>
            <p className="text-[15px] text-foreground">Connecte-toi, ou crée ton compte, avec l&apos;adresse e-mail qui a reçu ce lien.</p>
            <div className="flex flex-wrap gap-2">
              <Link href={avecSuite("/login", `/invitation/${jeton}`)} className="cul-focus cul-btn-primary cul-btn-pill no-underline">
                Se connecter
              </Link>
              <Link href={avecSuite("/register", `/invitation/${jeton}`)} className="cul-focus cul-btn-secondary cul-btn-pill no-underline">
                Créer un compte
              </Link>
            </div>
          </>
        )}
        {etat.etape === "erreur" && <Alert type="error" showIcon title={etat.message} />}
        {etat.etape === "refusee" && <p className="m-0 text-[15px] text-foreground">Invitation refusée. Rien n&apos;a changé dans ton compte.</p>}
        {etat.etape === "vue" && (
          <>
            <p className="text-[15px] leading-6 text-foreground">
              <strong>{etat.vue.entreprise}</strong> te propose le poste « {LIBELLE_POSTE[POSTE_ECRAN[etat.vue.poste]]} »
              {etat.vue.activites.length > 0 ? ` sur : ${etat.vue.activites.join(", ")}` : ""}.
            </p>
            {!etat.vue.lienValide && <Alert type="warning" showIcon title="Ce lien a expiré : demande un nouveau lien." className="mb-4" />}
            <div className="flex flex-wrap gap-2">
              <Button type="primary" size="large" loading={enCours} disabled={!etat.vue.lienValide} onClick={() => repondre(true)}>
                Accepter
              </Button>
              <Button size="large" disabled={enCours} onClick={() => repondre(false)}>
                Refuser
              </Button>
            </div>
          </>
        )}
      </Card>
    </div>
  );
}
