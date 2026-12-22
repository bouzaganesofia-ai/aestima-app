import type { Metadata } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Space } from "@/components/Space";
import { createClient, demoMode } from "@/lib/supabase/server";
import { getI18n } from "@/lib/i18n";
import { parisToday } from "@/lib/dates";
import type { SpaceData } from "@/lib/types";

export const metadata: Metadata = { robots: { index: false, follow: false } };

// Sample of the client's space, for the demo. Real salons sign in: the old links without a password lead to the login.
export default async function SampleSpace({ params }: PageProps<"/s/[token]">) {
  await connection();
  if (!demoMode) redirect("/app");
  const { token } = await params;
  const { lang, t } = await getI18n();
  const supabase = await createClient();
  const { data } = await supabase.rpc("space_get", { p_business: token });
  if (!data) redirect("/login");
  return (
    <main className="wrap sp">
      <Space data={data as SpaceData} sample lang={lang} today={parisToday()} path={`/s/${encodeURIComponent(token)}`} words={{ kind: t.kind, changePlaceholder: t.changePlaceholder, send: t.send, yourRequest: t.yourRequest }} />
    </main>
  );
}
