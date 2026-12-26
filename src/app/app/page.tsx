import Link from "next/link";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Espace } from "@/components/Espace";
import { Header } from "@/components/Header";
import { Live } from "@/components/Live";
import { Space } from "@/components/Space";
import { salonPhotos } from "@/lib/photos";
import type { SalonForm } from "@/lib/salon-form";
import { demoMode, liveConfig } from "@/lib/supabase/server";
import { requireUser } from "@/lib/session";
import { getI18n } from "@/lib/i18n";
import { parisToday } from "@/lib/dates";
import { taskText } from "@/lib/task-text";
import type { SpaceData } from "@/lib/types";

const UUID = /^[0-9a-f-]{36}$/;

// A salon's private space. Aestima can preview any client's space with ?b=<client>.
export default async function OwnerHome({ searchParams }: PageProps<"/app">) {
  await connection();
  const { supabase, user, isAdmin } = await requireUser();
  const { lang, t } = await getI18n();
  const { b } = await searchParams;
  const client = isAdmin && typeof b === "string" && (demoMode || UUID.test(b)) ? b : null;
  if (isAdmin && !client) redirect("/admin");
  if (demoMode && !client) return <Espace lang={lang} />;

  const who = client ? { p_business: client } : {};
  const [{ data, error }, { data: f }] = await Promise.all([supabase.rpc("space_get", who), supabase.rpc("space_form_get", who)]);
  if (error) throw new Error(error.message);
  const space = data as SpaceData | null;
  const form = f as SalonForm | null; // null until migration 0008 is applied
  const photos = form ? await salonPhotos(supabase, form.business_id) : undefined;
  const path = client ? `/app?b=${client}` : "/app";
  const x = taskText[lang];

  if (!space) {
    return (
      <main className="wrap">
        <Header lang={lang} path={path} signOutLabel={t.signOut} />
        <p className="card muted">{t.preparing}</p>
      </main>
    );
  }
  return (
    <main className="wrap sp">
      <Live config={liveConfig} channelName={space.channel} />
      {client ? <p className="sp-pre">{x.previewNote} <Link href={`/admin/clients/${client}`}>{x.back}</Link></p> : null}
      <Space data={space} form={form} photos={photos} config={liveConfig} sample={Boolean(client)} account={client ? undefined : user.email} lang={lang} today={parisToday()} path={path} words={{ kind: t.kind, changePlaceholder: t.changePlaceholder, send: t.send, yourRequest: t.yourRequest }} />
    </main>
  );
}
