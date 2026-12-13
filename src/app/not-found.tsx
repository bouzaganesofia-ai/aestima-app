import Link from "next/link";
import { getI18n } from "@/lib/i18n";

export default async function NotFound() {
  const { t } = await getI18n();
  return (
    <main className="wrap" style={{ minHeight: "60dvh", display: "grid", alignContent: "center", gap: 14 }}>
      <h1>{t.notFound}</h1>
      <Link className="btn pearl" href="/app" style={{ justifySelf: "start" }}>{t.backHome}</Link>
    </main>
  );
}
