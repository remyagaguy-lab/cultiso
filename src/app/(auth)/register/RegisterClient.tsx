"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Alert, Button, Card, Form, Input, Result, Typography } from "antd";
import { LetterIcon, LockPasswordIcon, UserIcon } from "@solar-icons/react/linear";
import { AntiRobot, antiRobotActif } from "@/components/auth/AntiRobot";
import { BoutonGoogle } from "@/components/auth/BoutonGoogle";
import { messageAuth } from "@/lib/auth/messages";
import { avecSuite, useSuite } from "@/lib/auth/suite";
import { createClient } from "@/lib/supabase/client";

const { Title, Text } = Typography;

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [aConfirmer, setAConfirmer] = useState<string | null>(null);
  const [jeton, setJeton] = useState<string | null>(null);
  const [essai, setEssai] = useState(0);
  const router = useRouter();
  const suite = useSuite();

  const onFinish = async (values: { email: string; nom: string; password: string }) => {
    if (antiRobotActif && !jeton) return setErrorMsg("Attendez la fin de la vérification anti-robot, puis réessayez.");
    setLoading(true);
    setErrorMsg("");

    const { data, error } = await createClient().auth.signUp({
      email: values.email,
      password: values.password,
      options: {
        data: { full_name: values.nom.trim() },
        emailRedirectTo: `${window.location.origin}/login?confirme=1&suite=${encodeURIComponent(suite)}`,
        captchaToken: jeton ?? undefined,
      },
    });
    setJeton(null);
    setEssai((n) => n + 1);

    if (error) {
      setErrorMsg(messageAuth(error));
    } else if (data.session) {
      router.push(suite);
      router.refresh();
      return;
    } else {
      // Confirmation par e-mail activée : même message que l'adresse soit nouvelle ou déjà prise.
      setAConfirmer(values.email);
    }
    setLoading(false);
  };

  return (
    <div className="flex-grow flex items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6">
        <Card className="rounded-2xl border border-border overflow-hidden !shadow-none" styles={{ body: { padding: "36px 28px" } }}>
          {aConfirmer ? (
            <Result
              status="success"
              title={<span className="font-title text-foreground">Vérifiez votre boîte e-mail</span>}
              subTitle={
                <span className="font-sans text-muted">
                  Ouvrez le lien envoyé à {aConfirmer} pour activer votre compte. Si vous aviez déjà un compte avec cette adresse, connectez-vous.
                </span>
              }
              extra={[
                <Link key="connexion" href={avecSuite("/login", suite)} className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill no-underline">
                  Se connecter
                </Link>,
              ]}
            />
          ) : (
            <>
              <div className="text-center mb-7">
                <Title level={2} className="!mb-2 !text-foreground !font-title">
                  Créer un compte
                </Title>
                <Text className="text-muted text-[14.5px]">Votre espace démarre vide : rien n&apos;y est inventé.</Text>
              </div>

              {errorMsg && <Alert title={errorMsg} type="error" showIcon className="mb-6 rounded-lg" />}

              <BoutonGoogle suite={suite} disabled={loading} onErreur={setErrorMsg} />

              <Form name="inscription" layout="vertical" onFinish={onFinish} size="large" requiredMark={false}>
                <Form.Item
                  label={<span className="font-semibold text-foreground">Nom complet</span>}
                  name="nom"
                  rules={[{ required: true, whitespace: true, message: "Veuillez renseigner votre nom" }]}
                >
                  <Input prefix={<UserIcon className="w-4 h-4 text-muted" />} placeholder="Ex: Akouvi Mensah" autoComplete="name" maxLength={120} className="rounded-lg" />
                </Form.Item>

                <Form.Item
                  label={<span className="font-semibold text-foreground">Adresse e-mail</span>}
                  name="email"
                  rules={[
                    { required: true, message: "Veuillez renseigner votre email" },
                    { type: "email", message: "Email invalide" },
                  ]}
                >
                  <Input prefix={<LetterIcon className="w-4 h-4 text-muted" />} placeholder="vous@exemple.com" autoComplete="email" className="rounded-lg" />
                </Form.Item>

                <Form.Item
                  label={<span className="font-semibold text-foreground">Mot de passe</span>}
                  name="password"
                  rules={[
                    { required: true, message: "Veuillez choisir un mot de passe" },
                    { min: 8, message: "8 caractères au moins" },
                  ]}
                >
                  <Input.Password prefix={<LockPasswordIcon className="w-4 h-4 text-muted" />} placeholder="8 caractères au moins" autoComplete="new-password" className="rounded-lg" />
                </Form.Item>

                <AntiRobot key={essai} action="signup" onJeton={setJeton} />

                <Form.Item className="mb-0 mt-6">
                  <Button type="primary" htmlType="submit" className="w-full !h-[44px] text-[14.5px] font-semibold !rounded-full !shadow-none" loading={loading}>
                    Créer mon compte
                  </Button>
                </Form.Item>
              </Form>

              <p className="mt-3 mb-0 text-center text-xs text-muted">
                En créant un compte, vous acceptez les{" "}
                <Link href="/cgv" className="text-muted underline">
                  conditions d&apos;utilisation
                </Link>{" "}
                et la{" "}
                <Link href="/confidentialite" className="text-muted underline">
                  politique de confidentialité
                </Link>
                .
              </p>

              <div className="mt-6 pt-5 border-t border-border text-center text-muted text-sm">
                Déjà un compte ?{" "}
                <Link href={avecSuite("/login", suite)} className="text-t-brand hover:underline font-semibold">
                  Se connecter
                </Link>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
