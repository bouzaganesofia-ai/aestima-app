import { connection } from "next/server";
import { LangToggle } from "@/components/Header";
import { Brand } from "@/components/Brand";
import { SetupNotice } from "@/components/SetupNotice";
import { demoMode, supabaseReady } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n";
import { signIn } from "./actions";

export default async function Login({ searchParams }: PageProps<"/login">) {
  await connection();
  if (!supabaseReady) return <SetupNotice />;
  const { lang, t } = await getI18n();
  const { error } = await searchParams;
  return (
    <main className="wrap login">
      <div className="row between"><Brand /><LangToggle lang={lang} path="/login" /></div>
      <div className="stack" style={{ gap: 22 }}>
        <div className="orb" aria-hidden />
        <div>
          <h1>{t.loginTitle}</h1>
          <p className="muted">{t.loginLead}</p>
        </div>
        <form action={signIn} className="card stack">
          <label>
            {t.email}
            <input name="email" type="email" autoComplete="email" required />
          </label>
          <label>
            {t.password}
            <input name="password" type="password" autoComplete="current-password" required />
          </label>
          {error ? <p className="notice" role="alert">{t.loginError}</p> : null}
          <button className="btn pearl" type="submit">{t.signIn}</button>
        </form>
        {demoMode ? <p className="notice small">{t.loginDemo}</p> : null}
        <p className="muted small">{t.loginNoAccount}</p>
      </div>
    </main>
  );
}
