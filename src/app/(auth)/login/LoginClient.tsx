"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Form, Input, message } from "antd";
import { LockPasswordIcon, UserIcon } from "@solar-icons/react/linear";
import { AntiRobot, antiRobotActif } from "@/components/auth/AntiRobot";
import { BoutonGoogle } from "@/components/auth/BoutonGoogle";
import Logo from "@/components/ui/Logo";
import { messageAuth } from "@/lib/auth/messages";
import { avecSuite, lireSuite, useSuite } from "@/lib/auth/suite";
import { createClient } from "@/lib/supabase/client";

/** « oubli » : demander le lien. « nouveau » : arrivé par ce lien, choisir un mot de passe. */
type Mode = "connexion" | "oubli" | "nouveau";

const TITRES: Record<Mode, [string, string]> = {
  connexion: ["Bon retour sur Cultiso", "Connectez-vous à votre espace."],
  oubli: ["Réinitialiser le mot de passe", "Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation."],
  nouveau: ["Nouveau mot de passe", "Choisissez le mot de passe de votre compte."],
};

const lien = "text-sm font-semibold text-t-brand hover:underline bg-transparent border-0 p-0 cursor-pointer";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [info, setInfo] = useState("");
  const [mode, setMode] = useState<Mode>("connexion");
  const [jeton, setJeton] = useState<string | null>(null);
  const [essai, setEssai] = useState(0);
  const router = useRouter();
  const suite = useSuite();

  // Retour d'un lien reçu par e-mail ou retour OAuth Google : la session est détectée par le client Supabase.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const hashParams = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const erreurOAuth = params.get("error_description") ?? params.get("error") ?? hashParams.get("error_description") ?? hashParams.get("error");

    const nouveau = params.has("nouveau");
    const oauth = Boolean(erreurOAuth) || params.has("oauth") || params.has("code") || hashParams.has("access_token");
    if (!nouveau && !params.has("confirme") && !oauth) return;
    const supabase = createClient();
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session && !nouveau) {
        router.replace(lireSuite());
      }
    });
    supabase.auth.getSession().then(({ data }) => {
      if (erreurOAuth) {
        setErrorMsg("La connexion avec Google n'a pas abouti. Réessayez ou utilisez votre e-mail.");
      } else if (nouveau) {
        setMode(data.session ? "nouveau" : "oubli");
        if (!data.session) setErrorMsg("Ce lien n'est plus valable : demandez-en un nouveau.");
      } else if (data.session) {
        router.replace(lireSuite());
      } else if (oauth) {
        setErrorMsg("La session Google n'a pas pu être ouverte. Vérifiez l'adresse autorisée dans Supabase Auth.");
      } else {
        setInfo("Si votre adresse est confirmée, connectez-vous ci-dessous. Sinon le lien a expiré : recréez le compte avec la même adresse.");
      }
    });
    return () => subscription.unsubscribe();
  }, [router]);

  const changerMode = (suivant: Mode) => {
    setMode(suivant);
    setErrorMsg("");
    setInfo("");
  };

  const entrer = () => {
    message.success("Connexion réussie !");
    router.push(suite);
    router.refresh();
  };

  const onFinish = async (values: { email?: string; password?: string }) => {
    if (mode !== "nouveau" && antiRobotActif && !jeton) return setErrorMsg("Attendez la fin de la vérification anti-robot, puis réessayez.");
    setLoading(true);
    setErrorMsg("");
    setInfo("");
    const auth = createClient().auth;
    const captchaToken = jeton ?? undefined;

    const { error } =
      mode === "nouveau"
        ? await auth.updateUser({ password: values.password ?? "" })
        : mode === "oubli"
          ? await auth.resetPasswordForEmail(values.email ?? "", { redirectTo: `${window.location.origin}/login?nouveau=1`, captchaToken })
          : await auth.signInWithPassword({ email: values.email ?? "", password: values.password ?? "", options: { captchaToken } });
    setJeton(null);
    setEssai((n) => n + 1);

    if (error) {
      setErrorMsg(messageAuth(error));
    } else if (mode === "oubli") {
      setInfo("Lien envoyé si un compte est associé à cette adresse e-mail.");
    } else {
      return entrer();
    }
    setLoading(false);
  };

  return (
    <div className="flex-grow flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 bg-background">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="flex justify-center">
          <div className="w-12 h-12 bg-surface rounded-2xl flex items-center justify-center border border-border">
            <span className="inline-flex [[data-theme=dark]_&]:hidden">
              <Logo variant="symbol" size="sm" tone="on-light" className="w-[32px]" />
            </span>
            <span className="hidden [[data-theme=dark]_&]:inline-flex">
              <Logo variant="symbol" size="sm" tone="on-dark" className="w-[32px]" />
            </span>
          </div>
        </div>
        <h1 className="mt-6 text-center text-[28px] font-bold font-title text-foreground tracking-tight">{TITRES[mode][0]}</h1>
        <p className="mt-2 text-center text-[15px] text-muted font-sans">{TITRES[mode][1]}</p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-surface py-8 px-5 rounded-2xl sm:px-10 border border-border">
          {errorMsg && <Alert title={errorMsg} type="error" showIcon className="mb-6 rounded-xl font-medium" />}
          {info && <Alert title={info} type="info" showIcon className="mb-6 rounded-xl font-medium" />}

          {mode === "connexion" && <BoutonGoogle suite={suite} disabled={loading} onErreur={setErrorMsg} />}

          <Form name="login" layout="vertical" onFinish={onFinish} size="large" requiredMark={false}>
            {mode !== "nouveau" && (
              <Form.Item
                label={<span className="text-foreground font-semibold text-sm">Adresse email</span>}
                name="email"
                rules={[
                  { required: true, message: "Veuillez renseigner votre email" },
                  { type: "email", message: "Email invalide" },
                ]}
              >
                <Input prefix={<UserIcon className="w-4 h-4 text-muted mr-1" />} placeholder="vous@exemple.com" autoComplete="email" className="rounded-lg transition-colors" />
              </Form.Item>
            )}

            {mode !== "oubli" && (
              <Form.Item
                className="[&_.ant-form-item-label>label]:w-full"
                label={
                  <div className="flex justify-between w-full items-center gap-4">
                    <span className="text-foreground font-semibold text-sm">Mot de passe</span>
                    {mode === "connexion" && (
                      <button type="button" onClick={() => changerMode("oubli")} className={lien}>
                        Oublié ?
                      </button>
                    )}
                  </div>
                }
                name="password"
                rules={[
                  { required: true, message: "Veuillez renseigner votre mot de passe" },
                  ...(mode === "nouveau" ? [{ min: 8, message: "8 caractères au moins" }] : []),
                ]}
              >
                <Input.Password
                  prefix={<LockPasswordIcon className="w-4 h-4 text-muted mr-1" />}
                  placeholder={mode === "nouveau" ? "8 caractères au moins" : "Votre mot de passe"}
                  autoComplete={mode === "nouveau" ? "new-password" : "current-password"}
                  className="rounded-lg transition-colors"
                />
              </Form.Item>
            )}

            {mode !== "nouveau" && <AntiRobot key={`${mode}-${essai}`} action="login" onJeton={setJeton} />}

            <Form.Item className="mt-6 mb-0">
              <button type="submit" disabled={loading} className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill w-full disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer">
                {loading ? "Traitement..." : mode === "oubli" ? "Envoyer le lien" : mode === "nouveau" ? "Enregistrer" : "Se connecter"}
              </button>
            </Form.Item>
          </Form>

          {mode === "oubli" && (
            <div className="mt-4 text-center">
              <button type="button" onClick={() => changerMode("connexion")} className={lien}>
                ← Revenir à la connexion
              </button>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-border text-center text-sm text-muted font-medium">
            Vous n&apos;avez pas encore de compte ?{" "}
            <Link href={avecSuite("/register", suite)} className="font-semibold text-t-brand hover:underline">
              Créer un compte
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
