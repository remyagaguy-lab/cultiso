import type { Metadata } from "next";
import { PageEditoriale } from "@/components/marketing/PageEditoriale";

export const revalidate = 3600;
export const metadata: Metadata = { title: "Conditions d’utilisation et de vente | Cultiso", description: "Les règles d’utilisation du site, des comptes, des simulations et des prix publiés par Cultiso.", alternates: { canonical: "/cgv" } };

export default function Page() {
  return (
    <PageEditoriale titre="Conditions d’utilisation et de vente" sousTitre="Les règles du jeu, en clair.">
      <div className="sp-prose">
        <section><h2>Ce que propose Cultiso</h2><p>Des outils pour simuler un projet, suivre une exploitation et consulter des prix agricoles. Les prix, les articles et la visite guidée sont libres. Le simulateur demande un compte.</p></section>
        <section><h2>Ton compte</h2><p>Il est personnel. Garde ton mot de passe pour toi et invite les autres avec leur propre compte. Tu réponds de ce qui est noté dans ton espace.</p></section>
        <section><h2>Les calculs et les conseils</h2><p>Les estimations sont une base de travail. Adapte-les à ton terrain et fais-les vérifier avant tout engagement d’argent. Les traitements des plantes et des animaux relèvent de professionnels qualifiés.</p></section>
        <section><h2>Les prix publiés</h2><p>Ils viennent de relevés datés et sont donnés à titre indicatif. Le prix réel est celui du marché, le jour de la vente.</p></section>
        <section><h2>Le paiement</h2><p>Aucun paiement n’est demandé aujourd’hui. Les tarifs seront affichés sur la page Tarifs, et rien ne sera débité sans ta confirmation.</p></section>
        <section><h2>Achat et vente entre utilisateurs</h2><p>Cette partie n’est pas encore ouverte. Ses règles seront publiées ici avant son ouverture.</p></section>
      </div>
    </PageEditoriale>
  );
}
