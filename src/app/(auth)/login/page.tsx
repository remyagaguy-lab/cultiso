import LoginPage from "./LoginClient";

// Coque identique pour tous (la session se lit dans le navigateur) : servie depuis le cache de Cloudflare.
export const revalidate = 3600;

export default function Page() {
  return <LoginPage />;
}
