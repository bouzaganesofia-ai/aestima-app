import type { Lang } from "@/lib/i18n";

// Owner space with sample data (same screens as the Aestima mockup).
// Served from /public/espace so its styles never clash with the rest of the app.
export function Espace({ lang, pack, tab }: { lang: Lang; pack: string; tab?: string }) {
  const q = new URLSearchParams({ lang, pack, ...(tab ? { tab } : {}) });
  return <iframe className="espace-frame" src={`/espace/index.html?${q}`} title="Aestima" allow="autoplay" />;
}
