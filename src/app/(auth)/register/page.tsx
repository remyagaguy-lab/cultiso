"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Alert, Button, Card, Form, Input, Result, Typography } from "antd";
import { LetterIcon, UserIcon } from "@solar-icons/react/linear";
import { createClient } from "@/lib/supabase/client";

const { Title, Text } = Typography;
const { TextArea } = Input;

export default function RegisterPage() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [isSubmitted, setIsSubmitted] = useState(false);
  const supabase = createClient();
  const [form] = Form.useForm();

  const onFinish = async (values: { email: string; nom: string; projet?: string }) => {
    setLoading(true);
    setErrorMsg("");

    const { error } = await (supabase as unknown as {
      from: (table: string) => {
        insert: (rows: Record<string, unknown>[]) => Promise<{ error: { code?: string } | null }>;
      };
    })
      .from("waitlist")
      .insert([
        {
          email: values.email,
          full_name: values.nom,
          project_description: values.projet ?? "",
        },
      ]);

    if (error) {
      if (error.code === "23505") {
        setErrorMsg("Cette adresse email est déjà sur la liste d'attente.");
      } else {
        setErrorMsg("Une erreur est survenue lors de l'envoi. Réessayez plus tard.");
      }
      setLoading(false);
    } else {
      setIsSubmitted(true);
      setLoading(false);
    }
  };

  return (
    <div className="flex-grow flex items-center justify-center bg-background py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-6">
        <Card
          className="rounded-2xl border border-border overflow-hidden !shadow-none"
          styles={{ body: { padding: "36px 28px" } }}
        >
          {isSubmitted ? (
            <Result
              status="success"
              title={<span className="font-title text-foreground">Demande enregistrée !</span>}
              subTitle={
                <span className="font-sans text-muted">
                  Merci pour votre inscription à la bêta privée Cultiso. Notre équipe examinera votre profil et vous enverra une invitation prochainement. En attendant, vous pouvez explorer librement le simulateur, les cours des prix et la Place du Marché.
                </span>
              }
              extra={[
                <div key="actions" className="flex flex-col gap-2.5">
                  <Link href="/cultiplan" className="cul-focus cul-btn-primary cul-btn-lg cul-btn-pill no-underline">
                    Tester le simulateur Cultiplan
                  </Link>
                  <Link href="/place-du-marche" className="cul-focus cul-btn-secondary cul-btn-lg cul-btn-pill no-underline">
                    Explorer la Place du Marché
                  </Link>
                </div>,
              ]}
            />
          ) : (
            <>
              <div className="text-center mb-7">
                <span className="inline-flex items-center px-3 py-1 rounded-full bg-[var(--cul-pill-active-bg)] text-t-brand text-[11.5px] font-semibold mb-3">
                  Programme Bêta Privée
                </span>
                <Title level={2} className="!mb-2 !text-foreground !font-title">
                  Rejoindre Cultiso
                </Title>
                <Text className="text-muted text-[14.5px]">
                  Cultiso est en bêta privée. Demandez un accès complet à votre espace entreprise ou utilisez directement nos outils en accès libre.
                </Text>
              </div>

              {errorMsg && (
                <Alert title={errorMsg} type="error" showIcon className="mb-6 rounded-lg" />
              )}

              <Form
                form={form}
                name="waitlist"
                layout="vertical"
                onFinish={onFinish}
                size="large"
                requiredMark={false}
              >
                <Form.Item
                  label={<span className="font-semibold text-foreground">Nom complet</span>}
                  name="nom"
                  rules={[{ required: true, message: "Veuillez renseigner votre nom" }]}
                >
                  <Input
                    prefix={<UserIcon className="w-4 h-4 text-muted" />}
                    placeholder="Ex: Akouvi Mensah"
                    className="rounded-lg"
                  />
                </Form.Item>

                <Form.Item
                  label={<span className="font-semibold text-foreground">Adresse e-mail</span>}
                  name="email"
                  rules={[
                    { required: true, message: "Veuillez renseigner votre email" },
                    { type: "email", message: "Email invalide" },
                  ]}
                >
                  <Input
                    prefix={<LetterIcon className="w-4 h-4 text-muted" />}
                    placeholder="vous@agrobusiness.com"
                    className="rounded-lg"
                  />
                </Form.Item>

                <Form.Item
                  label={
                    <span className="font-semibold text-foreground">
                      Votre activité ou projet (Optionnel)
                    </span>
                  }
                  name="projet"
                >
                  <TextArea
                    placeholder="Ex: Maraîchage 2 ha, aviculture 500 sujets, transformation de manioc..."
                    autoSize={{ minRows: 3, maxRows: 5 }}
                    className="rounded-lg"
                  />
                </Form.Item>

                <Form.Item className="mb-0 mt-6">
                  <Button
                    type="primary"
                    htmlType="submit"
                    className="w-full !h-[44px] text-[14.5px] font-semibold !rounded-full !shadow-none"
                    loading={loading}
                  >
                    Demander mon accès bêta
                  </Button>
                </Form.Item>
              </Form>

              <div className="mt-6 pt-5 border-t border-border text-center text-muted text-sm space-y-2">
                <div>
                  Déjà invité ?{" "}
                  <Link href="/login" className="text-t-brand hover:underline font-semibold">
                    Se connecter
                  </Link>
                </div>
                <div className="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs">
                  <Link href="/cultiplan" className="text-muted hover:text-foreground underline">
                    Simulateur libre
                  </Link>
                  <Link href="/cours-des-prix" className="text-muted hover:text-foreground underline">
                    Cours des prix
                  </Link>
                  <Link href="/place-du-marche" className="text-muted hover:text-foreground underline">
                    Place du Marché
                  </Link>
                </div>
              </div>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
