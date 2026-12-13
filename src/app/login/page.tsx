import { Brand } from "@/components/Brand";
import { SetupNotice } from "@/components/SetupNotice";
import { connection } from "next/server";
import { demoMode, supabaseReady } from "@/lib/supabase/server";
import { signIn } from "./actions";

export default async function Login({ searchParams }: PageProps<"/login">) {
  await connection();
  if (!supabaseReady) return <SetupNotice />;
  const { error } = await searchParams;
  return (
    <main className="wrap" style={{ minHeight: "100dvh", display: "grid", alignContent: "center" }}>
      <div className="stack" style={{ gap: 22 }}>
        <Brand />
        <div>
          <h1>Votre espace</h1>
          <p className="muted">Contenus, demandes, avis et résultats, au même endroit.</p>
        </div>
        <form action={signIn} className="card stack">
          <label>
            E-mail
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            Mot de passe
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {error ? <p className="notice">E-mail ou mot de passe incorrect.</p> : null}
          <button className="btn pearl" type="submit">Se connecter</button>
        </form>
        {demoMode ? <p className="notice">Démo : n’importe quel e-mail ouvre l’espace salon, un e-mail commençant par « admin » ouvre le cockpit.</p> : null}
        <p className="muted small">Pas encore de compte ? Votre accès est créé par l’équipe Aestima.</p>
      </div>
    </main>
  );
}
