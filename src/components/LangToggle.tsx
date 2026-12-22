import type { Lang } from "@/lib/types";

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
