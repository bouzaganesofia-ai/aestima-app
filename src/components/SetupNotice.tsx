import { getI18n } from "@/lib/i18n";

export async function SetupNotice() {
  const { t } = await getI18n();
  return (
    <main className="wrap">
      <div className="card stack">
        <h2>{t.setupTitle}</h2>
        <p className="muted">{t.setupText}</p>
      </div>
    </main>
  );
}
