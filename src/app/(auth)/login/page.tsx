"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Form, Input, message } from "antd";
import { LockPasswordIcon, UserIcon } from "@solar-icons/react/linear";
import Logo from "@/components/ui/Logo";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const router = useRouter();
  const supabase = createClient();

  const onFinish = async (values: { email: string; password?: string }) => {
    setLoading(true);
    setErrorMsg("");

    if (resetMode) {
      const { error } = await supabase.auth.resetPasswordForEmail(values.email, {
        redirectTo: `${window.location.origin}/login`,
      });
      setLoading(false);
      if (error) {
        setErrorMsg(error.message);
      } else {
        setResetSent(true);
        message.success("Si un compte existe, un lien de réinitialisation a été envoyé.");
      }
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: values.email,
      password: values.password ?? "",
    });

    if (error) {
      setErrorMsg(error.message);
      setLoading(false);
    } else {
      message.success("Connexion réussie !");
      router.push("/accueil");
      router.refresh();
    }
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
        <h1 className="mt-6 text-center text-[28px] font-bold font-title text-foreground tracking-tight">
          {resetMode ? "Réinitialiser le mot de passe" : "Bon retour sur Cultiso"}
        </h1>
        <p className="mt-2 text-center text-[15px] text-muted font-sans">
          {resetMode
            ? "Saisissez votre adresse e-mail pour recevoir un lien de réinitialisation."
            : "Connectez-vous à votre espace bêta privée."}
        </p>
      </div>

      <div className="mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        <div className="bg-surface py-8 px-5 rounded-2xl sm:px-10 border border-border">
          {errorMsg && (
            <Alert
              title={errorMsg}
              type="error"
              showIcon
              className="mb-6 rounded-xl font-medium"
            />
          )}

          {resetSent && resetMode && (
            <Alert
              title="Lien envoyé si un compte est associé à cette adresse e-mail."
              type="success"
              showIcon
              className="mb-6 rounded-xl font-medium"
            />
          )}

          <Form
            name="login"
            layout="vertical"
            onFinish={onFinish}
            size="large"
            requiredMark={false}
          >
            <Form.Item
              label={<span className="text-foreground font-semibold text-sm">Adresse email</span>}
              name="email"
              rules={[
                { required: true, message: "Veuillez renseigner votre email" },
                { type: "email", message: "Email invalide" },
              ]}
            >
              <Input
                prefix={<UserIcon className="w-4 h-4 text-muted mr-1" />}
                placeholder="vous@exemple.com"
                className="rounded-lg transition-colors"
              />
            </Form.Item>

            {!resetMode && (
              <Form.Item
                className="[&_.ant-form-item-label>label]:w-full"
                label={
                  <div className="flex justify-between w-full items-center gap-4">
                    <span className="text-foreground font-semibold text-sm">Mot de passe</span>
                    <button
                      type="button"
                      onClick={() => {
                        setResetMode(true);
                        setErrorMsg("");
                        setResetSent(false);
                      }}
                      className="text-sm font-semibold text-t-brand hover:underline bg-transparent border-0 p-0 cursor-pointer"
                    >
                      Oublié ?
                    </button>
                  </div>
                }
                name="password"
                rules={[{ required: true, message: "Veuillez renseigner votre mot de passe" }]}
              >
                <Input.Password
                  prefix={<LockPasswordIcon className="w-4 h-4 text-muted mr-1" />}
                  placeholder="Votre mot de passe"
                  className="rounded-lg transition-colors"
                />
              </Form.Item>
            )}

            <Form.Item className="mt-6 mb-0">
              <button
                type="submit"
                disabled={loading}
                className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill w-full disabled:opacity-70 disabled:cursor-not-allowed cursor-pointer"
              >
                {loading
                  ? "Traitement..."
                  : resetMode
                    ? "Envoyer le lien"
                    : "Se connecter"}
              </button>
            </Form.Item>
          </Form>

          {resetMode && (
            <div className="mt-4 text-center">
              <button
                type="button"
                onClick={() => {
                  setResetMode(false);
                  setErrorMsg("");
                  setResetSent(false);
                }}
                className="text-sm font-semibold text-t-brand hover:underline bg-transparent border-0 p-0 cursor-pointer"
              >
                ← Revenir à la connexion
              </button>
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-border text-center text-sm text-muted font-medium space-y-2">
            <div>
              Vous n&apos;avez pas encore d&apos;accès ?{" "}
              <Link href="/register" className="font-semibold text-t-brand hover:underline">
                Rejoindre la bêta privée
              </Link>
            </div>
            <div>
              <Link href="/cultiplan" className="text-xs text-muted hover:text-foreground underline">
                Ou tester le simulateur Cultiplan sans compte
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
