import { Brand } from "./Brand";
import type { Lang } from "@/lib/i18n";
import { signOut } from "@/app/login/actions";

export function LangToggle({ lang, path }: { lang: Lang; path: string }) {
  return (
    <div className="lang" role="group" aria-label="Langue / Language">
      {(["fr", "en"] as const).map((l) => (
        <a key={l} href={`/lang?l=${l}&next=${encodeURIComponent(path)}`} aria-current={lang === l ? "true" : undefined} className={lang === l ? "on" : ""} hrefLang={l}>
          {l.toUpperCase()}
        </a>
      ))}
    </div>
  );
}

export function Header({ sub, lang, path, signOutLabel }: { sub?: string; lang: Lang; path: string; signOutLabel?: string }) {
  return (
    <header className="top">
      <Brand sub={sub} />
      <div className="row" style={{ gap: 8, flexWrap: "nowrap" }}>
        <LangToggle lang={lang} path={path} />
        {signOutLabel ? (
          <form action={signOut}>
            <button className="icon-btn" aria-label={signOutLabel} title={signOutLabel}>
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M9 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h3" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>
            </button>
          </form>
        ) : null}
      </div>
    </header>
  );
}
