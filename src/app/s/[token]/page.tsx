import type { Metadata } from "next";
import { connection } from "next/server";
import { Header } from "@/components/Header";
import { Live } from "@/components/Live";
import { SetupNotice } from "@/components/SetupNotice";
import { Space } from "@/components/Space";
import { createClient, liveConfig, supabaseReady } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n";
import { parisToday } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import type { SpaceData } from "@/lib/types";

export const metadata: Metadata = { robots: { index: false, follow: false }, referrer: "no-referrer" };

export default async function ClientSpace({ params }: PageProps<"/s/[token]">) {
  await connection();
  if (!supabaseReady) return <SetupNotice />;
  const { token } = await params;
  const { lang, t } = await getI18n();
  const x = taskText[lang];
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("space_get", { p_token: token });
  if (error) throw new Error(error.message);
  const space = data as SpaceData | null;
  const path = `/s/${encodeURIComponent(token)}`;

  if (!space) {
    return (
      <main className="wrap">
        <Header lang={lang} path={path} />
        <div className="card stack pk">
          <h1>{x.closedTitle}</h1>
          <p className="muted">{x.closedText}</p>
          <a className="btn" href="https://ig.me/m/aestima.agency">{x.write}</a>
        </div>
      </main>
    );
  }
  return (
    <main className="wrap">
      <Live config={liveConfig} token={token} />
      <Header sub={space.business.name} lang={lang} path={path} />
      <Space data={space} token={token} lang={lang} today={parisToday()} words={{ kind: t.kind, status: t.status, change: t.change, changePlaceholder: t.changePlaceholder, send: t.send, yourRequest: t.yourRequest }} />
    </main>
  );
}
