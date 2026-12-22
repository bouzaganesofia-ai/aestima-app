import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { Brand } from "@/components/Brand";
import { Join } from "@/components/Join";
import { LangToggle } from "@/components/LangToggle";
import { createClient } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n";
import { taskText } from "@/lib/task-text";

// The address holds the one-time token: never indexed, never sent to another site
export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function Invitation({ params }: PageProps<"/invitation/[token]">) {
  await connection();
  const { token } = await params;
  const { lang } = await getI18n();
  const x = taskText[lang];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("invite_info", { p_token: token });
  if (error) throw new Error(error.message);
  const info = data as { email: string; salon: string } | null;

  return (
    <main className="wrap login">
      <div className="row between"><Brand /><LangToggle lang={lang} path={`/invitation/${encodeURIComponent(token)}`} /></div>
      <div className="stack" style={{ gap: 22 }}>
        <div>
          <h1>{info ? x.joinTitle : x.closedTitle}</h1>
          <p className="muted">{info ? x.joinLead(info.salon) : x.closedText}</p>
        </div>
        {info ? <Join token={token} email={info.email} lang={lang} /> : (
          <div className="card row">
            <Link className="btn pearl" href="/login">{x.toLogin}</Link>
            <a className="btn ghost" href="https://ig.me/m/aestima.agency">{x.write}</a>
          </div>
        )}
      </div>
    </main>
  );
}
