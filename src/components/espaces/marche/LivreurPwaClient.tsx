"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Input, InputNumber, Select, Switch } from "antd";
import {
  ArrowRightIcon,
  CheckCircleIcon,
  DangerTriangleIcon,
  MapPointIcon,
  PhoneCallingIcon,
  WalletMoneyIcon,
  WheelIcon,
} from "@solar-icons/react/linear";
import { useDemo } from "@/components/app/DemoContext";
import { SiDemo } from "@/components/espaces/SiDemo";
import { Carte, EnTeteEcran, PageEspace } from "@/components/espaces/Structure";
import { formatFcfa, type Membre } from "@/lib/demo";
import {
  majCourseLivreurLocal,
  majProfilLivreurLocal,
  marketplaceEffective,
  type LivreurProfilLocal,
} from "@/lib/local/etat";
import { useModifierEtat } from "@/lib/local/hooks";
import { appelApiMarche } from "@/lib/marche/client-api";

interface CourseLivreur {
  id: string;
  reference: string;
  modeTournee: "direct" | "cluster_multi_arrets";
  collecte: string;
  livraison: string;
  distanceKm: number;
  poidsKg: number;
  chaineFroid: boolean;
  animauxVifs: boolean;
  gainNetFcfa: number;
  cashCodFcfa: number;
  statut: "disponible" | "acceptee" | "enlevement_confirme" | "en_transit" | "livree" | "incident";
  otpAttendu: string;
}

const COURSES_INITIALES: readonly CourseLivreur[] = [
  {
    id: "crs-1",
    reference: "#CLT-2026-084",
    modeTournee: "cluster_multi_arrets",
    collecte: "Entrepôt Atakpamé → Relais Tsévié",
    livraison: "Domaine de Kloto · Kpalimé (3 arrêts Cluster)",
    distanceKm: 42,
    poidsKg: 215,
    chaineFroid: false,
    animauxVifs: false,
    gainNetFcfa: 6500,
    cashCodFcfa: 0,
    statut: "en_transit",
    otpAttendu: "482910",
  },
  {
    id: "crs-2",
    reference: "#CLT-2026-091",
    modeTournee: "direct",
    collecte: "Domaine de Kloto · Kpalimé",
    livraison: "Hôtel Sarakawa · Lomé (chaîne froid +4 °C)",
    distanceKm: 118,
    poidsKg: 120,
    chaineFroid: true,
    animauxVifs: false,
    gainNetFcfa: 14500,
    cashCodFcfa: 45000,
    statut: "disponible",
    otpAttendu: "731044",
  },
  {
    id: "crs-3",
    reference: "#CLT-2026-095",
    modeTournee: "cluster_multi_arrets",
    collecte: "Ferme Avicole Agoè",
    livraison: "Tournée Mardi · Baguida / Adidogomé (4 paniers)",
    distanceKm: 24,
    poidsKg: 68,
    chaineFroid: false,
    animauxVifs: true,
    gainNetFcfa: 4800,
    cashCodFcfa: 18000,
    statut: "disponible",
    otpAttendu: "519283",
  },
];

function LivreurContenu({ membre }: { membre: Membre }) {
  void membre;
  const { etatLocal } = useDemo();
  const modifier = useModifierEtat();
  const mLocale = marketplaceEffective(etatLocal);
  const profil = mLocale.livreurProfil!;
  const statutsSauvegardes = useMemo(
    () => mLocale.livreurStatuts ?? {},
    [mLocale.livreurStatuts],
  );

  const courses = useMemo(
    () =>
      COURSES_INITIALES.map((c) => ({
        ...c,
        statut: statutsSauvegardes[c.id] ?? c.statut,
      })),
    [statutsSauvegardes],
  );

  const [onglet, setOnglet] = useState<"courses" | "active" | "profil" | "gains">("courses");
  const [courseActiveId, setCourseActiveId] = useState<string>("crs-1");
  const [otpSaisi, setOtpSaisi] = useState("482910");
  const [signatureNom, setSignatureNom] = useState("Kossi Mensah");
  const [photoPreuveNote, setPhotoPreuveNote] = useState("lot-reception-photo.jpg");
  const [noteIncident, setNoteIncident] = useState("");
  const [messageAction, setMessageAction] = useState<string | null>(null);

  const courseActive = courses.find((c) => c.id === courseActiveId) ?? courses[0];
  const gainsTotaux = courses
    .filter((c) => c.statut === "livree" || c.statut === "en_transit")
    .reduce((s, c) => s + c.gainNetFcfa, 0);
  const cashCodAReverser = courses
    .filter((c) => c.statut === "livree")
    .reduce((s, c) => s + c.cashCodFcfa, 0);

  useEffect(() => {
    void appelApiMarche("/api/marche/livraisons", { requiertSession: true });
  }, []);

  function majStatutCourse(
    c: CourseLivreur,
    statut: CourseLivreur["statut"],
    msg: string,
    noteInc?: string,
  ) {
    modifier((e) =>
      majCourseLivreurLocal(
        e,
        c.id,
        statut,
        statut === "incident"
          ? { reference: c.reference, note: noteInc || "Incident route signalé." }
          : undefined,
      ),
    );
    const statutApi =
      statut === "disponible" ? "a_affecter" : statut;
    void appelApiMarche("/api/marche/livraisons", {
      method: "PATCH",
      requiertSession: true,
      body: {
        sousCommandeId: c.id,
        modeTournee: c.modeTournee,
        statut: statutApi,
        incidentNote: noteInc,
        cashCodCollecteFcfa: statut === "livree" ? c.cashCodFcfa : undefined,
      },
    });
    setMessageAction(msg);
  }

  return (
    <PageEspace large>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <EnTeteEcran
          signature="Cultiso Livreur PWA · Gozem-like Agrologistique"
          titre="Espace Livreur & Transporteur"
          etat="Acceptez les tournées Cluster ou Express, validez enlèvement & OTP acheteur et suivez vos gains nets."
        />
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-border bg-surface text-[12.5px] font-semibold">
            <span>{profil.enLigne ? "En ligne (courses actives)" : "Hors ligne"}</span>
            <Switch
              size="small"
              checked={profil.enLigne}
              onChange={(v) => modifier((e) => majProfilLivreurLocal(e, { enLigne: v }))}
              aria-label="Statut livreur en ligne"
            />
          </div>
          <Link href="/marche/commandes" className="cul-focus cul-btn-secondary">
            <span>Vue client Suivi</span>
          </Link>
          <Link href="/admin/marche" className="cul-focus cul-btn-secondary">
            <span>Supervision Admin</span>
          </Link>
        </div>
      </div>

      {/* Navigation mobile-first 4 onglets */}
      <Carte className="p-2.5 flex flex-wrap gap-1.5">
        {(
          [
            {
              id: "courses",
              label: `Bourse de courses (${courses.filter((c) => c.statut === "disponible").length})`,
            },
            { id: "active", label: "Course en cours & OTP" },
            { id: "profil", label: "Profil & Véhicule" },
            { id: "gains", label: `Gains & COD (${formatFcfa(gainsTotaux)})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            aria-pressed={onglet === t.id}
            onClick={() => setOnglet(t.id)}
            className={`cul-focus min-h-10 px-3.5 rounded-full text-[13px] border cursor-pointer ${
              onglet === t.id
                ? "bg-[var(--cul-pill-active-bg)] border-[var(--cul-pill-active-border)] text-t-brand font-semibold"
                : "bg-surface border-border text-muted hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </Carte>

      {messageAction && (
        <div
          role="status"
          className="rounded-xl border border-[var(--cul-pill-active-border)] bg-[var(--cul-pill-active-bg)]/50 px-4 py-2.5 text-[13px] font-semibold text-t-brand"
        >
          {messageAction}
        </div>
      )}

      {onglet === "courses" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {courses.map((c) => (
            <Carte key={c.id} className="p-4 flex flex-col justify-between gap-3">
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11.5px]">
                  <span className="font-mono-numbers font-bold text-t-brand">{c.reference}</span>
                  <span className="px-2 py-0.5 rounded-full bg-sunken border border-border font-semibold capitalize">
                    {c.modeTournee === "cluster_multi_arrets" ? "Tournée Cluster" : "Express Direct"}
                  </span>
                </div>
                <div className="font-title font-bold text-[15px] text-foreground">{c.collecte}</div>
                <div className="text-[12.5px] text-muted inline-flex items-start gap-1">
                  <MapPointIcon className="w-4 h-4 text-t-brand shrink-0 mt-0.5" />
                  <span>{c.livraison}</span>
                </div>
                <div className="flex flex-wrap gap-2 pt-1 text-[11.5px] text-muted">
                  <span>{c.distanceKm} km</span>
                  <span>· {c.poidsKg} kg</span>
                  {c.chaineFroid && <span className="text-t-brand font-semibold">· Chaîne froid</span>}
                  {c.animauxVifs && (
                    <span className="text-[var(--cul-amber-fg,#B45309)] font-semibold">· Animaux vifs</span>
                  )}
                </div>
              </div>

              <div className="pt-2 border-t border-border/70 flex items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] text-muted">Gain net</div>
                  <div className="font-title font-bold text-[16px] text-t-brand tabular-nums">
                    {formatFcfa(c.gainNetFcfa)}
                  </div>
                </div>
                {c.statut === "disponible" ? (
                  <Button
                    type="primary"
                    onClick={() => {
                      majStatutCourse(c, "acceptee", `Course ${c.reference} acceptée et persistée.`);
                      setCourseActiveId(c.id);
                      setOtpSaisi(c.otpAttendu);
                      setOnglet("active");
                    }}
                  >
                    Accepter
                  </Button>
                ) : (
                  <Button
                    onClick={() => {
                      setCourseActiveId(c.id);
                      setOtpSaisi(c.otpAttendu);
                      setOnglet("active");
                    }}
                  >
                    Ouvrir ({c.statut.replace(/_/g, " ")})
                  </Button>
                )}
              </div>
            </Carte>
          ))}
        </div>
      )}

      {onglet === "active" && courseActive && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <Carte className="lg:col-span-7 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="text-[12px] font-mono-numbers text-t-brand font-bold">
                  {courseActive.reference} · Statut : {courseActive.statut.replace(/_/g, " ")}
                </div>
                <h2 className="font-title font-bold text-[17px] m-0">
                  {courseActive.collecte} → {courseActive.livraison}
                </h2>
              </div>
              <Button icon={<PhoneCallingIcon className="w-4 h-4" />}>Appel masqué acheteur</Button>
            </div>

            <div className="flex flex-wrap gap-2">
              <Button
                onClick={() =>
                  majStatutCourse(
                    courseActive,
                    "enlevement_confirme",
                    `Enlèvement confirmé avec photo (${photoPreuveNote}).`,
                  )
                }
              >
                1. Valider enlèvement (photo chargement)
              </Button>
              <Button
                onClick={() =>
                  majStatutCourse(courseActive, "en_transit", "Course passée en transit GPS.")
                }
              >
                2. Démarrer le transit GPS
              </Button>
            </div>

            {/* Validation livraison OTP + Photo + Signature */}
            <div className="rounded-xl border border-border bg-sunken/40 p-4 space-y-3">
              <div className="font-title font-bold text-[14px] text-foreground">
                3. Preuve de Livraison (PoD : Code OTP acheteur + Photo + Signature)
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div>
                  <span className="text-[11px] text-muted block mb-1">Code OTP acheteur</span>
                  <Input value={otpSaisi} onChange={(e) => setOtpSaisi(e.target.value)} maxLength={6} />
                </div>
                <div>
                  <span className="text-[11px] text-muted block mb-1">Photo réception</span>
                  <Input value={photoPreuveNote} onChange={(e) => setPhotoPreuveNote(e.target.value)} />
                </div>
                <div>
                  <span className="text-[11px] text-muted block mb-1">Nom signataire</span>
                  <Input value={signatureNom} onChange={(e) => setSignatureNom(e.target.value)} />
                </div>
              </div>
              <Button
                type="primary"
                icon={<CheckCircleIcon className="w-4 h-4" />}
                onClick={() =>
                  majStatutCourse(
                    courseActive,
                    "livree",
                    `Livraison ${courseActive.reference} validée par OTP ! Séquestre débloqué (+${formatFcfa(courseActive.gainNetFcfa)}).`,
                  )
                }
              >
                Confirmer livraison &amp; débloquer le gain
              </Button>
            </div>
          </Carte>

          <Carte className="lg:col-span-5 p-4 space-y-3">
            <div className="flex items-center gap-2 text-foreground font-title font-bold text-[15px]">
              <DangerTriangleIcon className="w-5 h-5 text-[var(--cul-amber-fg,#B45309)]" />
              <span>Signaler un incident route / panne / froid</span>
            </div>
            <Input.TextArea
              rows={3}
              value={noteIncident}
              onChange={(e) => setNoteIncident(e.target.value)}
              placeholder="Crevaison, retard barrage, hausse température caisson..."
            />
            <Button
              danger
              onClick={() => {
                majStatutCourse(
                  courseActive,
                  "incident",
                  `Incident transmis à Admin Marché : ${noteIncident || "retard signalé"}.`,
                  noteIncident.trim(),
                );
                setNoteIncident("");
              }}
            >
              Alerter le dispatch Cultiso
            </Button>
          </Carte>
        </div>
      )}

      {onglet === "profil" && (
        <Carte className="p-4 sm:p-5 space-y-4">
          <div className="flex items-center gap-2">
            <WheelIcon className="w-5 h-5 text-t-brand" />
            <h2 className="font-title font-bold text-[16px] m-0">Profil transporteur &amp; véhicule</h2>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <span className="text-[12px] font-semibold block mb-1">Type d&apos;engin</span>
              <Select
                value={profil.typeEngin}
                onChange={(v) =>
                  modifier((e) =>
                    majProfilLivreurLocal(e, { typeEngin: v as LivreurProfilLocal["typeEngin"] }),
                  )
                }
                className="w-full"
                options={[
                  { label: "Moto / Zémidjan (< 35 kg)", value: "moto_zem" },
                  { label: "Tricycle cargo (jusqu'à 250 kg)", value: "tricycle_cargo" },
                  { label: "Pick-up / Camionnette", value: "pickup" },
                  { label: "Camion plateau", value: "camion_plateau" },
                  { label: "Bétaillère (animaux vivants)", value: "betaillere" },
                  { label: "Camion frigorifique (+4 °C / -18 °C)", value: "camion_froid" },
                ]}
              />
            </div>
            <div>
              <span className="text-[12px] font-semibold block mb-1">Zones couvertes</span>
              <Input
                value={profil.zones}
                onChange={(e) => modifier((st) => majProfilLivreurLocal(st, { zones: e.target.value }))}
              />
            </div>
            <div>
              <span className="text-[12px] font-semibold block mb-1">Capacité utile (kg)</span>
              <InputNumber
                min={20}
                value={profil.capaciteKg}
                onChange={(v) =>
                  modifier((st) => majProfilLivreurLocal(st, { capaciteKg: Number(v ?? 20) }))
                }
                className="w-full"
              />
            </div>
          </div>
        </Carte>
      )}

      {onglet === "gains" && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Carte className="p-4 space-y-1">
            <div className="text-[12px] text-muted">Gains nets cumulés</div>
            <div className="font-title font-bold text-[22px] text-t-brand tabular-nums">
              {formatFcfa(gainsTotaux)}
            </div>
          </Carte>
          <Carte className="p-4 space-y-1">
            <div className="text-[12px] text-muted">Cash collecté à reverser (COD)</div>
            <div className="font-title font-bold text-[22px] text-foreground tabular-nums">
              {formatFcfa(cashCodAReverser)}
            </div>
          </Carte>
          <Carte className="p-4 flex items-center justify-between gap-2">
            <div>
              <div className="text-[12px] text-muted">Retrait Mobile Money</div>
              <div className="text-[13px] font-semibold">Mixx by Yas / Flooz</div>
            </div>
            <Button
              type="primary"
              icon={<WalletMoneyIcon className="w-4 h-4" />}
              onClick={() => {
                modifier((e) =>
                  majProfilLivreurLocal(e, {
                    retraitsDemandes: [
                      {
                        id: `ret-liv-${Date.now().toString(36)}`,
                        montantFcfa: gainsTotaux,
                        date: new Date().toLocaleDateString("fr-FR"),
                      },
                      ...profil.retraitsDemandes,
                    ],
                  }),
                );
                setMessageAction(`Demande de retrait de ${formatFcfa(gainsTotaux)} enregistrée.`);
              }}
            >
              Retirer <ArrowRightIcon className="w-3.5 h-3.5" />
            </Button>
          </Carte>
        </div>
      )}
    </PageEspace>
  );
}

export default function LivreurPwaClient() {
  return <SiDemo>{(membre) => <LivreurContenu membre={membre} />}</SiDemo>;
}
