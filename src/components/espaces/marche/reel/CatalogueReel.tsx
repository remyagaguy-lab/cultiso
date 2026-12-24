"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { Button, Drawer, Input, InputNumber, Radio, Select } from "antd";
import { Bandeau, Carte, EnTeteEcran, EtatVide, PageEspace } from "@/components/espaces/Structure";
import { formatFcfa } from "@/lib/demo";
import { estimerFrais } from "@/domaines/livraison";
import { commander, enUnites, lireCatalogue, uneUnite, type ModePaiement, type ModeRemise, type OffreCatalogue } from "@/domaines/marche/commerce";
import { changerQuantite, parVendeur, poserArticle, prixPour, remisesPossibles } from "@/domaines/marche/panier";
import { ChoixLieu } from "./ChoixLieu";
import { Chargement, dateCourte, nombre, useCompteMarche, useLecture, type CompteMarche } from "./outils";
import { usePanier } from "./usePanier";
import { dernierCadre } from "@/components/app/useCoquille";
import { useRubriques } from "@/components/ui/Rubriques";
import { suitProducteur, suivreProducteur } from "@/domaines/personne";
import { useSearchParams } from "next/navigation";

const CATEGORIES = [
  { value: "", label: "Tout" },
  { value: "produit_vegetal", label: "Cultures" },
  { value: "produit_animal", label: "Élevage" },
  { value: "produit_halieutique", label: "Poisson" },
  { value: "produit_transforme", label: "Transformé" },
  { value: "coproduit", label: "Coproduits" },
];

/** La place de marché : seulement des offres publiées par des vendeurs vérifiés, avec ce qui reste vraiment. */
export function CatalogueReel() {
  const compte = useCompteMarche();
  const { client, userId, entrepriseId } = compte;
  const { panier, changer, vider } = usePanier(userId);
  // On arrive ici depuis la cuisine, une liste d'achat ou un producteur suivi.
  const adresse = useSearchParams();
  const suivreOuvert = useRubriques()("/moi/cuisine");
  const [mot, setMot] = useState(adresse?.get("mot") ?? "");
  const [cherche, setCherche] = useState(adresse?.get("mot") ?? "");
  const [categorie, setCategorie] = useState("");
  const [ouverte, setOuverte] = useState<OffreCatalogue | null>(null);
  const [quantite, setQuantite] = useState<number | null>(null);
  const [panierOuvert, setPanierOuvert] = useState(adresse?.get("panier") === "1");
  const { donnees: offres, erreur, relire } = useLecture(useCallback(() => lireCatalogue(client, { mot: cherche, categorie }), [client, cherche, categorie]));

  const ouvrir = (o: OffreCatalogue) => {
    setOuverte(o);
    setQuantite(panier.articles.find((a) => a.offreId === o.id)?.quantite ?? o.minimum);
  };
  const aMoi = ouverte !== null && ouverte.entreprise_id === entrepriseId;

  return (
    <PageEspace large>
      <EnTeteEcran
        titre="Place de marché"
        etat={offres ? `${offres.length} offre${offres.length > 1 ? "s" : ""} en vente` : undefined}
        action={panier.articles.length > 0 ? { libelle: `Panier (${panier.articles.length})`, onClick: () => setPanierOuvert(true) } : undefined}
      />
      <div className="flex flex-col @2xl:flex-row gap-2">
        <Input.Search value={mot} onChange={(e) => setMot(e.target.value)} onSearch={(v) => setCherche(v)} allowClear placeholder="Produit, ville ou vendeur" aria-label="Chercher une offre" className="@2xl:max-w-[360px]" />
        <Select value={categorie} onChange={setCategorie} options={CATEGORIES} aria-label="Type de produit" className="@2xl:w-[180px]" />
      </div>
      {erreur && <Bandeau ton="orange">{erreur}</Bandeau>}
      {!offres && !erreur && <Chargement />}
      {offres?.length === 0 && (
        <EtatVide
          pourquoi={cherche || categorie ? "Aucune offre ne correspond. Essaie un autre mot." : "Aucune offre pour le moment. Les vendeurs publient ici leurs récoltes et leurs stocks."}
          action={{ libelle: "Voir les cours des prix", href: "/marche/prix" }}
        />
      )}
      {offres && offres.length > 0 && (
        <ul className="m-0 p-0 list-none grid gap-3 grid-cols-1 @xl:grid-cols-2 @4xl:grid-cols-3 @6xl:grid-cols-4">
          {offres.map((o) => (
            <Carte as="li" key={o.id} className="flex flex-col gap-1.5">
              <p className="m-0 text-[13px] leading-5 text-muted truncate">
                {o.vendeur}
                {o.ville ? `, ${o.ville}` : ""}
                {o.note !== null ? ` · ${nombre(o.note)}/5 (${o.avis})` : ""}
              </p>
              <h2 className="m-0 text-[16px] leading-6 font-bold text-foreground break-words">{o.titre}</h2>
              <p className="m-0 text-[15px] leading-6 text-foreground">
                <span className="font-mono-numbers font-bold">{formatFcfa(o.prix_unitaire)}</span> / {uneUnite(o.unite)}
              </p>
              <p className="m-0 text-[13px] leading-5 text-muted">
                {o.nature === "recolte_prevue" && o.disponible_le ? `Récolte prévue le ${dateCourte(o.disponible_le)} · ` : ""}
                Reste {enUnites(o.reste, o.unite)}
              </p>
              <div className="mt-auto pt-1.5">
                <Button block onClick={() => ouvrir(o)}>
                  Voir
                </Button>
              </div>
            </Carte>
          ))}
        </ul>
      )}

      <Drawer open={ouverte !== null} onClose={() => setOuverte(null)} title={ouverte?.titre} size={440} destroyOnHidden>
        {ouverte && (
          <div className="grid gap-4">
            {ouverte.description && <p className="m-0 text-[15px] leading-6 text-foreground whitespace-pre-line">{ouverte.description}</p>}
            <dl className="m-0 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-[14px] leading-5">
              <dt className="text-muted">Vendeur</dt>
              <dd className="m-0 text-foreground">
                {ouverte.vendeur}
                {ouverte.ville ? `, ${ouverte.ville}` : ""}
              </dd>
              <dt className="text-muted">Prix</dt>
              <dd className="m-0 text-foreground">
                {formatFcfa(ouverte.prix_unitaire)} / {uneUnite(ouverte.unite)}
                {ouverte.paliers.map((p) => (
                  <span key={p.a_partir_de} className="block">
                    {formatFcfa(p.prix)} dès {enUnites(p.a_partir_de, ouverte.unite)}
                  </span>
                ))}
              </dd>
              {ouverte.disponible_le && (
                <>
                  <dt className="text-muted">Disponible</dt>
                  <dd className="m-0 text-foreground">{dateCourte(ouverte.disponible_le)}</dd>
                </>
              )}
              <dt className="text-muted">Remise</dt>
              <dd className="m-0 text-foreground">{[ouverte.retrait && "à retirer sur place", ouverte.livraison && "livraison"].filter(Boolean).join(" ou ")}</dd>
            </dl>
            {ouverte.nature === "recolte_prevue" && (
              <Bandeau>Cette récolte est encore en terre. Si elle est décalée ou plus faible que prévu, tu es prévenu et tu peux annuler sans frais.</Bandeau>
            )}
            {aMoi ? (
              <Bandeau>C&apos;est ton offre.</Bandeau>
            ) : (
              <>
                {suivreOuvert && userId && <SuivreVendeur key={ouverte.entreprise_id} client={client} vendeurId={ouverte.entreprise_id} />}
                <label className="block text-[14px] font-semibold text-foreground">
                  Quantité, à partir de {enUnites(ouverte.minimum, ouverte.unite)}
                  <InputNumber<number> className="mt-1 !w-full" min={ouverte.minimum} max={ouverte.reste} value={quantite} onChange={setQuantite} inputMode="decimal" />
                </label>
                {quantite !== null && (
                  <p className="m-0 text-[14px] text-muted" aria-live="polite">
                    Total : <span className="font-mono-numbers font-bold text-foreground">{formatFcfa(Math.round(quantite * prixPour(ouverte.prix_unitaire, ouverte.paliers, quantite)))}</span>
                  </p>
                )}
                <Button
                  type="primary"
                  block
                  disabled={quantite === null || quantite < ouverte.minimum || quantite > ouverte.reste}
                  onClick={() => {
                    changer((p, id) => poserArticle(p, ouverte, quantite ?? 0, id));
                    setOuverte(null);
                    setPanierOuvert(true);
                  }}
                >
                  Mettre dans le panier
                </Button>
              </>
            )}
          </div>
        )}
      </Drawer>

      <PanierReel
        compte={compte}
        ouvert={panierOuvert}
        fermer={() => setPanierOuvert(false)}
        panier={panier}
        changer={changer}
        apresCommande={() => {
          vider();
          void relire();
        }}
      />
    </PageEspace>
  );
}

/** Suivre un producteur : la personne est prévenue de ses nouvelles offres. */
function SuivreVendeur({ client, vendeurId }: { client: object; vendeurId: string }) {
  const { donnees: suivi, enCours, agir } = useLecture(useCallback(() => suitProducteur(client, vendeurId), [client, vendeurId]));
  if (suivi === null) return null;
  return (
    <Button loading={enCours} aria-pressed={suivi} onClick={() => void agir(() => suivreProducteur(client, vendeurId, !suivi))}>
      {suivi ? "Ne plus suivre ce vendeur" : "Suivre ce vendeur"}
    </Button>
  );
}

function PanierReel({
  compte,
  ouvert,
  fermer,
  panier,
  changer,
  apresCommande,
}: {
  compte: CompteMarche;
  ouvert: boolean;
  fermer: () => void;
  panier: ReturnType<typeof usePanier>["panier"];
  changer: ReturnType<typeof usePanier>["changer"];
  apresCommande: () => void;
}) {
  const { client, userId, entrepriseId, entrepriseNom } = compte;
  const [choixRemise, setChoixRemise] = useState<ModeRemise | null>(null);
  const [lieu, setLieu] = useState<string | null>(null);
  const [paiement, setPaiement] = useState<ModePaiement>("a_la_remise");
  // Le consommateur qui a aussi une ferme achète pour lui quand il vient de « Moi ».
  const [pourEntreprise, setPourEntreprise] = useState(() => dernierCadre() !== "moi");
  const [note, setNote] = useState("");
  const [references, setReferences] = useState<string[] | null>(null);

  const groupes = useMemo(() => parVendeur(panier.articles), [panier.articles]);
  const possibles = remisesPossibles(panier.articles);
  const remise: ModeRemise = choixRemise && possibles[choixRemise] ? choixRemise : possibles.retrait ? "retrait" : "livraison";
  // Les frais affichés sont ceux que la base inscrira sur la commande : même société, même tarif.
  const lecture = useLecture(
    useCallback(async () => {
      if (!lieu || remise !== "livraison") return null;
      const parGroupe = await Promise.all(groupes.map((g) => estimerFrais(client, { vendeurId: g.vendeurId, lieuId: lieu, poidsKg: g.poidsKg, froid: g.froid, vivant: g.vivant })));
      return { lieu, groupes, parGroupe };
    }, [client, lieu, remise, groupes]),
  );
  // Un prix calculé pour un autre lieu ou un autre panier ne s'affiche jamais.
  const frais = lecture.donnees && lecture.donnees.lieu === lieu && lecture.donnees.groupes === groupes ? lecture.donnees.parGroupe : null;
  const envoi = useLecture<null>(null);
  const totalProduits = groupes.reduce((s, g) => s + g.total, 0);
  const totalFrais = remise === "livraison" ? (frais ?? []).reduce((s, f) => s + (f?.prix ?? 0), 0) : 0;
  const livrable = remise === "retrait" || (lieu !== null && frais !== null && frais.every((f) => f !== null));

  const envoyer = async () => {
    const ok = await envoi.agir(async () => {
      const prises = await commander(client, {
        panierId: panier.id,
        lignes: panier.articles,
        remise,
        lieuId: remise === "livraison" ? (lieu ?? undefined) : undefined,
        entrepriseId: pourEntreprise ? entrepriseId : null,
        paiement,
        note,
      });
      setReferences(prises.map((c) => c.reference));
    });
    if (ok) apresCommande();
  };

  return (
    <Drawer open={ouvert} onClose={() => (setReferences(null), fermer())} title="Ton panier" size={480} destroyOnHidden>
      {references ? (
        <div className="grid gap-4" role="status">
          <h3 className="m-0 text-[18px] leading-[26px] font-bold text-foreground">Commande envoyée</h3>
          <p className="m-0 text-[15px] leading-6 text-foreground">
            {references.join(", ")}. {references.length > 1 ? "Chaque vendeur doit" : "Le vendeur doit"} maintenant confirmer. Tu seras prévenu ici.
          </p>
          <Link href="/marche/commandes" className="font-semibold text-t-brand">
            Suivre mes commandes
          </Link>
        </div>
      ) : panier.articles.length === 0 ? (
        <p className="m-0 text-[15px] text-muted">Ton panier est vide.</p>
      ) : (
        <div className="grid gap-5">
          {groupes.map((g, i) => (
            <section key={g.vendeurId} className="grid gap-2 border-b border-border pb-4">
              <h3 className="m-0 text-[15px] font-bold text-foreground">{g.vendeur}</h3>
              {g.articles.map((a) => (
                <div key={a.offreId} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1 text-[14px] leading-5 text-foreground break-words">{a.titre}</span>
                  <InputNumber<number>
                    className="!w-[92px]"
                    min={a.minimum}
                    max={a.reste}
                    value={a.quantite}
                    aria-label={`Quantité de ${a.titre}, en ${uneUnite(a.unite)}`}
                    onChange={(v) => v && changer((p, id) => changerQuantite(p, a.offreId, v, id))}
                  />
                  <Button type="text" onClick={() => changer((p, id) => changerQuantite(p, a.offreId, 0, id))} aria-label={`Retirer ${a.titre}`}>
                    Retirer
                  </Button>
                </div>
              ))}
              <p className="m-0 text-[14px] text-muted">
                {formatFcfa(g.total)}
                {remise === "livraison" && lieu && frais ? (frais[i] ? ` + livraison ${formatFcfa(frais[i].prix)} (${nombre(frais[i].distance_km)} km)` : " · livraison impossible vers ce lieu") : ""}
              </p>
            </section>
          ))}
          <Radio.Group value={remise} onChange={(e) => setChoixRemise(e.target.value)} className="flex flex-col gap-1">
            <Radio value="retrait" disabled={!possibles.retrait}>
              Je viens chercher
            </Radio>
            <Radio value="livraison" disabled={!possibles.livraison}>
              Je me fais livrer
            </Radio>
          </Radio.Group>
          {!possibles.retrait && !possibles.livraison && <Bandeau ton="orange">Ces vendeurs ne proposent pas le même mode de remise. Commande-les séparément.</Bandeau>}
          {remise === "livraison" && possibles.livraison && <ChoixLieu compte={compte} nature="adresse" valeur={lieu} onChange={setLieu} libelle="Où livrer" />}
          <label className="block text-[14px] font-semibold text-foreground">
            Paiement
            <Select
              className="mt-1 w-full"
              value={paiement}
              onChange={setPaiement}
              options={[
                { value: "a_la_remise", label: "À la remise" },
                { value: "mobile_money", label: "Mobile Money, directement au vendeur" },
                { value: "facture", label: "Sur facture" },
              ]}
            />
          </label>
          {entrepriseId && (
            <Radio.Group value={pourEntreprise} onChange={(e) => setPourEntreprise(e.target.value)} className="flex flex-col gap-1">
              <Radio value={true}>Pour {entrepriseNom} (entre dans son stock)</Radio>
              <Radio value={false}>Pour moi</Radio>
            </Radio.Group>
          )}
          <Input.TextArea value={note} onChange={(e) => setNote(e.target.value)} placeholder="Un mot pour le vendeur" aria-label="Un mot pour le vendeur" maxLength={500} autoSize={{ minRows: 2, maxRows: 5 }} />
          <p className="m-0 flex justify-between text-[16px] font-bold text-foreground" aria-live="polite">
            <span>Total</span>
            <span className="font-mono-numbers">{formatFcfa(totalProduits + totalFrais)}</span>
          </p>
          {(envoi.erreur ?? lecture.erreur) && <Bandeau ton="orange">{envoi.erreur ?? lecture.erreur}</Bandeau>}
          {!userId && <Bandeau>Connecte-toi pour commander.</Bandeau>}
          <Button type="primary" block loading={envoi.enCours} disabled={!userId || !livrable || !possibles[remise]} onClick={() => void envoyer()}>
            Commander
          </Button>
          <p className="m-0 text-[13px] leading-5 text-muted">Tu paies le vendeur, pas Cultiso.</p>
        </div>
      )}
    </Drawer>
  );
}
